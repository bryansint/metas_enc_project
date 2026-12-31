# Arquitectura del Sistema — Metas Encuentro

## 1. Visión General de la Arquitectura
El sistema sigue una arquitectura **Serverless Monolítica Modular** sobre **Google Apps Script (GAS)** desplegada como **Web App** (`ANYONE_ANONYMOUS`, ejecutada como `USER_DEPLOYING`), utilizando:

- **Google Sheets** (hoja de cálculo existente cuyo `SPREADSHEET_ID` configura el líder) como base de datos relacional ligera.
- **Google Drive** (carpeta dedicada cuyo `DRIVE_FOLDER_ID` configura el líder o crea el inicializador) como almacenamiento binario para las imágenes de visualización (1–2 por meta).
- **Frontend SPA Mobile-First** servido mediante `HtmlService` (HTML5 + Tailwind CSS + JavaScript modular), con flujo guiado por fases (*wizard*).
- **Servicios externos**: Consulta HTTP saliente (`UrlFetchApp`) a API bíblica en **Reina-Valera 1960 (RVR1960)** con caché y respaldo manual.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    MÓVIL DEL ADOLESCENTE (Navegador)                    │
│  HtmlService SPA (Tailwind CSS + Vanilla JS Modular)                    │
│  - Identificación + localStorage (recuerda usuario + borrador local)    │
│  - Wizard 7 Fases + Resumen Editable + Compresión de Imágenes (<canvas>)│
│  - Descarga directa de PDF (Base64 -> Blob)                             │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ google.script.run (RPC Asíncrono)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  BACKEND GOOGLE APPS SCRIPT (V8 Runtime)                │
│  Main.js (Controlador WebApp & API RPC + Guard APP_ACTIVA)              │
│   ├── Config.js (ScriptProperties + Hoja Config cacheada)               │
│   ├── Database.js (CRUD DRY en Sheets + LockService)                    │
│   ├── CatalogoVersiculos.js (8 áreas base + Estudios/Personal)          │
│   ├── BibleService.js (UrlFetchApp RVR1960 + CacheService)              │
│   ├── DriveService.js (Guardar/Leer imágenes Base64 en Drive)           │
│   └── PdfService.js (Plantilla HTML A4 -> Blob PDF)                     │
└───────────┬───────────────────────────────┬─────────────────────────────┘
            │                               │
            ▼                               ▼
┌───────────────────────────┐   ┌─────────────────────────────────────────┐
│       GOOGLE SHEETS       │   │              GOOGLE DRIVE               │
│  - Config                 │   │  Carpeta: Metas_Encuentro_Imagenes      │
│  - Participantes          │   │  - img_<metaId>_1.jpg                   │
│  - Metas                  │   │  - img_<metaId>_2.jpg                   │
└───────────────────────────┘   └─────────────────────────────────────────┘
```

---

## 2. Estructura de Directorios y Módulos (`src/`)

Se respeta la separación configurada en `.clasp.json` (`"rootDir": "./src"`):

```text
src/
├── appsscript.json                  # Manifiesto V8, webapp ANYONE_ANONYMOUS y scopes OAuth
├── backend/
│   ├── Config.js                    # Constantes, ScriptProperties y estado APP_ACTIVA
│   ├── Database.js                  # Abstracción DRY para Google Sheets + LockService + Setup
│   ├── CatalogoVersiculos.js        # Semillas de la Palabra (8 áreas + personalizada)
│   ├── BibleService.js              # Buscador RVR1960 vía UrlFetchApp + CacheService
│   ├── DriveService.js              # Subida y lectura segura de imágenes en Google Drive
│   ├── PdfService.js                # Generación de PDF imprimible (A4) desde HTML
│   └── Main.js                      # doGet, include(), endpoints públicos y validaciones
└── frontend/
    ├── index.html                   # Shell SPA, Tailwind CDN, Welcome/Login y contenedores
    ├── styles.html                  # CSS personalizado (animaciones, print/scroll, wizard)
    ├── js_state.html                # Estado único (AppState), localStorage y autoguardado
    ├── js_api.html                  # Wrapper Promise sobre google.script.run
    ├── js_components.html           # Helpers DRY: toasts, compresor <canvas>, escapeHtml
    └── js_wizard.html               # Lógica de las 7 fases, resumen editable, PDF y mis metas
