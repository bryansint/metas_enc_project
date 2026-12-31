# 📋 Plan de Implementación: 07 — Auditoría y Ajuste Responsive Integral (Móvil, Tablet y Apps Script Iframe)

## 1. Contexto y Objetivo
- **Qué se busca resolver**: Corregir los problemas de diseño responsive detectados tras la auditoría del código actual en `src/`, asegurando una experiencia fluida, sin desbordamientos horizontales, sin zoom indeseado en iOS, con clases 100% compatibles con Tailwind CSS v3 CDN y estable dentro del `<iframe>` de Google Apps Script tanto en móviles pequeños (`320px–390px`) como en tablets y escritorio.
- **Hallazgos principales detectados en la auditoría**:
  1. **Clases de Tailwind v4 inexistentes en Tailwind CDN v3.4**: Se están usando `shadow-xs`, `backdrop-blur-xs` y `border-3` en `index.html` y `js_wizard.html` (en Tailwind v3 no compilan y dejan tarjetas sin sombra y el spinner sin borde).
  2. **`<iframe>` de Apps Script y teclado virtual**: `#wizard-nav-bar` usa `fixed inset-x-0 bottom-0` y el contenedor usa `min-h-screen` (`100vh`), lo que en iOS/Android dentro del iframe de GAS provoca saltos o tapado del contenido al abrir el teclado virtual, además de faltar `safe-area-inset-bottom`.
  3. **Zoom automático en iOS Safari**: Múltiples `<input>`, `<textarea>` y `<select>` usan `text-xs` (12px) o `text-sm` (14px); en iOS cualquier control menor a `16px` activa zoom automático al enfocar.
  4. **Desbordamientos y controles apretados en móviles (`320px–375px`)**:
     - Header (`#app-header`) apretado con títulos/nombres largos.
     - Buscador bíblico (`#step3-bible-query`) y fila de pasos (`#step5-paso-mes` + `#step5-btn-add`) en `flex` sin `min-w-0` ni apilado `flex-col sm:flex-row`.
     - Tarjetas de `#home-metas-list` con metadata y botones en una sola fila sin apilado móvil.
     - Botones `↑`, `↓`, `✕` de Fase 5 con área táctil por debajo de `36px–44px`.
     - Falta de `break-words` en textos largos de usuario y uso de `max-w-lg` fijo que no aprovecha tablet/escritorio.

## 2. Archivos Afectados
- `src/backend/Main.js` (Modificar)
- `src/frontend/styles.html` (Modificar)
- `src/frontend/index.html` (Modificar)
- `src/frontend/js_components.html` (Modificar)
- `src/frontend/js_wizard.html` (Modificar)
- `contexto.md` (Actualizar al finalizar)

## 3. Instrucciones Paso a Paso para el Agente Ejecutor

### Paso 1: Ajustar `viewport` en `src/backend/Main.js`
- **Ubicación**: Función `doGet()`, líneas 20-26 de `src/backend/Main.js`.
- **Acción**: Reemplazar `maximum-scale=1` por `viewport-fit=cover` para soportar móviles con *notch*/barra gestual sin bloquear zoom accesible:
  ```javascript
  return HtmlService.createTemplateFromFile('frontend/index')
    .evaluate()
    .setTitle(titulo)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  ```

### Paso 2: Blindar estilos base y anti-zoom iOS en `src/frontend/styles.html`
- **Ubicación**: `src/frontend/styles.html` (líneas 1-36).
- **Acción**: Mantener el bloque `<style>...</style>` balanceado y añadir:
  1. `overflow-x: hidden;` en `html, body` para evitar cualquier scroll lateral accidental.
  2. Regla anti-zoom en móvil:
     ```css
     @media (max-width: 639px) {
       input,
       textarea,
       select {
         font-size: 16px !important;
       }
     }
     ```
  3. Soporte de scroll táctil suave y áreas seguras:
     ```css
     .touch-scroll {
       -webkit-overflow-scrolling: touch;
     }

     .safe-bottom-pad {
       padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
     }
     ```

