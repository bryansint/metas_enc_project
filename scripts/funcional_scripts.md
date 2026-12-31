# Documentación Funcional de Scripts (`scripts/`)

Esta carpeta centraliza los scripts de automatización del proyecto **Google Apps Script**. Están diseñados para ser **portables**, de modo que puedan copiarse directamente a otros proyectos con estructura similar (con `.clasp.json` y `"rootDir": "./src"`).

---

## 1. Convenciones de creación y mantenimiento de scripts

Para mantener coherencia, fiabilidad y portabilidad entre ordenadores y proyectos, todo script en `scripts/` sigue estas reglas:

1. **Lenguaje y compatibilidad**
   - Scripts en **PowerShell (`.ps1`)** compatibles con Windows PowerShell 5.1+.
   - Al crear nuevos archivos `.ps1`, guardarlos en **UTF-8 con BOM** si contienen tildes o caracteres especiales (`á`, `é`, `í`, `ó`, `ú`, `ñ`).
2. **Ejecución en ventana nueva**
   - Los scripts interactivos o de proceso largo aceptan el parámetro `[switch]$EnVentanaNueva`.
   - Si se invocan sin ese flag, se relanzan automáticamente en una **ventana nueva de PowerShell** usando `Start-Process` y `$PSCommandPath` (así el script funciona aunque se renombre el archivo).
   - Al terminar (con éxito o con error), la ventana permanece abierta esperando `Read-Host "Pulsa ENTER para cerrar esta ventana"`.
3. **Portabilidad entre proyectos (sin rutas fijas)**
   - Nunca hardcodear rutas locales de un ordenador o usuario concreto.
   - Resolver la raíz del proyecto dinámicamente (`Resolve-ProyectoDir`) buscando `.clasp.json`, `package.json` o `.git` en la carpeta del script o en su carpeta padre.
   - Leer `rootDir` desde `.clasp.json` para localizar el código fuente (`./src` u otra carpeta según el proyecto).
4. **Refresco automático del `PATH`**
   - Incluir `Update-PathSesion` para recargar las variables `Path` de `Machine` y `User` del registro de Windows (más rutas estándar de Node.js, npm y Git), evitando fallos si la terminal padre tenía un `PATH` antiguo.
5. **Progreso paso a paso e informe final**
   - Mostrar encabezados numerados (`[Paso X/Y]`), prefijos claros (`[OK]`, `[INFO]`, `[AVISO]`, `[ERROR]`) y una **tabla resumen final** con el estado de cada fase.
6. **Validación previa antes de desplegar**
   - Ningún script de despliegue debe subir cambios a GitHub o Apps Script si falla el testeo/compilación previa.
7. **Mantenimiento de esta guía**
   - Cada vez que se cree, renombre o modifique un script en `scripts/`, se debe actualizar su ficha correspondiente en este archivo.

---

## 2. Scripts disponibles

### `preparar_instalacion_local.ps1`
Prepara desde cero un ordenador nuevo (o un entorno sin configurar) para trabajar con el proyecto de Google Apps Script.

- **Cuándo usarlo:** Al cambiar de ordenador, formatear el equipo, inicializar un nuevo proyecto o incorporar un nuevo puesto de desarrollo.
- **Parámetros opcionales:** `-EnVentanaNueva`, `-ProyectoDir <ruta>`.
- **Flujo paso a paso (7 pasos):**
  1. **Archivos del proyecto:** Comprueba `.clasp.json` (muestra `scriptId` y `rootDir`).
  2. **Repositorio Git y rama (`main`):** Recupera la URL remota `origin` y el nombre completo del repositorio (`usuario/repo`), comprueba que la rama sea `main` (permitiendo cambiarla si es otra) y pide confirmación con flechas para asegurar que estás en el repositorio correcto (o cambiar `origin` / inicializar Git si falta).
  3. **Node.js y npm:** Verifica si están instalados; si faltan, instala `OpenJS.NodeJS.LTS` mediante `winget` y refresca el `PATH` en la sesión.
  4. **`@google/clasp`:** Verifica si `clasp` está disponible; si falta, ejecuta `npm install -g @google/clasp`.
  5. **Dependencias locales:** Si el proyecto tiene `package.json`, ejecuta `npm install` (si no, lo omite).
  6. **Sesión de Google (`clasp login`):** Comprueba `%USERPROFILE%\.clasprc.json`; si no existe, lanza `clasp login` para autenticar en el navegador.
  7. **Verificación de conexión:** Si existen `.clasp.json` y `.clasprc.json`, ejecuta `clasp status` para confirmar el acceso al proyecto de Apps Script.
