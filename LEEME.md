# Catálogo de imágenes

App instalable (PWA) para catalogar las imágenes de una carpeta de Google Drive.
Funciona en **Windows, Linux y Android** (y también en Mac/iPhone).

- Lee las imágenes directamente de una carpeta de tu Google Drive.
- Cada imagen tiene una **ficha**: título, precio, acuñación, año, descripción, categoría, etiquetas y los **campos que tú agregues**. Al abrirla se ve el detalle en texto; el botón **Editar** abre el formulario.
  (En la hoja, el título se guarda en la columna `leyenda`. Las columnas antiguas `codigo` y `autor` se conservan, pero la app ya no las muestra.)
- La información se guarda en una **hoja de Google Sheets** dentro de la misma carpeta
  (`Catálogo - datos (no borrar)`). Cada fila está ligada a su imagen por el **ID de Drive**,
  así que aunque cambies el nombre del archivo no se pierde la relación.
- **Buscador** (sin importar acentos ni mayúsculas) y **filtros** por categoría, etiquetas, año, precio,
  estado (con información / sin capturar) y por tus campos de tipo lista o Sí/No.
- Botón **Agregar**: **Tomar fotos** con la cámara dentro de la app o **Elegir archivos**. Sube las fotos a la carpeta y abre su ficha.
  Las fotos tomadas con la cámara de la app van directo a Drive: **no se guardan en la galería** del teléfono.
- **Varias fotos por ficha** (por ejemplo, frente y reverso). Al subir varias a la vez la app pregunta si son una sola
  ficha o una ficha por foto. En **Editar** puedes agregar más fotos, quitar alguna o elegir cuál es la **portada**
  (la que se ve en el catálogo). En el catálogo, las fichas con varias fotos muestran cuántas tienen.
- **Compresión de fotos** antes de subirlas, en el propio dispositivo (Ajustes → *Fotos nuevas*):
  - *Alta calidad* (predeterminada): hasta 2560 px por lado; una foto de celular de 4–8 MB queda en ~0.5–1 MB y se ve igual.
  - *Ligera*: hasta 1600 px por lado (~300 KB).
  - *Original*: sin cambios.
  Las fotos con transparencia y los formatos que el navegador no puede leer se suben sin cambios.
- **Exportar a CSV** desde Ajustes.
- **Modo demo** para probar sin cuenta de Google.

---

## 1. Crear el acceso de Google (una sola vez, ~10 minutos)

1. Entra a <https://console.cloud.google.com/> con tu cuenta de Google y crea un **proyecto nuevo**
   (por ejemplo "Catálogo").
2. Ve a **APIs y servicios → Biblioteca** y habilita:
   - **Google Drive API**
   - **Google Sheets API**
3. Ve a **Google Auth Platform** (o **Pantalla de consentimiento de OAuth**):
   - Tipo de usuario: **Externo**.
   - Nombre de la app: "Catálogo", tu correo como soporte y contacto.
   - En **Público / Usuarios de prueba** agrega **tu correo**.
   - Déjala en modo **Prueba** (no hace falta publicarla ni verificarla para uso personal).
4. Ve a **Clientes** (o **Credenciales → Crear credenciales → ID de cliente de OAuth**):
   - Tipo: **Aplicación web**.
   - **Orígenes de JavaScript autorizados**: agrega la dirección donde abrirás la app, por ejemplo:
     - `http://localhost:8080` (si la usas desde tu computadora)
     - `https://TU-USUARIO.github.io` (si la publicas en GitHub Pages, ver abajo)
   - No necesitas "URI de redireccionamiento".
5. Copia el **ID de cliente** (termina en `.apps.googleusercontent.com`) y guárdalo como variable
   del repositorio (ver sección 2). **No lo escribas en el código.**

> La primera vez Google mostrará "Google no verificó esta app". Es normal porque la app es tuya
> y está en modo prueba: pulsa **Continuar**.

**Permisos que pide la app**
- *Ver, editar, crear y borrar archivos de Google Drive* (`drive`): para mostrar las imágenes de la carpeta,
  subir nuevas, crear y editar la hoja de datos y **mandar a la papelera** las imágenes que borres desde la app.
  En la práctica la app solo toca la carpeta elegida y su hoja de datos. Lo que se borra queda 30 días en la
  papelera de Drive y se puede recuperar; su fila en la hoja se conserva, así que al recuperarla vuelve con su información.
- Si la app se actualizó y pide iniciar sesión otra vez, es porque cambió este permiso: acepta de nuevo.
- **¿Por qué pide reconectar?** Como la app no tiene servidor propio, Google le da permisos que duran **1 hora**.
  Al abrirla después de ese tiempo aparece **Conectar con Google** (un toque; ya no pide elegir la cuenta).
  Si el permiso vence con la app abierta, sale el aviso **Reconectar con Google**: al tocarlo, lo que estabas
  haciendo (guardar, subir fotos…) continúa sin perderse.

---

## 2. Dónde alojar la app

La app es solo un conjunto de archivos (HTML/CSS/JS), sin servidor propio. Google exige que se abra
desde una dirección `https://` o `http://localhost`.