### Paso 3: Corregir layout responsive, clases Tailwind v3 y barra inferior en `src/frontend/index.html`
- **Ubicación**: `src/frontend/index.html`.
- **Acciones exactas**:
  1. **Reemplazar clases Tailwind v4 inválidas en v3**:
     - `backdrop-blur-xs` (línea 35) → `backdrop-blur-sm`.
     - `border-3` (línea 74, spinner de `#view-loading`) → `border-[3px]`.
     - Todas las ocurrencias de `shadow-xs` (líneas 103, 151, 185) → `shadow-sm`.
  2. **Contenedor raíz fluido y adaptable a tablet/desktop**:
     - En línea 32 (`#toast-container`): cambiar `max-w-lg` por `max-w-xl md:max-w-2xl px-3 sm:px-4` y `top-[max(0.75rem,env(safe-area-inset-top))]`.
     - En línea 40 (contenedor principal): cambiar `<div class="mx-auto flex min-h-screen max-w-lg flex-col bg-slate-50">` por:
       `<div class="mx-auto flex min-h-[100dvh] w-full max-w-xl md:max-w-2xl flex-col overflow-x-hidden bg-slate-50">`.
     - En línea 68 (`<main>`): cambiar `px-4 py-5` por `flex-1 px-3 py-4 sm:px-6 sm:py-6`.
  3. **Header `#app-header` compacto en móviles estrechos (`320px–375px`)** (líneas 42-65):
     - Usar `px-3 py-2.5 sm:px-6 sm:py-3`.
     - En `#header-user-controls`: asegurar `gap-1.5 sm:gap-2`.
     - En `#btn-nav-home`: usar `px-2.5 py-1.5 text-[11px] sm:text-xs min-h-[36px] whitespace-nowrap`.
     - En `#header-user-name`: cambiar `max-w-[85px]` a `max-w-[70px] sm:max-w-[140px]`.
  4. **Selector de usuario existente en `#view-welcome`** (línea 142):
     - En `#input-search-existing`: cambiar `text-sm` a `text-base sm:text-sm min-h-[44px]`.
     - En botones principales (`welcome-form button`, `#btn-new-meta`, `#btn-resume-draft`, `#btn-discard-draft`): asegurar `min-h-[44px]`.
  5. **Cambiar `#wizard-nav-bar` de `fixed` a `sticky bottom-0`** (líneas 192 y 231-251):
     - En `#view-wizard` (línea 192): cambiar `pb-24` a `flex flex-col pb-4 sm:pb-8` (o `space-y-4`), dejando el contenido fluido sin padding fantasma excesivo.
     - En `#wizard-nav-bar` (línea 231): cambiar `fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md` por:
       `sticky bottom-0 z-20 -mx-3 mt-5 border-t border-slate-200 bg-white/95 px-3 pt-3 safe-bottom-pad backdrop-blur-md sm:-mx-6 sm:px-6 sm:rounded-b-3xl`
     - Dentro de `#wizard-nav-bar`, cambiar `max-w-lg` a `max-w-xl md:max-w-2xl` y añadir `min-h-[46px]` a `#btn-wizard-prev`, `#btn-wizard-return-summary` y `#btn-wizard-next`.

### Paso 4: Mejorar descarga PDF móvil en `src/frontend/js_components.html`
- **Ubicación**: Función `downloadBase64Pdf()` (líneas 92-108 de `src/frontend/js_components.html`).
- **Acción**: Añadir soporte seguro para móviles iOS Safari dentro de iframe: tras crear el `Blob` y el `objectUrl`, intentar la descarga vía `<a download>`; detectar iOS (`/iPad|iPhone|iPod/.test(navigator.userAgent)`) y en ese caso abrir también `window.open(url, '_blank')` si fuera necesario o retrasar `URL.revokeObjectURL` a `10000` ms para que Safari alcance a leer el Blob antes de revocarlo.

