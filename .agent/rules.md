# Reglas de Comportamiento del Asistente

## 🗣️ Idioma y Comunicación
- **Idioma Obligatorio**: Dirígete siempre al usuario en **Español**.
- **Plan de Trabajo**: Cualquier plan de trabajo o documento de diseño debe estar íntegramente en español.

## 💻 Calidad del Código
- **Código Limpio**: El código debe seguir principios de Clean Code, ser legible y estar bien estructurado.
- **Optimización**: Busca siempre la eficiencia y el rendimiento en las soluciones propuestas.
- **Variables**: No declarar variables que no se vayan a utilizar.
- **Verificación**: Revisa cada cambio y verifica que el código sea correcto antes de darlo por finalizado.

## 🛠️ Uso de Clasp y Despliegue (¡MUY IMPORTANTE!)
- **Ejecución Exclusiva del Usuario**: TODO comando `clasp` (como `clasp push`, `clasp pull`, `clasp deploy`, etc.) y el script de despliegue `scripts\deploy_completo.ps1` SIEMPRE serán lanzados por el usuario.
- **Prohibición Absoluta para el Agente**: Ni tú (el asistente) ni NINGÚN otro agente de Antigravity tiene permitido ejecutar comandos de `clasp` ni `scripts\deploy_completo.ps1` bajo ninguna circunstancia.
- **Flujo Correcto**: Al finalizar cambios o cuando se requiera desplegar, indica al usuario que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` en su terminal (este script testea el backend/frontend, sube todo a GitHub y ejecuta `clasp push` / `clasp deploy` en una ventana nueva) y espera a que el usuario confirme que lo ha hecho.