- **Cómo ejecutarlo:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\preparar_instalacion_local.ps1
  ```

---

### `deploy_completo.ps1`
Realiza una comprobación/compilación local del código Apps Script (backend y frontend) y permite elegir **al arrancar** entre dos flujos: **GitHub + Apps Script (CLASP)** o **Solo Apps Script (CLASP)** (omitiendo GitHub para despliegues rápidos).

- **Cuándo usarlo:** Cada vez que quieras validar los cambios y desplegarlos en Google Apps Script (`clasp push` / `clasp deploy`), ya sea versionando antes en GitHub o subiendo directamente a CLASP.
- **Parámetros opcionales:** `-EnVentanaNueva`, `-ProyectoDir <ruta>`, `-MensajeCommit "<texto>"`, `-SoloClasp`.
- **Flujo paso a paso (selección inicial + 6 pasos):**
  0. **Selección inicial de flujo:** Menú interactivo con flechas al iniciar la ventana para elegir entre **GitHub + Apps Script (CLASP)**, **Solo Apps Script (CLASP)** (también seleccionable directo con `-SoloClasp`) o **Salir** (cierra sin aplicar cambios mostrando el resumen).
  1. **Herramientas y configuración:** Comprueba `node`, `clasp` (y `git` si se eligió GitHub) y valida `.clasp.json` para obtener `scriptId` y `rootDir`.
  2. **Testeo / Compilación (Backend y Frontend):**
     - Valida todos los `.json` de la carpeta fuente (`rootDir`, por ejemplo `src/appsscript.json`).
     - Compila sintácticamente con `node` (`vm.Script`) todos los archivos `.js` y `.gs` del backend.
     - Comprueba el balanceo de etiquetas `<script>` y `<style>` en todos los `.html` del frontend y compila todos sus bloques `<script>` inline soportando scriptlets de Apps Script (`<? ... ?>`, `<?= ... ?>`, `<?!= ... ?>`).
     - Si existe `package.json` con scripts `build` o `test`, también los ejecuta (`npm run build`, `npm test`).
     - *Si hay algún error, detiene el proceso inmediatamente sin subir nada.*
  3. **Subida completa al repositorio GitHub *(se omite si elegiste Solo CLASP)*:**
     - Si elegiste **Solo CLASP**, muestra el `scriptId` y `rootDir` destino, registra GitHub como `OMITIDO` y pasa directo al Paso 4.
     - Si elegiste **GitHub + CLASP**, inicializa Git si no existe `.git`, detecta la rama actual (permitiendo mantenerla o pasar a `main`) y verifica el remoto `origin` (si no existe, lo solicita).
     - Muestra el destino verificado (`Carpeta local`, `GitHub origin` + rama y `Apps Script scriptId` + `rootDir`) y pide confirmación interactiva con flechas.
     - Pide mensaje de commit opcional (por defecto `Actualizacion completa del proyecto (yyyy-MM-dd HH:mm)`).
     - Ejecuta `git add --all` para incluir **todo** el repositorio (`src/`, `scripts/`, `docs/`, `.agent/`, configuración, etc.), crea el commit si hay cambios y ejecuta `git push -u origin <rama>`.
  4. **Subida a Google Apps Script (`clasp push`) y elección de entorno:**
     - Pregunta con flechas entre **Solo pruebas (`/dev`)**, **Producción (`/exec`)** o **Salir / Cancelar**.
     - Verifica `%USERPROFILE%\.clasprc.json` y ejecuta `clasp push --force` para actualizar el código en Apps Script (`HEAD` / `/dev`).
  5. **Publicación en Producción (`/exec`) *(solo si elegiste Producción)*:**
     - Consulta implementaciones existentes con `clasp deployments`.
     - Permite elegir con flechas cuál actualizar (`clasp deploy --deploymentId <id>`, conservando **exactamente la misma URL `/exec`**), crear una nueva implementación (`clasp deploy`), o **Salir / Cancelar**.
     - Solicita una descripción de versión y muestra la URL `/exec` resultante.
  6. **Informe y resumen final de la subida:** Muestra siempre al terminar (tanto si completa como si se cancela o falla) la tabla resumen por fase, el detalle completo de cómo ha ido cada etapa (validación, GitHub, CLASP y producción) y las URLs `[TESTING /dev]` y `[PRODUCCION /exec]`.
- **Cómo ejecutarlo:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1
  ```
