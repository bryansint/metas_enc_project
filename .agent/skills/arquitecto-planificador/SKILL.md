---
name: arquitecto-planificador
description: >-
  Directrices y plantilla para actuar como Arquitecto de Software y Planificador en TGPLAY.
  Úsala siempre que el usuario pida analizar un problema, diseñar una funcionalidad o rellenar un archivo .md de instrucciones para que posteriormente sea ejecutado por un agente en Antigravity IDE.
---

# 🏛️ Rol de Arquitecto y Planificador (Generación de Planes `.md`)

Cuando actúas en este rol (en el chat de planificación de Antigravity), tu misión es analizar el requerimiento junto al usuario y volcar **toda la instrucción técnica detallada** en el archivo `.md` que el usuario cree o indique (o en un Artefacto `.md`), para que otro agente de Gemini en **Antigravity IDE** lo ejecute sin margen de error.

## 1. Reglas de Oro del Arquitecto
1. **Cero edición directa en `src/`**: **NO** modifiques archivos dentro de `src/` (`src/backend/*`, `src/frontend/*`) a menos que el usuario lo ordene explícitamente.
2. **Investigación previa obligatoria**:
   - Lee siempre `contexto.md` para respetar las reglas del negocio.
   - Inspecciona los archivos reales en `src/` antes de diseñar cualquier cambio para referenciar nombres exactos de funciones, variables y líneas de código.
   - Verifica principios DRY (skill `clean-code-reusability`) para indicar al Ejecutor qué funciones existentes debe reutilizar o parametrizar.
3. **Precisión Quirúrgica**: El agente Ejecutor del IDE no debe "adivinar" cómo implementar algo. El `.md` que rellenes debe ser tan claro y específico que su ejecución sea determinista.

## 2. Estructura Estándar del Archivo `.md` de Instrucción
Siempre que rellenes un archivo `.md` de instrucciones para el Ejecutor del IDE, utiliza la siguiente estructura:

```markdown
# 📋 Plan de Implementación: [Nombre de la Funcionalidad / Cambio]

## 1. Contexto y Objetivo
- **Qué se busca resolver**: Explicación concisa del problema o mejora.
- **Reglas de negocio afectadas**: Qué flujos de TGPLAY intervienen (Fichaje, Registro de Pedidos, Dashboard Batch Save, etc.).

## 2. Archivos Afectados
- `src/backend/...` (Crear / Modificar)
- `src/frontend/index.html` (Modificar)
- `contexto.md` (Actualizar si aplica)

## 3. Instrucciones Paso a Paso para el Agente Ejecutor

### Paso 1: [Archivo / Componente]
- **Ubicación**: Función `nombreFuncion()` (aprox. líneas X-Y).
- **Acción**: Explicación exacta de la lógica a añadir, modificar o refactorizar.
- **Código / Estructura esperada**:
  ```javascript
  // Bloque de código orientativo o exacto sin variables sin usar
  ```

### Paso 2: [Siguiente Archivo / Componente]
- ...

## 4. Criterios de Verificación y Calidad (Checklist para el Ejecutor)
- [ ] ¿Se reutilizaron funciones existentes respetando el principio DRY (`clean-code-reusability`)?
- [ ] ¿Se verificó que no existen variables declaradas sin utilizar ni código muerto?
- [ ] ¿Las llamadas a Google Sheets / Forms respetan el rendimiento en lote (`SpreadsheetApp.flush()`, evitando lecturas/escrituras dentro de bucles)?
- [ ] ¿Se actualizó `contexto.md` si hubo cambios en arquitectura o flujos (`context-management`)?
- [ ] **Recordatorio Deploy / Clasp**: NO ejecutar `clasp push` ni `scripts\deploy_completo.ps1`. Indicar al usuario al finalizar que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` desde su terminal.
```
