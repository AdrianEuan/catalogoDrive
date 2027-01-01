// Cámara dentro de la app.
// Las fotos se quedan en la memoria de la app hasta que se suben a Drive: no se guardan
// en la galería ni en el almacenamiento del dispositivo.

export const cameraSupported = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);

const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

// Abre la cámara a pantalla completa. Devuelve las fotos tomadas (File[]); [] si se cancela.
// icons: { x, flip, torch } (SVG). fallback(): abre la cámara del sistema si esta no funciona.
export function openCamera({ title = 'Tomar fotos', icons = {}, fallback } = {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'cam-dlg';
    dlg.innerHTML = `
      <div class="cam">
        <div class="cam-view">
          <video playsinline muted autoplay></video>
          <div class="cam-flash"></div>
          <div class="cam-msg" id="cam-msg"><div class="spinner"></div><p>Abriendo la cámara…</p></div>
          <header class="cam-top">
            <button type="button" class="icon-btn" id="cam-close" title="Cerrar">${icons.x || '×'}</button>
            <span class="cam-title"></span>
            <button type="button" class="icon-btn" id="cam-torch" title="Linterna" hidden>${icons.torch || '⚡'}</button>
            <button type="button" class="icon-btn" id="cam-flip" title="Cambiar de cámara" hidden>${icons.flip || '⟲'}</button>
          </header>
        </div>
        <footer class="cam-bottom">
          <div class="cam-shots" id="cam-shots" data-empty="Las fotos se guardan solo en el catálogo, no en la galería del teléfono."></div>
          <div class="cam-controls">
            <span class="cam-count" id="cam-count"></span>
            <button type="button" class="cam-shutter" id="cam-shoot" title="Tomar foto" aria-label="Tomar foto" disabled></button>
            <button type="button" class="btn primary cam-done" id="cam-done" disabled>Listo</button>
          </div>
        </footer>
      </div>`;
    document.body.appendChild(dlg);

    const $ = (s) => dlg.querySelector(s);
    const video = $('video');
    const msg = $('#cam-msg');
    const shotsBox = $('#cam-shots');
    const shootBtn = $('#cam-shoot');
    const doneBtn = $('#cam-done');
    $('.cam-title').textContent = title;

    let stream = null;
    let track = null;
    let capturer = null;
    let facing = 'environment';
    let torchOn = false;
    let busy = false;
    let result = [];
    const shots = []; // { blob, url }

    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      stream = track = capturer = null;
      video.srcObject = null;
    };

    const showMsg = (html) => {
      msg.innerHTML = html;
      msg.hidden = false;
    };

    async function start() {
      stop();
      shootBtn.disabled = true;
      showMsg('<div class="spinner"></div><p>Abriendo la cámara…</p>');
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 4096 }, height: { ideal: 3072 } },
        });
      } catch (e) {
        const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
        const none = e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError';
        showMsg(`<p>${
          denied
            ? 'La app no tiene permiso para usar la cámara. Actívalo en el candado de la barra de direcciones (o en los permisos de la app) y vuelve a intentar.'
            : none
              ? 'No se encontró ninguna cámara en este dispositivo.'
              : 'No se pudo abrir la cámara.'
        }</p><div class="cam-msg-btns"><button type="button" class="btn" id="cam-retry">Reintentar</button>${
          fallback ? '<button type="button" class="btn" id="cam-sys">Usar la cámara del sistema</button>' : ''
        }</div>`);
        $('#cam-retry').onclick = start;
        if (fallback) $('#cam-sys').onclick = useFallback;
        return;
      }
      if (!dlg.open) return stop(); // se cerró mientras pedía permiso
      track = stream.getVideoTracks()[0];
      video.srcObject = stream;
      video.classList.toggle('mirror', (track.getSettings?.().facingMode || facing) === 'user');
      try {
        await video.play();
      } catch {}
      capturer = 'ImageCapture' in window ? new window.ImageCapture(track) : null;
      const caps = track.getCapabilities?.() || {};
      torchOn = false;
      $('#cam-torch').hidden = !caps.torch;
      $('#cam-torch').classList.remove('on');
      try {
        const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
        $('#cam-flip').hidden = cams.length < 2;
      } catch {}
      msg.hidden = true;
      shootBtn.disabled = false;
    }

    async function useFallback() {
      const files = await fallback();
      if (files?.length) {
        result = files;
        close(true);
      }
    }

    // Toma el cuadro que se ve en pantalla
    function frame() {
      const c = document.createElement('canvas');
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    }

    // Foto a resolución completa del sensor cuando el navegador lo permite (Chrome en Android).
    // Si sale con otra orientación que la vista previa, se usa el cuadro de la vista previa.
    async function grab() {
      if (capturer && track?.readyState === 'live') {
        try {
          const blob = await wait(capturer.takePhoto(), 8000);
          if (blob?.size) {
            const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
            const same = bmp.width >= bmp.height === video.videoWidth >= video.videoHeight;
            bmp.close?.();
            if (same) return blob;
          }
        } catch {}
      }
      return frame();
    }

    function paintShots() {
      shotsBox.innerHTML = shots
        .map((s, i) => `<button type="button" class="cam-shot" data-i="${i}" title="Quitar esta foto"><img src="${s.url}" alt=""><span>×</span></button>`)
        .join('');
      shotsBox.scrollLeft = shotsBox.scrollWidth;
      $('#cam-count').textContent = shots.length ? `${shots.length} foto${shots.length > 1 ? 's' : ''}` : '';
      doneBtn.disabled = !shots.length;
      doneBtn.textContent = shots.length ? `Listo (${shots.length})` : 'Listo';
    }

    async function shoot() {
      if (busy || !track) return;
      busy = true;
      shootBtn.disabled = true;
      shootBtn.classList.add('working');
      const fl = $('.cam-flash');
      fl.classList.remove('go');
      void fl.offsetWidth;
      fl.classList.add('go');
      try {
        const blob = await grab();
        if (!blob) throw new Error();
        shots.push({ blob, url: URL.createObjectURL(blob) });
        paintShots();
        navigator.vibrate?.(30);
      } catch {
        showMsg('<p>No se pudo tomar la foto. Intenta otra vez.</p>');
        setTimeout(() => (msg.hidden = true), 1800);
      } finally {
        busy = false;
        shootBtn.disabled = !track;
        shootBtn.classList.remove('working');
      }
    }

    function close(done) {
      if (done && !result.length) {
        const s = stamp();
        result = shots.map((x, i) => new File([x.blob], `foto_${s}_${i + 1}.jpg`, { type: 'image/jpeg', lastModified: Date.now() }));
      }
      if (!done && shots.length && !confirm(`¿Descartar ${shots.length === 1 ? 'la foto tomada' : `las ${shots.length} fotos tomadas`}?`)) return;
      dlg.close();
    }

    shotsBox.addEventListener('click', (e) => {
      const b = e.target.closest('.cam-shot');
      if (!b) return;
      const [s] = shots.splice(+b.dataset.i, 1);
      URL.revokeObjectURL(s.url);
      paintShots();
    });
    shootBtn.onclick = shoot;
    doneBtn.onclick = () => close(true);
    $('#cam-close').onclick = () => close(false);
    $('#cam-flip').onclick = () => {
      facing = facing === 'environment' ? 'user' : 'environment';
      start();
    };
    $('#cam-torch').onclick = async () => {
      try {
        await track.applyConstraints({ advanced: [{ torch: !torchOn }] });
        torchOn = !torchOn;
        $('#cam-torch').classList.toggle('on', torchOn);
      } catch {}
    };
    // Espacio o Enter toman la foto (en computadora)
    dlg.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && e.target === dlg) {
        e.preventDefault();
        shoot();
      }
    });
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(false);
    });
    dlg.addEventListener('close', () => {
      stop();
      shots.forEach((s) => URL.revokeObjectURL(s.url));
      dlg.remove();
      resolve(result);
    });

    dlg.showModal();
    dlg.focus();
    paintShots();
    start();
  });
}
