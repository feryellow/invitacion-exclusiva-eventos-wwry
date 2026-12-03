// Plantillas de correo · estética Gran Teatro Pavón
import { CONTACTO, RECOGIDA } from './shows.mjs'

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// Dos temas: «oscuro» (negro y oro, prototipo Ticketing y Hospitality) y «claro» (crema y marrón, plantilla de eventos)
const TEMAS = {
  oscuro: {
    fuentes: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Montserrat:wght@400;500;600&display=swap',
    serif: "'Playfair Display',Georgia,'Times New Roman',serif", sans: "'Montserrat',Arial,Helvetica,sans-serif", pesoTitulo: 700, esquema: 'dark',
    c: { exterior: '#090706', negro: '#0d0b09', cabecera: '#0d0b09', caja: '#14110e', sombra: '0 10px 28px rgba(0,0,0,0.55)', verdeFondo: '#2e6b3e', verdeBorde: '#3f8a52', verdeTexto: '#eef8f0', suave: '0 4px 14px rgba(0,0,0,0.4)', pie: '#0a0807', borde: '#4a3c1d', linea: '#262115', filete: '#d7ad55',
      oro: '#d7ad55', oroClaro: '#ffe3a0', marron: '#ffe3a0', crema: '#14110e', papel: '#14110e', depto: '#d7ad55',
      texto: '#d8d4cb', blanco: '#f6f2e9', gris: '#a9a69d', legal: '#8c867a', rojo: '#8f3232', rojoClaro: '#f2a6a6', rojoFondo: '#261010', badgeFondo: '#15120b',
      btnFondo: '#15120b', btnBorde: '#d7ad55', btnTexto: '#ffe3a0', pieEnlace: '#c7c1b5', pieDir: '#f6f2e9', pieLegal: '#8c867a', pieCopy: '#a9a69d', pieMarca: '#d7ad55' }
  },
  claro: {
    fuentes: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap',
    serif: "'Plus Jakarta Sans',Arial,Helvetica,sans-serif", sans: "'Plus Jakarta Sans',Arial,Helvetica,sans-serif", pesoTitulo: 800, esquema: 'light only',
    c: { exterior: '#f3eee8', negro: '#fffdf9', cabecera: '#472A1A', caja: '#f7f2ea', sombra: '0 8px 24px rgba(71,42,26,0.14)', verdeFondo: '#2f7d45', verdeBorde: '#2f7d45', verdeTexto: '#ffffff', suave: '0 3px 10px rgba(71,42,26,0.10)', pie: '#472A1A', borde: '#e5d9cc', linea: '#e5d9cc', filete: '#B08A48',
      oro: '#9a6b1f', oroClaro: '#472A1A', marron: '#472A1A', crema: '#f7f2ea', papel: '#f7f2ea', depto: '#d9b36a',
      texto: '#3a2e27', blanco: '#2b1e15', gris: '#6b5a4e', legal: '#c9b5a3', rojo: '#9e2a2b', rojoClaro: '#9e2a2b', rojoFondo: '#fbeaea', badgeFondo: '#f7f2ea',
      btnFondo: '#472A1A', btnBorde: '#472A1A', btnTexto: '#ffffff', pieEnlace: '#ffffff', pieDir: '#ffffff', pieLegal: '#c9b5a3', pieCopy: '#c9b5a3', pieMarca: '#d9b36a' }
  }
}
let T = TEMAS.oscuro, C = T.c, SERIF = T.serif, SANS = T.sans
export function setTema(nombre) { T = TEMAS[nombre] || TEMAS.oscuro; C = T.c; SERIF = T.serif; SANS = T.sans }
const DEPARTAMENTO = 'Departamento de Ticketing y Hospitality'

