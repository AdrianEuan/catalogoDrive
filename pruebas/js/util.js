// Utilidades compartidas

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Quita acentos y pasa a minúsculas para búsquedas
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'campo';

export const parseTags = (s) => String(s ?? '').split(',').map((t) => t.trim()).filter(Boolean);

export const num = (v) => {
  if (v === '' || v == null) return NaN;
  if (typeof v === 'number') return v;
  return Number(String(v).replace(/[^0-9.\-]/g, ''));
};

export const fmtMoney = (v) => {
  const n = num(v);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: n % 1 ? 2 : 0 });
};

export function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    if (value === undefined || value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function debounce(fn, ms = 200) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

export function toast(msg, kind = 'info', ms = 3200) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

export function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Reduce una imagen (File) a JPEG de tamaño máximo `max` px. Devuelve un data URL.
export function downscale(file, max = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    im.src = url;
  });
}

export function download(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

export const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function fmtBytes(n) {
  if (!Number.isFinite(n)) return '';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.0', '')} MB`;
}

// Ventana al frente mientras dura una tarea larga (subir fotos): se ve aunque haya una ficha abierta
// y evita tocar otra cosa mientras tanto. set(texto, avance 0–1)
export function busyOverlay(title, msg = '') {
  const dlg = document.createElement('dialog');
  dlg.className = 'busy-dlg';
  dlg.innerHTML = `<div class="busy" role="status" aria-live="polite">
    <div class="spinner"></div>
    <b class="busy-t"></b>
    <p class="busy-m"></p>
    <div class="busy-bar"><i></i></div>
  </div>`;
  dlg.querySelector('.busy-t').textContent = title;
  dlg.addEventListener('cancel', (e) => e.preventDefault()); // no se cierra con Esc / atrás
  document.body.appendChild(dlg);
  dlg.showModal();
  const m = dlg.querySelector('.busy-m');
  const bar = dlg.querySelector('.busy-bar i');
  const set = (text, frac) => {
    m.textContent = text ? text[0].toUpperCase() + text.slice(1) : '';
    if (frac != null) bar.style.width = `${Math.round(Math.min(1, Math.max(0, frac)) * 100)}%`;
  };
  set(msg, 0);
  return {
    set,
    title: (t) => (dlg.querySelector('.busy-t').textContent = t),
    done: () => {
      dlg.close();
      dlg.remove();
    },
  };
}

// ---------- Compresión de fotos ----------
// Se hace en el dispositivo antes de subir. Las fotos de celular (4000 px, 3–8 MB) quedan en
// unos cientos de KB y se ven igual en pantalla. La orientación de la foto se respeta.
export const COMPRESS = {
  alta: { max: 2560, q: 0.86, label: 'Alta calidad', hint: 'Hasta 2560 px por lado. Se ve igual en pantalla y pesa entre 5 y 10 veces menos.' },
  ligera: { max: 1600, q: 0.8, label: 'Ligera', hint: 'Hasta 1600 px por lado. Ocupa lo mínimo; buena para ver en celular.' },
  original: { label: 'Original', hint: 'Las fotos se suben tal cual, sin cambios.' },
};

async function decodeImage(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {}
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      resolve(im);
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    im.src = url;
  });
}

// ¿La imagen tiene partes transparentes? (al pasarla a JPEG se perderían)
function hasAlpha(src) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, 48, 48);
  const d = ctx.getImageData(0, 0, 48, 48).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

// Devuelve un File JPEG más ligero, o el original si no conviene comprimirlo
// (formato no compatible, transparencia, o si el resultado no pesa menos).
export async function compressImage(file, level = 'alta') {
  const opt = COMPRESS[level];
  if (!opt?.max || !/^image\/(jpeg|png|webp|bmp)$/i.test(file.type)) return file;
  let src;
  try {
    src = await decodeImage(file);
  } catch {
    return file;
  }
  try {
    const w0 = src.naturalWidth || src.width;
    const h0 = src.naturalHeight || src.height;
    if (!w0 || !h0) return file;
    if (file.type !== 'image/jpeg' && hasAlpha(src)) return file;
    const k = Math.min(1, opt.max / Math.max(w0, h0));
    const w = Math.round(w0 * k);
    const h = Math.round(h0 * k);

    // Reducir por mitades para que quede nítida (un solo salto grande la deja con "escalones")
    let cur = src, cw = w0, ch = h0;
    while (cw / 2 >= w * 1.05) {
      const c = document.createElement('canvas');
      c.width = Math.round(cw / 2);
      c.height = Math.round(ch / 2);
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cur, 0, 0, c.width, c.height);
      cur = c;
      cw = c.width;
      ch = c.height;
    }
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, w, h);
    const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', opt.q));
    if (!blob || blob.size >= file.size) return file;
    const name = (file.name || `foto_${Date.now()}`).replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
  } finally {
    src.close?.();
  }
}
