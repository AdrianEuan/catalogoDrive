import { $, $$, busyOverlay, COMPRESS, compressImage, csvCell, debounce, download, esc, fmtBytes, fmtMoney, load, norm, nowStamp, num, parseTags, save, slug, toast } from './util.js';
import { BASE_FIELDS, FIELD_TYPES, RESERVED_KEYS, SYSTEM_COLS } from './fields.js';
import { DemoBackend } from './demo.js';
import { DriveBackend, GoogleAuth, SHEET_NAME } from './drive.js';
import { cameraSupported, openCamera } from './camera.js';

// ---------- Iconos ----------
const I = (d, cls = '') =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  sync: I('<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>'),
  fields: I('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  x: I('<path d="M18 6 6 18M6 6l12 12"/>'),
  left: I('<path d="m15 18-6-6 6-6"/>'),
  right: I('<path d="m9 18 6-6-6-6"/>'),
  ext: I('<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: I('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  auto: I('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
  pencil: I('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>'),
  expand: I('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
  trash: I('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  filter: I('<path d="M3 5h18l-7 8v6l-4-2v-4z"/>'),
  folder: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  vgrid: I('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),
  vlist: I('<rect x="3" y="4" width="5" height="5"/><rect x="3" y="15" width="5" height="5"/><path d="M11 6h10M11 9h6M11 17h10M11 20h6"/>'),
  vphotos: I('<rect x="2" y="2" width="6" height="6"/><rect x="9" y="2" width="6" height="6"/><rect x="16" y="2" width="6" height="6"/><rect x="2" y="9" width="6" height="6"/><rect x="9" y="9" width="6" height="6"/><rect x="16" y="9" width="6" height="6"/><rect x="2" y="16" width="6" height="6"/><rect x="9" y="16" width="6" height="6"/><rect x="16" y="16" width="6" height="6"/>'),
  image: I('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>'),
  download: I('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
  camera: I('<path d="M3 8a2 2 0 0 1 2-2h2.5l1.5-2h6l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>'),
  photos: I('<rect x="7" y="7" width="14" height="14" rx="1.5"/><path d="M17 3H5a2 2 0 0 0-2 2v12"/>'),
  star: I('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  flip: I('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'),
  torch: I('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  share: I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  copy: I('<rect x="9" y="9" width="12" height="12" rx="1.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  logo: I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
};

// ---------- Estado ----------
const app = document.getElementById('app');
// Aviso fijo: esta es la versión de pruebas
document.body.insertAdjacentHTML('beforeend', '<div class="test-ribbon" title="Versión de pruebas: los datos y fotos son los reales de tu Drive">PRUEBAS</div>');
const SETTINGS_KEY = 'catalogo.settings';
const UI_KEY = 'catalogo.ui';
let settings = load(SETTINGS_KEY, {});
const persistSettings = () => save(SETTINGS_KEY, settings);

const S = {
  auth: null,
  backend: null,
  files: new Map(), // todas las imágenes de la carpeta (portadas y fotos adicionales), por id
  images: [], // una por ficha: la portada
  records: new Map(),
  custom: [],
  q: '',
  f: emptyFilters(),
  sort: load(UI_KEY, {}).sort || 'nombre',
  view: load(UI_KEY, {}).view || 'grid', // grid | list | photos
  size: load(UI_KEY, {}).size || 'm', // s | m | l
  compress: load(UI_KEY, {}).compress || 'alta', // alta | ligera | original
  list: [],
  editor: null, // { list, i, dirty }
};

function emptyFilters() {
  return { status: 'all', categoria: '', tags: [], yearMin: '', yearMax: '', priceMin: '', priceMax: '', extra: {} };
}

const BASE_KEYS = new Set(BASE_FIELDS.map((f) => f.key));
const allFields = () => [...BASE_FIELDS, ...S.custom.filter((f) => !BASE_KEYS.has(f.key))];
const recOf = (img) => S.records.get(img.id) || {};
const hasInfo = (r) => allFields().some((f) => String(r[f.key] ?? '').trim() !== '');

// ---------- Varias fotos por ficha ----------
// La ficha se guarda con el id de su portada; las demás fotos van en la columna fotos_extra.
const extraIds = (r) => String(r?.fotos_extra ?? '').split(/[\s,;]+/).filter(Boolean);
// Fotos de la ficha, empezando por la portada (solo las que siguen en la carpeta)
const photosOf = (img) => [
  img,
  ...extraIds(recOf(img)).map((id) => S.files.get(id)).filter((f) => f && f.id !== img.id),
];
// Las fotos adicionales no aparecen como fichas propias en el catálogo
function partition() {
  const extra = new Set();
  for (const [id, r] of S.records) {
    if (S.files.has(id)) extraIds(r).forEach((x) => x !== id && extra.add(x));
  }
  S.images = [...S.files.values()].filter((f) => !extra.has(f.id));
}
// El Client ID publicado (variable de GitHub) tiene prioridad; si no hay, el que se pegó a mano
const fixedClientId = () => (window.CATALOGO_CONFIG?.clientId || '').trim();
const configClientId = () => fixedClientId() || settings.clientId || '';

// ---------- Inicio ----------
function registerSW() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Pide al navegador que no borre la copia guardada de la app cuando falte espacio
  navigator.storage?.persist?.().catch(() => {});
}

async function start() {
  registerSW();
  if (settings.mode === 'demo') return openDemo();
  const clientId = configClientId();
  if (settings.mode === 'drive' && clientId && settings.folderId) {
    S.auth = new GoogleAuth(clientId);
    if (S.auth.valid()) return openDrive();
    return renderConnect();
  }
  renderWelcome();
}

function screen(inner) {
  app.innerHTML = `<div class="screen"><div class="panel">${inner}</div></div>`;
}

function renderLoading(msg) {
  screen(`<div class="loading"><div class="spinner"></div><p>${esc(msg)}</p></div>`);
}

function renderError(msg, retry) {
  screen(`
    <h1>Algo salió mal</h1>
    <p class="err-msg">${esc(msg)}</p>
    <div class="row gap">
      <button class="btn primary" id="retry">Reintentar</button>
      <button class="btn ghost" id="reset">Cambiar configuración</button>
    </div>`);
  $('#retry').onclick = retry;
  $('#reset').onclick = resetSetup;
}

function resetSetup() {
  S.auth?.signOut();
  settings = { clientId: settings.clientId };
  persistSettings();
  renderWelcome();
}

function renderWelcome() {
  const cid = configClientId();
  const fixed = !!fixedClientId(); // ya viene configurado: no mostramos el campo técnico
  screen(`
    <img class="hero-ic" src="icons/icon.svg" alt="">
    <h1>Catálogo de imágenes</h1>
    <p class="lead">Organiza las imágenes de una carpeta de Google Drive: captura su información, búscalas y fíltralas por categoría.</p>

    <label class="field" ${fixed ? 'hidden' : ''}>
      <span>Client ID de Google</span>
      <input id="cid" type="text" placeholder="123456-abc.apps.googleusercontent.com" value="${esc(cid)}" autocomplete="off" spellcheck="false">
    </label>
    <button class="btn primary block" id="signin">Iniciar sesión con Google</button>
    <details class="help" ${fixed ? 'hidden' : ''}>
      <summary>¿Cómo obtengo el Client ID?</summary>
      <ol>
        <li>Entra a <b>console.cloud.google.com</b> y crea un proyecto.</li>
        <li>Habilita <b>Google Drive API</b> y <b>Google Sheets API</b>.</li>
        <li>Configura la <b>pantalla de consentimiento</b> (tipo Externo) y agrega tu correo como <b>usuario de prueba</b>.</li>
        <li>Crea un <b>ID de cliente OAuth</b> tipo <b>Aplicación web</b> y agrega este origen autorizado:<br><code>${esc(location.origin)}</code></li>
        <li>Copia el Client ID y pégalo arriba.</li>
      </ol>
      <p>Los pasos detallados están en el archivo LÉEME del proyecto.</p>
    </details>

    <div class="divider"><span>o</span></div>
    <button class="btn ghost block" id="demo">Probar en modo demo</button>
  `);

  $('#signin').onclick = async () => {
    const clientId = $('#cid').value.trim();
    if (!/\.apps\.googleusercontent\.com$/.test(clientId)) {
      toast('El Client ID debe terminar en .apps.googleusercontent.com', 'error');
      $('#cid').focus();
      return;
    }
    settings.clientId = clientId;
    persistSettings();
    S.auth = new GoogleAuth(clientId);
    const btn = $('#signin');
    btn.disabled = true;
    btn.textContent = 'Abriendo Google…';
    try {
      await S.auth.request('consent');
      renderFolderPicker();
    } catch (e) {
      toast(e.message, 'error', 6000);
      btn.disabled = false;
      btn.textContent = 'Iniciar sesión con Google';
    }
  };
  $('#demo').onclick = () => {
    settings.mode = 'demo';
    persistSettings();
    openDemo();
  };
}

function renderConnect() {
  screen(`
    <img class="hero-ic" src="icons/icon.svg" alt="">
    <h1>Catálogo de imágenes</h1>
    <p class="lead">Carpeta: <b>${esc(settings.folderName || '')}</b></p>
    <button class="btn primary block" id="go">Conectar con Google</button>
    <p class="muted small">Por seguridad, Google pide reconectar después de una hora sin usar la app. Tus fotos y datos siguen en tu Drive.</p>
    <button class="btn ghost block" id="reset">Cambiar configuración</button>
  `);
  S.auth.preload();
  $('#go').onclick = async () => {
    const btn = $('#go');
    btn.disabled = true;
    btn.textContent = 'Abriendo Google…';
    try {
      await S.auth.request('');
      openDrive();
    } catch (e) {
      toast(e.message, 'error', 6000);
      btn.disabled = false;
      btn.textContent = 'Conectar con Google';
    }
  };
  $('#reset').onclick = resetSetup;
}

// ---------- Elegir carpeta ----------
async function renderFolderPicker(stack = [{ id: 'root', name: 'Mi unidad' }]) {
  const helper = new DriveBackend(S.auth, settings, persistSettings);
  const cur = stack[stack.length - 1];
  screen(`<h1>Elige la carpeta del catálogo</h1><div class="loading small"><div class="spinner"></div></div>`);
  let folders = [];
  try {
    folders = await helper.listFolders(cur.id);
  } catch (e) {
    return renderError(e.message, () => renderFolderPicker(stack));
  }
  if (cur.id === 'root') folders.unshift({ id: '__shared', name: 'Compartidos conmigo', virtual: true });

  screen(`
    <h1>Elige la carpeta del catálogo</h1>
    <p class="muted">Abre la carpeta donde están las imágenes y pulsa <b>Usar esta carpeta</b>.</p>
    <nav class="crumbs">${stack
      .map((s, i) => `<button class="crumb" data-i="${i}">${esc(s.name)}</button>`)
      .join('<span class="sep">›</span>')}</nav>
    <div class="folder-list">
      ${
        folders.length
          ? folders.map((f) => `<button class="folder" data-id="${esc(f.id)}" data-name="${esc(f.name)}">${ICON.folder}<span>${esc(f.name)}</span>${ICON.right}</button>`).join('')
          : '<p class="muted center">No hay subcarpetas aquí.</p>'
      }
    </div>
    <button class="btn primary block" id="use" ${cur.id === 'root' || cur.id === '__shared' ? 'disabled' : ''}>Usar esta carpeta${cur.id === 'root' || cur.id === '__shared' ? '' : `: ${esc(cur.name)}`}</button>
    <div class="divider"><span>o pega el enlace de la carpeta</span></div>
    <div class="row gap">
      <input id="link" type="text" placeholder="https://drive.google.com/drive/folders/…" spellcheck="false">
      <button class="btn" id="paste">Usar</button>
    </div>
    <button class="btn ghost block" id="cancel">Volver</button>
  `);

  $$('.crumb').forEach((b) => (b.onclick = () => renderFolderPicker(stack.slice(0, +b.dataset.i + 1))));
  $$('.folder').forEach((b) => (b.onclick = () => renderFolderPicker([...stack, { id: b.dataset.id, name: b.dataset.name }])));
  $('#use').onclick = () => chooseFolder(cur.id, cur.name);
  $('#cancel').onclick = resetSetup;
  $('#paste').onclick = async () => {
    const v = $('#link').value.trim();
    const id = (/folders\/([\w-]+)/.exec(v) || /id=([\w-]+)/.exec(v) || [, v])[1];
    if (!id) return;
    try {
      const f = await helper.getFolder(id);
      if (f.mimeType !== 'application/vnd.google-apps.folder') throw new Error('Ese enlace no es de una carpeta.');
      chooseFolder(f.id, f.name);
    } catch (e) {
      toast(e.status === 404 ? 'No encontré esa carpeta o no tienes acceso.' : e.message, 'error', 6000);
    }
  };
}

function chooseFolder(id, name) {
  settings = { ...settings, mode: 'drive', folderId: id, folderName: name, sheetId: null };
  persistSettings();
  openDrive();
}

// ---------- Abrir catálogo ----------
function openDemo() {
  S.backend = new DemoBackend();
  loadAndRender('Cargando demo…');
}

function openDrive() {
  if (!S.auth) S.auth = new GoogleAuth(configClientId());
  S.auth.prompter = askReconnect;
  S.auth.preload();
  S.backend = new DriveBackend(S.auth, settings, persistSettings);
  loadAndRender('Cargando imágenes y datos de Drive…').then(() => S.backend.rememberUser?.());
}

// La conexión con Google venció mientras la app estaba abierta: un toque para reconectar.
// Lo que se estaba haciendo (guardar, subir fotos…) sigue solo al reconectar.
function askReconnect() {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-dlg';
    dlg.innerHTML = `<div class="ask" role="alertdialog" aria-labelledby="rc-t">
      <h3 id="rc-t">Reconectar con Google</h3>
      <p id="rc-x">Por seguridad, Google pide reconectar cada hora. Lo que estabas haciendo no se pierde: continúa al reconectar.</p>
      <div class="ask-btns">
        <button type="button" class="btn block primary" id="rc-go">Reconectar</button>
        <button type="button" class="btn block" id="rc-no">Ahora no</button>
      </div>
    </div>`;
    let ok = false;
    const go = $('#rc-go', dlg);
    go.onclick = async () => {
      go.disabled = true;
      go.textContent = 'Abriendo Google…';
      try {
        await S.auth.request('');
        ok = true;
        dlg.close();
        toast('Conectado de nuevo', 'ok', 1800);
      } catch (e) {
        $('#rc-x', dlg).textContent = e.message;
        go.disabled = false;
        go.textContent = 'Reintentar';
      }
    };
    $('#rc-no', dlg).onclick = () => dlg.close();
    dlg.addEventListener('close', () => { dlg.remove(); resolve(ok); });
    document.body.appendChild(dlg);
    dlg.showModal();
    go.focus();
  });
}

async function loadAll() {
  const [images, cat] = await Promise.all([S.backend.listImages(), S.backend.loadCatalog()]);
  S.files = new Map(images.map((f) => [f.id, f]));
  S.records = cat.records;
  S.custom = cat.fields;
  partition();
}

async function loadAndRender(msg) {
  renderLoading(msg);
  try {
    await loadAll();
    renderCatalog();
  } catch (e) {
    console.error(e);
    renderError(e.message, () => loadAndRender(msg));
  }
}

// ---------- Filtrado ----------
function filtered() {
  const f = S.f;
  const terms = norm(S.q).split(/\s+/).filter(Boolean);
  const fields = allFields();
  const out = S.images.filter((img) => {
    const r = recOf(img);
    const info = hasInfo(r);
    if (f.status === 'done' && !info) return false;
    if (f.status === 'todo' && info) return false;
    if (f.categoria && norm(r.categoria) !== norm(f.categoria)) return false;
    if (f.tags.length) {
      const t = parseTags(r.etiquetas).map(norm);
      if (!f.tags.every((x) => t.includes(norm(x)))) return false;
    }
    const y = num(r.anio);
    if (f.yearMin !== '' && !(y >= +f.yearMin)) return false;
    if (f.yearMax !== '' && !(y <= +f.yearMax)) return false;
    const p = num(r.precio);
    if (f.priceMin !== '' && !(p >= +f.priceMin)) return false;
    if (f.priceMax !== '' && !(p <= +f.priceMax)) return false;
    for (const [k, v] of Object.entries(f.extra)) {
      if (v === '') continue;
      const val = String(r[k] ?? '');
      if (v === 'No' ? val === 'Sí' : val !== v) return false;
    }
    if (terms.length) {
      const hay = norm([img.name, ...fields.map((fl) => r[fl.key])].join(' '));
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const by = {
    nombre: (a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }),
    leyenda: (a, b) => String(recOf(a).leyenda || '~' + a.name).localeCompare(String(recOf(b).leyenda || '~' + b.name), 'es'),
    anio_asc: (a, b) => (num(recOf(a).anio) || 9e9) - (num(recOf(b).anio) || 9e9),
    anio_desc: (a, b) => (num(recOf(b).anio) || -9e9) - (num(recOf(a).anio) || -9e9),
    precio_asc: (a, b) => (num(recOf(a).precio) || 9e15) - (num(recOf(b).precio) || 9e15),
    precio_desc: (a, b) => (num(recOf(b).precio) || -1) - (num(recOf(a).precio) || -1),
    recientes: (a, b) => String(recOf(b).actualizado || '').localeCompare(String(recOf(a).actualizado || '')),
  };
  return out.sort(by[S.sort] || by.nombre);
}

function activeFilterCount() {
  const f = S.f;
  return (
    (f.status !== 'all') + !!f.categoria + f.tags.length + (f.yearMin !== '' || f.yearMax !== '') +
    (f.priceMin !== '' || f.priceMax !== '') + Object.values(f.extra).filter((v) => v !== '').length
  );
}

// ---------- Vista de catálogo ----------
function renderCatalog() {
  const b = S.backend;
  app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="brand"><img class="brand-ic" src="icons/icon.svg" alt=""><div><b>Catálogo</b><small>${esc(b.label)}</small></div></div>
      <label class="search">${ICON.search}<input id="q" type="search" placeholder="Buscar por título, descripción, etiqueta…" value="${esc(S.q)}" autocomplete="off"></label>
      <div class="top-actions">
        <button class="btn primary" id="btn-add" title="Agregar imágenes">${ICON.plus}<span>Agregar</span></button>
        <button class="icon-btn" id="btn-sync" title="Sincronizar con Drive">${ICON.sync}</button>
        <button class="icon-btn" id="btn-fields" title="Campos">${ICON.fields}</button>
        <button class="icon-btn" id="btn-settings" title="Ajustes">${ICON.gear}</button>
      </div>
    </header>
    <div class="body">
      <aside class="filters" id="filters"></aside>
      <div class="scrim" id="scrim"></div>
      <main class="content">
        <div class="resultbar">
          <button class="btn ghost only-mobile" id="btn-filters">${ICON.filter}<span>Filtros</span><span class="pill" id="fcount"></span></button>
          <span id="count" class="muted"></span>
          <label class="sort"><span class="muted">Ordenar</span>
            <select id="sort">
              <option value="nombre">Nombre de archivo</option>
              <option value="leyenda">Título</option>
              <option value="anio_desc">Año (reciente primero)</option>
              <option value="anio_asc">Año (antiguo primero)</option>
              <option value="precio_asc">Precio (menor a mayor)</option>
              <option value="precio_desc">Precio (mayor a menor)</option>
              <option value="recientes">Capturadas recientemente</option>
            </select>
          </label>
          <button class="icon-btn" id="btn-view" title="Cambiar vista" aria-label="Cambiar vista">${ICON[VIEWS[S.view]?.icon || 'vgrid']}</button>
        </div>
        <div class="chips" id="chips"></div>
        <div class="grid" id="grid"></div>
      </main>
    </div>
  </div>
  <dialog id="editor" class="editor-dlg"></dialog>
  <dialog id="modal" class="modal-dlg"></dialog>
  <dialog id="viewer" class="viewer-dlg"></dialog>`;

  $('#sort').value = S.sort;
  $('#q').addEventListener('input', debounce((e) => { S.q = e.target.value; renderGrid(); }, 150));
  $('#sort').onchange = (e) => { S.sort = e.target.value; saveUi(); renderGrid(); };
  $('#btn-view').onclick = openViewMenu;
  $('#btn-add').onclick = addNew;
  $('#btn-sync').onclick = sync;
  $('#btn-fields').onclick = openFields;
  $('#btn-settings').onclick = openSettings;
  $('#btn-filters').onclick = () => document.body.classList.add('filters-open');
  $('#scrim').onclick = () => document.body.classList.remove('filters-open');
  $('#grid').addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) openEditor(S.list, +card.dataset.i);
  });
  // Ctrl/Cmd+K enfoca el buscador
  document.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#q')?.focus(); }
  };

  renderFilters();
  renderGrid();
}

async function sync() {
  const btn = $('#btn-sync');
  btn.classList.add('spin');
  try {
    await loadAll();
    renderFilters();
    renderGrid();
    toast('Catálogo actualizado', 'ok');
  } catch (e) {
    toast(e.message, 'error', 6000);
  } finally {
    btn.classList.remove('spin');
  }
}

function countBy(getter) {
  const m = new Map();
  for (const img of S.images) {
    for (const v of getter(recOf(img))) {
      const k = norm(v);
      if (!k) continue;
      const e = m.get(k) || { label: v, n: 0 };
      e.n++;
      m.set(k, e);
    }
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'es'));
}

function renderFilters() {
  const f = S.f;
  const cats = countBy((r) => [String(r.categoria ?? '').trim()]);
  const tags = countBy((r) => parseTags(r.etiquetas));
  const done = S.images.filter((i) => hasInfo(recOf(i))).length;
  const extras = S.custom.filter((c) => c.type === 'select' || c.type === 'checkbox');

  $('#filters').innerHTML = `
    <div class="f-head"><b>Filtros</b><button class="icon-btn only-mobile" id="f-close">${ICON.x}</button></div>

    <section>
      <h4>Estado</h4>
      <div class="seg">
        ${[['all', `Todas`, S.images.length], ['done', 'Con información', done], ['todo', 'Sin capturar', S.images.length - done]]
          .map(([v, l, n]) => `<button data-status="${v}" class="${f.status === v ? 'on' : ''}">${l} <small>${n}</small></button>`)
          .join('')}
      </div>
    </section>

    <section>
      <h4>Categoría</h4>
      <div class="list">
        <button data-cat="" class="${!f.categoria ? 'on' : ''}">Todas</button>
        ${cats.map((c) => `<button data-cat="${esc(c.label)}" class="${norm(f.categoria) === norm(c.label) ? 'on' : ''}"><span>${esc(c.label)}</span><small>${c.n}</small></button>`).join('')}
      </div>
      ${cats.length ? '' : '<p class="muted small">Aún no hay categorías capturadas.</p>'}
    </section>

    <section>
      <h4>Etiquetas</h4>
      <div class="tagcloud">
        ${tags.map((t) => `<button data-tag="${esc(t.label)}" class="tag ${f.tags.some((x) => norm(x) === norm(t.label)) ? 'on' : ''}">${esc(t.label)} <small>${t.n}</small></button>`).join('') || '<p class="muted small">Sin etiquetas todavía.</p>'}
      </div>
    </section>

    <section>
      <h4>Año</h4>
      <div class="range"><input type="number" id="ymin" placeholder="Desde" value="${esc(f.yearMin)}" inputmode="numeric"><span>–</span><input type="number" id="ymax" placeholder="Hasta" value="${esc(f.yearMax)}" inputmode="numeric"></div>
    </section>

    <section>
      <h4>Precio</h4>
      <div class="range"><input type="number" id="pmin" placeholder="Mín." value="${esc(f.priceMin)}" inputmode="decimal"><span>–</span><input type="number" id="pmax" placeholder="Máx." value="${esc(f.priceMax)}" inputmode="decimal"></div>
    </section>

    ${extras
      .map((c) => {
        const opts = c.type === 'checkbox' ? ['Sí', 'No'] : c.options || [];
        return `<section><h4>${esc(c.label)}</h4>
          <select data-extra="${esc(c.key)}"><option value="">Todos</option>${opts
            .map((o) => `<option ${f.extra[c.key] === o ? 'selected' : ''}>${esc(o)}</option>`)
            .join('')}</select></section>`;
      })
      .join('')}

    <button class="btn ghost block" id="f-clear" ${activeFilterCount() ? '' : 'disabled'}>Limpiar filtros</button>
  `;

  const root = $('#filters');
  const apply = () => { renderFilters(); renderGrid(); };
  $('#f-close', root).onclick = () => document.body.classList.remove('filters-open');
  $$('[data-status]', root).forEach((b) => (b.onclick = () => { f.status = b.dataset.status; apply(); }));
  $$('[data-cat]', root).forEach((b) => (b.onclick = () => { f.categoria = b.dataset.cat; apply(); }));
  $$('[data-tag]', root).forEach((b) => (b.onclick = () => {
    const t = b.dataset.tag;
    f.tags = f.tags.some((x) => norm(x) === norm(t)) ? f.tags.filter((x) => norm(x) !== norm(t)) : [...f.tags, t];
    apply();
  }));
  $$('[data-extra]', root).forEach((s) => (s.onchange = () => { f.extra[s.dataset.extra] = s.value; apply(); }));
  const rng = debounce(() => {
    f.yearMin = $('#ymin').value; f.yearMax = $('#ymax').value;
    f.priceMin = $('#pmin').value; f.priceMax = $('#pmax').value;
    renderGrid();
    $('#f-clear').disabled = !activeFilterCount();
  }, 250);
  ['#ymin', '#ymax', '#pmin', '#pmax'].forEach((id) => $(id, root).addEventListener('input', rng));
  $('#f-clear', root).onclick = () => { S.f = emptyFilters(); renderFilters(); renderGrid(); };
}

function renderChips() {
  const f = S.f;
  const chips = [];
  if (f.status !== 'all') chips.push(['status', f.status === 'done' ? 'Con información' : 'Sin capturar']);
  if (f.categoria) chips.push(['cat', f.categoria]);
  f.tags.forEach((t) => chips.push(['tag:' + t, '#' + t]));
  if (f.yearMin !== '' || f.yearMax !== '') chips.push(['year', `Año ${f.yearMin || '…'}–${f.yearMax || '…'}`]);
  if (f.priceMin !== '' || f.priceMax !== '') chips.push(['price', `Precio ${f.priceMin || '…'}–${f.priceMax || '…'}`]);
  Object.entries(f.extra).forEach(([k, v]) => v && chips.push(['extra:' + k, `${S.custom.find((c) => c.key === k)?.label || k}: ${v}`]));

  const box = $('#chips');
  box.innerHTML = chips.map(([k, l]) => `<button class="chip" data-k="${esc(k)}">${esc(l)} ${ICON.x}</button>`).join('');
  $$('.chip', box).forEach((c) => (c.onclick = () => {
    const k = c.dataset.k;
    if (k === 'status') f.status = 'all';
    else if (k === 'cat') f.categoria = '';
    else if (k === 'year') f.yearMin = f.yearMax = '';
    else if (k === 'price') f.priceMin = f.priceMax = '';
    else if (k.startsWith('tag:')) f.tags = f.tags.filter((t) => t !== k.slice(4));
    else if (k.startsWith('extra:')) f.extra[k.slice(6)] = '';
    renderFilters();
    renderGrid();
  }));
  const n = activeFilterCount();
  $('#fcount').textContent = n ? n : '';
}

let observer;
const VIEWS = {
  grid: { label: 'Cuadrícula', icon: 'vgrid' },
  list: { label: 'Lista', icon: 'vlist' },
  photos: { label: 'Solo fotos', icon: 'vphotos' },
};
const SIZES = { s: 'Chica', m: 'Mediana', l: 'Grande' };

function saveUi() {
  save(UI_KEY, { sort: S.sort, view: S.view, size: S.size, compress: S.compress });
}

function cardHtml(img, i) {
  const r = recOf(img);
  const info = hasInfo(r);
  const title = String(r.leyenda ?? '').trim();
  const alt = esc(title || img.name);
  const price = fmtMoney(r.precio);
  const line = [r.anio, r.categoria].map((x) => String(x ?? '').trim()).filter(Boolean).join(' · ');
  const titleHtml = `<span class="title ${title ? '' : 'untitled'}">${esc(title || 'Sin título')}</span>`;
  const n = photosOf(img).length;
  const nph = n > 1 ? `<span class="nphotos" title="${n} fotos">${ICON.photos}${n}</span>` : '';

  if (S.view === 'photos') {
    return `<button class="card" data-i="${i}" title="${alt}" aria-label="${alt}">
      <div class="thumb"><img data-id="${esc(img.id)}" alt="${alt}">${nph}</div>
    </button>`;
  }
  if (S.view === 'list') {
    const ac = num(r.acunacion);
    const extra = Number.isFinite(ac) && String(r.acunacion ?? '').trim() !== '' ? `Acuñación ${ac.toLocaleString('es-MX')}` : '';
    return `<button class="card" data-i="${i}" title="${alt}">
      <div class="thumb"><img data-id="${esc(img.id)}" alt="${alt}">${nph}</div>
      <div class="meta">
        ${titleHtml}
        <div class="sub">${esc(line || (info ? '' : img.name))}</div>
        ${extra ? `<div class="sub">${esc(extra)}</div>` : ''}
      </div>
      <div class="end">${price ? `<span class="lprice">${esc(price)}</span>` : ''}${info ? '' : '<span class="ltodo">Sin capturar</span>'}</div>
    </button>`;
  }
  return `<button class="card" data-i="${i}" title="${alt}">
    <div class="thumb"><img data-id="${esc(img.id)}" alt="${alt}">${info ? '' : '<span class="todo">Sin capturar</span>'}${price ? `<span class="price-tag">${esc(price)}</span>` : ''}${nph}</div>
    <div class="meta">
      <div class="title-row">${titleHtml}</div>
      <div class="sub">${esc(line || img.name)}</div>
    </div>
  </button>`;
}

// Menú para elegir vista y tamaño (se aplica al instante)
function openViewMenu() {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet-dlg';
  const paint = () => {
    dlg.innerHTML = `<div class="sheet">
      <div class="sheet-head"><h3>Ver imágenes</h3><button type="button" class="icon-btn" data-close title="Cerrar">${ICON.x}</button></div>
      <h4>Vista</h4>
      <div class="opts three">${Object.entries(VIEWS)
        .map(([k, v]) => `<button type="button" class="opt ${S.view === k ? 'on' : ''}" data-view="${k}" aria-pressed="${S.view === k}">${ICON[v.icon]}<span>${v.label}</span></button>`)
        .join('')}</div>
      <h4>Tamaño</h4>
      <div class="opts three">${Object.entries(SIZES)
        .map(([k, v]) => `<button type="button" class="opt sz ${S.size === k ? 'on' : ''}" data-size="${k}" aria-pressed="${S.size === k}"><i class="dot d-${k}"></i><span>${v}</span></button>`)
        .join('')}</div>
    </div>`;
  };
  paint();
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close();
    const v = e.target.closest('[data-view]')?.dataset.view;
    const z = e.target.closest('[data-size]')?.dataset.size;
    if (!v && !z) return;
    if (v) S.view = v;
    if (z) S.size = z;
    saveUi();
    $('#btn-view').innerHTML = ICON[VIEWS[S.view].icon];
    paint();
    renderGrid();
  });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.appendChild(dlg);
  dlg.showModal();
}

function renderGrid() {
  S.list = filtered();
  renderChips();
  const total = S.images.length;
  $('#count').textContent = S.list.length === total ? `${total} imágenes` : `${S.list.length} de ${total} imágenes`;

  const grid = $('#grid');
  if (!total) {
    grid.innerHTML = `<div class="empty">${ICON.image}<h3>Esta carpeta no tiene imágenes</h3><p>Agrega imágenes a la carpeta en Drive o usa el botón <b>Agregar</b>.</p></div>`;
    return;
  }
  if (!S.list.length) {
    grid.innerHTML = `<div class="empty">${ICON.search}<h3>Sin resultados</h3><p>Prueba con otras palabras o quita algunos filtros.</p></div>`;
    return;
  }

  grid.className = `grid view-${S.view} size-${S.size}`;
  grid.innerHTML = S.list.map((img, i) => cardHtml(img, i)).join('');

  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        observer.unobserve(en.target);
        loadThumb(en.target, S.size === 'l' ? 800 : S.size === 's' && S.view === 'list' ? 200 : 400);
      }
    },
    { rootMargin: '400px' }
  );
  $$('.thumb img', grid).forEach((im) => observer.observe(im));
}

async function loadThumb(el, size = 400) {
  const img = S.files.get(el.dataset.id);
  if (!img) return;
  el.onload = () => el.classList.add('ready');
  el.onerror = async () => {
    el.onerror = null;
    try { el.src = await S.backend.blob(img); } catch { el.classList.add('broken'); }
  };
  try {
    el.src = await S.backend.thumb(img, size);
  } catch {
    el.classList.add('broken');
  }
}

// ---------- Agregar fotos ----------
// Menú: tomar fotos con la cámara de la app o elegir archivos. Devuelve 'camera' | 'files' | null.
function chooseSource(title) {
  if (!cameraSupported()) return Promise.resolve('files');
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'sheet-dlg';
    dlg.innerHTML = `<div class="sheet">
      <div class="sheet-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close title="Cerrar">${ICON.x}</button></div>
      <div class="opts two">
        <button type="button" class="opt" data-src="camera">${ICON.camera}<span>Tomar fotos</span></button>
        <button type="button" class="opt" data-src="files">${ICON.image}<span>Elegir archivos</span></button>
      </div>
      <p class="muted small">Con <b>Tomar fotos</b> las fotos van directo al catálogo; no se guardan en el teléfono.</p>
    </div>`;
    let value = null;
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-src]');
      if (b) value = b.dataset.src;
      if (b || e.target === dlg || e.target.closest('[data-close]')) dlg.close();
    });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(value); });
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}

function pickFiles(capture = false) {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.multiple = !capture;
    if (capture) inp.capture = 'environment';
    inp.onchange = () => resolve([...inp.files]);
    inp.oncancel = () => resolve([]);
    inp.click();
  });
}

async function getPhotos(title) {
  const src = await chooseSource(title);
  if (src === 'camera') {
    return openCamera({ title, icons: ICON, fallback: () => pickFiles(true) });
  }
  if (src === 'files') return pickFiles();
  return [];
}

// Comprime y sube las fotos. Devuelve las que se subieron.
async function uploadMany(files) {
  const out = [];
  let before = 0;
  let after = 0;
  const n = files.length;
  const busy = busyOverlay(n > 1 ? `Subiendo ${n} fotos…` : 'Subiendo foto…', 'Preparando…');
  try {
    for (const [i, file] of files.entries()) {
      const tag = n > 1 ? `Foto ${i + 1} de ${n}: ` : '';
      try {
        busy.set(`${tag}comprimiendo…`, i / n);
        const small = await compressImage(file, S.compress);
        busy.set(`${tag}subiendo (${fmtBytes(small.size)})…`, (i + 0.35) / n);
        const up = await S.backend.upload(small);
        busy.set(`${tag}lista`, (i + 1) / n);
        before += file.size;
        after += small.size;
        S.files.set(up.id, up);
        out.push(up);
      } catch (e) {
        toast(`No se pudo subir ${file.name || 'la foto'}: ${e.message}`, 'error', 6000);
      }
    }
  } finally {
    busy.done();
  }
  if (out.length && after < before * 0.9) {
    toast(`Fotos comprimidas: ${fmtBytes(before)} → ${fmtBytes(after)}`, 'ok', 3500);
  }
  return out;
}

// Guarda solo algunos datos de la ficha (por ejemplo, sus fotos) sin tocar lo demás.
// prevId: id de la portada anterior, si la portada cambió.
async function patchRecord(img, patch, prevId) {
  const prev = S.records.get(prevId || img.id) || {};
  const rec = { ...prev, ...patch, id_imagen: img.id, archivo: img.name, enlace: S.backend.link(img) || '' };
  const saved = await S.backend.saveRecord(rec, allFields().map((f) => f.key), prevId);
  if (prevId && prevId !== img.id) S.records.delete(prevId);
  S.records.set(img.id, saved);
  return saved;
}

// Cambia una imagen por otra en todas las listas (cuando cambia la portada)
function replaceImg(oldImg, newImg) {
  for (const arr of new Set([S.images, S.list, S.editor?.list].filter(Boolean))) {
    const k = arr.indexOf(oldImg);
    if (k >= 0) arr[k] = newImg;
  }
  if (S.editor?.fresh === oldImg.id) S.editor.fresh = newImg.id;
}

// Botón Agregar: fichas nuevas
async function addNew() {
  const files = await getPhotos('Agregar fotos');
  if (!files.length) return;
  let together = true;
  if (files.length > 1) {
    const c = await ask({
      title: `${files.length} fotos`,
      text: '¿Son de la misma pieza (por ejemplo, frente y reverso) o de piezas distintas?',
      buttons: [
        { id: 'one', label: 'Una ficha con todas las fotos', kind: 'primary' },
        { id: 'many', label: `Una ficha por foto (${files.length} fichas)` },
        { id: 'cancel', label: 'Cancelar' },
      ],
      cancel: 'cancel',
    });
    if (c === 'cancel') return;
    together = c === 'one';
  }
  const up = await uploadMany(files);
  if (!up.length) return;

  if (!together) {
    S.images.push(...up);
    renderFilters();
    renderGrid();
    toast(up.length === 1 ? 'Imagen agregada' : `${up.length} fichas agregadas`, 'ok');
    return;
  }
  const [main, ...rest] = up;
  S.images.push(main);
  if (rest.length) {
    try {
      await patchRecord(main, { fotos_extra: rest.map((x) => x.id).join(', ') });
    } catch (e) {
      // No se pudieron ligar: quedan como fichas separadas
      S.images.push(...rest);
      toast(`Las fotos se subieron, pero no se pudieron juntar en una ficha: ${e.message}`, 'error', 7000);
    }
  }
  renderFilters();
  renderGrid();
  toast(up.length > 1 ? `Ficha nueva con ${up.length} fotos. Captura su información.` : 'Imagen agregada. Captura su información.', 'ok');
  openEditor([main], 0, true, main.id);
}

// ---------- Editor de información ----------
function fieldInput(f, value, ctx) {
  const v = value ?? '';
  const id = `fld-${f.key}`;
  const common = `id="${id}" name="${esc(f.key)}"`;
  let input;
  switch (f.type) {
    case 'textarea':
      input = `<textarea ${common} rows="4">${esc(v)}</textarea>`;
      break;
    case 'number':
      input = `<input ${common} type="number" inputmode="numeric" value="${esc(v)}" ${f.key === 'anio' ? 'min="1000" max="2999" placeholder="Ej. 1985"' : ''}>`;
      break;
    case 'money':
      input = `<div class="money"><span>$</span><input ${common} type="number" step="0.01" min="0" inputmode="decimal" value="${esc(v)}"></div>`;
      break;
    case 'date':
      input = `<input ${common} type="date" value="${esc(v)}">`;
      break;
    case 'category':
      input = `<input ${common} type="text" list="dl-cat" value="${esc(v)}" autocomplete="off" placeholder="Escribe o elige una">`;
      break;
    case 'tags': {
      const cur = parseTags(v).map(norm);
      input = `<input ${common} type="text" value="${esc(v)}" placeholder="Separadas por coma" autocomplete="off">
        ${ctx.tags.length ? `<div class="sugg">${ctx.tags
          .slice(0, 20)
          .map((t) => `<button type="button" class="tag ${cur.includes(norm(t)) ? 'on' : ''}" data-addtag="${esc(t)}">${esc(t)}</button>`)
          .join('')}</div>` : ''}`;
      break;
    }
    case 'select':
      input = `<select ${common}><option value=""></option>${(f.options || [])
        .map((o) => `<option ${String(v) === o ? 'selected' : ''}>${esc(o)}</option>`)
        .join('')}${v && !(f.options || []).includes(String(v)) ? `<option selected>${esc(v)}</option>` : ''}</select>`;
      break;
    case 'checkbox':
      input = `<label class="switch"><input ${common} type="checkbox" ${v === 'Sí' ? 'checked' : ''}><span>Sí</span></label>`;
      break;
    default:
      input = `<input ${common} type="text" value="${esc(v)}">`;
  }
  return `<label class="field ${fieldSize(f)}" for="${id}"><span>${esc(f.label)}</span>${input}</label>`;
}

function fieldSize(f) {
  if (f.size) return f.size;
  return f.type === 'textarea' || f.type === 'tags' ? 'wide' : '';
}

// Valor de un campo como texto para la vista de detalle
function fieldText(f, v) {
  const t = String(v ?? '').trim();
  if (!t) return '';
  if (f.type === 'money') return fmtMoney(v);
  if (f.key === 'acunacion' && Number.isFinite(num(v))) return num(v).toLocaleString('es-MX');
  if (f.type === 'tags') return parseTags(t).join(', ');
  return t;
}

// Detalle en texto plano (el título y el precio ya van en la cabecera)
// Datos cortos que van juntos en una fila, arriba del detalle
// (El año y la categoría van arriba del título, en la cabecera)
const SPEC_KEYS = ['acunacion'];

// Línea arriba del título: año · categoría
function headLine(r) {
  return [r.anio, r.categoria].map((x) => String(x ?? '').trim()).filter(Boolean).join(' · ');
}

function detailHtml(r) {
  const fields = allFields();
  const specs = SPEC_KEYS.map((k) => fields.find((f) => f.key === k)).filter(Boolean)
    .map((f) => [f, fieldText(f, r[f.key])]);
  const rows = fields
    .filter((f) => !['leyenda', 'precio', 'anio', 'categoria'].includes(f.key) && !SPEC_KEYS.includes(f.key))
    .map((f) => [f, fieldText(f, r[f.key])])
    .filter(([, t]) => t);
  if (!rows.length && !specs.some(([, t]) => t) && !headLine(r)) {
    return `<p class="d-empty">Esta imagen aún no tiene información capturada.<br>Toca <b>Editar</b> para agregarla.</p>`;
  }
  const strip = specs.some(([, t]) => t)
    ? `<div class="d-specs">${specs.filter(([, t]) => t).map(([f, t]) => `<div><dt>${esc(f.label)}</dt><dd class="${t ? '' : 'none'} ${f.type === 'number' ? '' : 'txt'}">${esc(t || '—')}</dd></div>`).join('')}</div>`
    : '';
  return strip + rows
    .map(([f, t]) => `<div class="dfield ${fieldSize(f)}${f.type === 'textarea' ? ' long' : ''}"><dt>${esc(f.label)}</dt><dd>${esc(t)}</dd></div>`)
    .join('');
}

// fresh: id de la imagen recién agregada (para preguntar si se queda sin información)
function openEditor(list, i, edit = false, fresh = null) {
  S.editor = { list, i, p: 0, dirty: false, edit, fresh };
  const dlg = $('#editor');
  if (!dlg.open) dlg.showModal();
  dlg.oncancel = (e) => {
    e.preventDefault();
    closeEditor();
  };
  renderEditor();
}

async function closeEditor() {
  const ed = S.editor;
  if (!ed) return;
  const img = ed.list[ed.i];
  if (img && ed.fresh === img.id && !hasInfo(recOf(img))) {
    const choice = await ask({
      title: 'Esta imagen no tiene información',
      text: ed.dirty
        ? 'Lo que escribiste todavía no se ha guardado. ¿Qué quieres hacer con la imagen?'
        : 'La imagen ya se agregó, pero no capturaste ningún dato. ¿Qué quieres hacer?',
      buttons: [
        { id: 'keep', label: 'Guardar imagen y llenar después' },
        { id: 'delete', label: photosOf(img).length > 1 ? `Eliminar la ficha y sus ${photosOf(img).length} fotos` : 'Eliminar imagen', kind: 'danger' },
        { id: 'stay', label: 'Seguir capturando', kind: 'primary' },
      ],
      cancel: 'stay',
    });
    if (choice === 'stay') return;
    if (choice === 'delete') {
      ed.dirty = false;
      await deleteImage(img, false);
      return;
    }
    toast('Imagen guardada. Aparece como "Sin capturar" para llenarla después.', 'ok', 3500);
  } else if (ed.dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) {
    return;
  }
  $('#editor').close();
  S.editor = null;
  renderFilters();
  renderGrid();
}

function renderEditor() {
  const { list, i, edit } = S.editor;
  const img = list[i];
  const r = recOf(img);
  const link = S.backend.link(img);
  const ctx = {
    tags: countBy((x) => parseTags(x.etiquetas)).map((t) => t.label),
    cats: countBy((x) => [String(x.categoria ?? '').trim()]).map((t) => t.label),
  };
  const dlg = $('#editor');
  dlg.innerHTML = `
    <form class="editor ${edit ? 'is-edit' : 'is-view'}" id="ed-form" autocomplete="off">
      <div class="ed-media" id="ed-media"></div>
      <div class="ed-side">
        <header class="ed-head">
          <div>
            ${edit
              ? `<p class="kicker">Editando · ${esc(img.name)}</p>`
              : `<p class="kicker ed-line ${headLine(r) ? '' : 'none'}">${esc(headLine(r) || 'Sin año ni categoría')}</p>`}
            <h2 id="ed-title" class="${r.leyenda ? '' : 'untitled'}">${esc(r.leyenda || 'Sin título')}</h2>
            <p class="ed-price ${fmtMoney(r.precio) ? '' : 'none'}" id="ed-price">${esc(fmtMoney(r.precio) || 'Sin precio')}</p>
            <p class="kicker ed-meta" id="ed-upd">${esc([r.actualizado ? `Actualizado ${r.actualizado}` : '', edit ? '' : img.name].filter(Boolean).join(' · '))}</p>
          </div>
          <button type="button" class="icon-btn" id="ed-close" title="Cerrar">${ICON.x}</button>
        </header>
        ${edit
          ? `<div class="ed-fields">
              ${allFields().map((f) => fieldInput(f, r[f.key], ctx)).join('')}
              <datalist id="dl-cat">${ctx.cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
            </div>
            <footer class="ed-foot">
              <button type="button" class="btn ghost" id="ed-cancel">Cancelar</button>
              <div class="row gap">
                <button type="submit" class="btn" id="ed-save">Guardar</button>
                <button type="button" class="btn primary" id="ed-save-next" ${i === list.length - 1 ? 'disabled' : ''}>Guardar y siguiente</button>
              </div>
            </footer>`
          : `<dl class="ed-detail">${detailHtml(r)}</dl>
            <footer class="ed-foot">
              <div class="row gap">
                <button type="button" class="btn ghost danger" id="ed-del" title="Borrar imagen">${ICON.trash}<span>Borrar</span></button>
                ${link ? `<a class="btn ghost" href="${esc(link)}" target="_blank" rel="noopener" title="Ver en Drive">${ICON.ext}<span>Ver en Drive</span></a>` : ''}
              </div>
              <div class="row gap">
              <button type="button" class="btn ghost share" id="ed-share" title="Compartir fotos y descripción">${ICON.share}<span>Compartir</span></button>
              <button type="button" class="btn primary" id="ed-edit">${ICON.pencil}<span>Editar</span></button>
              </div>
            </footer>`}
      </div>
    </form>`;

  renderMedia();

  const form = $('#ed-form');
  form.addEventListener('input', (e) => {
    S.editor.dirty = true;
    if (e.target.name === 'precio') {
      const p = fmtMoney(e.target.value), el = $('#ed-price');
      el.textContent = p || 'Sin precio';
      el.classList.toggle('none', !p);
    }
  });
  form.addEventListener('change', () => (S.editor.dirty = true));
  $$('[data-addtag]', form).forEach((b) => (b.onclick = () => {
    const inp = $('#fld-etiquetas');
    const tags = parseTags(inp.value);
    const t = b.dataset.addtag;
    const has = tags.some((x) => norm(x) === norm(t));
    inp.value = (has ? tags.filter((x) => norm(x) !== norm(t)) : [...tags, t]).join(', ');
    b.classList.toggle('on', !has);
    S.editor.dirty = true;
  }));

  const go = async (delta, saveFirst) => {
    if (saveFirst && !(await saveEditor())) return;
    if (!saveFirst && S.editor.dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    S.editor.i += delta;
    S.editor.p = 0;
    S.editor.dirty = false;
    S.editor.enter = delta > 0 ? 'from-right' : 'from-left';
    renderEditor();
  };
  // Cambiar entre ver el detalle y editarlo
  const setMode = (toEdit) => {
    if (!toEdit && S.editor.fresh === img.id && !hasInfo(recOf(img))) return closeEditor();
    if (!toEdit && S.editor.dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    S.editor.edit = toEdit;
    S.editor.dirty = false;
    renderEditor();
  };
  S.editor.go = go;
  bindSwipe(form);
  // Entrada animada al cambiar de ficha
  if (S.editor.enter) {
    form.classList.add(`enter-${S.editor.enter}`);
    S.editor.enter = null;
  }
  $('#ed-close').onclick = closeEditor;
  form.onsubmit = (e) => e.preventDefault();
  dlg.onkeydown = null;

  if (!edit) {
    $('#ed-del').onclick = () => deleteImage(img);
    $('#ed-edit').onclick = () => setMode(true);
    $('#ed-share').onclick = () => shareEntry(img);
    prepareShare(img); // deja las fotos listas para que Compartir abra al instante
    return;
  }

  $('#ed-cancel').onclick = () => setMode(false);
  $('#ed-save-next').onclick = () => go(1, true);
  // Guardar: vuelve al detalle ya con lo nuevo
  const saveAndView = async () => {
    if (await saveEditor()) setMode(false);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    saveAndView();
  };
  dlg.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveAndView();
    }
  };
  // En teléfonos no enfocamos solo, para que no se abra el teclado
  if (!matchMedia('(pointer: coarse)').matches) {
    setTimeout(() => $('.ed-fields input, .ed-fields textarea')?.focus({ preventScroll: true }), 50);
  }
}

// Deslizar el dedo a los lados, como en una galería:
//  - sobre la foto, si la ficha tiene varias fotos, cambia de foto (y al llegar a la última, de ficha);
//  - en cualquier otra parte de la ficha (al verla, no al editarla), cambia de ficha.
function bindSwipe(form) {
  let st = null;
  const moving = () => st.target;
  const reset = (el) => {
    el.style.transition = 'transform 0.2s ease';
    el.style.transform = '';
    setTimeout(() => (el.style.transition = ''), 220);
  };
  form.addEventListener('touchstart', (e) => {
    st = null;
    const ed = S.editor;
    if (!ed || e.touches.length !== 1) return;
    const t = e.target;
    if (t.closest('input, textarea, select, .ed-strip, .ed-foot, .ed-ph-actions')) return;
    const onPhoto = !!t.closest('.ed-stage');
    if (ed.edit && !onPhoto) return; // al editar solo se desliza la foto
    st = { x: e.touches[0].clientX, y: e.touches[0].clientY, t0: Date.now(), dx: 0, lock: null, onPhoto, target: null };
  }, { passive: true });

  form.addEventListener('touchmove', (e) => {
    if (!st) return;
    const dx = e.touches[0].clientX - st.x;
    const dy = e.touches[0].clientY - st.y;
    if (!st.lock) {
      if (Math.abs(dx) + Math.abs(dy) < 10) return;
      st.lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v';
      if (st.lock === 'v') return;
      const ed = S.editor;
      const photos = photosOf(ed.list[ed.i]).length;
      st.photo = st.onPhoto && photos > 1;
      // Si no se puede cambiar de ficha (al editar) y la ficha tiene una sola foto, no hay a dónde deslizar
      if (ed.edit && !st.photo) { st = null; return; }
      st.target = st.photo ? $('#ed-img') : form;
    }
    if (st.lock !== 'h') return;
    st.dx = dx;
    const ed = S.editor;
    const dir = dx < 0 ? 1 : -1;
    const can = canStep(ed, dir, st.photo);
    moving().style.transform = `translateX(${can ? dx : dx * 0.25}px)`;
  }, { passive: true });

  const end = () => {
    if (!st || st.lock !== 'h') { st = null; return; }
    const { dx, t0, photo } = st;
    const el = moving();
    st = null;
    const fast = Math.abs(dx) > 30 && Date.now() - t0 < 250;
    const dir = dx < 0 ? 1 : -1;
    if (!(Math.abs(dx) > 70 || fast) || !canStep(S.editor, dir, photo)) return reset(el);
    stepSwipe(dir, photo, el);
  };
  form.addEventListener('touchend', end);
  form.addEventListener('touchcancel', () => { if (st?.target) reset(st.target); st = null; });
}

// ¿Hay a dónde ir? (otra foto de la ficha, u otra ficha si se está viendo)
function canStep(ed, dir, photo) {
  const n = photosOf(ed.list[ed.i]).length;
  if (photo && ed.p + dir >= 0 && ed.p + dir < n) return true;
  if (ed.edit) return false;
  return ed.i + dir >= 0 && ed.i + dir < ed.list.length;
}

function stepSwipe(dir, photo, el) {
  const ed = S.editor;
  const n = photosOf(ed.list[ed.i]).length;
  const w = el.getBoundingClientRect().width || innerWidth;
  el.style.transition = 'transform 0.16s ease-in';
  el.style.transform = `translateX(${-dir * w}px)`;
  setTimeout(() => {
    if (S.editor !== ed) return;
    if (photo && ed.p + dir >= 0 && ed.p + dir < n) {
      ed.p += dir;
      renderMedia();
      $('#ed-img')?.classList.add(dir > 0 ? 'enter-from-right' : 'enter-from-left');
    } else {
      ed.go(dir, false);
    }
  }, 150);
}

// Foto grande de la ficha, tira de miniaturas y (al editar) botones para manejar las fotos.
// Se dibuja por separado para no perder lo que se está escribiendo en el formulario.
function renderMedia() {
  const ed = S.editor;
  const box = $('#ed-media');
  if (!ed || !box) return;
  const { list, i, edit } = ed;
  const img = list[i];
  const photos = photosOf(img);
  ed.p = Math.min(ed.p, photos.length - 1);
  const cur = photos[ed.p];
  const strip = photos.length > 1 || edit;
  box.closest('.editor').classList.toggle('has-strip', strip);

  box.innerHTML = `
    <div class="ed-stage">
      <img id="ed-img" alt="" title="Ver en grande">
      <button type="button" class="icon-btn ed-zoom" id="ed-zoom" title="Ver en grande">${ICON.expand}</button>
      ${edit ? `<div class="ed-ph-actions">
        ${ed.p > 0 ? `<button type="button" class="ph-act" id="ph-cover" title="Mostrar esta foto en el catálogo">${ICON.star}<span>Usar de portada</span></button>` : photos.length > 1 ? `<span class="ph-act static">${ICON.star}<span>Portada</span></span>` : ''}
        ${photos.length > 1 ? `<button type="button" class="ph-act danger" id="ph-del" title="Quitar esta foto de la ficha">${ICON.trash}<span>Quitar</span></button>` : ''}
      </div>` : ''}
      ${photos.length > 1 ? `<span class="ed-pcount">${ed.p + 1} / ${photos.length} fotos</span>` : ''}
      <div class="ed-nav" ${list.length > 1 ? '' : 'hidden'}>
        <button type="button" class="icon-btn" id="ed-prev" ${i === 0 ? 'disabled' : ''} title="Ficha anterior">${ICON.left}</button>
        <span>${i + 1} / ${list.length}</span>
        <button type="button" class="icon-btn" id="ed-next" ${i === list.length - 1 ? 'disabled' : ''} title="Ficha siguiente">${ICON.right}</button>
      </div>
    </div>
    ${strip ? `<div class="ed-strip" role="list">
      ${photos.map((ph, k) => `<button type="button" class="ph ${k === ed.p ? 'on' : ''}" data-p="${k}" role="listitem" title="Foto ${k + 1}${k === 0 ? ' (portada)' : ''}"><img data-id="${esc(ph.id)}" alt="">${k === 0 && photos.length > 1 ? '<i>Portada</i>' : ''}</button>`).join('')}
      ${edit ? `<button type="button" class="ph ph-add" id="ph-add" title="Agregar fotos a esta ficha">${ICON.plus}<span>Foto</span></button>` : ''}
    </div>` : ''}`;

  // Imagen: primero la miniatura, luego una versión grande
  const el = $('#ed-img');
  el.dataset.id = cur.id;
  loadThumb(el, 1600);
  // Tocar la foto la abre en grande dentro de la app (sin ir a Drive)
  const view = () => openViewer(photos, ed.p, el.src);
  el.onclick = view;
  $('#ed-zoom').onclick = view;
  $$('.ph[data-p] img', box).forEach((t) => loadThumb(t, 200));
  $$('.ph[data-p]', box).forEach((b) => (b.onclick = () => { ed.p = +b.dataset.p; renderMedia(); }));
  $('#ed-prev').onclick = () => ed.go(-1, false);
  $('#ed-next').onclick = () => ed.go(1, false);
  if (!edit) return;
  $('#ph-add').onclick = addPhotosToEntry;
  if ($('#ph-cover')) $('#ph-cover').onclick = () => makeCover(ed.p);
  if ($('#ph-del')) $('#ph-del').onclick = () => removePhoto(ed.p);
}

// Bloquea los botones de fotos mientras se guarda un cambio
async function photoTask(fn) {
  const box = $('#ed-media');
  box?.classList.add('working');
  $$('button', box).forEach((b) => (b.disabled = true));
  try {
    await fn();
  } catch (e) {
    toast(e.message, 'error', 7000);
  } finally {
    box?.classList.remove('working');
    renderMedia();
    renderFilters();
    renderGrid();
  }
}

async function addPhotosToEntry() {
  const ed = S.editor;
  const files = await getPhotos('Agregar fotos a esta ficha');
  if (!files.length || S.editor !== ed) return;
  await photoTask(async () => {
    const img = ed.list[ed.i];
    const up = await uploadMany(files);
    if (!up.length) return;
    const ids = [...photosOf(img).slice(1), ...up].map((x) => x.id);
    try {
      await patchRecord(img, { fotos_extra: ids.join(', ') });
    } catch (e) {
      S.images.push(...up); // quedan como fichas aparte
      throw new Error(`Las fotos se subieron, pero no se pudieron agregar a la ficha: ${e.message}`);
    }
    ed.p = photosOf(img).length - up.length;
    toast(up.length > 1 ? `${up.length} fotos agregadas` : 'Foto agregada', 'ok', 2000);
  });
}

// La foto elegida pasa a ser la portada (la que se ve en el catálogo)
async function makeCover(k) {
  const ed = S.editor;
  await photoTask(async () => {
    const old = ed.list[ed.i];
    const photos = photosOf(old);
    const nw = photos[k];
    if (!nw || nw === old) return;
    const rest = photos.filter((x) => x !== nw).map((x) => x.id);
    await patchRecord(nw, { fotos_extra: rest.join(', ') }, old.id);
    replaceImg(old, nw);
    ed.p = 0;
    toast('Portada cambiada', 'ok', 1800);
  });
}

// Quita una foto de la ficha y la manda a la papelera de Drive
async function removePhoto(k) {
  const ed = S.editor;
  const old = ed.list[ed.i];
  const photos = photosOf(old);
  const target = photos[k];
  if (!target) return;
  if (photos.length === 1) return deleteImage(old);
  const where = S.backend.kind === 'drive' ? '\n\nSe moverá a la papelera de Google Drive (se puede recuperar durante 30 días).' : '';
  if (!confirm(`¿Quitar esta foto de la ficha?${where}`)) return;
  await photoTask(async () => {
    try {
      await S.backend.remove(target);
    } catch (e) {
      const perm = e.status === 403 || e.status === 404;
      throw new Error(perm ? 'Google no dio permiso para borrar esta foto. Cierra sesión en Ajustes y vuelve a entrar aceptando todos los permisos.' : `No se pudo quitar la foto: ${e.message}`);
    }
    S.files.delete(target.id);
    const rest = photos.filter((x) => x !== target);
    const main = rest[0];
    await patchRecord(main, { fotos_extra: rest.slice(1).map((x) => x.id).join(', ') }, old.id);
    if (main !== old) replaceImg(old, main);
    ed.p = Math.min(k, rest.length - 1);
    toast('Foto quitada', 'ok', 1800);
  });
}

function collectEditor() {
  const out = {};
  for (const f of allFields()) {
    const el = document.getElementById(`fld-${f.key}`);
    if (!el) continue;
    let v = f.type === 'checkbox' ? (el.checked ? 'Sí' : 'No') : el.value.trim();
    if ((f.type === 'number' || f.type === 'money') && v !== '') v = Number(v);
    if (f.type === 'tags') v = parseTags(v).join(', ');
    out[f.key] = v;
  }
  return out;
}

async function saveEditor() {
  const { list, i } = S.editor;
  const img = list[i];
  const prev = S.records.get(img.id) || {};
  const rec = {
    ...prev,
    ...collectEditor(),
    id_imagen: img.id,
    archivo: img.name,
    enlace: S.backend.link(img) || '',
    actualizado: nowStamp(),
  };
  const btns = $$('#ed-save, #ed-save-next');
  btns.forEach((b) => (b.disabled = true));
  $('#ed-save').textContent = 'Guardando…';
  try {
    const saved = await S.backend.saveRecord(rec, allFields().map((f) => f.key));
    S.records.set(img.id, saved);
    S.editor.dirty = false;
    refreshAfterSave(saved);
    toast('Información guardada', 'ok', 1800);
    return true;
  } catch (e) {
    toast(`No se pudo guardar: ${e.message}`, 'error', 7000);
    return false;
  } finally {
    if ($('#ed-save')) {
      $('#ed-save').textContent = 'Guardar';
      $('#ed-save').disabled = false;
      $('#ed-save-next').disabled = S.editor && S.editor.i === S.editor.list.length - 1;
    }
  }
}

// Al guardar, la ficha abierta y el catálogo de atrás muestran lo nuevo sin recargar
function refreshAfterSave(r) {
  const t = $('#ed-title');
  if (t) {
    t.textContent = r.leyenda || 'Sin título';
    t.classList.toggle('untitled', !r.leyenda);
  }
  const u = $('#ed-upd');
  if (u) {
    u.textContent = r.actualizado ? `Actualizado ${r.actualizado}` : '';
  }
  renderFilters();
  renderGrid();
}

// Pregunta con varios botones. Devuelve el id del botón elegido.
function ask({ title, text, buttons, cancel }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-dlg';
    dlg.innerHTML = `<div class="ask" role="alertdialog" aria-labelledby="ask-t" aria-describedby="ask-x">
      <h3 id="ask-t">${esc(title)}</h3>
      <p id="ask-x">${esc(text)}</p>
      <div class="ask-btns">${buttons
        .map((b) => `<button type="button" class="btn block ${b.kind === 'primary' ? 'primary' : b.kind === 'danger' ? 'ghost danger' : ''}" data-v="${esc(b.id)}">${esc(b.label)}</button>`)
        .join('')}</div>
    </div>`;
    let value = cancel;
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) { value = b.dataset.v; dlg.close(); }
    });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(value); });
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.querySelector('.btn.primary')?.focus();
  });
}

// ---------- Compartir ----------
// En el celular abre el menú de compartir del sistema (Facebook, Instagram, WhatsApp…)
// con las fotos de la ficha y su descripción. Donde no se puede (casi todas las
// computadoras) ofrece descargar las fotos, copiar la descripción o mandarla por WhatsApp.
//
// Nota: las fotos son privadas en Drive, así que se comparten como archivos, no como liga.
const SHARE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const SHARE_MAX = 10; // Instagram y Facebook aceptan hasta 10 fotos por publicación
const shareFiles = new Map(); // id de foto -> Promise<File>

function shareText(r) {
  const lines = [];
  if (r.leyenda) lines.push(String(r.leyenda).trim());
  const head = headLine(r);
  if (head) lines.push(head);
  const price = fmtMoney(r.precio);
  if (price) lines.push(`Precio: ${price}`);
  const skip = new Set(['leyenda', 'precio', 'anio', 'categoria', 'etiquetas']);
  const body = [];
  for (const f of allFields()) {
    if (skip.has(f.key)) continue;
    const t = fieldText(f, r[f.key]);
    if (!t) continue;
    body.push(f.key === 'descripcion' ? t : `${f.label}: ${t}`);
  }
  const tags = parseTags(r.etiquetas).map((t) => '#' + slug(t).replace(/_/g, ''));
  return [lines.join('\n'), body.join('\n'), tags.join(' ')].filter(Boolean).join('\n\n');
}

// Convierte la foto en un archivo que las apps aceptan (JPG/PNG/WebP/GIF)
async function photoFile(ph, n) {
  const url = await S.backend.blob(ph);
  let blob = await (await fetch(url)).blob();
  if (!SHARE_TYPES.includes(blob.type)) {
    const bmp = await createImageBitmap(blob).catch(() => null) || await new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = no;
      im.src = url;
    });
    const c = document.createElement('canvas');
    c.width = bmp.naturalWidth || bmp.width || 1200;
    c.height = bmp.naturalHeight || bmp.height || 1200;
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
  }
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[blob.type] || 'jpg';
  const base = slug(recOf(ph).leyenda || ph.name.replace(/\.[^.]+$/, '')) || 'foto';
  return new File([blob], `${base}${n ? '_' + (n + 1) : ''}.${ext}`, { type: blob.type, lastModified: Date.now() });
}

function prepareShare(img) {
  return Promise.all(photosOf(img).slice(0, SHARE_MAX).map((ph, n) => {
    if (!shareFiles.has(ph.id)) {
      const p = photoFile(ph, n);
      p.catch(() => shareFiles.delete(ph.id));
      shareFiles.set(ph.id, p);
    }
    return shareFiles.get(ph.id);
  }));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

async function shareEntry(img) {
  const r = recOf(img);
  const text = shareText(r);
  const title = r.leyenda || img.name;
  // Instagram no recibe el texto al compartir: lo dejamos copiado para pegarlo
  if (text) copyText(text).then((ok) => ok && toast('Descripción copiada: pégala si la app no la incluye', 'ok', 4000));
  const btn = $('#ed-share');
  let files = [];
  if (navigator.canShare) {
    btn?.classList.add('busy');
    try {
      files = await prepareShare(img);
    } catch {
      files = [];
    }
    btn?.classList.remove('busy');
  }
  if (files.length && navigator.canShare({ files })) {
    try {
      await navigator.share({ files, title, text });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // la persona cerró el menú
      if (e.name === 'NotAllowedError') {
        toast('Las fotos ya están listas. Toca Compartir otra vez.', 'info', 4000);
        return;
      }
    }
  }
  openShareFallback(img, text);
}

function openShareFallback(img, text) {
  const photos = photosOf(img).slice(0, SHARE_MAX);
  modal(`
    <header class="m-head"><h2>Compartir</h2><button type="button" class="icon-btn" data-close title="Cerrar">${ICON.x}</button></header>
    <p class="share-note">Este dispositivo no puede abrir el menú de compartir con fotos (en el celular sí).
      Descarga ${photos.length > 1 ? `las ${photos.length} fotos` : 'la foto'} y pega la descripción en Facebook, Instagram u otra red.</p>
    <label class="share-lbl" for="share-text">Descripción</label>
    <textarea id="share-text" rows="8">${esc(text)}</textarea>
    <div class="share-btns">
      <button type="button" class="btn ghost" id="sh-copy">${ICON.copy}<span>Copiar descripción</span></button>
      <button type="button" class="btn ghost" id="sh-dl">${ICON.download}<span>Descargar ${photos.length > 1 ? 'fotos' : 'foto'}</span></button>
      <button type="button" class="btn ghost" id="sh-wa">${ICON.share}<span>WhatsApp (solo texto)</span></button>
    </div>`, (dlg) => {
    const txt = () => $('#share-text', dlg).value;
    $('#sh-copy', dlg).onclick = async () => toast((await copyText(txt())) ? 'Descripción copiada' : 'No se pudo copiar', 'ok');
    $('#sh-wa', dlg).onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(txt())}`, '_blank', 'noopener');
    $('#sh-dl', dlg).onclick = async () => {
      try {
        const files = await prepareShare(img);
        files.forEach((f, k) => setTimeout(() => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(f);
          a.download = f.name;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        }, k * 300));
      } catch {
        toast('No se pudieron descargar las fotos', 'error');
      }
    };
  });
}

// ---------- Borrar imagen ----------
async function deleteImage(img, confirmFirst = true) {
  const photos = photosOf(img);
  const n = photos.length;
  const where = S.backend.kind === 'drive'
    ? `Se ${n > 1 ? 'moverán' : 'moverá'} a la papelera de Google Drive; desde ahí puedes ${n > 1 ? 'recuperarlas' : 'recuperarla'} durante 30 días.`
    : 'Se quitará del demo.';
  const what = n > 1 ? `la ficha "${recOf(img).leyenda || img.name}" y sus ${n} fotos` : `la imagen "${img.name}"`;
  if (confirmFirst && !confirm(`¿Borrar ${what}?\n\n${where}`)) return;
  const btn = $('#ed-del');
  if (btn) btn.disabled = true;
  try {
    // Primero las fotos adicionales y al final la portada
    for (const ph of [...photos.slice(1), img]) {
      await S.backend.remove(ph);
      S.files.delete(ph.id);
    }
  } catch (e) {
    if (btn) btn.disabled = false;
    const perm = e.status === 403 || e.status === 404;
    toast(perm ? 'Google no dio permiso para borrar esta imagen. Cierra sesión en Ajustes y vuelve a entrar aceptando todos los permisos.' : `No se pudo borrar: ${e.message}`, 'error', 8000);
    renderMedia();
    renderGrid();
    return;
  }
  // Quitarla de todas las listas (sin repetir si dos listas son la misma)
  for (const arr of new Set([S.images, S.list, S.editor?.list].filter(Boolean))) {
    const k = arr.indexOf(img);
    if (k >= 0) arr.splice(k, 1);
  }
  if (S.backend.kind === 'demo') S.records.delete(img.id);
  toast('Imagen borrada', 'ok', 2200);
  if (S.editor) {
    S.editor.dirty = false;
    if (!S.editor.list.length) {
      closeEditor();
      return;
    }
    S.editor.i = Math.min(S.editor.i, S.editor.list.length - 1);
    S.editor.p = 0;
    renderEditor();
  }
  renderFilters();
  renderGrid();
}

// ---------- Visor a pantalla completa ----------
// photos: fotos de la ficha (la primera es la portada); k: la que se abre
function openViewer(photos, k = 0, quickSrc) {
  const dlg = $('#viewer');
  const many = photos.length > 1;
  dlg.innerHTML = `
    <div class="viewer">
      <div class="v-stage" id="v-stage"><img id="v-img" alt="" draggable="false"></div>
      ${many ? `<button type="button" class="icon-btn v-arrow prev" id="v-prev" title="Foto anterior">${ICON.left}</button>
      <button type="button" class="icon-btn v-arrow next" id="v-next" title="Foto siguiente">${ICON.right}</button>` : ''}
      <div class="v-bar">
        <span class="v-name">${esc(recOf(photos[0]).leyenda || photos[0].name)}</span>
        ${many ? '<span class="v-count" id="v-count"></span>' : ''}
        <span class="v-hint" id="v-hint">Toca la foto para acercar</span>
        <button type="button" class="icon-btn" id="v-close" title="Cerrar">${ICON.x}</button>
      </div>
    </div>`;
  const stage = $('#v-stage', dlg);
  const im = $('#v-img', dlg);
  const hint = $('#v-hint', dlg);
  const show = (n, quick) => {
    k = (n + photos.length) % photos.length;
    setZoom(false);
    im.classList.remove('ready');
    // Primero la versión que ya está cargada (aparece al instante), luego la de alta resolución
    im.removeAttribute('src');
    if (quick) im.src = quick;
    im.dataset.id = photos[k].id;
    loadThumb(im, 3000);
    if (many) $('#v-count', dlg).textContent = `${k + 1} / ${photos.length}`;
  };

  let zoomed = false;
  let drag = null; // arrastre con el mouse cuando está ampliada
  const setZoom = (on, x, y) => {
    if (on) {
      const r = im.getBoundingClientRect();
      const fx = r.width ? (x - r.left) / r.width : 0.5;
      const fy = r.height ? (y - r.top) / r.height : 0.5;
      const w = Math.max(im.naturalWidth || 0, stage.clientWidth * 2.5);
      stage.classList.add('zoomed');
      im.style.width = `${Math.round(w)}px`;
      const s = stage.getBoundingClientRect();
      stage.scrollLeft = fx * im.offsetWidth - (x - s.left);
      stage.scrollTop = fy * im.offsetHeight - (y - s.top);
    } else {
      stage.classList.remove('zoomed');
      im.style.width = '';
    }
    zoomed = on;
    hint.textContent = on ? 'Arrastra para moverte · toca para alejar' : 'Toca la foto para acercar';
  };

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && zoomed) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, moved: false };
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || !e.buttons) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) {
      drag.moved = true;
      stage.setPointerCapture(drag.id); // solo capturamos cuando de verdad se arrastra
    }
    if (drag.moved) {
      stage.scrollLeft = drag.l - dx;
      stage.scrollTop = drag.t - dy;
    }
  });
  stage.addEventListener('pointerup', () => setTimeout(() => (drag = null), 0));
  stage.addEventListener('click', (e) => {
    if (drag?.moved) return; // fue un arrastre, no un clic
    if (zoomed) setZoom(false); // ampliada: cualquier toque la aleja
    else if (e.target === im) setZoom(true, e.clientX, e.clientY);
    else dlg.close(); // toque en el fondo: cerrar
  });
  $('#v-close', dlg).onclick = () => dlg.close();
  if (many) {
    $('#v-prev', dlg).onclick = () => show(k - 1);
    $('#v-next', dlg).onclick = () => show(k + 1);
    dlg.onkeydown = (e) => {
      if (e.key === 'ArrowLeft') show(k - 1);
      else if (e.key === 'ArrowRight') show(k + 1);
    };
    // Deslizar a los lados cambia de foto (si no está ampliada)
    let sx = null;
    stage.addEventListener('touchstart', (e) => { sx = !zoomed && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 60) show(dx < 0 ? k + 1 : k - 1);
    });
  } else {
    dlg.onkeydown = null;
  }
  dlg.onclose = () => { dlg.innerHTML = ''; };
  show(k, quickSrc);
  dlg.showModal();
}

