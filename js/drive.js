// Conexión con Google (inicio de sesión, Drive y Sheets)
import { BASE_FIELDS, SYSTEM_COLS } from './fields.js';
import { load, save } from './util.js';

const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SHEET_MIME = 'application/vnd.google-apps.spreadsheet';
export const SHEET_NAME = 'Catálogo - datos (no borrar)';

// drive: ver las imágenes de la carpeta, subir nuevas, mandar a la papelera las que se borren
// y crear/editar la hoja de datos.
export const SCOPES = 'https://www.googleapis.com/auth/drive';

const TOKEN_KEY = 'catalogo.token';
const HINT_KEY = 'catalogo.cuenta'; // correo de la cuenta, para no tener que elegirla al reconectar


function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error('No se pudo cargar el inicio de sesión de Google. ¿Hay conexión a internet?'));
    document.head.appendChild(s);
  });
}

export class GoogleAuth {
  constructor(clientId) {
    this.clientId = clientId;
    const t = load(TOKEN_KEY, null);
    // Si cambiaron los permisos que pide la app, el token guardado ya no sirve
    if (t && t.clientId === clientId && t.scope === SCOPES) {
      this.token = t.token;
      this.exp = t.exp;
    }
    this.hint = load(HINT_KEY, '') || '';
    // prompter(): la app pregunta al usuario si reconecta (un toque abre Google). Devuelve true/false.
    this.prompter = null;
    this.pending = null;
    this.declinedAt = 0;
  }

  // Carga el script de Google de antemano para que "Reconectar" abra la ventana al instante
  preload() {
    return loadScript('https://accounts.google.com/gsi/client').catch(() => {});
  }

  setHint(email) {
    if (!email || email === this.hint) return;
    this.hint = email;
    save(HINT_KEY, email);
  }

  valid() {
    return !!this.token && Date.now() < this.exp - 60_000;
  }

  async request(prompt = '') {
    await loadScript('https://accounts.google.com/gsi/client');
    return new Promise((resolve, reject) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: this.clientId,
        scope: SCOPES,
        ...(this.hint ? { login_hint: this.hint } : {}),
        callback: (r) => {
          if (r.error) return reject(new Error(r.error_description || r.error));
          if (!google.accounts.oauth2.hasGrantedAllScopes(r, ...SCOPES.split(' '))) {
            return reject(new Error('Faltan permisos. Vuelve a iniciar sesión y marca todas las casillas de acceso a Drive.'));
          }
          this.token = r.access_token;
          this.exp = Date.now() + Number(r.expires_in || 3600) * 1000;
          save(TOKEN_KEY, { clientId: this.clientId, scope: SCOPES, token: this.token, exp: this.exp });
          resolve(this.token);
        },
        error_callback: (e) =>
          reject(new Error(e?.type === 'popup_closed' ? 'Se cerró la ventana de inicio de sesión.' : e?.message || 'No se pudo iniciar sesión.')),
      });
      client.requestAccessToken({ prompt });
    });
  }

  // Google da permisos que duran 1 hora. Si ya venció, se le pregunta al usuario (un toque)
  // en vez de abrir la ventana de Google sola, que el celular bloquearía.
  async getToken() {
    if (this.valid()) return this.token;
    if (!this.prompter) return this.request('');
    if (Date.now() - this.declinedAt < 15_000) throw new Error('No hay conexión con Google. Vuelve a intentarlo y toca Reconectar.');
    this.pending ||= this.prompter().finally(() => (this.pending = null));
    if (!(await this.pending) || !this.valid()) {
      this.declinedAt = Date.now();
      throw new Error('No hay conexión con Google. Vuelve a intentarlo y toca Reconectar.');
    }
    return this.token;
  }

  clear() {
    this.token = null;
    this.exp = 0;
    save(TOKEN_KEY, null);
  }

  signOut() {
    try {
      if (this.token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(this.token, () => {});
    } catch {}
    this.clear();
    this.hint = '';
    save(HINT_KEY, null);
  }
}

export class DriveBackend {
  constructor(auth, settings, persist) {
    this.auth = auth;
    this.s = settings; // { folderId, folderName, sheetId }
    this.persist = persist;
    this.headers = [];
    this.sheetId = null;
    this.blobs = new Map();
  }

  get kind() {
    return 'drive';
  }
  get label() {
    return this.s.folderName || 'Google Drive';
  }
  get folderUrl() {
    return `https://drive.google.com/drive/folders/${this.s.folderId}`;
  }
  get sheetUrl() {
    return this.sheetId ? `https://docs.google.com/spreadsheets/d/${this.sheetId}` : null;
  }

