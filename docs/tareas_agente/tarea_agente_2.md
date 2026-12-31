# 📋 Plan de Implementación: Rediseño Profesional y Creativo del PDF (`PdfService.js`)

## 1. Contexto, Visión de Marketing y Objetivo
- **Diagnóstico del PDF actual**:
  - Visualmente luce como un recibo o volcado plano de base de datos: cajas blancas delgadas apelotonadas arriba, tipografía pequeña (`11.5px`), título en minúsculas sin jerarquía (`prosperidad meta`), imagen suelta sin marco ni integración, pasos separados por líneas discontinuas que cruzan toda la página dejando huecos vacíos, y ~35 % de espacio blanco muerto al final de la hoja A4.
  - El nombre del archivo descargado (`Meta_<titulo>.pdf`) ignora el nombre del participante.
- **Concepto Creativo (Dirección de Marketing — *"Póster / Carta de Fe Imprimible"*)**:
  - Transformar el PDF en un **Póster / Vision Board Juvenil** digno de imprimirse y pegarse en la pared o carpeta del adolescente para leerlo y orar cada día.
  - **Jerarquía y Color**:
    1. **Banner Hero Colorido (Full-width)** con paleta temática según el **Área** de la meta (ej. *Prosperidad*: Esmeralda + Dorado; *Fe*: Índigo + Dorado; *Ministerio*: Violeta + Ámbar; etc.), acento superior dorado (*Fe*), título protagonista en grande (`22px–24px`), badge de área y barra de identidad (`Participante` + `Fecha límite`).
    2. **Galería de Visualización integrada** justo debajo del Hero, enmarcada en un tarjetón suave con pie inspirador (*«La fe es la certeza de lo que se espera... Hebreos 11:1»*).
    3. **Bloque Protagonista — Declaración de Fe**: Fondo cálido (`#FFFBEB`), borde izquierdo grueso en dorado (`#F59E0B`), comillas tipográficas decorativas y texto destacado.
    4. **Semilla de la Palabra**: Tarjeta limpia tintada con la cita en píldora sólida y la **Confesión Personal** en caja blanca resaltada.
    5. **Plan de Acción sin líneas discontinuas largas**: Eliminar las rayas `border-bottom: dashed` de ancho completo. Reemplazarlas por **tarjetas compactas de pasos en rejilla de 2 columnas** (con `<table>` compatible con el motor PDF de Google Apps Script), cada una con su número en círculo de color, checkbox visual limpio y píldora de mes objetivo junto al texto.
    6. **Cierre Emocional — Mi Oración + Firma de Fe**: Tarjeta final acogedora con barra lateral de acento y pie institucional elegante (*Encuentro de Amistad • Hebreos 11:6*).
  - **Nombre del archivo PDF**: Combinar **Título de la meta + Nombre del usuario** (ej. `Meta_Prosperidad_Meta_-_Bryan.pdf`), evitando colisiones al descargar o compartir archivos entre chicos.

## 2. Archivos Afectados
- `src/backend/PdfService.js` (Modificar)
- `contexto.md` (Actualizar descripción de `PdfService.js` si aplica)

> **Restricción técnica crítica del motor PDF de Google Apps Script (`Blob.getAs(MimeType.PDF)`)**:
> El conversor HTML→PDF de Apps Script **NO** soporta de forma fiable `display: flex`, `display: grid`, `linear-gradient` ni propiedades CSS modernas complejas. Toda maquetación en columnas debe hacerse con **`<table>`**, colores sólidos hexadecimales, `border-radius`, `padding` generoso y `page-break-inside: avoid` en bloques.

## 3. Instrucciones Paso a Paso para el Agente Ejecutor

### Paso 1: Añadir helper DRY `slugifyPdfSegment_` y nuevo nombre de archivo en `generateMetaPdfBase64_`
- **Ubicación**: `src/backend/PdfService.js`, al inicio / dentro de `generateMetaPdfBase64_` (aprox. líneas 193-220).
- **Acción**:
  1. Crear helper reutilizable `slugifyPdfSegment_(value, fallback, maxLen)` que normalice tildes (`NFD`), sustituya caracteres no alfanuméricos por `_`, recorte guiones bajos sobrantes y respete capitalización limpia (o minúsculas/título según consistencia), usando `fallback` si queda vacío.
  2. En `generateMetaPdfBase64_(metaId)`:
     - Generar `titleSlug = slugifyPdfSegment_(meta.titulo, 'Mi_Meta', 36)`
     - Generar `userSlug = slugifyPdfSegment_(meta.nombreParticipante, 'Participante', 24)`
     - Asignar `fileName: 'Meta_' + titleSlug + '_-_' + userSlug + '.pdf'` (ej. `Meta_Prosperidad_Meta_-_Bryan.pdf`).