// ---------- Ventanas: campos y ajustes ----------
function modal(html, onReady) {
  const dlg = $('#modal');
  dlg.innerHTML = `<div class="modal">${html}</div>`;
  if (!dlg.open) dlg.showModal();
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  $$('[data-close]', dlg).forEach((b) => (b.onclick = () => dlg.close()));
  onReady?.(dlg);
}

function openFields() {
  const row = (f) => `
    <li>
      <div><b>${esc(f.label)}</b><small class="muted">${esc(f.base ? 'Campo base' : FIELD_TYPES[f.type] || f.type)}${f.options?.length ? ` · ${esc(f.options.join(', '))}` : ''}</small></div>
      ${f.base ? '' : `<button class="icon-btn danger" data-del="${esc(f.key)}" title="Eliminar campo">${ICON.trash}</button>`}
    </li>`;
  modal(
    `<header class="m-head"><h2>Campos de la ficha</h2><button class="icon-btn" data-close>${ICON.x}</button></header>
     <p class="muted">Los campos base siempre están. Agrega los tuyos para capturar más información; cada campo es una columna en la hoja de datos.</p>
     <ul class="field-list">${allFields().map(row).join('')}</ul>
     <form class="add-field" id="add-field">
       <h3>Nuevo campo</h3>
       <div class="row gap wrap">
         <label class="field grow"><span>Nombre</span><input id="nf-label" required maxlength="40" placeholder="Ej. Técnica, Medidas, Ubicación"></label>
         <label class="field"><span>Tipo</span><select id="nf-type">${Object.entries(FIELD_TYPES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
       </div>
       <label class="field" id="nf-opts-wrap" hidden><span>Opciones (separadas por coma)</span><input id="nf-opts" placeholder="Óleo, Acuarela, Acrílico"></label>
       <button class="btn primary" type="submit">${ICON.plus}<span>Agregar campo</span></button>
     </form>`,
    (dlg) => {
      $('#nf-type', dlg).onchange = (e) => ($('#nf-opts-wrap', dlg).hidden = e.target.value !== 'select');
      $('#add-field', dlg).onsubmit = async (e) => {
        e.preventDefault();
        const label = $('#nf-label', dlg).value.trim();
        const type = $('#nf-type', dlg).value;
        const options = type === 'select' ? $('#nf-opts', dlg).value.split(',').map((s) => s.trim()).filter(Boolean) : [];
        if (!label) return;
        if (type === 'select' && !options.length) return toast('Escribe al menos una opción', 'error');
        let key = slug(label);
        const taken = new Set([...RESERVED_KEYS, ...S.custom.map((c) => c.key)]);
        for (let n = 2; taken.has(key); n++) key = `${slug(label)}_${n}`;
        await updateFields([...S.custom, { key, label, type, options }]);
      };
      $$('[data-del]', dlg).forEach((b) => (b.onclick = async () => {
        const f = S.custom.find((c) => c.key === b.dataset.del);
        if (!confirm(`¿Eliminar el campo "${f.label}"?\n\nLos datos ya capturados se conservan en la hoja, pero dejarán de mostrarse en la app.`)) return;
        delete S.f.extra[f.key];
        await updateFields(S.custom.filter((c) => c !== f));
      }));
    }
  );
}

