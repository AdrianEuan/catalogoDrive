// Modo demo: imágenes de ejemplo y datos guardados en este navegador (sin Google)
import { downscale, load, nowStamp, save } from './util.js';

const KEY = 'catalogo.demo.v2';

function rnd(seed) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function art(i, kind, hue) {
  const r = rnd(i + 7);
  const h2 = (hue + 40) % 360;
  let shapes = '';
  if (kind === 'Paisaje') {
    shapes = `<circle cx="${420 + r() * 100}" cy="${90 + r() * 40}" r="38" fill="hsl(${(hue + 180) % 360} 45% 86%)"/>
      <path d="M0 330 L${120 + r() * 60} ${180 + r() * 40} L260 300 L${380 + r() * 60} ${150 + r() * 50} L600 320 V450 H0Z" fill="hsl(${hue} 35% 30%)"/>
      <path d="M0 380 Q150 330 300 370 T600 360 V450 H0Z" fill="hsl(${hue} 40% 20%)"/>`;
  } else if (kind === 'Retrato') {
    shapes = `<circle cx="300" cy="180" r="${70 + r() * 15}" fill="hsl(${h2} 35% 75%)"/>
      <path d="M140 450 Q150 290 300 280 Q450 290 460 450Z" fill="hsl(${hue} 40% 28%)"/>`;
  } else if (kind === 'Arquitectura') {
    for (let k = 0; k < 7; k++) {
      const w = 50 + r() * 40, x = k * 85 + r() * 10, hh = 120 + r() * 220;
      shapes += `<rect x="${x}" y="${450 - hh}" width="${w}" height="${hh}" fill="hsl(${hue} 25% ${20 + k * 5}%)"/>`;
    }
  } else if (kind === 'Naturaleza muerta') {
    shapes = `<rect x="0" y="330" width="600" height="120" fill="hsl(${hue} 30% 25%)"/>
      <path d="M250 330 Q230 230 270 200 L330 200 Q370 230 350 330Z" fill="hsl(${h2} 45% 55%)"/>
      <circle cx="${180 + r() * 20}" cy="310" r="26" fill="hsl(${(hue + 120) % 360} 40% 48%)"/>
      <circle cx="${410 + r() * 20}" cy="312" r="22" fill="hsl(${(hue + 160) % 360} 40% 52%)"/>`;
  } else {
    for (let k = 0; k < 9; k++) {
      shapes += `<circle cx="${r() * 600}" cy="${r() * 450}" r="${20 + r() * 90}" fill="hsl(${(hue + k * 37) % 360} 32% 56%)" opacity="0.8"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" width="600" height="450">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 30% 74%)"/><stop offset="1" stop-color="hsl(${h2} 24% 44%)"/></linearGradient></defs>
    <rect width="600" height="450" fill="url(#g)"/>${shapes}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const SEED = [
  ['Paisaje', 'Amanecer en la sierra', 'Óleo sobre tela que muestra la sierra al amanecer, con niebla sobre el valle.', 'óleo, montaña, amanecer', 1978, 18500, 'Elena Ríos'],
  ['Retrato', 'Retrato de la abuela', 'Retrato familiar en tonos cálidos, fondo liso.', 'retrato, familia, acuarela', 1952, 9200, 'Anónimo'],
  ['Arquitectura', 'Centro histórico', 'Vista de edificios del centro histórico al atardecer.', 'ciudad, edificios, fotografía', 1990, 4300, 'M. Salazar'],
  ['Naturaleza muerta', 'Jarrón con frutas', 'Composición clásica de jarrón y frutas sobre mesa de madera.', 'óleo, frutas, clásico', 1965, 12000, 'Elena Ríos'],
  ['Abstracto', 'Círculos en movimiento', 'Serie abstracta de formas circulares superpuestas.', 'abstracto, color, acrílico', 2004, 7600, 'Luis Ortega'],
  ['Paisaje', 'Lago al mediodía', 'Paisaje lacustre con montañas al fondo.', 'lago, montaña, acuarela', 1983, 8900, 'Elena Ríos'],
  ['Arquitectura', 'Torres', 'Grupo de torres modernas en blanco y negro.', 'ciudad, moderno, fotografía', 2011, 3100, 'M. Salazar'],
  ['Retrato', 'Joven con sombrero', 'Retrato de medio cuerpo, luz lateral.', 'retrato, óleo', 1947, 15400, 'Anónimo'],
  ['Abstracto', 'Composición núm. 3', 'Tercera pieza de la serie de composiciones de color.', 'abstracto, serie, acrílico', 2006, 6800, 'Luis Ortega'],
  ['Naturaleza muerta', 'Bodegón azul', 'Bodegón en tonos fríos.', 'bodegón, clásico', 1971, 10500, 'Anónimo'],
  ['Paisaje', 'Valle en otoño', 'Colores ocres y rojizos del otoño en el valle.', 'otoño, montaña, óleo', 1999, 13200, 'Elena Ríos'],
  ['Arquitectura', 'Plaza mayor', 'Fotografía de la plaza mayor en día de mercado.', 'plaza, ciudad, fotografía', 1975, 5200, 'M. Salazar'],
  ['Abstracto', 'Ritmos', 'Formas dinámicas en colores primarios.', 'abstracto, color', 2015, 8100, 'Luis Ortega'],
  ['Retrato', 'Autorretrato', 'Autorretrato del artista en su estudio.', 'retrato, estudio', 1988, 11000, 'Luis Ortega'],
  ['Paisaje', 'Costa norte', '', '', '', '', ''],
  ['Naturaleza muerta', 'Mesa del taller', '', '', '', '', ''],
  ['Arquitectura', '', '', '', '', '', ''],
  ['Abstracto', '', '', '', '', '', ''],
  ['Paisaje', '', '', '', '', '', ''],
  ['Retrato', '', '', '', '', '', ''],
];

function seed() {
  const images = [];
  const records = {};
  SEED.forEach(([kind, leyenda, descripcion, etiquetas, anio, precio], i) => {
    const id = `demo-${String(i + 1).padStart(3, '0')}`;
    const name = `IMG_${String(1001 + i)}.jpg`;
    images.push({ id, name, kind, hue: [18, 34, 48, 88, 150, 196, 210, 352][i % 8] + (i % 3) * 6, createdTime: new Date(2024, 0, 1 + i * 9).toISOString() });
    // Las primeras 14 tienen información completa; las demás solo algo o nada
    if (i < 14) {
      records[id] = {
        id_imagen: id, archivo: name, enlace: '', actualizado: nowStamp(),
        leyenda, descripcion, categoria: kind, etiquetas, anio, precio,
        acunacion: 1000 * (3 + ((i * 7) % 11)),
        tecnica: /acuarela/.test(etiquetas) ? 'Acuarela' : /acrílico/.test(etiquetas) ? 'Acrílico' : /fotografía/.test(etiquetas) ? 'Fotografía' : 'Óleo',
        enmarcado: i % 3 ? 'Sí' : 'No',
      };
    } else if (leyenda) {
      records[id] = { id_imagen: id, archivo: name, enlace: '', actualizado: nowStamp(), leyenda, categoria: kind };
    }
  });
  const fields = [
    { key: 'tecnica', label: 'Técnica', type: 'select', options: ['Óleo', 'Acuarela', 'Acrílico', 'Fotografía', 'Grabado'] },
    { key: 'enmarcado', label: 'Enmarcado', type: 'checkbox', options: [] },
  ];
  return { images, records, fields, uploads: {} };
}

export class DemoBackend {
  constructor() {
    this.data = load(KEY, null) || seed();
  }
  get kind() {
    return 'demo';
  }
  get label() {
    return 'Modo demo';
  }
  get folderUrl() {
    return null;
  }
  get sheetUrl() {
    return null;
  }
  persist() {
    if (!save(KEY, this.data)) throw new Error('No hay espacio en el almacenamiento del navegador para el modo demo.');
  }
  reset() {
    save(KEY, null);
    this.data = seed();
  }

  async listImages() {
    return this.data.images.map((im) => ({ ...im, link: null }));
  }
  async loadCatalog() {
    const records = new Map(Object.entries(this.data.records).map(([k, v]) => [k, { ...v }]));
    return { fields: this.data.fields.map((f) => ({ ...f })), records };
  }
  src(img) {
    return this.data.uploads[img.id] || art(Number(img.id.replace(/\D/g, '')) || 1, img.kind, img.hue);
  }
  async thumb(img) {
    return this.src(img);
  }
  async blob(img) {
    return this.src(img);
  }
  link() {
    return null;
  }
  async upload(file) {
    const dataUrl = await downscale(file);
    const id = `up-${Date.now().toString(36)}`;
    const img = { id, name: file.name || `foto_${Date.now()}.jpg`, kind: 'upload', hue: 0, createdTime: new Date().toISOString() };
    this.data.uploads[id] = dataUrl;
    this.data.images.push(img);
    this.persist();
    return { ...img, link: null };
  }
  async remove(img) {
    this.data.images = this.data.images.filter((x) => x.id !== img.id);
    delete this.data.uploads[img.id];
    delete this.data.records[img.id];
    this.persist();
  }
  async saveRecord(rec, fieldKeys, prevId) {
    const clean = { ...rec };
    delete clean._row;
    if (prevId && prevId !== rec.id_imagen) delete this.data.records[prevId];
    this.data.records[rec.id_imagen] = clean;
    this.persist();
    return { ...clean };
  }
  async saveFields(custom) {
    this.data.fields = custom.map((f) => ({ ...f }));
    this.persist();
  }
}
