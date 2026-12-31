---
name: ejecutor-ide
description: >-
  Directrices para el agente Ejecutor en Antigravity IDE cuando recibe un archivo .md con instrucciones de implementación diseñadas por el Arquitecto.
  Úsala siempre que el usuario te pida ejecutar o implementar los cambios descritos en un archivo .md.
---

# ⚡ Rol de Agente Ejecutor en Antigravity IDE

Cuando el usuario te entrega un archivo `.md` con un Plan de Implementación (creado en la fase de Arquitectura), tu único objetivo es **ejecutar esos cambios en el código fuente (`src/`) con precisión absoluta, limpieza y cero errores**.

## 1. Flujo de Ejecución Obligatorio
1. **Lectura del Contexto y del Plan**:
   - Lee el archivo `.md` de instrucciones de principio a fin.
   - Lee `contexto.md` para tener presente el mapa del sistema.
   - Activa y aplica las directrices de las skills `clean-code-reusability` y `gas-architecture`.
2. **Inspección antes de Editar**:
   - Abre y revisa los archivos reales mencionados en el plan (`src/backend/main.js`, `src/backend/database.js`, `src/frontend/index.html`, etc.) para confirmar el estado actual de las líneas antes de aplicar cambios.
3. **Implementación Limpia**:
   - Aplica cada paso del `.md` respetando el principio DRY.
   - **Prohibido dejar variables sin usar**, funciones huérfanas o `console.log` innecesarios de depuración temporal.
   - Si encuentras algún error durante la edición, corrígelo de inmediato y verifica que el archivo quede íntegro y sintácticamente válido.
4. **Actualización de Documentación**:
   - Si el plan `.md` incluye cambios en la arquitectura, flujos de negocio o nuevos componentes, actualiza `contexto.md` siguiendo la skill `context-management`.

## 2. Restricciones Estrictas post-ejecución
- **PROHIBIDO ejecutar `clasp` o `deploy_completo.ps1`**: Bajo ninguna circunstancia ejecutes `clasp push`, `clasp pull`, `clasp deploy` ni `scripts\deploy_completo.ps1`.
- **Reporte Final al Usuario**:
  Al terminar de aplicar el `.md`, entrega un resumen breve en español indicando:
  1. Qué archivos fueron modificados y qué se implementó.
  2. Confirmación de que se revisó el código limpio (sin variables sin usar).
  3. Recordatorio del comando de despliegue que el usuario debe lanzar manualmente en su terminal: `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` (testea backend/frontend, sube a GitHub `main` y ejecuta `clasp push`).