async function updateFields(next) {
  try {
    await S.backend.saveFields(next);
    S.custom = next;
    renderFilters();
    renderGrid();
    openFields();
    toast('Campos actualizados', 'ok');
  } catch (e) {
    toast(e.message, 'error', 6000);
  }
}

function openSettings() {
  const b = S.backend;
  const done = S.images.filter((i) => hasInfo(recOf(i))).length;
  modal(
    `<header class="m-head"><h2>Ajustes</h2><button class="icon-btn" data-close>${ICON.x}</button></header>
     <dl class="info">
       <dt>Origen</dt><dd>${b.kind === 'demo' ? 'Modo demo (datos guardados solo en este dispositivo)' : 'Google Drive'}</dd>
       ${b.kind === 'drive' ? `<dt>Carpeta</dt><dd><a href="${esc(b.folderUrl)}" target="_blank" rel="noopener">${esc(b.label)} ${ICON.ext}</a></dd>` : ''}
       ${b.sheetUrl ? `<dt>Hoja de datos</dt><dd><a href="${esc(b.sheetUrl)}" target="_blank" rel="noopener">${esc(SHEET_NAME)} ${ICON.ext}</a></dd>` : ''}
       <dt>Imágenes</dt><dd>${S.images.length} (${done} con información)</dd>
     </dl>
     <h4>Tema</h4>
     <div class="theme-pick" role="radiogroup" aria-label="Tema">
       ${[['auto', 'Automático', ICON.auto], ['light', 'Claro', ICON.sun], ['dark', 'Oscuro', ICON.moon]]
         .map(([v, l, ic]) => `<button type="button" role="radio" data-theme="${v}">${ic}<span>${l}</span></button>`).join('')}
     </div>
     <h4>Fotos nuevas</h4>
     <div class="theme-pick" role="radiogroup" aria-label="Calidad de las fotos nuevas">
       ${Object.entries(COMPRESS)
         .map(([v, o]) => `<button type="button" role="radio" data-compress="${v}"><span>${o.label}</span></button>`).join('')}
     </div>
     <p class="muted small pick-hint" id="s-compress-hint"></p>
     <div class="stack">
       <button class="btn block" id="s-csv">${ICON.download}<span>Exportar catálogo a CSV</span></button>
       ${b.kind === 'drive'
         ? `<button class="btn block" id="s-folder">${ICON.folder}<span>Cambiar de carpeta</span></button>
            <button class="btn ghost block" id="s-out">Cerrar sesión</button>`
         : `<button class="btn block" id="s-reset">Restablecer datos de demo</button>
            <button class="btn primary block" id="s-exit">Salir del demo y conectar Google Drive</button>`}
     </div>`,
    (dlg) => {
      const picks = $$('[data-theme]', dlg);
      const marks = () => picks.forEach((x) => {
        const on = x.dataset.theme === window.CatalogoTheme.get();
        x.classList.toggle('on', on);
        x.setAttribute('aria-checked', String(on));
      });
      picks.forEach((x) => (x.onclick = () => { window.CatalogoTheme.set(x.dataset.theme); marks(); }));
      marks();
      const cpicks = $$('[data-compress]', dlg);
      const cmarks = () => {
        cpicks.forEach((x) => {
          const on = x.dataset.compress === S.compress;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', String(on));
        });
        $('#s-compress-hint', dlg).textContent = COMPRESS[S.compress]?.hint || '';
      };
      cpicks.forEach((x) => (x.onclick = () => { S.compress = x.dataset.compress; saveUi(); cmarks(); }));
      cmarks();
      $('#s-csv', dlg).onclick = exportCsv;
      if (b.kind === 'drive') {
        $('#s-folder', dlg).onclick = () => { dlg.close(); renderFolderPicker(); };
        $('#s-out', dlg).onclick = () => { dlg.close(); resetSetup(); };
      } else {
        $('#s-reset', dlg).onclick = () => {
          if (!confirm('¿Borrar los cambios hechos en el demo?')) return;
          b.reset();
          dlg.close();
          loadAndRender('Restableciendo…');
        };
        $('#s-exit', dlg).onclick = () => { dlg.close(); settings.mode = null; persistSettings(); renderWelcome(); };
      }
    }
  );
}

function exportCsv() {
  const fields = allFields();
  const head = [...SYSTEM_COLS, ...fields.map((f) => f.key)];
  const labels = ['ID imagen', 'Archivo', 'Enlace', 'Actualizado', 'Fotos adicionales', ...fields.map((f) => f.label)];
  const rows = S.images.map((img) => {
    const r = { ...recOf(img), id_imagen: img.id, archivo: img.name, enlace: S.backend.link(img) || '' };
    return head.map((h) => csvCell(r[h]));
  });
  download(`catalogo_${new Date().toISOString().slice(0, 10)}.csv`, [labels.map(csvCell), ...rows].map((r) => r.join(',')).join('\n'));
}

start();