  async api(url, opts = {}, retry = true) {
    const token = await this.auth.getToken();
    const headers = { Authorization: `Bearer ${token}`, ...(opts.headers || {}) };
    let body = opts.body;
    if (opts.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(opts.json);
    }
    const res = await fetch(url, { method: opts.method || 'GET', headers, body });
    if (res.status === 401 && retry) {
      this.auth.clear();
      return this.api(url, opts, false);
    }
    if (!res.ok) {
      let msg = `${res.status} ${res.statusText}`;
      try {
        const j = await res.json();
        msg = j.error?.message || msg;
      } catch {}
      const e = new Error(msg);
      e.status = res.status;
      throw e;
    }
    if (opts.raw) return res;
    const ct = res.headers.get('content-type') || '';
    return ct.includes('json') ? res.json() : res.text();
  }

  async listAll(q, fields = 'id,name') {
    const out = [];
    let pageToken = '';
    do {
      const p = new URLSearchParams({
        q,
        fields: `nextPageToken,files(${fields})`,
        pageSize: '1000',
        orderBy: 'name',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });
      if (pageToken) p.set('pageToken', pageToken);
      const r = await this.api(`${DRIVE}/files?${p}`);
      out.push(...(r.files || []));
      pageToken = r.nextPageToken;
    } while (pageToken);
    return out;
  }

  // Guarda el correo de la cuenta (una vez) para reconectar sin tener que elegirla
  async rememberUser() {
    if (this.auth.hint) return;
    try {
      const r = await this.api(`${DRIVE}/about?fields=user(emailAddress)`);
      this.auth.setHint(r.user?.emailAddress);
    } catch {}
  }

  // ---------- Carpetas ----------
  listFolders(parentId) {
    if (parentId === '__shared') return this.listAll(`sharedWithMe and mimeType='${FOLDER_MIME}' and trashed=false`);
    return this.listAll(`'${parentId}' in parents and mimeType='${FOLDER_MIME}' and trashed=false`);
  }

  getFolder(id) {
    return this.api(`${DRIVE}/files/${encodeURIComponent(id)}?fields=id,name,mimeType&supportsAllDrives=true`);
  }

