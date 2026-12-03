// Lógica de la campaña de invitaciones del Gran Teatro Pavón.
// No depende de Netlify: recibe un pool de PostgreSQL (interfaz pg), un almacén de carteles y una función de envío.
import crypto from 'node:crypto'
import PASES_BASE from '../pases.json' with { type: 'json' }
import LISTA from '../lista.json' with { type: 'json' }
import { SHOWS as SHOWS_BASE, showKey } from './shows.mjs'
import { plantillas, ESTADOS, setTema } from './mail.mjs'

const STAFF = [ // eventos@, gerencia@, fernando@, taquilla@ granteatropavon.com (SHA-256)
  'a9a522060a73166d5942a61165a178c404c71699956155954674ac11008998de',
  '1d9cce0a6b49f7cb653d50ad9fdf0fbfe8d0bc8ce82e689b2c45df48bed682e6',
  '9c454874327d312b6594179c527fbe7be1f6138b4525253c8d0f179701181668',
  'cec27743dfcedba265b7349af85dd8896e3bb7697eab5ca20bdfdbe23a32cbf3'
]
const LOCK = 202612031
const MAX_POR_CORREO = 2
const sha = x => crypto.createHash('sha256').update(x).digest()
const hex = x => sha(x).toString('hex')
const titulo = v => v[0] + ' · ' + v[1]
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const ACTIVOS = "estado <> 'cancelada'"

export class HttpError extends Error { constructor(msg, status = 400) { super(msg); this.status = status } }
const fail = (m, s) => { throw new HttpError(m, s) }

