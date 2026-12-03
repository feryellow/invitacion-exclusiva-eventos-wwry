// Datos fijos de cada espectáculo. La clave es el prefijo del identificador de pases.json (0-..., 1-..., etc.).
// img: banner por defecto. Si se sube un cartel desde el panel, sustituye a este.
const AMBIGU = 'Función en el Ambigú del Gran Teatro Pavón, con acceso por la calle de Dos Hermanas.'

export const SHOWS = {
  0: { img: '/img/shows/0.jpg', nota: 'Cada asistente necesita entrada, incluso si no ocupa butaca.' },
  1: { img: '/img/shows/1.jpg', nota: '' },
  2: { img: '/img/shows/2.jpg', nota: 'Recomendado a partir de 16 años.' },
  3: { img: '/img/shows/3.jpg', nota: '' },
  4: { img: '/img/shows/4.jpg', nota: '' },
  5: { img: '/img/shows/5.jpg', nota: AMBIGU },
  6: { img: '/img/shows/6.jpg', nota: '' },
  7: { img: '/img/shows/7.jpg', nota: AMBIGU },
  8: { img: '/img/shows/8.jpg', nota: '' }
}

export const showKey = paseId => String(paseId).split('-')[0]

export const CONTACTO = {
  nombre: 'Sandra Minguela',
  cargo: 'Directora · Gran Teatro Pavón',
  email: 'eventos@granteatropavon.com',
  direccion: 'Calle de Embajadores, 9 · Madrid',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Gran%20Teatro%20Pav%C3%B3n%2C%20Calle%20de%20Embajadores%209%2C%20Madrid',
  eventos: 'https://www.granteatropavon.com/eventos/',
  web: 'https://www.granteatropavon.com/'
}

// Texto de recogida que aparece en la confirmación al invitado.
export const RECOGIDA = nombre =>
  `Recoge las entradas en la taquilla del Gran Teatro Pavón el día de la función, a nombre de ${nombre}.`