const TZ = 'Europe/Madrid'
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
export const fechaLarga = iso => cap(new Intl.DateTimeFormat('es-ES', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)))
export const fechaCorta = iso => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, day: '2-digit', month: '2-digit' }).format(new Date(iso))
export const hora = iso => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) + ' h'
const hoy = () => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
const entradas = n => n + (Number(n) === 1 ? ' entrada' : ' entradas')

// Ficha de la función: imagen del espectáculo, nombre y filas etiqueta / valor
function tarjeta(s, filas, { tachada = false } = {}) {
  const lista = filas.filter(Boolean)
  const rows = lista.map(([k, v], i) => {
    const linea = i < lista.length - 1 ? `border-bottom:1px solid ${C.linea};` : ''
    return `<tr>
      <td class="stack-col" width="40%" valign="top" style="padding:10px 0;${linea}font-family:${SANS};font-size:11px;line-height:18px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:${C.gris};">${esc(k)}</td>
      <td class="stack-col" width="60%" valign="top" style="padding:10px 0;${linea}font-family:${SANS};font-size:14px;line-height:20px;color:${tachada ? C.rojoClaro : C.blanco};text-align:right;${tachada ? 'text-decoration:line-through;' : ''}">${v}</td></tr>`
  }).join('')
  return `
  <table role="presentation" class="tarjeta" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.caja}" style="margin:22px 0 0;background-color:${C.caja};border:1px solid ${tachada ? C.rojo : C.borde};border-collapse:separate;border-radius:14px;overflow:hidden;box-shadow:${C.sombra};">
    <tr><td style="padding:0;font-size:0;line-height:0;border-bottom:1px solid ${C.linea};border-radius:13px 13px 0 0;overflow:hidden;">${s.venta ? `<a href="${esc(s.venta)}" target="_blank" style="display:block;text-decoration:none;">` : ''}<img src="${esc(s.imgUrl)}" width="518" alt="${esc(s.show)}" style="display:block;width:100%;max-width:518px;height:auto;border:0;border-radius:13px 13px 0 0;">${s.venta ? '</a>' : ''}</td></tr>
    <tr><td style="padding:20px 24px;border-bottom:1px solid ${C.linea};">
      <div style="font-family:${SANS};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${tachada ? C.gris : C.oro};margin-bottom:4px;">Espectáculo</div>
      <div style="font-family:${SERIF};font-size:20px;line-height:26px;font-weight:700;color:${C.blanco};${tachada ? 'text-decoration:line-through;' : ''}">${esc(s.show)}</div>
    </td></tr>
    <tr><td style="padding:12px 24px 14px;border-radius:0 0 13px 13px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table></td></tr>
  </table>`
}

