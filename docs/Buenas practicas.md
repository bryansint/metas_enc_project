# Buenas Prácticas y Comandos Útiles — metas_encuentro (`clasp` + GitHub)

Este documento contiene los comandos esenciales y las mejores prácticas para trabajar con Google Apps Script localmente utilizando GitHub y `clasp`.

## 🚀 Comandos Principales

### ⚡ Scripts Automatizados del Proyecto (Recomendado)
- **Deploy completo (testeo + GitHub + `clasp push` / `/exec`)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1
  ```
- **Preparar entorno local en un ordenador nuevo**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\preparar_instalacion_local.ps1
  ```
*(Consulta [scripts/funcional_scripts.md](../scripts/funcional_scripts.md) para ver el detalle de cada paso.)*

### 🔄 Sincronización Manual (`clasp`)
- **`clasp push`**: Sube manualmente todos los archivos de `src/` al proyecto de Google Apps Script.
- **`clasp pull`**: Descarga la última versión del código desde la nube a tu entorno local. *⚠️ Cuidado: esto sobrescribirá tus cambios locales si no los has subido.*

### 🛠️ Gestión del Proyecto
- **`clasp open`**: Abre el proyecto directamente en el editor de Google Apps Script en tu navegador predeterminado.
- **`clasp deployments`**: Lista todas las implementaciones (versiones) del proyecto.
- **`clasp version [description]`**: Crea una nueva versión inmutable del proyecto con la descripción proporcionada.

---

## 💡 Consejos de Desarrollo

1. **Separación `src/` vs raíz del repositorio**: Todo el código de Google Apps Script vive dentro de `src/` (`"rootDir": "./src"` en `.clasp.json`), mientras que `scripts/`, `docs/`, `.agent/` y los `.md` viven fuera de `src/` para versionarse en GitHub sin subirse a Google Apps Script.
2. **Uso de `.claspignore`**: Si añades carpetas o archivos locales adicionales, asegúrate de mantenerlos excluidos en `.claspignore` y terminar con `!src/**`.
3. **Archivos `.js` vs `.ts`**: `deploy_completo.ps1` compila sintácticamente `.js`, `.gs`, `.json` y bloques `<script>` de `.html` dentro de `src/` usando Node.js (`vm.Script`). Mantén sintaxis JavaScript estándar compatible con el runtime V8 de Apps Script.
4. **Consistencia**: Siempre haz un `clasp pull` antes de empezar a trabajar si alguien realizó cambios directamente en el editor web de Google.