  // ---------- Imágenes ----------
  async listImages() {
    const files = await this.listAll(
      `'${this.s.folderId}' in parents and mimeType contains 'image/' and trashed=false`,
      'id,name,mimeType,thumbnailLink,createdTime,webViewLink'
    );
    return files.map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      createdTime: f.createdTime,
      thumbnailLink: f.thumbnailLink || '',
      link: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
    }));
  }

  // URL rápida para miniatura. Si falla, la app llama a blob().
  async thumb(img, size = 400) {
    if (img.localUrl) return img.localUrl;
    if (img.thumbnailLink) return img.thumbnailLink.replace(/=s\d+$/, `=s${size}`);
    return this.blob(img);
  }

  // Descarga el archivo original con el token (sirve aunque no haya miniatura)
  async blob(img) {
    if (this.blobs.has(img.id)) return this.blobs.get(img.id);
    const res = await this.api(`${DRIVE}/files/${img.id}?alt=media&supportsAllDrives=true`, { raw: true });
    const url = URL.createObjectURL(await res.blob());
    this.blobs.set(img.id, url);
    return url;
  }

  link(img) {
    return img.link || `https://drive.google.com/file/d/${img.id}/view`;
  }

  async upload(file) {
    const meta = { name: file.name || `foto_${Date.now()}.jpg`, parents: [this.s.folderId] };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
    form.append('file', file);
    const f = await this.api(
      `${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,thumbnailLink,createdTime,webViewLink`,
      { method: 'POST', body: form }
    );
    return {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      createdTime: f.createdTime,
      thumbnailLink: f.thumbnailLink || '',
      link: f.webViewLink,
      localUrl: URL.createObjectURL(file),
    };
  }

  // Manda la imagen a la papelera de Drive (se puede recuperar durante 30 días).
  // Su fila en la hoja se conserva: si la recuperas, vuelve con su información.
  async remove(img) {
    await this.api(`${DRIVE}/files/${img.id}?supportsAllDrives=true&fields=id`, {
      method: 'PATCH',
      json: { trashed: true },
    });
    const url = this.blobs.get(img.id);
    if (url) URL.revokeObjectURL(url);
    this.blobs.delete(img.id);
  }

  // ---------- Hoja de datos ----------
  async ensureSheet() {
    if (this.sheetId) return this.sheetId;

    if (this.s.sheetId) {
      try {
        await this.api(`${SHEETS}/${this.s.sheetId}?fields=spreadsheetId`);
        this.sheetId = this.s.sheetId;
        return this.sheetId;
      } catch (e) {
        if (e.status !== 404 && e.status !== 403) throw e;
      }
    }

    const found = await this.listAll(
      `'${this.s.folderId}' in parents and name='${SHEET_NAME}' and mimeType='${SHEET_MIME}' and trashed=false`
    );
    let id = found[0]?.id;

    if (!id) {
      const f = await this.api(`${DRIVE}/files?supportsAllDrives=true&fields=id`, {
        method: 'POST',
        json: { name: SHEET_NAME, mimeType: SHEET_MIME, parents: [this.s.folderId] },
      });
      id = f.id;
      const meta = await this.api(`${SHEETS}/${id}?fields=sheets.properties`);
      const first = meta.sheets[0].properties.sheetId;
      await this.api(`${SHEETS}/${id}:batchUpdate`, {
        method: 'POST',
        json: {
          requests: [
            {
              updateSheetProperties: {
                properties: { sheetId: first, title: 'Catalogo', gridProperties: { frozenRowCount: 1 } },
                fields: 'title,gridProperties.frozenRowCount',
              },
            },
            { addSheet: { properties: { title: 'Campos', gridProperties: { frozenRowCount: 1 } } } },
          ],
        },
      });
      await this.api(`${SHEETS}/${id}/values:batchUpdate`, {
        method: 'POST',
        json: {
          valueInputOption: 'RAW',
          data: [
            { range: 'Catalogo!A1', values: [[...SYSTEM_COLS, ...BASE_FIELDS.map((f) => f.key)]] },
            { range: 'Campos!A1', values: [['clave', 'etiqueta', 'tipo', 'opciones']] },
          ],
        },
      });
    }

    this.sheetId = id;
    this.s.sheetId = id;
    this.persist();
    return id;
  }

  async loadCatalog() {
    const id = await this.ensureSheet();
    const p = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' });
    p.append('ranges', 'Catalogo!A1:ZZ');
    p.append('ranges', 'Campos!A1:D');
    const r = await this.api(`${SHEETS}/${id}/values:batchGet?${p}`);
    const [cat, campos] = r.valueRanges || [];

    const rows = cat?.values || [];
    this.headers = (rows[0] || []).map(String);
    const records = new Map();
    rows.slice(1).forEach((row, i) => {
      const obj = {};
      this.headers.forEach((h, j) => (obj[h] = row[j] ?? ''));
      if (obj.id_imagen) {
        obj._row = i + 2;
        records.set(String(obj.id_imagen), obj);
      }
    });

    const fields = (campos?.values || [])
      .slice(1)
      .filter((r) => r[0])
      .map(([key, label, type, options]) => ({
        key: String(key),
        label: String(label || key),
        type: String(type || 'text'),
        options: String(options || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }));

    return { fields, records };
  }

  async ensureHeaders(keys) {
    const required = [...SYSTEM_COLS, ...keys];
    const missing = required.filter((k) => !this.headers.includes(k));
    if (!missing.length) return;
    this.headers = [...this.headers, ...missing];
    await this.api(`${SHEETS}/${this.sheetId}/values/${encodeURIComponent('Catalogo!A1')}?valueInputOption=RAW`, {
      method: 'PUT',
      json: { values: [this.headers] },
    });
  }

  // prevId: id con el que estaba guardada la ficha si cambió de portada (la fila es la misma)
  async saveRecord(rec, fieldKeys, prevId) {
    const id = await this.ensureSheet();
    await this.ensureHeaders(fieldKeys);
    const row = this.headers.map((h) => (rec[h] === undefined || rec[h] === null ? '' : rec[h]));
    const key = prevId || rec.id_imagen;

    // Si la fila cambió de lugar (alguien editó la hoja a mano), la buscamos de nuevo
    if (rec._row) {
      const check = await this.api(`${SHEETS}/${id}/values/${encodeURIComponent(`Catalogo!A${rec._row}`)}`);
      if (String(check.values?.[0]?.[0] ?? '') !== key) {
        const { records } = await this.loadCatalog();
        rec._row = records.get(key)?._row;
      }
    }

    if (rec._row) {
      await this.api(
        `${SHEETS}/${id}/values/${encodeURIComponent(`Catalogo!A${rec._row}`)}?valueInputOption=RAW`,
        { method: 'PUT', json: { values: [row] } }
      );
      return { ...rec };
    }

    const r = await this.api(
      `${SHEETS}/${id}/values/${encodeURIComponent('Catalogo!A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: 'POST', json: { values: [row] } }
    );
    const m = /![A-Z]+(\d+)/.exec(r.updates?.updatedRange || '');
    return { ...rec, _row: m ? Number(m[1]) : undefined };
  }

  async saveFields(custom) {
    const id = await this.ensureSheet();
    await this.api(`${SHEETS}/${id}/values/${encodeURIComponent('Campos!A2:D1000')}:clear`, { method: 'POST', json: {} });
    if (custom.length) {
      await this.api(`${SHEETS}/${id}/values/${encodeURIComponent('Campos!A2')}?valueInputOption=RAW`, {
        method: 'PUT',
        json: { values: custom.map((f) => [f.key, f.label, f.type, (f.options || []).join(', ')]) },
      });
    }
    await this.ensureHeaders([...BASE_FIELDS, ...custom].map((f) => f.key));
  }
}