### Paso 2: Crear mapa de identidad visual por Área (`getPdfAreaTheme_`)
- **Ubicación**: `src/backend/PdfService.js` (nueva función helper antes de `buildMetaPdfHtml_`).
- **Acción**: Definir una tabla uniforme `PDF_AREA_THEMES` que asigne colores sólidos armónicos (primario oscuro para el Hero, secundario claro para fondos suaves, acento vibrante para badges y bordes) por cada una de las 9 áreas, con un tema por defecto (`#312E81` / `#EEF2FF` / `#4F46E5`):
  - `Salud Divina`: primario `#065F46`, claro `#ECFDF5`, acento `#10B981`, borde `#A7F3D0`
  - `Prosperidad`: primario `#1E3A8A`, claro `#EFF6FF`, acento `#F59E0B`, borde `#BFDBFE` (o `#0F766E` / `#F0FDFA` / `#F59E0B`)
  - `Ministerio y Encuentro`: primario `#4C1D95`, claro `#F5F3FF`, acento `#8B5CF6`, borde `#DDD6FE`
  - `Amor Incondicional y Perdón`: primario `#9D174D`, claro `#FDF2F8`, acento `#EC4899`, borde `#FBCFE8`
  - `Fe y Crecimiento Espiritual`: primario `#312E81`, claro `#EEF2FF`, acento `#6366F1`, borde `#C7D2FE`
  - `Familia Bendita`: primario `#92400E`, claro `#FFFBEB`, acento `#D97706`, borde `#FDE68A`
  - `Semillas de Salvación`: primario `#155E75`, claro `#ECFEFF`, acento `#06B6D4`, borde `#A5F3FC`
  - `Conexión con los Dones (Padres Espirituales)`: primario `#3730A3`, claro `#EEF2FF`, acento `#818CF8`, borde `#C7D2FE`
  - `Estudios / Personal`: primario `#1E293B`, claro `#F8FAFC`, acento `#3B82F6`, borde `#CBD5E1`

### Paso 3: Rediseñar `buildPdfImagesSection_(imageDataUrls, theme)`
- **Ubicación**: `src/backend/PdfService.js`, función `buildPdfImagesSection_` (aprox. líneas 45-70).
- **Acción**:
  - Envolver la(s) imagen(es) en una tarjeta tipo **marco de galería / Vision Board** (`background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; margin-bottom: 14px; page-break-inside: avoid;`).
  - Mantener imágenes con `max-height: 225px` (si es 1 imagen, centrada con ancho proporcional y pie discreto *"Visualización de fe — Hebreos 11:1"*) o tabla de 2 columnas con separación limpia (`padding: 0 6px`) si son 2 imágenes (`max-height: 185px`).

### Paso 4: Rediseñar el Plan de Acción (`buildPdfStepsHtml_(pasos, theme)`) sin líneas separadoras largas
- **Ubicación**: `src/backend/PdfService.js`, extraer de `buildMetaPdfHtml_` a una función helper limpia `buildPdfStepsHtml_(pasos, theme)`.
- **Acción**:
  - Reemplazar las filas con `border-bottom: 1px dashed` por **tarjetas individuales limpias organizadas en tabla de 2 columnas** (o 1 columna si solo hay 1 paso, y si es impar la última celda queda vacía sin borde):
    - Cada tarjeta de paso (`background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid <theme.acento>; border-radius: 8px; padding: 9px 11px;`) muestra:
      - Un badge circular/cuadrado redondeado con el número (`1`, `2`, ...) en color `theme.primario` con texto blanco + checkbox `&#9744;`.
      - El texto del paso en tipografía nítida (`12px`, `color: #0f172a`, `font-weight: bold` o seminegrita).
      - Si tiene `paso.mes`, una píldora compacta pegada debajo o al lado del texto (`display: inline-block; margin-top: 4px; background-color: <theme.claro>; color: <theme.primario>; border: 1px solid <theme.borde>; border-radius: 10px; padding: 2px 8px; font-size: 9.5px; font-weight: bold;`).
  - De este modo desaparece el efecto "lista vacía con rayas largas" y se aprovecha el ancho de la página A4 de forma moderna y equilibrada.

