import { getStore } from '@netlify/blobs'
import { createApp, HttpError } from '../../lib/core.mjs'

let app
async function getApp() {
  if (app) return app
  const env = process.env
  let pool, setupSchema = false
  if (env.DATABASE_URL) { // PostgreSQL externo (opcional)
    const pg = (await import('pg')).default
    pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 3, connectionTimeoutMillis: 5000 })
    setupSchema = true
  } else { // Netlify Database (se crea sola al desplegar)
    const { getDatabase } = await import('@netlify/database')
    pool = getDatabase().pool
  }
  const store = getStore({ name: 'pavon-carteles', consistency: 'strong' })
  const carteles = {
    set: (k, buf, type) => store.set(k, buf, { metadata: { type } }),
    get: k => store.getWithMetadata(k, { type: 'arrayBuffer' }),
    delete: k => store.delete(k)
  }
  const from = env.MAIL_FROM || 'Gran Teatro Pavón | Hospitality <hospitality@granteatropavon.com>'
  const send = async ({ to, subject, html, text, idempotencyKey }) => {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(6000),
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ from, to, reply_to: 'eventos@granteatropavon.com', subject, html, text })
    })
    return { ok: r.ok, error: r.ok ? '' : await r.text().catch(() => String(r.status)) }
  }
  app = createApp({ pool, carteles, send, env, setupSchema })
  app.carteles = carteles
  return app
}

const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export default async (req) => {
  const env = process.env
  const url = new URL(req.url)
  if (!env.PANEL_PASSWORD || env.PANEL_PASSWORD.length < 20 || !env.RESEND_API_KEY) return json({ error: 'Las solicitudes aún no están abiertas.' }, 503)
  try {
    const a = await getApp()
    if (url.pathname.endsWith('/cartel')) { // carteles subidos desde el panel
      const k = url.searchParams.get('s') || ''
      const e = /^\d{1,2}$/.test(k) ? await a.carteles.get(k) : null
      if (!e) return Response.redirect(new URL(a.imgUrl(k, {}), url).toString(), 302)
      return new Response(e.data, { headers: { 'Content-Type': e.metadata?.type || 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } })
    }
    if (req.method === 'GET') return json(await a.pasesPublicos())
    if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)
    let b
    try { b = await req.json() } catch { return json({ error: 'Solicitud incorrecta' }, 400) }
    const op = url.searchParams.get('op')
    if (op) {
      try { return json(await a.panel(op, b)) } catch (e) {
        if (e instanceof HttpError && e.status === 403) await new Promise(r => setTimeout(r, 600))
        throw e
      }
    }
    return json(await a.solicitar(b))
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status)
    if (e?.code === '23505') return json({ error: 'Ya existe una solicitud con este correo. Escribe a eventos@granteatropavon.com si quieres cambiarla.' }, 409)
    console.error(e)
    return json({ error: 'No se ha podido completar la operación. Escribe a eventos@granteatropavon.com.' }, 503)
  }
}

export const config = { path: ['/api', '/api/cartel'] }