function boton(texto, url) {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:30px auto 4px;"><tr><td align="center" bgcolor="${C.btnFondo}" style="border:1px solid ${C.btnBorde};background-color:${C.btnFondo};">
  <a href="${esc(url)}" style="display:inline-block;padding:13px 28px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${C.btnTexto};text-decoration:none;">${esc(texto)}</a>
  </td></tr></table>`
}

const firma = () => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;border-top:1px solid ${C.linea};"><tr><td style="padding:22px 0 0;">
    <div style="font-family:${SERIF};font-size:20px;line-height:26px;font-weight:700;color:${C.oroClaro};">${CONTACTO.nombre}</div>
    <div style="font-family:${SANS};font-size:10px;line-height:18px;letter-spacing:2px;font-weight:600;text-transform:uppercase;color:${C.oro};padding-top:2px;">${CONTACTO.cargo}</div>
    <div style="padding-top:8px;font-family:${SANS};font-size:13px;line-height:20px;"><a href="mailto:${CONTACTO.email}" style="color:${C.texto};text-decoration:underline;">${CONTACTO.email}</a></div>
  </td></tr></table>`

const p = (html, extra = '') => `<p style="margin:0 0 12px;font-family:${SANS};font-size:14px;line-height:23px;color:${C.texto};${extra}">${html}</p>`
const nota = html => `<p style="margin:20px 0 0;font-family:${SANS};font-size:11px;line-height:18px;color:${C.gris};">${html}</p>`
const aviso = (html, color = C.oro) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0;"><tr><td style="padding:14px 16px;border-left:3px solid ${color};border-radius:10px;background-color:${C.caja};box-shadow:${C.suave};font-family:${SANS};font-size:13px;line-height:21px;color:${C.texto};">${html}</td></tr></table>`

function layout({ base, preheader, etiqueta, etiquetaRoja, titulo, cuerpo, interno }) {
  const logo = `${base}/img/logo-oro-240.png`
  const enlace = c => `color:${c};text-decoration:none;`
  const badge = etiquetaRoja
    ? `<div style="display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid ${C.rojo};background-color:${C.rojoFondo};font-family:${SANS};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${C.rojoClaro};margin-bottom:12px;">${esc(etiqueta)}</div>`
    : etiqueta === 'Confirmada'
    ? `<div style="display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid ${C.verdeBorde};background-color:${C.verdeFondo};font-family:${SANS};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${C.verdeTexto};margin-bottom:12px;">${esc(etiqueta)}</div>`
    : `<div style="display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid ${C.borde};background-color:${C.badgeFondo};font-family:${SANS};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${C.oro};margin-bottom:12px;">${esc(etiqueta)}</div>`
  return `<!DOCTYPE html>
<html lang="es" dir="ltr" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="color-scheme" content="${T.esquema}"><meta name="supported-color-schemes" content="${T.esquema}">
<link href="${T.fuentes}" rel="stylesheet">
<!--[if mso]><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><style>table{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important}</style><![endif]-->
<title>Gran Teatro Pavón · ${esc(titulo)}</title>
<style>.pavon-container{width:600px;max-width:600px}@media only screen and (max-width:640px){.pavon-container{width:100%!important;max-width:100%!important}.pavon-pad{padding-left:20px!important;padding-right:20px!important}.pavon-title{font-size:23px!important;line-height:29px!important}.stack-col{display:block!important;width:100%!important;text-align:left!important}.stack-col+.stack-col{padding-top:0!important}}</style>
</head><body style="margin:0;padding:0;background-color:${C.exterior};font-family:${SANS};color:${C.blanco};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.negro};">${esc(preheader)}&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.exterior}" style="background-color:${C.exterior};"><tr><td align="center" style="padding:28px 10px;">
<table role="presentation" width="600" class="pavon-container" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.negro}" style="width:600px;max-width:600px;background-color:${C.negro};border:1px solid ${C.borde};">
  <tr><td style="height:4px;background-color:${etiquetaRoja ? C.rojo : C.filete};font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td align="center" class="pavon-pad" bgcolor="${C.cabecera}" style="padding:36px 40px 24px;background-color:${C.cabecera};border-bottom:1px solid ${C.linea};">
    <a href="${CONTACTO.web}" target="_blank" style="text-decoration:none;"><img src="${logo}" width="156" alt="GRAN TEATRO PAVÓN" style="display:block;border:0;width:156px;max-width:100%;height:auto;margin:0 auto 16px;font-family:${SERIF};font-size:18px;font-weight:700;letter-spacing:3px;color:${C.oro};"></a>
    <div style="font-family:${SANS};font-size:10px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${C.depto};">${DEPARTAMENTO}</div>
  </td></tr>
  <tr><td class="pavon-pad" style="padding:30px 40px 36px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${C.gris};margin-bottom:12px;">Madrid, ${hoy()}</div>
    ${badge}
    <h1 class="pavon-title" style="margin:0 0 16px;font-family:${SERIF};font-size:26px;line-height:33px;font-weight:${T.pesoTitulo};color:${etiquetaRoja ? C.rojo : C.oroClaro};">${esc(titulo)}</h1>
    ${cuerpo}
  </td></tr>
  <tr><td align="center" class="pavon-pad" bgcolor="${C.pie}" style="padding:30px 36px 32px;background-color:${C.pie};border-top:1px solid ${C.linea};">
    <a href="${CONTACTO.web}" target="_blank" style="text-decoration:none;"><img src="${logo}" width="110" alt="GRAN TEATRO PAVÓN" style="display:block;border:0;width:110px;max-width:100%;height:auto;margin:0 auto 14px;font-family:${SERIF};font-size:14px;font-weight:700;letter-spacing:2px;color:${C.oro};"></a>
    ${interno ? `<div style="font-family:${SANS};font-size:10px;line-height:18px;letter-spacing:1px;text-transform:uppercase;color:${C.pieMarca};margin-bottom:12px;">Aviso automático · Campaña de eventos corporativos 2026-2027</div>` : ''}
    <div style="font-family:${SANS};font-size:11px;line-height:20px;color:${C.pieEnlace};margin-bottom:12px;">
      <a href="https://www.granteatropavon.com/historia/" target="_blank" style="${enlace(C.pieEnlace)}">Historia</a>&nbsp;&middot;&nbsp;<a href="https://www.granteatropavon.com/informacion-general/" target="_blank" style="${enlace(C.pieEnlace)}">Información general</a>&nbsp;&middot;&nbsp;<a href="${CONTACTO.eventos}" target="_blank" style="${enlace(C.pieEnlace)}">Eventos</a>&nbsp;&middot;&nbsp;<a href="https://www.granteatropavon.com/contacto/" target="_blank" style="${enlace(C.pieEnlace)}">Contacto</a>&nbsp;&middot;&nbsp;<a href="https://www.granteatropavon.com/area-de-prensa/" target="_blank" style="${enlace(C.pieEnlace)}">Área de prensa</a>
    </div>
    <div style="font-family:${SANS};font-size:12px;font-weight:600;letter-spacing:.5px;color:${C.pieDir};margin-bottom:10px;"><a href="${CONTACTO.mapa}" target="_blank" style="${enlace(C.pieDir)}">${CONTACTO.direccion}</a></div>
    <div style="font-family:${SANS};font-size:10px;line-height:18px;color:${C.pieLegal};margin-bottom:10px;">
      <a href="https://www.granteatropavon.com/aviso-legal/" target="_blank" style="${enlace(C.pieLegal)}">Aviso legal</a>&nbsp;&middot;&nbsp;<a href="https://www.granteatropavon.com/politica-de-privacidad/" target="_blank" style="${enlace(C.pieLegal)}">Política de privacidad</a>&nbsp;&middot;&nbsp;<a href="https://www.granteatropavon.com/politica-de-cookies/" target="_blank" style="${enlace(C.pieLegal)}">Política de cookies</a>
    </div>
    <div style="font-family:${SANS};font-size:10px;line-height:18px;color:${C.pieCopy};">© Gran Teatro Pavón 2026 · Todos los derechos reservados<br><a href="${CONTACTO.web}" target="_blank" style="color:${C.pieMarca};text-decoration:none;font-weight:600;letter-spacing:.5px;">granteatropavon.com</a></div>
  </td></tr>
</table>
</td></tr></table></body></html>`
}

// ---- Datos comunes de una solicitud ----
// s = { show, imgUrl, inicio, nombre, empresa, email, invitaciones, ha_trabajado_antes, evento_anterior, nota }
const filasBasicas = s => [
  ['Fecha', esc(fechaLarga(s.inicio))],
  ['Hora', esc(hora(s.inicio))],
  ['Invitaciones', esc(entradas(s.invitaciones))]
]

export const plantillas = {
  // 1. Al invitado, al registrar la solicitud
  recibida: (s, base) => ({
    subject: 'Hemos recibido tu solicitud · Gran Teatro Pavón',
    html: layout({
      base, etiqueta: 'Invitación', titulo: 'Gracias por aceptar nuestra invitación',
      preheader: `${s.show}, ${fechaLarga(s.inicio)} a las ${hora(s.inicio)}. Eventos te confirmará las entradas.`,
      cuerpo: p(`Hola, ${esc(s.nombre)}:`) +
        p('Hemos recibido tu solicitud para venir a conocer el Gran Teatro Pavón. Estos son los datos:') +
        tarjeta(s, filasBasicas(s)) +
        aviso('El equipo de Eventos se pondrá en contacto contigo para confirmar la solicitud e indicarte cómo recoger las entradas.') +
        p('Esperamos que disfrutes de la función y que, durante la visita, descubras lo que el Gran Teatro Pavón puede ofrecer a tu próximo evento.', 'margin-top:20px;') +
        firma() + boton('Descubre nuestros espacios', CONTACTO.eventos) +
        nota('Este correo acredita que hemos recibido tu solicitud. No sustituye a las entradas.')
    }),
    text: `Hola, ${s.nombre}:\n\nHemos recibido tu solicitud para venir a conocer el Gran Teatro Pavón.\n\n${s.show}\n${fechaLarga(s.inicio)} · ${hora(s.inicio)}\n${entradas(s.invitaciones)}\n\nEl equipo de Eventos se pondrá en contacto contigo para confirmar la solicitud e indicarte cómo recoger las entradas.\n\n${CONTACTO.nombre}\n${CONTACTO.cargo}\n${CONTACTO.email}\n\nEste correo acredita que hemos recibido tu solicitud. No sustituye a las entradas.`
  }),

  // 2. Aviso interno: nueva solicitud (taquilla, gerencia, comunicación)
  nueva: (s, base) => ({
    subject: `Nueva solicitud · ${s.show} · ${fechaCorta(s.inicio)} ${hora(s.inicio)} · ${entradas(s.invitaciones)} · ${s.empresa}`,
    html: layout({
      base, interno: true, etiqueta: 'Nueva solicitud', titulo: `${s.empresa} · ${entradas(s.invitaciones)}`,
      preheader: `${s.nombre} pide ${entradas(s.invitaciones)} para ${s.show}, ${fechaCorta(s.inicio)} a las ${hora(s.inicio)}.`,
      cuerpo: p('Se ha registrado una nueva solicitud de invitaciones con estos datos:') + tarjeta(s, [...filasBasicas(s),
        ['A nombre de', `<b>${esc(s.nombre)}</b>`],
        ['Empresa', esc(s.empresa)],
        ['Correo', `<a href="mailto:${esc(s.email)}" style="color:${C.marron};">${esc(s.email)}</a>`],
        ['Ya trabajó con el teatro', esc(s.ha_trabajado_antes) + (s.evento_anterior ? ` · ${esc(s.evento_anterior)}` : '')],
        s.quedan != null && ['Quedan en la función', esc(entradas(s.quedan))]
      ]) +
        aviso('<b>Estado: pendiente de confirmar.</b> Confirma o cancela la solicitud desde el panel; al confirmarla, el invitado recibe el correo con las instrucciones de recogida y taquilla recibe el aviso para preparar las entradas.') +
        boton('Gestionar en el panel', `${base}/panel.html`)
    }),
    text: `Nueva solicitud\n${s.show} · ${fechaLarga(s.inicio)} · ${hora(s.inicio)}\n${entradas(s.invitaciones)} a nombre de ${s.nombre}\nEmpresa: ${s.empresa}\nCorreo: ${s.email}\nYa trabajó con el teatro: ${s.ha_trabajado_antes} ${s.evento_anterior || ''}\nEstado: pendiente de confirmar\n${base}/panel.html`
  }),

  // 3. Aviso interno: confirmada → preparar entradas
  confirmadaInterno: (s, base) => ({
    subject: `Preparar invitaciones · ${s.show} · ${fechaCorta(s.inicio)} ${hora(s.inicio)} · ${s.nombre}`,
    html: layout({
      base, interno: true, etiqueta: 'Confirmada', titulo: `Preparar ${entradas(s.invitaciones)}`,
      preheader: `Solicitud confirmada: ${entradas(s.invitaciones)} a nombre de ${s.nombre}.`,
      cuerpo: p('La solicitud se ha confirmado desde el panel y el invitado ya tiene el correo con las instrucciones. Taquilla: preparad las entradas a este nombre.') +
        tarjeta(s, [...filasBasicas(s), ['Recoge en taquilla', `<b>${esc(s.nombre)}</b>`], ['Empresa', esc(s.empresa)]]) +
        boton('Gestionar en el panel', `${base}/panel.html`)
    }),
    text: `Confirmada · preparar ${entradas(s.invitaciones)}\n${s.show} · ${fechaLarga(s.inicio)} · ${hora(s.inicio)}\nRecoge: ${s.nombre} (${s.empresa})`
  }),

  // 4. Aviso interno: cancelada
  canceladaInterno: (s, base) => ({
    subject: `Invitaciones canceladas · ${s.show} · ${fechaCorta(s.inicio)} ${hora(s.inicio)} · ${s.nombre}`,
    html: layout({
      base, interno: true, etiquetaRoja: true, etiqueta: 'Cancelada', titulo: 'Invitaciones canceladas',
      preheader: `No hace falta preparar las entradas de ${s.nombre}.`,
      cuerpo: p(`La solicitud queda cancelada: no hace falta preparar estas entradas. Las ${entradas(s.invitaciones)} vuelven a estar disponibles en la función.`) +
        tarjeta(s, [...filasBasicas(s), ['Recogía', esc(s.nombre)], ['Empresa', esc(s.empresa)]], { tachada: true }) +
        boton('Gestionar en el panel', `${base}/panel.html`)
    }),
    text: `Invitaciones canceladas\n${s.show} · ${fechaLarga(s.inicio)} · ${hora(s.inicio)}\n${entradas(s.invitaciones)} · ${s.nombre}\nNo hace falta preparar estas entradas.`
  }),

  // 5. Aviso interno: cambio de función
  cambioInterno: (s, base) => ({
    subject: `Cambio de función · ${s.nombre} · ahora ${s.show} ${fechaCorta(s.inicio)} ${hora(s.inicio)}`,
    html: layout({
      base, interno: true, etiqueta: 'Cambio de función', titulo: `Cambio de función · ${s.nombre}`,
      preheader: `Antes: ${s.antes.show} ${fechaCorta(s.antes.inicio)}. Ahora: ${s.show} ${fechaCorta(s.inicio)}.`,
      cuerpo: p('<b>Antes</b>') + tarjeta(s.antes, filasBasicas({ ...s.antes, invitaciones: s.invitaciones }), { tachada: true }) +
        p('<b>Ahora</b>', 'margin-top:26px;') + tarjeta(s, [...filasBasicas(s), ['A nombre de', `<b>${esc(s.nombre)}</b>`], ['Empresa', esc(s.empresa)], ['Estado', esc(s.estadoTexto)]]) +
        boton('Gestionar en el panel', `${base}/panel.html`)
    }),
    text: `Cambio de función · ${s.nombre}\nAntes: ${s.antes.show} ${fechaLarga(s.antes.inicio)} ${hora(s.antes.inicio)}\nAhora: ${s.show} ${fechaLarga(s.inicio)} ${hora(s.inicio)}`
  }),

  // 6. Al invitado: invitaciones confirmadas
  confirmada: (s, base) => ({
    subject: `Tus invitaciones para ${s.show} · Gran Teatro Pavón`,
    html: layout({
      base, etiqueta: 'Confirmada', titulo: 'Nos vemos en el Gran Teatro Pavón',
      preheader: `${s.show}, ${fechaLarga(s.inicio)} a las ${hora(s.inicio)}. Recogida en taquilla a tu nombre.`,
      cuerpo: p(`Hola, ${esc(s.nombre)}:`) +
        p(`Te confirmamos tus invitaciones para <b>${esc(s.show)}</b>.`) +
        tarjeta(s, [...filasBasicas(s), ['Recogida', 'Taquilla, a tu nombre']]) +
        aviso(esc(RECOGIDA(s.nombre)) + (s.nota ? '<br><br>' + esc(s.nota) : '')) +
        p('Nos encantará recibirte y que conozcas el teatro en persona.', 'margin-top:20px;') +
        firma() + boton('Cómo llegar', CONTACTO.mapa)
    }),
    text: `Hola, ${s.nombre}:\n\nTe confirmamos tus invitaciones para ${s.show}.\n${fechaLarga(s.inicio)} · ${hora(s.inicio)}\n${entradas(s.invitaciones)}\n\n${RECOGIDA(s.nombre)}\n${s.nota || ''}\n\n${CONTACTO.nombre}\n${CONTACTO.cargo}\n${CONTACTO.email}\n${CONTACTO.direccion}`
  }),

  // 7. Al invitado: cambio de función
  cambio: (s, base) => ({
    subject: `Nueva fecha para tus invitaciones · Gran Teatro Pavón`,
    html: layout({
      base, etiqueta: 'Cambio de función', titulo: 'Hemos cambiado tu función',
      preheader: `Ahora: ${s.show}, ${fechaLarga(s.inicio)} a las ${hora(s.inicio)}.`,
      cuerpo: p(`Hola, ${esc(s.nombre)}:`) + p('Hemos actualizado tu solicitud. Estos son los nuevos datos:') +
        tarjeta(s, filasBasicas(s)) +
        aviso(s.estado === 'confirmada' || s.estado === 'entregada' ? esc(RECOGIDA(s.nombre)) : 'Te escribiremos para confirmar la solicitud.') +
        firma()
    }),
    text: `Hola, ${s.nombre}:\n\nHemos actualizado tu solicitud.\n${s.show}\n${fechaLarga(s.inicio)} · ${hora(s.inicio)}\n${entradas(s.invitaciones)}\n\n${CONTACTO.nombre}\n${CONTACTO.email}`
  }),

  // 8. Al invitado: cancelada
  cancelada: (s, base) => ({
    subject: 'Tu solicitud de invitaciones · Gran Teatro Pavón',
    html: layout({
      base, etiqueta: 'Solicitud cancelada', titulo: 'Tu solicitud ha quedado cancelada',
      preheader: `${s.show}, ${fechaLarga(s.inicio)}.`,
      cuerpo: p(`Hola, ${esc(s.nombre)}:`) +
        p(`Hemos cancelado tu solicitud para <b>${esc(s.show)}</b> del ${esc(fechaLarga(s.inicio).toLowerCase())}.`) +
        p(`Si quieres elegir otra función o crees que se trata de un error, escríbenos a <a href="mailto:${CONTACTO.email}" style="color:${C.marron};">${CONTACTO.email}</a>.`) +
        firma()
    }),
    text: `Hola, ${s.nombre}:\n\nHemos cancelado tu solicitud para ${s.show} del ${fechaLarga(s.inicio).toLowerCase()}.\nSi quieres elegir otra función o crees que se trata de un error, escríbenos a ${CONTACTO.email}.\n\n${CONTACTO.nombre}`
  }),

  // 9. Al asistente: seguimiento comercial después de la visita
  seguimiento: (s, base) => ({
    subject: 'Gracias por venir al Gran Teatro Pavón',
    html: layout({
      base, etiqueta: 'Eventos', titulo: 'Gracias por tu visita',
      preheader: 'El Gran Teatro Pavón también acoge presentaciones, congresos y eventos privados.',
      cuerpo: p(`Hola, ${esc(s.nombre)}:`) +
        p(`Espero que disfrutaras de <b>${esc(s.show)}</b> y de tu visita al Gran Teatro Pavón.`) +
        `<img src="${base}/img/teatro.jpg" width="536" alt="Patio de butacas del Gran Teatro Pavón" style="display:block;width:100%;max-width:536px;height:auto;margin:18px 0 22px;border:1px solid ${C.oro};">` +
        p('Además de la programación teatral, contamos con cuatro espacios para presentaciones, congresos, encuentros profesionales y eventos privados.') +
        p('Si preparas algún proyecto para tu empresa o para alguno de tus clientes, estaré encantada de enseñarte las instalaciones en persona y estudiar las posibilidades contigo.') +
        boton('Ver espacios para eventos', CONTACTO.eventos) + firma() +
        nota(`Si no quieres recibir más correos del Gran Teatro Pavón, responde a este mensaje con la palabra BAJA.`)
    }),
    text: `Hola, ${s.nombre}:\n\nEspero que disfrutaras de ${s.show} y de tu visita al Gran Teatro Pavón.\n\nAdemás de la programación teatral, contamos con cuatro espacios para presentaciones, congresos, encuentros profesionales y eventos privados.\n\nSi preparas algún proyecto para tu empresa o para alguno de tus clientes, estaré encantada de enseñarte las instalaciones en persona y estudiar las posibilidades contigo.\n\n${CONTACTO.eventos}\n\n${CONTACTO.nombre}\n${CONTACTO.cargo}\n${CONTACTO.email}\n\nSi no quieres recibir más correos, responde con BAJA.`
  })
}

export const ESTADOS = { pendiente: 'Pendiente de confirmar', confirmada: 'Confirmada', entregada: 'Entradas entregadas', asistio: 'Asistió', no_asistio: 'No asistió', cancelada: 'Cancelada' }

// Invitación de campaña (envío masivo desde Resend o Brevo). No la usa la función: se genera como archivo.
export function invitacionCampana(base, landing) {
  const mini = k => `<td width="50%" style="width:50%;padding:4px;"><img src="${base}/img/shows/${k}.jpg" width="262" alt="" style="display:block;width:100%;max-width:262px;height:auto;border:1px solid ${C.oro};"></td>`
  return layout({
    base, etiqueta: 'Invitación exclusiva', titulo: 'No todos los eventos pueden celebrarse en un monumento',
    preheader: 'El Gran Teatro Pavón cumple 101 años. Elige una función y ven a conocerlo desde la butaca.',
    cuerpo: `<img src="${base}/img/teatro.jpg" width="536" alt="Patio de butacas del Gran Teatro Pavón" style="display:block;width:100%;max-width:536px;height:auto;margin:0 0 22px;border:1px solid ${C.oro};">` +
      p('El Gran Teatro Pavón cumple 101 años y estrena reforma. Este año, la Comunidad de Madrid lo ha declarado Bien de Interés Patrimonial en la categoría de Monumento.') +
      p('Para celebrarlo, queremos invitarte a vivir el teatro como lo viven nuestros espectadores. Elige una función, toma asiento y descubre el edificio desde la butaca.') +
      p('Hay funciones de nueve espectáculos entre el 3 de diciembre y el 31 de enero, con un máximo de dos invitaciones por persona.') +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 6px;"><tr>${mini(0)}${mini(2)}</tr><tr>${mini(1)}${mini(3)}</tr></table>` +
      `<p style="margin:20px 0 0;font-family:${SERIF};font-style:italic;font-size:18px;line-height:27px;color:${C.oro};text-align:center;">Quizá, al levantarse el telón, empieces a imaginar aquí tu próximo evento.</p>` +
      boton('Elige tu función', landing) + firma() +
      nota('Invitación personal e intransferible, sujeta a disponibilidad. Si no quieres recibir más correos del Gran Teatro Pavón, responde a este mensaje con la palabra BAJA.')
  })
}
