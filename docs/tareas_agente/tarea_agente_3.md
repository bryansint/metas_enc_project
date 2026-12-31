# 📋 Plan de Implementación: Ajuste de 1 Sola Página A4 y Contraste Real de Colores en PDF (`PdfService.js`)

## 1. Contexto y Objetivo
- **Diagnóstico tras la prueba real en Google Apps Script (`Blob.getAs(MimeType.PDF)`)**:
  1. **Desbordamiento a 2 páginas**: Todo el contenido cabe en la página 1 excepto `.footer`, que salta solitario a una página 2 en blanco por ~20px de exceso vertical.
  2. **Pérdida de colores en fondos oscuros con texto blanco**: El conversor HTML→PDF de Apps Script elimina/blanquea los `background-color` oscuros con texto `#ffffff` (`.hero-banner`, `.badge-area`, `.verse-pill`, `.step-num-badge`), dejando el título en gris lavado sobre fondo blanco. En cambio, los **fondos tintados claros/medios con texto oscuro y bordes sólidos gruesos** (como `.faith-card` y `.section-card`) **sí se renderizan con todo su color**.
- **Qué se busca resolver**:
  - Garantizar que la meta quepa **en 1 sola página A4** (incluso con más pasos o texto moderadamente largo, mediante espaciado equilibrado y altura adaptativa de imagen).
  - Reemplazar las combinaciones fondo-oscuro/texto-blanco por **paletas pastel/medias de alto contraste con texto oscuro saturado**, logrando que el Hero Banner, los badges y los números de pasos luzcan realmente vivos, limpios y coloridos en el PDF final.

## 2. Archivos Afectados
- `src/backend/PdfService.js` (Modificar)

## 3. Instrucciones Paso a Paso para el Agente Ejecutor

### Paso 1: Enriquecer `PDF_AREA_THEMES` en `src/backend/PdfService.js`
- **Ubicación**: `DEFAULT_PDF_THEME` y `PDF_AREA_THEMES` (líneas 10-76 de `src/backend/PdfService.js`).
- **Acción**: Añadir en cada tema las propiedades `heroBg` (fondo tintado rico y visible en PDF) y `badgeBg` (fondo de píldora legible con texto oscuro `primario`), manteniendo `primario` (color oscuro de texto), `claro` (fondo muy suave), `acento` (borde/franja vibrante) y `borde`:
  - `DEFAULT_PDF_THEME`: `{ primario: '#312E81', heroBg: '#E0E7FF', claro: '#EEF2FF', badgeBg: '#C7D2FE', acento: '#4F46E5', borde: '#A5B4FC' }`
  - `'Salud Divina'`: `{ primario: '#065F46', heroBg: '#D1FAE5', claro: '#ECFDF5', badgeBg: '#A7F3D0', acento: '#10B981', borde: '#6EE7B7' }`
  - `'Prosperidad'`: `{ primario: '#1E3A8A', heroBg: '#DBEAFE', claro: '#EFF6FF', badgeBg: '#FEF3C7', acento: '#F59E0B', borde: '#93C5FD' }`
  - `'Ministerio y Encuentro'`: `{ primario: '#4C1D95', heroBg: '#EDE9FE', claro: '#F5F3FF', badgeBg: '#DDD6FE', acento: '#8B5CF6', borde: '#C4B5FD' }`
  - `'Amor Incondicional y Perdón'`: `{ primario: '#9D174D', heroBg: '#FCE7F3', claro: '#FDF2F8', badgeBg: '#FBCFE8', acento: '#EC4899', borde: '#F9A8D4' }`
  - `'Fe y Crecimiento Espiritual'`: `{ primario: '#312E81', heroBg: '#E0E7FF', claro: '#EEF2FF', badgeBg: '#C7D2FE', acento: '#6366F1', borde: '#A5B4FC' }`
  - `'Familia Bendita'`: `{ primario: '#92400E', heroBg: '#FEF3C7', claro: '#FFFBEB', badgeBg: '#FDE68A', acento: '#D97706', borde: '#FCD34D' }`
  - `'Semillas de Salvación'`: `{ primario: '#155E75', heroBg: '#CFFAFE', claro: '#ECFEFF', badgeBg: '#A5F3FC', acento: '#06B6D4', borde: '#67E8F9' }`
  - `'Conexión con los Dones (Padres Espirituales)'`: `{ primario: '#3730A3', heroBg: '#E0E7FF', claro: '#EEF2FF', badgeBg: '#C7D2FE', acento: '#6366F1', borde: '#A5B4FC' }`
  - `'Estudios / Personal'`: `{ primario: '#1E293B', heroBg: '#E2E8F0', claro: '#F8FAFC', badgeBg: '#CBD5E1', acento: '#3B82F6', borde: '#94A3B8' }`

