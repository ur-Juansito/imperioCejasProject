export const SERVICE_VISUALS = [
  {
    match: /remoci[oó]n|l[aá]ser/i,
    label: 'REMOCIÓN LÁSER',
    quote: 'Renueva tu piel con precisión, seguridad y cuidado profesional.',
    image: '/images/cejas.jpeg',
    fallback: 'cejas'
  },
  {
    match: /ojos|l[ií]nea/i,
    label: 'LÍNEA DE OJOS',
    quote: 'Realza tu expresión con detalles delicados y elegantes.',
    image: '/images/ojos.jpeg',
    fallback: 'ojos'
  },
  {
    match: /labio/i,
    label: 'LABIOS',
    quote: 'Un toque de color para resaltar tu belleza natural.',
    image: '/images/labios.jpeg',
    fallback: 'labios'
  },
  {
    match: /capilar/i,
    label: 'MICRO-CAPILAR',
    quote: 'Densidad y armonía natural con micropigmentación capilar.',
    image: '/images/microcapilar.jpeg',
    fallback: 'microcapilar'
  },
  {
    match: /ceja/i,
    label: 'CEJAS',
    quote: 'La armonía de tu rostro comienza con una mirada definida.',
    image: '/images/cejas.jpeg',
    fallback: 'cejas'
  }
];

export const DEFAULT_GALLERY_WORKS = [
  { id: 'local-ojos-1', url_imagen: '/images/ojos.jpeg', descripcion: 'Línea de ojos' },
  { id: 'local-ojos-2', url_imagen: '/images/ojos-uno.jpeg', descripcion: 'Línea de ojos' },
  { id: 'local-labios-1', url_imagen: '/images/labios.jpeg', descripcion: 'Micropigmentación de labios' },
  { id: 'local-labios-2', url_imagen: '/images/labios2.jpeg', descripcion: 'Micropigmentación de labios' },
  { id: 'local-microcapilar-1', url_imagen: '/images/microcapilar.jpeg', descripcion: 'Micro-capilar' },
  { id: 'local-microcapilar-2', url_imagen: '/images/microcapilar2.jpeg', descripcion: 'Micro-capilar' },
  { id: 'local-cejas-laser', url_imagen: '/images/cejas.jpeg', descripcion: 'Remoción láser' }
];

export const getServiceVisual = (service, index = 0) =>
  SERVICE_VISUALS.find(item => item.match.test(service?.nombre || '')) ||
  SERVICE_VISUALS[index % SERVICE_VISUALS.length];