### Paso 5: Ajustar todas las pantallas y pasos en `src/frontend/js_wizard.html`
- **Ubicación**: `src/frontend/js_wizard.html`.
- **Acciones exactas**:
  1. **Corrección global de clases Tailwind v3 dentro de `js_wizard.html`**:
     - Reemplazar todas las apariciones de `shadow-xs` → `shadow-sm`.
     - Reemplazar todas las apariciones de `backdrop-blur-xs` → `backdrop-blur-sm`.
     - Ajustar padding de tarjetas principales de los 7 pasos de `p-5` a `p-4 sm:p-6`.
  2. **Anti-zoom iOS (`text-base sm:text-sm`) en todos los controles de formulario**:
     - Aplicar `text-base sm:text-sm` en `#step2-declaracion`, `#step3-custom-confession`, `#step3-area-filter`, `#step3-bible-query`, `#step3-manual-cita`, `#step3-manual-texto`, `#step5-paso-texto`, `#step5-paso-mes` y `#step7-oracion`.
  3. **Fase 1 (`renderStep1_TituloArea`, líneas 77-115)**:
     - Cambiar el contenedor de chips de áreas de `flex flex-wrap gap-2` a `grid grid-cols-1 sm:grid-cols-2 gap-2`, dando a cada `.area-chip` `min-h-[44px] w-full justify-start` para que textos largos (como *Conexión con los Dones (Padres Espirituales)*) no deformen filas.
  4. **Fase 3 (`renderStep3_Versiculo`, líneas 237-325)**:
     - Lista de versículos: cambiar `max-h-72` a `max-h-[48dvh] sm:max-h-80 touch-scroll`.
     - Cabecera de cada tarjeta de versículo: añadir `flex-wrap` y asegurar `break-words` en texto y confesión, con `min-h-[36px]` en `.pick-verse-btn`.
     - Buscador RVR1960: cambiar `<div class="flex gap-2">` (línea 303) a `<div class="flex flex-col sm:flex-row gap-2">`, poniendo `w-full sm:flex-1 min-w-0` en `#step3-bible-query` y `w-full sm:w-auto min-h-[44px]` en `#step3-btn-search`.
  5. **Fase 4 (`renderStep4_Fecha`, líneas 402-442)**:
     - Botones rápidos: usar `grid grid-cols-1 sm:grid-cols-3 gap-2` con `min-h-[44px]` en `.quick-date-btn` y `min-h-[48px]` en `#step4-fecha`.
  6. **Fase 5 (`renderStep5_Pasos`, líneas 446-520)**:
     - Cambiar `<div class="flex gap-2">` (select de mes + botón añadir) a `<div class="flex flex-col sm:flex-row gap-2">`, con `w-full sm:flex-1 min-w-0 min-h-[44px]` en `#step5-paso-mes` y `w-full sm:w-auto min-h-[44px]` en `#step5-btn-add`.
     - En cada paso añadido: añadir `break-words` al contenedor del texto y agrandar los botones `↑`, `↓`, `✕` a `min-w-[36px] min-h-[36px] inline-flex items-center justify-center`.
  7. **Fase 6 (`renderStep6_Imagenes`, líneas 592-637)**:
     - En las miniaturas de previsualización: cambiar `h-36` a `aspect-[4/3] w-full` para mantener proporciones limpias en cualquier ancho de pantalla, y dar al botón `Quitar` `min-h-[32px] px-3`.
  8. **Fase 8 — Resumen Final (`renderSummaryView`, líneas 686-820)**:
     - Añadir `break-words` en título, declaración, versículo, confesión, pasos y oración.
     - En el bloque de imágenes (línea 695): cuando haya 2 imágenes usar `grid grid-cols-1 sm:grid-cols-2 gap-3` con `aspect-[4/3] w-full` (y `max-h-72 w-full object-cover` cuando haya 1 imagen).
     - En las acciones tras guardar (`#btn-summary-another` y `#btn-summary-home`, línea 754): cambiar `grid-cols-2` a `grid grid-cols-1 sm:grid-cols-2 gap-2.5` con `min-h-[44px]` en todos los botones.
  9. **Home — Listado de Metas (`openHomeView`, líneas 973-1020)**:
     - Cambiar el contenedor `#home-metas-list` en `index.html` (línea 187) de `space-y-3` a `grid grid-cols-1 md:grid-cols-2 gap-3` (cuando esté vacío el estado placeholder usará `md:col-span-2`).
     - Dentro de cada tarjeta de meta en `openHomeView`: añadir `break-words` en el título y cita, y cambiar la fila inferior (`flex items-center justify-between`) a `flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between`, dando a los botones `Ver / Editar` y `PDF` `flex-1 sm:flex-none min-h-[40px]`.

### Paso 6: Verificar `contexto.md` y sintaxis
- **Acción**:
  - Actualizar la sección de Frontend en `contexto.md` mencionando las mejoras responsive (`sticky` nav bar, `100dvh`, `viewport-fit=cover`, anti-zoom iOS y rejillas adaptativas).
  - Validar sintaxis localmente con Node (`vm.Script`) sobre los archivos editados (sin ejecutar `clasp` ni `deploy_completo.ps1`).

## 4. Criterios de Verificación y Calidad (Checklist para el Ejecutor)
- [ ] ¿Se eliminaron todas las ocurrencias de `shadow-xs`, `backdrop-blur-xs` y `border-3` incompatibles con Tailwind v3 CDN?
- [ ] ¿Todos los `<input>`, `<textarea>` y `<select>` tienen `>= 16px` en móvil (`text-base sm:text-sm` + media query) para evitar zoom automático en iOS?
- [ ] ¿No hay ningún desbordamiento horizontal al probar en ancho `320px`, `375px`, `430px`, `768px` y `1024px`?
- [ ] ¿La barra inferior `#wizard-nav-bar` usa `sticky bottom-0` con `safe-area-inset-bottom` y todos los botones táctiles cumplen al menos `36px–44px`?
- [ ] ¿Los archivos `.html` mantienen `<script>`/`</script>` y `<style>`/`</style>` perfectamente balanceados?
- [ ] **Recordatorio Deploy / Clasp**: NO ejecutar `clasp push` ni `scripts\deploy_completo.ps1`. Al finalizar, indicar al usuario que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` para actualizar `/dev` o `/exec` y verificar en su móvil.