### Paso 2: Añadir altura adaptativa de imagen para asegurar 1 página A4 en `buildPdfImagesSection_`
- **Ubicación**: `buildPdfImagesSection_(imageDataUrls, theme, compactMode)` (líneas 155-182 de `src/backend/PdfService.js`).
- **Acción**:
  - Añadir parámetro booleano `compactMode` (cuando haya `>= 5` pasos o textos largos en declaración/oración/versículo > 650 caracteres en total).
  - Ajustar las alturas máximas para garantizar que todo el contenido quepa en 1 sola página A4:
    - 1 imagen: `max-height: 165px` normal / `125px` en `compactMode` (antes `225px`).
    - 2 imágenes: `max-height: 145px` normal / `115px` en `compactMode` (antes `185px`).
  - Mantener estilo limpio en `.vision-board-card` (`padding: 9px 11px; margin-bottom: 9px;`).

### Paso 3: Usar alto contraste legible en `buildPdfStepCardCell_`
- **Ubicación**: `buildPdfStepCardCell_(paso, stepNum, theme)` (líneas 191-218 de `src/backend/PdfService.js`).
- **Acción**:
  - Reemplazar el fondo oscuro de `.step-num-badge` (`background-color: theme.primario; color: #ffffff`) por fondo tintado visible con borde y texto oscuro:
    `background-color: theme.claro; color: theme.primario; border: 1.5px solid theme.acento;`
  - Compactar padding de `.step-card` (`padding: 7px 9px`) y `border-spacing: 5px` en `.steps-grid`.

### Paso 4: Ajustar layout de 1 página y colores reales en `buildMetaPdfHtml_`
- **Ubicación**: `buildMetaPdfHtml_(meta, imageDataUrls)` (líneas 247-377 de `src/backend/PdfService.js`).
- **Acciones exactas**:
  1. Calcular `compactMode` antes de construir el HTML:
     ```javascript
     const totalTextLen =
       String(meta.declaracion || '').length +
       String(meta.versiculoTexto || '').length +
       String(meta.versiculoPersonalizado || '').length +
       String(meta.oracion || '').length;
     const compactMode = pasos.length >= 5 || totalTextLen > 650;
     ```
  2. **Márgenes A4 y escala vertical compacta (1 página)**:
     - `@page { size: A4; margin: 9mm 10mm; }` (antes `12mm`).
     - `body { font-size: 11.5px; line-height: 1.42; }`.
     - Reducir `margin-bottom` entre tarjetas a `9px` (`7px` si `compactMode`).
     - Compactar `padding` de tarjetas a `10px 13px` (`8px 12px` si `compactMode`).
  3. **Hero Banner colorido con texto oscuro de alto contraste** (en lugar de fondo oscuro + texto blanco que Apps Script blanquea):
     - `.hero-banner`: `background-color: theme.heroBg; border: 1.5px solid theme.borde; border-top: 5px solid theme.acento; border-radius: 12px; padding: 12px 16px; margin-bottom: 9px;`
     - `.badge-event`: `background-color: #ffffff; color: theme.primario; border: 1px solid theme.borde;`
     - `.badge-area`: `background-color: theme.badgeBg; color: theme.primario; border: 1px solid theme.acento;`
     - `.meta-title`: `font-size: 20px; font-weight: bold; color: theme.primario; margin: 5px 0 8px 0; line-height: 1.2;`
     - `.hero-info-bar`: `border-top: 1px solid theme.borde; padding-top: 6px;` con `.hero-info-cell` en `color: #334155;` y `.hero-pill` en `background-color: #ffffff; color: #0f172a; border: 1px solid theme.borde; padding: 2px 9px;`.
  4. **Cita bíblica (`.verse-pill`) visible y colorida**:
     - Usar `background-color: theme.badgeBg; color: theme.primario; border: 1px solid theme.acento;` en lugar de texto blanco sobre fondo oscuro.
  5. **Eliminar el `.footer` suelto externo que provocaba la página 2**:
     - Integrar el lema dentro de `.prayer-signature` (al pie de `.prayer-card`):
       `Declarado y entregado a Dios por <strong>[Nombre]</strong> &bull; Encuentro de Amistad &bull; <em>Hebreos 11:6 &mdash; Sin fe es imposible agradar a Dios</em>`
     - De este modo no hay ningún elemento huérfano que empuje una segunda página vacía.

## 4. Criterios de Verificación y Calidad (Checklist para el Ejecutor)
- [ ] ¿Todos los badges, el Hero Banner y los números de pasos usan fondos tintados + texto oscuro de alto contraste (sin `color: #ffffff` sobre fondos oscuros)?
- [ ] ¿Se eliminó el `.footer` externo y se ajustaron márgenes/alturas (`@page 9mm 10mm`, imagen máx `165px`/`125px`) para que el documento completo quepa en **1 sola página A4**?
- [ ] ¿Sigue manteniéndose el diseño en 2 columnas para pasos, el nombre del archivo `Meta_<Titulo>_-_<Usuario>.pdf` y el escape HTML (`escapeHtmlPdf_`)?
- [ ] ¿Cero variables declaradas sin usar y sintaxis V8 limpia?
- [ ] **Recordatorio Deploy / Clasp**: NO ejecutar `clasp push` ni `scripts\deploy_completo.ps1`. Indicar al usuario al finalizar que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` para generar y verificar el PDF en 1 sola página.