### Opción A — GitHub Pages (recomendada: sirve para PC y Android)
1. Sube esta carpeta a un repositorio de GitHub.
2. Guarda el Client ID como variable: **Settings → Secrets and variables → Actions → pestaña Variables →
   New repository variable**. Nombre: `CATALOGO_CLIENT_ID`. Valor: tu Client ID.
3. Activa la publicación automática: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Publica: cada cambio en `main` se publica solo. Para republicar sin cambios (por ejemplo, después de
   cambiar la variable): pestaña **Actions → Publicar app → Run workflow**.
5. Tu app quedará en `https://TU-USUARIO.github.io/NOMBRE-REPO/`.
6. Agrega `https://TU-USUARIO.github.io` como origen autorizado (paso 1.4).

El archivo `.github/workflows/publicar.yml` escribe el Client ID en `config.js` **solo en la copia publicada**.
El `config.js` del repositorio se queda vacío. Si la variable existe, la app ya no muestra el campo del Client ID.

### Opción B — Solo en tu computadora
Con Python instalado, abre una terminal en esta carpeta y ejecuta:

```bash
python -m http.server 8080
```

Abre <http://localhost:8080> en Chrome o Edge. (En Android esta opción no aplica; usa la opción A.)

---

## 3. Instalarla como app

- **Windows / Linux (Chrome o Edge):** abre la dirección de la app y pulsa el ícono **Instalar**
  en la barra de direcciones (o menú ⋮ → *Instalar Catálogo*). Quedará en el menú Inicio / lanzador
  de aplicaciones y abrirá en su propia ventana.
- **Android (Chrome):** abre la dirección, menú ⋮ → **Instalar app** (o *Agregar a pantalla principal*).

### ¿Qué pasa si la página publicada falla o se borra?
La app instalada guarda una copia completa de sí misma en el dispositivo y **siempre abre con esa copia**.
Si la página publicada (GitHub Pages) está caída, da error o fue borrada, la app sigue abriendo y funcionando
con Google Drive. Cuando la página está disponible, la app descarga en segundo plano la versión nueva y la usa
**la siguiente vez que se abra**.

Aun así, el navegador podría borrar esa copia en casos raros (por ejemplo, si se borran los datos del navegador
o se desinstala la app), así que lo recomendable es **mantener la página publicada**. Tus imágenes y descripciones
nunca dependen de ella: viven en tu Google Drive.

---

## 4. Uso

1. Inicia sesión con Google y **elige la carpeta** con tus imágenes (puedes navegar o pegar el enlace de la carpeta).
2. La app crea la hoja `Catálogo - datos (no borrar)` en esa carpeta.
3. Toca una imagen para abrir su ficha, llena los datos y pulsa **Guardar** o **Guardar y siguiente**
   (atajo: `Ctrl+S`). Usa el filtro **Sin capturar** para ver las que faltan.
4. **Campos** (ícono ☰): agrega campos propios (texto, número, fecha, lista de opciones, Sí/No).
   Cada campo es una columna nueva en la hoja.
5. **Cámara**: la primera vez el navegador pide permiso para usarla. Si lo negaste, actívalo en el candado de la
   barra de direcciones (o en los permisos de la app instalada). Si la cámara de la app no abre, hay un botón para
   usar la cámara del sistema.
6. **Sincronizar** (ícono ↻): vuelve a leer la carpeta y la hoja (por ejemplo, si agregaste imágenes desde Drive).
7. Buscar: `Ctrl+K`.

### La hoja de datos
- Pestaña **Catalogo**: una fila por ficha. Columnas: `id_imagen` (la foto de portada), `archivo`, `enlace`,
  `actualizado`, `fotos_extra` (IDs de Drive de las demás fotos de la ficha, separados por coma) y luego un campo por columna.
  Las fotos adicionales están en la misma carpeta de Drive, pero la app no las muestra como fichas aparte.
  (En hojas creadas antes, la columna `fotos_extra` se agrega sola al final la primera vez que se guarda.)
- Pestaña **Campos**: la definición de tus campos personalizados.
- Puedes abrirla y corregir datos a mano; pulsa **Sincronizar** en la app después.
  No cambies la columna `id_imagen` ni los encabezados de la fila 1.

---

## Estructura del proyecto

```
index.html            Página principal
styles.css            Estilos (tema claro/oscuro automático, adaptable a celular)
config.js             Client ID opcional
manifest.webmanifest  Datos para instalar la app
sw.js                 Service worker (instalación y apertura sin conexión de la interfaz)
js/app.js             Interfaz: catálogo, filtros, ficha, campos, ajustes
js/drive.js           Inicio de sesión con Google, Drive y Sheets
js/camera.js          Cámara dentro de la app (las fotos no pasan por la galería)
js/demo.js            Modo demo (datos de ejemplo en el navegador)
js/fields.js          Definición de campos
js/util.js            Utilidades
icons/                Íconos de la app (cajón de fichero con una fotografía)
fonts/                Tipografías Newsreader e IBM Plex (licencia SIL OFL)
```