```

> **Nota sobre compilación local (`deploy_completo.ps1`):** Todo archivo `.js` en `src/backend/` y todo bloque `<script>` / `<style>` en `src/frontend/*.html` se valida sintácticamente con `vm.Script` en Node.js. Por ello, cada parcial `.html` debe tener sus etiquetas `<script>...</script>` o `<style>...</style>` balanceadas de forma independiente.

---

## 3. Modelo de Datos en Google Sheets

Para evitar acoplamientos y facilitar tanto la escritura concurrente (15–20 móviles el sábado) como el futuro **Panel de Admin del Líder**, el libro de Google Sheets tendrá **3 pestañas**:

### 3.1. Pestaña `Config`
| Columna | Descripción | Ejemplo |
| :--- | :--- | :--- |
| `clave` | Nombre del parámetro | `APP_ACTIVA` |
| `valor` | Valor textual o booleano | `TRUE` |
| `descripcion` | Nota legible para el líder | `TRUE permite crear metas; FALSE cierra la web` |

Claves iniciales creadas por `inicializarSistema()`:
- `APP_ACTIVA`: `TRUE` (cambiándolo a `FALSE` en la hoja se bloquea la entrada al instante con un mensaje amable).
- `MENSAJE_CIERRE`: Texto que se muestra cuando `APP_ACTIVA` es `FALSE`.
- `TITULO_ENCUENTRO`: `Encuentro de Amistad — Metas con Fe`.
- `DRIVE_FOLDER_ID`: ID de la carpeta de Drive donde se guardan las imágenes.

### 3.2. Pestaña `Participantes`
| Columna | Tipo | Descripción |
| :--- | :--- | :--- |
| `participantId` | String (`P-<uuid corto>`) | Identificador único del joven |
| `nombre` | String | Nombre del participante (normalizado para evitar espacios extra) |
| `fechaRegistro` | ISO String | Fecha/hora de alta inicial |
| `ultimoAcceso` | ISO String | Última vez que entró o creó una meta |

### 3.3. Pestaña `Metas`
| Columna | Tipo | Descripción |
| :--- | :--- | :--- |
| `metaId` | String (`M-<timestamp>-<rand>`) | Identificador único de la meta |
| `participantId` | String | FK hacia `Participantes.participantId` |
| `nombreParticipante` | String | Desnormalizado para lectura humana directa en Excel/Sheets |
| `area` | String | Área elegida (ej. `Salud Divina`, `Estudios / Personal`, etc.) |
| `titulo` | String | Título / Nombre de la meta |
| `declaracion` | String | Declaración en tiempo presente (*«Tengo...»*) |
| `versiculoCita` | String | Cita bíblica (ej. `Filipenses 4:13` o `Salmos 23:1`) |
| `versiculoTexto` | String | Texto bíblico (del catálogo, buscador RVR1960 o manual) |
| `versiculoPersonalizado` | String | Confesión en primera persona (si aplica) |
| `fechaLimite` | String (`YYYY-MM-DD`) | Fecha de finalización |
| `pasosJson` | JSON String | Array de `{ texto: string, mesObjetivo: string }` |
| `imagen1Id` | String | ID de archivo en Google Drive (obligatoria al menos 1 o opcional si decide no subir? Permitimos 1–2; si es requerida al menos 1 o libre, validamos 0–2 o 1–2 en UI) |
| `imagen2Id` | String | ID de segunda imagen en Google Drive (opcional) |
| `oracion` | String | Oración personal escrita libremente |
| `estado` | String | `ACTIVA` (preparado para futura evolución: `CUMPLIDA`, etc.) |
| `fechaCreacion` | ISO String | Timestamp de creación |
| `fechaActualizacion` | ISO String | Timestamp de última edición |

> **¿Por qué almacenar las imágenes en Drive y no Base64 en Sheets?**
> Las celdas de Google Sheets tienen un límite estricto de **50.000 caracteres**. Una foto tomada desde un móvil moderno ocupa varios megabytes. Comprimiendo la imagen en el navegador (`<canvas>` a máximo `1000px` de ancho, JPEG calidad `0.78`, ~80–180 KB) y guardándola en Drive, la hoja se mantiene ligera, rápida y sin riesgo de desbordamiento.

---

## 4. Flujo de Usuario y Máquina de Estados (Frontend)

1. **Pantalla Gatekeeper (`APP_ACTIVA = FALSE`)**:
   - Si el líder cerró el formulario desde Sheets, la app muestra únicamente una pantalla de cierre amigable con `MENSAJE_CIERRE`.
2. **Pantalla de Identificación (Solo si no está en `localStorage`)**:
   - Campo simple: *"¿Cómo te llamas?"* + botón **"Empezar mis metas"**.
   - Enlace secundario discreto: **"¿Ya entraste desde otro móvil?"** → despliega la lista de nombres ya registrados en `Participantes` para seleccionar su propio perfil sin duplicar registros.
   - Al identificarse, se guarda `{ participantId, nombre }` en `localStorage`. Si cierra y vuelve a abrir en el mismo móvil, entra directo al tablero/wizard sin volver a pedirle el nombre.
3. **Pantalla Home del Participante (si ya tiene metas) / Inicio directo del Wizard (si es nuevo)**:
   - Muestra saludo personalizado (*"¡Hola, [Nombre]!"*), botón principal **"+ Crear nueva meta"** y listado rápido de sus metas ya guardadas (para reabrir el resumen, editarlas o volver a descargar su PDF).
4. **Wizard de 7 Fases (Progresivo, 1 paso a la vez)**:
   - **Fase 1 — Título y Área**: Nombre de la meta + selector visual por chips de las áreas (las 8 de `VERSÍCULOS SEGÚN ÁREA.pdf` + `Estudios / Personal`).
   - **Fase 2 — Declaración de Fe**: Redactar la proyección en tiempo presente (con recordatorio visual de empezar por *"Tengo..."* o *"Soy..."*).
   - **Fase 3 — Versículo de Respaldo**: Dos pestañas claras:
     - *Elegir de Semillas*: filtrado sugerido por el Área elegida, mostrando cita + versículo + declaración personalizada (con opción de usarla o ajustarla).
     - *Buscar versículo*: buscador simple por cita (ej. `Filipenses 4:13`, `Sal 23:1`) que consulta RVR1960 en internet vía backend; además permite editar o pegar manualmente si la red/API no encuentra una cita compuesta.
   - **Fase 4 — Fecha de Finalización**: Selector de fecha (con accesos rápidos divertidos tipo *"En 3 meses"*, *"En 6 meses"*, *"Fin de año"*, *"Otra fecha"*).
   - **Fase 5 — Pasos para Alcanzarla**: Constructor dinámico de pasos (añadir/quitar/reordenar pasos) con selector opcional de mes objetivo (*Enero..Diciembre* o *"Cada semana"*).
   - **Fase 6 — Imagen de Visualización**: Subir **1 o máximo 2 imágenes** desde la galería o cámara del móvil, con previsualización inmediata y compresión automática en cliente.
   - **Fase 7 — Oración Personal**: Área de texto libre e inspiradora para escribir su oración a Dios.
5. **Resumen Final Interactivo**:
   - **Cabecera visual prioritaria**: **Título de la meta** (y Área) seguido inmediatamente de **las imágenes de visualización (1 o 2)** al principio del todo, tal como se especificó.
   - Debajo: Declaración de fe, Versículo (+ confesión personalizada), Fecha límite, Lista de Pasos y Oración personal.
   - Cada bloque tiene un botón limpio **"Editar"** que permite saltar directamente a esa fase (o editar inline) y volver al Resumen sin perder el resto de datos.
   - Al pulsar **"Guardar Meta"**: persiste en Sheets + Drive, limpia el borrador de `localStorage` y desbloquea las acciones finales:
     - **"Descargar mi Meta en PDF"** (descarga directa en el móvil para imprimir en casa).
     - **"Crear otra meta"** (reinicia el wizard manteniendo al usuario identificado).
     - **"Ver mis metas"** (lista sus metas guardadas).

---

## 5. Concurrencia, Seguridad y Cierre del Sábado

- **Concurrencia**: Todas las operaciones de escritura (`registrarParticipante`, `guardarMeta`) usan `LockService.getScriptLock().waitLock(15000)` para garantizar que 20 jóvenes guardando a la vez no sobrescriban filas ni corrompan datos.
- **Privacidad y Saneamiento**: Escape HTML (`escapeHtml`) tanto en el DOM del cliente como al construir la plantilla HTML del PDF para prevenir inyecciones.
- **Validación de Imágenes**: Se limita estrictamente a máximo 2 imágenes por meta, formatos `image/jpeg`, `image/png`, `image/webp`, y peso reducido en cliente antes de enviar por `google.script.run` (que tiene límite de payload RPC).
- **Cierre / Veto tras el sábado**:
  1. **Cierre inmediato (suave)**: Cambiar `APP_ACTIVA` a `FALSE` en la hoja `Config`. Cualquier recarga o intento de guardado se bloquea en servidor y muestra la pantalla de cierre.
  2. **Cierre definitivo**: Archivar/despublicar la implementación de Web App desde el panel de Apps Script.

---

## 6. Preparación para Fase 2 (Futuro Panel Admin del Líder)
Sin construir todavía la vista de administración, la arquitectura ya deja lista la base:
- `Metas` incluye `participantId` + `nombreParticipante` + `estado` + `fechaCreacion`.
- `DriveService` almacena las imágenes con referencia directa en `imagen1Id` / `imagen2Id`.
- En el futuro bastará añadir un parámetro `?page=admin` (protegido con clave del líder en `Config`) y una función de lectura paginada en `Database.js` para listar, filtrar por joven/área y orar por cada meta.