export function createApp({ pool, carteles, send, env, now = () => Date.now(), setupSchema = false }) {
  const base = (env.SITE_URL || env.URL || '').replace(/\/$/, '')
  const notifyTo = (env.NOTIFY_TO || 'taquilla@granteatropavon.com,gerencia@granteatropavon.com,fernando@granteatropavon.com').split(',').map(s => s.trim()).filter(Boolean)
  let schemaReady = !setupSchema
  const TEMA_DEF = { invitado: 'oscuro', interno: 'oscuro' }
  const INTERNOS = new Set(['nueva', 'confirmadaInterno', 'canceladaInterno', 'cambioInterno'])
  let temas = { ...TEMA_DEF }
  // Programación editable desde el panel: se combina pases.json con lo guardado en pavon_config.catalogo
  const CAT_DEF = () => ({ shows: {}, extras: {}, quitados: [], meta: {} })
  const NOMBRES_BASE = {}
  for (const [id, v] of Object.entries(PASES_BASE)) NOMBRES_BASE[showKey(id)] ||= v[0]
  let PASES = { ...PASES_BASE }, SHOWS = { ...SHOWS_BASE }, META = {}
  async function cargarCatalogo(c) {
    const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
    const shows = {}
    for (const k of new Set([...Object.keys(SHOWS_BASE), ...Object.keys(cat.shows)])) {
      if (cat.shows[k]?.eliminado) continue
      const b = SHOWS_BASE[k] || { img: '/img/shows/teatro.jpg', nota: '' }, o = cat.shows[k] || {}
      shows[k] = { ...b, nombre: o.nombre || NOMBRES_BASE[k] || 'Espectáculo ' + k, sala: o.sala || '', slug: o.slug || '', venta: o.venta ?? b.venta ?? '', nota: o.nota ?? b.nota, visible: o.visible !== false, nuevo: !SHOWS_BASE[k] }
    }
    const pases = {}
    const quitados = new Set(cat.quitados)
    for (const [id, v] of Object.entries(PASES_BASE)) if (!quitados.has(id) && shows[showKey(id)]) pases[id] = [shows[showKey(id)]?.nombre || v[0], v[1], v[2], v[3]]
    for (const [id, v] of Object.entries(cat.extras)) if (shows[showKey(id)]) pases[id] = [shows[showKey(id)]?.nombre || v[0], v[1], v[2], v[3]]
    PASES = pases; SHOWS = shows; META = cat.meta || {}
    return cat
  }
  const publica = id => SHOWS[showKey(id)]?.visible !== false && !META[id]?.oculta

  async function tx(fn) {
    const c = await pool.connect()
    try {
      if (!schemaReady) {
        await c.query(`CREATE TABLE IF NOT EXISTS pavon_solicitudes (id text PRIMARY KEY, email text NOT NULL, pase text NOT NULL, estado text NOT NULL DEFAULT 'pendiente', datos jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`)
        await c.query(`CREATE UNIQUE INDEX IF NOT EXISTS pavon_solicitudes_email_activa ON pavon_solicitudes (email) WHERE estado <> 'cancelada'`)
        await c.query(`CREATE TABLE IF NOT EXISTS pavon_config (clave text PRIMARY KEY, valor jsonb NOT NULL)`)
        schemaReady = true
      }
      await c.query('BEGIN')
      await c.query('SELECT pg_advisory_xact_lock($1)', [LOCK])
      await cargarCatalogo(c)
      const r = await fn(c)
      await c.query('COMMIT')
      return r
    } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e } finally { c.release() }
  }
  const getConfig = async (c, clave, def) => (await c.query('SELECT valor FROM pavon_config WHERE clave=$1', [clave])).rows[0]?.valor ?? def
  const setConfig = (c, clave, valor) => c.query('INSERT INTO pavon_config VALUES ($1,$2) ON CONFLICT (clave) DO UPDATE SET valor=EXCLUDED.valor', [clave, JSON.stringify(valor)])
  const usados = async (c, pase, excluirId = '') => Number((await c.query(`SELECT COALESCE(SUM((datos->>'invitaciones')::int),0) AS n FROM pavon_solicitudes WHERE pase=$1 AND ${ACTIVOS} AND id<>$2`, [pase, excluirId])).rows[0].n)
  const cupoDe = (cupos, id) => (cupos && Object.hasOwn(cupos, id) ? cupos[id] : PASES[id][3])

  // ---------- Imágenes ----------
  const imgUrl = (key, versiones) => versiones?.[key] ? `${base}/api/cartel?s=${key}&v=${versiones[key]}` : base + (SHOWS[key]?.img || '/img/shows/teatro.jpg')

  // Vista de una solicitud para las plantillas
  const vista = (d, versiones, extra = {}) => {
    const v = PASES[d.pase] || []
    const k = showKey(d.pase)
    return { ...d, show: v[0] || d.funcion, inicio: v[2] || d.created_at, imgUrl: imgUrl(k, versiones), venta: SHOWS[k]?.venta || '', nota: SHOWS[k]?.nota || '', estadoTexto: ESTADOS[d.estado] || d.estado, ...extra }
  }

  // ---------- Envío de correos y registro de su estado ----------
  async function correo(tipo, para, datos, versiones, extra = {}, clave = '', temaForzado = '') {
    setTema(temaForzado || (INTERNOS.has(tipo) ? temas.interno : temas.invitado))
    const t = plantillas[tipo](vista(datos, versiones, extra), base)
    const to = Array.isArray(para) ? para : [para]
    let ok = false, error = ''
    try {
      const r = await send({ to, subject: t.subject, html: t.html, text: t.text, idempotencyKey: `${datos.id}-${tipo}-${clave || 'v1'}` })
      ok = r.ok; error = r.error || ''
    } catch (e) { error = String(e?.message || e) }
    return { tipo, registro: { estado: ok ? 'enviado' : 'error', at: new Date(now()).toISOString(), a: to.join(', '), ...(error && !ok ? { error: error.slice(0, 200) } : {}) } }
  }
  async function registrarCorreos(id, resultados) {
    if (!resultados.length) return
    const c = await pool.connect()
    try {
      for (const { tipo, registro } of resultados)
        await c.query(`UPDATE pavon_solicitudes SET datos = jsonb_set(jsonb_set(datos,'{correos}',COALESCE(datos->'correos','{}'::jsonb)), ARRAY['correos',$2::text], $3::jsonb) WHERE id=$1`, [id, tipo, JSON.stringify(registro)])
    } finally { c.release() }
  }
  async function enviar(id, lista, versiones) {
    const res = await Promise.all(lista.map(([tipo, para, datos, extra, clave]) => correo(tipo, para, datos, versiones, extra, clave)))
    await registrarCorreos(id, res)
    return Object.fromEntries(res.map(r => [r.tipo, r.registro.estado]))
  }
  const versionesCarteles = async () => { const c = await pool.connect(); try { await cargarCatalogo(c); temas = { ...TEMA_DEF, ...(await getConfig(c, 'tema', {})) }; return await getConfig(c, 'carteles', {}) } finally { c.release() } }

  // ---------- Público ----------
  async function pasesPublicos() {
    return tx(async c => {
      const cupos = await getConfig(c, 'cupos', {})
      const usos = Object.fromEntries((await c.query(`SELECT pase, SUM((datos->>'invitaciones')::int) AS n FROM pavon_solicitudes WHERE ${ACTIVOS} GROUP BY pase`)).rows.map(r => [r.pase, Number(r.n)]))
      const out = {}
      for (const [id, v] of Object.entries(PASES)) {
        const cupo = cupoDe(cupos, id)
        if (Date.parse(v[2]) > now() && cupo > 0 && publica(id)) out[id] = [v[0], v[1], v[2], Math.max(0, cupo - (usos[id] || 0))]
      }
      return out
    })
  }

  async function solicitar(b) {
    const f = k => typeof b?.[k] === 'string' ? b[k].trim() : ''
    const email = f('email').toLowerCase(), pase = f('funcion'), n = Number(f('invitaciones'))
    if (f('web')) fail('Solicitud incorrecta') // campo trampa para bots
    if (!EMAIL_RE.test(email)) fail('Revisa el correo electrónico.')
    const datos = { id: crypto.randomUUID(), pase, email, invitaciones: n, estado: 'pendiente', created_at: new Date(now()).toISOString(), correos: {}, notas: '' }
    for (const k of ['nombre', 'empresa', 'ha_trabajado_antes', 'evento_anterior']) datos[k] = f(k).slice(0, 500)
    if (!datos.nombre || !datos.empresa || !['Sí', 'No'].includes(datos.ha_trabajado_antes) || (datos.ha_trabajado_antes === 'Sí' && !datos.evento_anterior) || f('privacidad_leida') !== 'on') fail('Revisa los campos de la solicitud.')
    if (datos.ha_trabajado_antes === 'No') datos.evento_anterior = ''
    datos.privacidad_aceptada = datos.created_at

    const quedan = await tx(async c => {
      const lista = new Set([...STAFF, ...(await getConfig(c, 'lista', []))])
      if (!lista.has(hex(email))) fail('Este correo no figura en la lista de invitados. Escribe a eventos@granteatropavon.com.', 403)
      if ((await c.query(`SELECT 1 FROM pavon_solicitudes WHERE email=$1 AND ${ACTIVOS}`, [email])).rows.length) fail('Ya existe una solicitud con este correo. Escribe a eventos@granteatropavon.com si quieres cambiarla.', 409)
      const v = PASES[pase]
      if (!v || Date.parse(v[2]) <= now() || !publica(pase)) fail('Elige otra función.', 409)
      const cupo = cupoDe(await getConfig(c, 'cupos', {}), pase), libres = cupo - await usados(c, pase)
      if (![1, 2].includes(n) || n > MAX_POR_CORREO || libres < n) fail('Elige otra función o revisa cuántas entradas quedan.', 409)
      datos.funcion = titulo(v)
      datos.historial = [{ at: datos.created_at, accion: 'Solicitud recibida desde la web' }]
      await c.query('INSERT INTO pavon_solicitudes (id,email,pase,estado,datos) VALUES ($1,$2,$3,$4,$5)', [datos.id, email, pase, 'pendiente', JSON.stringify(datos)])
      return libres - n
    })
    const versiones = await versionesCarteles()
    const correos = await enviar(datos.id, [['recibida', email, datos], ['nueva', notifyTo, datos, { quedan }]], versiones)
    return { funcion: datos.funcion, correo: correos.recibida }
  }

  // ---------- Panel ----------
  function autorizar(b) {
    const pw = typeof b?.password === 'string' ? b.password : ''
    if (!crypto.timingSafeEqual(sha(pw), sha(env.PANEL_PASSWORD))) fail('Contraseña incorrecta', 403)
  }
  const fila = async (c, id) => {
    const r = (await c.query('SELECT datos FROM pavon_solicitudes WHERE id=$1 FOR UPDATE', [id])).rows[0]
    if (!r) fail('No existe esa solicitud', 404)
    return r.datos
  }
  const guardar = (c, d) => c.query('UPDATE pavon_solicitudes SET datos=$2, estado=$3, pase=$4, email=$5 WHERE id=$1', [d.id, JSON.stringify(d), d.estado, d.pase, d.email])
  const hist = (d, accion) => { (d.historial ||= []).push({ at: new Date(now()).toISOString(), accion }) }

  async function datosPanel() {
    return tx(async c => {
      const [cupos, versiones, lista] = [await getConfig(c, 'cupos', {}), await getConfig(c, 'carteles', {}), await getConfig(c, 'lista', [])]
      const rows = (await c.query('SELECT datos FROM pavon_solicitudes ORDER BY created_at DESC')).rows.map(r => r.datos)
      const uso = {}
      for (const d of rows) if (d.estado !== 'cancelada') uso[d.pase] = (uso[d.pase] || 0) + Number(d.invitaciones)
      const funciones = Object.entries(PASES).map(([id, v]) => ({ id, key: showKey(id), show: v[0], label: v[1], inicio: v[2], cupo: cupoDe(cupos, id), cupoBase: v[3], usados: uso[id] || 0, pasada: Date.parse(v[2]) <= now(), sala: META[id]?.sala || SHOWS[showKey(id)]?.sala || '', observaciones: META[id]?.observaciones || '', oculta: !!META[id]?.oculta, nueva: !Object.hasOwn(PASES_BASE, id) })).sort((a, b) => a.inicio.localeCompare(b.inicio))
      const shows = {}
      for (const [k, sh] of Object.entries(SHOWS)) shows[k] = { key: k, show: sh.nombre, img: imgUrl(k, versiones), subida: !!versiones[k], nota: sh.nota || '', sala: sh.sala, slug: sh.slug, venta: sh.venta || '', visible: sh.visible, nuevo: sh.nuevo }
      const tema = { ...TEMA_DEF, ...(await getConfig(c, 'tema', {})) }
      return { tema, count: new Set([...STAFF, ...lista]).size, externos: lista.length, solicitudes: rows.map(d => ({ ...d, show: PASES[d.pase]?.[0], inicio: PASES[d.pase]?.[2] })), funciones, shows, avisos: notifyTo, estados: ESTADOS }
    })
  }

  async function cambiarEstado({ id, estado, avisar }) {
    if (!Object.hasOwn(ESTADOS, estado)) fail('Estado no válido')
    let antes
    const d = await tx(async c => {
      const d = await fila(c, id); antes = d.estado
      if (antes === estado) return d
      if (antes === 'cancelada') { // reactivar: comprobar plazas y correo
        if ((await c.query(`SELECT 1 FROM pavon_solicitudes WHERE email=$1 AND ${ACTIVOS} AND id<>$2`, [d.email, id])).rows.length) fail('Ese correo ya tiene otra solicitud activa.', 409)
        if (cupoDe(await getConfig(c, 'cupos', {}), d.pase) - await usados(c, d.pase, id) < d.invitaciones) fail('Ya no quedan plazas en esa función.', 409)
      }
      d.estado = estado
      hist(d, `${ESTADOS[antes] || antes} → ${ESTADOS[estado]}`)
      await guardar(c, d)
      return d
    })
    if (antes === estado) return { ok: true }
    const versiones = await versionesCarteles(), lista = [], k = Date.now().toString(36)
    if (estado === 'confirmada' && antes === 'pendiente') {
      if (avisar !== false) lista.push(['confirmada', d.email, d, {}, k])
      lista.push(['confirmadaInterno', notifyTo, d, {}, k])
    }
    if (estado === 'cancelada') {
      lista.push(['canceladaInterno', notifyTo, d, {}, k])
      if (avisar) lista.push(['cancelada', d.email, d, {}, k])
    }
    return { ok: true, correos: await enviar(id, lista, versiones) }
  }

  async function cambiarFuncion({ id, pase, avisar }) {
    let antes
    const d = await tx(async c => {
      const d = await fila(c, id)
      const v = PASES[pase]
      if (!v) fail('Función no válida')
      if (d.estado === 'cancelada') fail('Reactiva antes la solicitud.')
      if (d.pase === pase) fail('Es la misma función.')
      if (cupoDe(await getConfig(c, 'cupos', {}), pase) - await usados(c, pase) < d.invitaciones) fail('No quedan plazas suficientes en esa función.', 409)
      antes = { ...d }
      d.pase = pase; d.funcion = titulo(v)
      hist(d, `Cambio de función: ${antes.funcion} → ${d.funcion}`)
      await guardar(c, d)
      return d
    })
    const versiones = await versionesCarteles(), k = Date.now().toString(36)
    const va = vista(antes, versiones)
    const lista = [['cambioInterno', notifyTo, d, { antes: va }, k]]
    if (avisar) lista.push(['cambio', d.email, d, {}, k])
    return { ok: true, correos: await enviar(id, lista, versiones) }
  }

  async function notas({ id, notas }) {
    await tx(async c => { const d = await fila(c, id); d.notas = String(notas || '').slice(0, 2000); await guardar(c, d) })
    return { ok: true }
  }

  async function cambiarEntradas({ id, invitaciones }) {
    const n = Number(invitaciones)
    if (![1, 2].includes(n)) fail('Máximo dos entradas por correo.')
    await tx(async c => {
      const d = await fila(c, id)
      if (d.estado !== 'cancelada' && cupoDe(await getConfig(c, 'cupos', {}), d.pase) - await usados(c, d.pase, id) < n) fail('No quedan plazas suficientes.', 409)
      hist(d, `Entradas: ${d.invitaciones} → ${n}`); d.invitaciones = n; await guardar(c, d)
    })
    return { ok: true }
  }

  const REENVIABLES = { recibida: 'invitado', confirmada: 'invitado', seguimiento: 'invitado', nueva: 'interno', confirmadaInterno: 'interno' }
  async function reenviar({ id, tipo }) {
    if (!REENVIABLES[tipo]) fail('Correo no válido')
    const c = await pool.connect(); let d
    try { d = (await c.query('SELECT datos FROM pavon_solicitudes WHERE id=$1', [id])).rows[0]?.datos } finally { c.release() }
    if (!d) fail('No existe esa solicitud', 404)
    if (tipo === 'seguimiento' && d.estado !== 'asistio') fail('El seguimiento solo se envía a quien ha asistido.')
    const versiones = await versionesCarteles()
    const r = await enviar(id, [[tipo, REENVIABLES[tipo] === 'interno' ? notifyTo : d.email, d, {}, Date.now().toString(36)]], versiones)
    await tx(async c2 => { const x = await fila(c2, id); hist(x, `Correo «${tipo}» ${r[tipo] === 'enviado' ? 'enviado' : 'con error'}`); await guardar(c2, x) })
    return { ok: r[tipo] === 'enviado', correos: r }
  }

  async function borrar({ id }) {
    await tx(c => c.query('DELETE FROM pavon_solicitudes WHERE id=$1', [String(id || '')]))
    return { ok: true }
  }

  async function cupo({ pase, cupo }) {
    if (!PASES[pase]) fail('Función no válida')
    await tx(async c => {
      const cupos = await getConfig(c, 'cupos', {})
      if (cupo === null || cupo === '' || cupo === undefined) delete cupos[pase]
      else {
        const n = Number(cupo)
        if (!Number.isInteger(n) || n < 0 || n > 50) fail('Cupo entre 0 y 50.')
        if (n < await usados(c, pase)) fail('Ya hay más entradas solicitadas que ese cupo. Cancela antes alguna solicitud.', 409)
        cupos[pase] = n
      }
      await setConfig(c, 'cupos', cupos)
    })
    return { ok: true }
  }

  async function cartel({ key, data, borrar: quitar }) {
    await versionesCarteles()
    if (!Object.hasOwn(SHOWS, key)) fail('Espectáculo no válido')
    if (quitar) {
      await carteles.delete(key)
      await tx(async c => { const v = await getConfig(c, 'carteles', {}); delete v[key]; await setConfig(c, 'carteles', v) })
      return { ok: true }
    }
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''))
    if (!m) fail('Imagen no válida (JPG, PNG o WebP).')
    const buf = Buffer.from(m[2], 'base64')
    if (buf.length > 3_000_000) fail('La imagen pesa demasiado (máximo 3 MB).')
    await carteles.set(key, buf, m[1])
    const ver = Date.now().toString(36)
    await tx(async c => { const v = await getConfig(c, 'carteles', {}); v[key] = ver; await setConfig(c, 'carteles', v) })
    return { ok: true }
  }

  async function lista({ original, hashes }) {
    const values = original === true ? [...LISTA] : hashes
    if (!Array.isArray(values) || values.length > 10000 || !values.every(x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x))) fail('Lista incorrecta')
    await tx(c => setConfig(c, 'lista', [...new Set(values)]))
    return { ok: true }
  }

  // Envía una muestra de todos los correos a una dirección, con datos de ejemplo
  async function prueba({ to, pase, tema }) {
    const dest = String(to || '').trim().toLowerCase()
    if (!EMAIL_RE.test(dest)) fail('Correo no válido')
    await versionesCarteles()
    const ids = Object.keys(PASES)
    const p1 = PASES[pase] ? pase : ids.find(id => Date.parse(PASES[id][2]) > now()) || ids[0]
    const p2 = ids.find(id => id !== p1 && showKey(id) !== showKey(p1)) || ids[1]
    const ejemplo = { id: 'prueba', pase: p1, funcion: titulo(PASES[p1]), email: dest, nombre: 'Persona de prueba', empresa: 'Empresa de prueba', invitaciones: 2, ha_trabajado_antes: 'Sí', evento_anterior: 'Presentación de producto 2025', estado: 'confirmada' }
    const versiones = await versionesCarteles()
    const tipos = ['recibida', 'nueva', 'confirmada', 'confirmadaInterno', 'cambio', 'cambioInterno', 'cancelada', 'canceladaInterno', 'seguimiento']
    const k = Date.now().toString(36)
    const res = []
    for (const t of tipos) {
      const extra = t === 'nueva' ? { quedan: 2 } : t === 'cambioInterno' ? { antes: vista({ ...ejemplo, pase: p2 }, versiones) } : {}
      const r = await correo(t, dest, ejemplo, versiones, extra, k + t, ['claro', 'oscuro'].includes(tema) ? tema : '')
      res.push([t, r.registro.estado])
    }
    return { ok: res.every(r => r[1] === 'enviado'), resultados: Object.fromEntries(res) }
  }

  // ---------- Programación ----------
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  const offsetMadrid = (fecha, hora) => {
    const d = new Date(`${fecha}T${hora}:00Z`)
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'longOffset' }).formatToParts(d).find(x => x.type === 'timeZoneName')?.value || 'GMT+01:00'
    return p === 'GMT' ? '+00:00' : p.replace('GMT', '')
  }
  const texto = (v, max) => String(v ?? '').trim().slice(0, max)
  const slugify = v => texto(v, 80).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

  async function crearEspectaculo({ nombre, sala, slug, nota, visible }) {
    const n = texto(nombre, 120)
    if (!n) fail('Escribe el título del espectáculo.')
    return tx(async c => {
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      if (Object.values(SHOWS).some(s => s.nombre.toLowerCase() === n.toLowerCase())) fail('Ya existe un espectáculo con ese título.', 409)
      const key = String(Math.max(-1, ...[...Object.keys(SHOWS), ...Object.keys(cat.shows), ...Object.keys(SHOWS_BASE)].map(Number).filter(Number.isFinite), Number(cat.ultimo ?? -1)) + 1)
      cat.ultimo = Number(key)
      cat.shows[key] = { nombre: n, sala: texto(sala, 80), slug: slugify(slug || n), nota: texto(nota, 300), visible: visible !== false }
      await setConfig(c, 'catalogo', cat)
      return { ok: true, key }
    })
  }

  async function crearFuncion({ key, fecha, hora, cupo, sala, estado, observaciones }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) || !/^\d{2}:\d{2}$/.test(String(hora))) fail('Indica fecha y hora.')
    const n = Number(cupo)
    if (!Number.isInteger(n) || n < 0 || n > 50) fail('Cupo entre 0 y 50.')
    return tx(async c => {
      if (!Object.hasOwn(SHOWS, String(key))) fail('Espectáculo no válido')
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      const id = `${key}-${fecha.replace(/-/g, '')}-${hora.replace(':', '')}`
      if (PASES[id]) fail('Ya hay una función de ese espectáculo a esa hora.', 409)
      const inicio = `${fecha}T${hora}:00${offsetMadrid(fecha, hora)}`
      if (!Number.isFinite(Date.parse(inicio))) fail('Fecha no válida')
      const [y, m, d] = fecha.split('-')
      const label = `${DIAS[new Date(`${fecha}T12:00:00Z`).getUTCDay()]} ${d}/${m}/${y} · ${hora}`
      cat.quitados = cat.quitados.filter(x => x !== id)
      if (!Object.hasOwn(PASES_BASE, id)) cat.extras[id] = [SHOWS[key].nombre, label, inicio, n]
      if (Object.hasOwn(PASES_BASE, id)) { const cupos = await getConfig(c, 'cupos', {}); cupos[id] = n; await setConfig(c, 'cupos', cupos) }
      cat.meta[id] = { sala: texto(sala, 80), observaciones: texto(observaciones, 300), oculta: estado === 'oculta' }
      await setConfig(c, 'catalogo', cat)
      return { ok: true, id }
    })
  }

  async function venta({ key, url }) {
    const u = String(url || '').trim()
    if (u && (!/^https:\/\/[^\s<>"']+$/i.test(u) || u.length > 500)) fail('Pega un enlace completo que empiece por https://')
    return tx(async c => {
      if (!Object.hasOwn(SHOWS, String(key))) fail('Espectáculo no válido')
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      cat.shows[key] = { ...(cat.shows[key] || {}), venta: u }
      await setConfig(c, 'catalogo', cat)
      return { ok: true }
    })
  }

  async function visibilidad({ key, visible }) {
    return tx(async c => {
      if (!Object.hasOwn(SHOWS, String(key))) fail('Espectáculo no válido')
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      cat.shows[key] = { ...(cat.shows[key] || {}), visible: !!visible }
      await setConfig(c, 'catalogo', cat)
      return { ok: true }
    })
  }

  async function quitarFuncion({ pase }) {
    return tx(async c => {
      if (!PASES[pase]) fail('Función no válida')
      if (await usados(c, pase) > 0) fail('Esa función tiene solicitudes activas. Cancélalas o cámbialas de función antes de quitarla.', 409)
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      if (Object.hasOwn(cat.extras, pase)) delete cat.extras[pase]
      if (Object.hasOwn(PASES_BASE, pase) && !cat.quitados.includes(pase)) cat.quitados.push(pase)
      delete cat.meta[pase]
      await setConfig(c, 'catalogo', cat)
      return { ok: true }
    })
  }

  async function eliminarEspectaculo({ key }) {
    return tx(async c => {
      key = String(key)
      if (!Object.hasOwn(SHOWS, key)) fail('Espectáculo no válido')
      const ids = Object.keys(PASES).filter(id => showKey(id) === key)
      const activas = Number((await c.query(`SELECT COUNT(*) AS n FROM pavon_solicitudes WHERE ${ACTIVOS} AND pase = ANY($1)`, [ids])).rows[0].n)
      if (activas) fail(`Tiene ${activas} ${activas === 1 ? 'solicitud activa' : 'solicitudes activas'}. Cancélalas o cámbialas de función, o usa «Ocultar en la web».`, 409)
      const cat = { ...CAT_DEF(), ...(await getConfig(c, 'catalogo', {})) }
      for (const id of Object.keys(cat.extras)) if (showKey(id) === key) delete cat.extras[id]
      for (const id of ids) { delete cat.meta[id]; if (Object.hasOwn(PASES_BASE, id) && !cat.quitados.includes(id)) cat.quitados.push(id) }
      if (SHOWS_BASE[key]) cat.shows[key] = { ...(cat.shows[key] || {}), eliminado: true }
      else delete cat.shows[key]
      await setConfig(c, 'catalogo', cat)
      return { ok: true }
    })
  }

  async function guardarTema({ invitado, interno }) {
    const ok = v => ['claro', 'oscuro'].includes(v)
    if (!ok(invitado) || !ok(interno)) fail('Tema no válido')
    await tx(c => setConfig(c, 'tema', { invitado, interno }))
    return { ok: true }
  }

  const OPS = { eliminarEspectaculo, crearEspectaculo, crearFuncion, visibilidad, venta, quitarFuncion, tema: guardarTema, data: datosPanel, estado: cambiarEstado, funcion: cambiarFuncion, notas, entradas: cambiarEntradas, reenviar, borrar, cupo, cartel, list: lista, prueba }
  async function panel(op, b) {
    autorizar(b)
    if (!OPS[op]) fail('Operación no válida', 404)
    return OPS[op](b)
  }

  return { pasesPublicos, solicitar, panel, imgUrl }
}