### Paso 5: Rediseñar `buildMetaPdfHtml_(meta, imageDataUrls)` con estética de Póster Editorial A4
- **Ubicación**: `src/backend/PdfService.js`, función `buildMetaPdfHtml_` (aprox. líneas 78-190).
- **Acción**:
  - Configurar `@page { size: A4; margin: 12mm; }` y tipografía base `12.5px`, `line-height: 1.55`.
  - **1. Banner Hero Colorido**:
    - Caja superior con `background-color: <theme.primario>`, `border-top: 5px solid #f59e0b`, `border-radius: 14px`, `padding: 18px 20px`, `color: #ffffff`, `margin-bottom: 14px`.
    - Fila de badges arriba: `ENCUENTRO DE AMISTAD • METAS CON FE` + badge brillante del Área (`theme.acento`).
    - Título de la meta en grande (`font-size: 23px; font-weight: bold; color: #ffffff; margin: 8px 0 12px 0;`) usando un helper pequeño `capitalizeFirst_(meta.titulo)` para evitar títulos visuales descuidados en minúsculas si el joven lo escribió todo en minúscula.
    - Barra inferior dentro o justo bajo el Hero (en tabla de 2 columnas con fondo semioscuro o píldoras blancas):
      - Izquierda: `Participante: <Nombre>`
      - Derecha: `Fecha límite: <Fecha formateada>`
  - **2. Bloque de Imágenes** (`buildPdfImagesSection_`).
  - **3. Bloque Declaración de Fe (Protagonista)**:
    - Fondo `#fffbeb`, `border: 1px solid #fde68a`, `border-left: 6px solid #f59e0b`, `border-radius: 10px`, `padding: 14px 16px`, `margin-bottom: 14px`.
    - Título de sección en `#b45309` + cita en `#78350f` a `14.5px` en negrita.
  - **4. Bloque Semilla de la Palabra**:
    - Fondo `theme.claro`, `border: 1px solid <theme.borde>`, `border-radius: 10px`, `padding: 14px 16px`, `margin-bottom: 14px`.
    - Cita bíblica en píldora sólida (`background-color: <theme.primario>; color: #ffffff;`), texto bíblico con buena respiración (`12px`), y si existe `versiculoPersonalizado`, recuadro blanco interior con `border-left: 4px solid <theme.acento>` destacando *"Mi Confesión Personal"*.
  - **5. Bloque Plan de Acción**:
    - Contenedor blanco limpio con título de sección + tarjetas de pasos en 2 columnas (`buildPdfStepsHtml_`).
  - **6. Bloque Oración Personal + Firma**:
    - Fondo `#f8fafc`, `border: 1px solid #cbd5e1`, `border-top: 4px solid <theme.acento>`, `border-radius: 10px`, `padding: 14px 16px`.
    - Texto de la oración + línea sutil inferior: *"Declarado y entregado a Dios por <Nombre> • Hebreos 11:6"*.
  - **7. Footer editorial**: Pie de página discreto y centrado al final del documento.

## 4. Criterios de Verificación y Calidad (Checklist para el Ejecutor)
- [ ] ¿El nombre del archivo PDF descargado incluye tanto el título de la meta como el nombre del participante (ej. `Meta_Prosperidad_Meta_-_Bryan.pdf`)?
- [ ] ¿Toda la maquetación en columnas del HTML del PDF usa `<table>` (sin `display: flex` o `grid`) para asegurar renderizado perfecto en `Blob.getAs(MimeType.PDF)` de Apps Script?
- [ ] ¿Se eliminaron las líneas discontinuas (`dashed`) de ancho completo en los pasos y se reemplazaron por tarjetas limpias en 2 columnas?
- [ ] ¿Todos los campos de usuario están escapados con `escapeHtmlPdf_` y no existen variables sin usar ni código duplicado?
- [ ] **Recordatorio Deploy / Clasp**: NO ejecutar `clasp push` ni `scripts\deploy_completo.ps1`. Al finalizar, indicar al usuario que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` para probar la descarga del nuevo PDF.
