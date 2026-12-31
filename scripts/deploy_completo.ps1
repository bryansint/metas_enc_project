<#
.SYNOPSIS
    Testea (compila) el código Apps Script (backend y frontend) y permite elegir al arrancar entre subir a GitHub + CLASP o solo a CLASP.
.DESCRIPTION
    Script portable para proyectos de Google Apps Script.
    Si se ejecuta sin -EnVentanaNueva, abre automáticamente una ventana nueva de PowerShell,
    permite elegir entre flujo completo (GitHub + CLASP) o directo (Solo CLASP), ejecuta las pruebas
    locales, realiza las subidas seleccionadas y muestra el informe final.
#>
param(
    [switch]$EnVentanaNueva,
    [string]$ProyectoDir = "",
    [string]$MensajeCommit = "",
    [switch]$SoloClasp
)

$ErrorActionPreference = "Stop"

# --- Utilidades de interfaz y registro ---
$script:Informe = New-Object System.Collections.Generic.List[PSObject]
$script:UrlPruebasDev = $null
$script:UrlProduccionExec = $null

function Get-ClaspDeploymentsInfo {
    $raw = & clasp deployments 2>&1
    if ($LASTEXITCODE -ne 0) {
        return $null
    }

    $headId = $null
    $prodList = New-Object System.Collections.Generic.List[PSObject]
    foreach ($linea in $raw) {
        $clean = ($linea.ToString() -replace '\x1B\[[0-9;]*[A-Za-z]', '').Trim()
        if ($clean -match '(AKfycb[A-Za-z0-9_-]+)\s+@(HEAD|\d+)(?:\s*[-:]\s*(.*))?') {
            $depId = $matches[1].Trim()
            $depVer = $matches[2].Trim()
            $depDesc = if ($matches[3]) { $matches[3].Trim() } else { "(sin descripción)" }
            if ($depVer -eq "HEAD") {
                $headId = $depId
            }
            else {
                $prodList.Add([PSCustomObject]@{
                        Id          = $depId
                        Version     = $depVer
                        Descripcion = $depDesc
                    })
            }
        }
    }

    return [PSCustomObject]@{
        HeadId          = $headId
        ProdDeployments = $prodList
        RawOutput       = ($raw | ForEach-Object { $_.ToString() })
    }
}

function Add-Informe {
    param(
        [string]$Fase,
        [string]$Estado,
        [string]$Detalle
    )
    $script:Informe.Add([PSCustomObject]@{
            Fase    = $Fase
            Estado  = $Estado
            Detalle = $Detalle
        })
}

function Write-Paso {
    param(
        [int]$Numero,
        [int]$Total,
        [string]$Titulo
    )
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor DarkCyan
    Write-Host "  [Paso $Numero/$Total] $Titulo" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor DarkCyan
}

function Write-Ok {
    param([string]$Mensaje)
    Write-Host "  [OK]    $Mensaje" -ForegroundColor Green
}

function Write-Info {
    param([string]$Mensaje)
    Write-Host "  [INFO]  $Mensaje" -ForegroundColor Gray
}

function Write-Aviso {
    param([string]$Mensaje)
    Write-Host "  [AVISO] $Mensaje" -ForegroundColor Yellow
}

function Write-Fallo {
    param([string]$Mensaje)
    Write-Host "  [ERROR] $Mensaje" -ForegroundColor Red
}

function Select-MenuFlechas {
    param(
        [string]$Titulo,
        [string[]]$Opciones
    )

    if (-not $Opciones -or $Opciones.Count -eq 0) {
        throw "No hay opciones disponibles para seleccionar."
    }

    Write-Host "  $Titulo" -ForegroundColor Cyan
    Write-Host "  (Usa las flechas Arriba/Abajo y pulsa ENTER)" -ForegroundColor DarkGray

    for ($i = 0; $i -lt $Opciones.Count; $i++) {
        Write-Host ""
    }
    $startTop = [Console]::CursorTop - $Opciones.Count
    if ($startTop -lt 0) { $startTop = 0 }

    $indice = 0
    $ancho = 100
    try { $ancho = [Math]::Max(40, [Console]::WindowWidth - 2) } catch {}

    $cursorPrev = $true
    try {
        $cursorPrev = [Console]::CursorVisible
        [Console]::CursorVisible = $false
    }
    catch {}

    try {
        while ($true) {
            [Console]::SetCursorPosition(0, $startTop)
            for ($i = 0; $i -lt $Opciones.Count; $i++) {
                $prefijo = if ($i -eq $indice) { "  > " } else { "    " }
                $texto = "$prefijo$($Opciones[$i])"
                if ($texto.Length -lt $ancho) {
                    $texto = $texto.PadRight($ancho)
                }
                if ($i -eq $indice) {
                    Write-Host $texto -ForegroundColor Black -BackgroundColor Cyan
                }
                else {
                    Write-Host $texto -ForegroundColor Gray
                }
            }

            $tecla = [Console]::ReadKey($true)
            switch ($tecla.Key) {
                "UpArrow" { $indice = ($indice - 1 + $Opciones.Count) % $Opciones.Count }
                "DownArrow" { $indice = ($indice + 1) % $Opciones.Count }
                "Enter" { return $indice }
            }
        }
    }
    finally {
        try { [Console]::CursorVisible = $cursorPrev } catch {}
    }
}

function Update-PathSesion {
    $pathMachine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $pathUser = [Environment]::GetEnvironmentVariable("Path", "User")
    $rutasExtra = @(
        "$env:ProgramFiles\nodejs",
        "${env:ProgramFiles(x86)}\nodejs",
        "$env:LOCALAPPDATA\Programs\nodejs",
        "$env:APPDATA\npm",
        "$env:ProgramFiles\Git\cmd"
    ) | Where-Object { $_ -and (Test-Path $_) }

    $partes = @($pathMachine, $pathUser) + $rutasExtra |
    Where-Object { -not [string]::IsNullOrWhiteSpace($_) } |
    ForEach-Object { $_ -split ';' } |
    Where-Object { -not [string]::IsNullOrWhiteSpace($_) } |
    Select-Object -Unique

    $env:Path = ($partes -join ';')
}

function Resolve-ProyectoDir {
    param([string]$DirInicial)

    if (-not [string]::IsNullOrWhiteSpace($DirInicial) -and (Test-Path $DirInicial)) {
        return (Resolve-Path $DirInicial).Path
    }

    $scriptDir = $PSScriptRoot
    if ((Test-Path (Join-Path $scriptDir ".clasp.json")) -or (Test-Path (Join-Path $scriptDir ".git"))) {
        return $scriptDir
    }

    $parentDir = Split-Path $scriptDir -Parent
    if ($parentDir -and ((Test-Path (Join-Path $parentDir ".clasp.json")) -or (Test-Path (Join-Path $parentDir ".git")))) {
        return $parentDir
    }

    if ((Split-Path $scriptDir -Leaf) -ieq "scripts" -and $parentDir) {
        return $parentDir
    }

    return (Get-Location).Path
}

# --- Relanzar en una ventana nueva si no estamos ya en ella ---
$ProyectoResuelto = Resolve-ProyectoDir -DirInicial $ProyectoDir

if (-not $EnVentanaNueva) {
    $psExe = (Get-Process -Id $PID).Path
    if (-not $psExe) {
        $psExe = "powershell.exe"
    }

    $argumentos = @(
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$PSCommandPath`"",
        "-EnVentanaNueva",
        "-ProyectoDir", "`"$ProyectoResuelto`""
    )
    if (-not [string]::IsNullOrWhiteSpace($MensajeCommit)) {
        $argumentos += @("-MensajeCommit", "`"$MensajeCommit`"")
    }
    if ($SoloClasp) {
        $argumentos += "-SoloClasp"
    }

    Write-Host "Abriendo ventana nueva para testear y subir el proyecto..." -ForegroundColor Cyan
    Start-Process -FilePath $psExe -ArgumentList $argumentos -WorkingDirectory $ProyectoResuelto | Out-Null
    exit 0
}

# --- Ejecución dentro de la ventana nueva ---
$nombreProyecto = Split-Path $ProyectoResuelto -Leaf
try {
    $host.UI.RawUI.WindowTitle = "Test + Push GitHub & Clasp - $nombreProyecto"
}
catch {}

Set-Location $ProyectoResuelto
Update-PathSesion

Write-Host ""
Write-Host "************************************************************" -ForegroundColor Cyan
Write-Host "   TESTEO + DEPLOY (GITHUB & CLASP / SOLO CLASP)" -ForegroundColor White
Write-Host "   Proyecto: $nombreProyecto" -ForegroundColor Gray
Write-Host "   Ruta:     $ProyectoResuelto" -ForegroundColor Gray
Write-Host "************************************************************" -ForegroundColor Cyan

$totalPasos = 6
$huboErrores = $false
$canceladoPorUsuario = $false
$motivoCancelacion = ""
$infoDeploy = $null
$resumenFlujo = "No seleccionado"
$resumenValidacion = "No ejecutada"
$resumenGitHub = "No ejecutado"
$resumenClasp = "No ejecutado"
$resumenProd = "No ejecutado"

try {
    do {
        # ============================================================
        # SELECCIÓN INICIAL DE FLUJO (GITHUB + CLASP vs SOLO CLASP vs SALIR)
        # ============================================================
        $esSoloClasp = [bool]$SoloClasp
        if (-not $esSoloClasp) {
            Write-Host ""
            $opcionesFlujo = @(
                "GitHub + Apps Script (CLASP) -> Testea, sube todo a GitHub y despliega en CLASP",
                "Solo Apps Script (CLASP)     -> Testea y sube directo a CLASP (omite GitHub)",
                "Salir                        -> Cancelar y cerrar sin hacer cambios"
            )
            $selFlujo = Select-MenuFlechas -Titulo "¿Qué flujo deseas ejecutar?" -Opciones $opcionesFlujo
            if ($selFlujo -eq 2) {
                $canceladoPorUsuario = $true
                $motivoCancelacion = "Salida elegida en el menú inicial."
                $resumenFlujo = "Cancelado al inicio"
                $resumenGitHub = "No ejecutado (cancelado)"
                $resumenClasp = "No ejecutado (cancelado)"
                $resumenProd = "No ejecutado (cancelado)"
                Add-Informe "Flujo elegido" "CANCELADO" "Usuario seleccionó Salir"
                break
            }
            $esSoloClasp = ($selFlujo -eq 1)
        }
        else {
            Write-Host ""
            Write-Info "Modo seleccionado por parámetro: Solo Apps Script (CLASP)."
        }

        if ($esSoloClasp) {
            $resumenFlujo = "Solo Apps Script (CLASP)"
            $resumenGitHub = "Omitido por elección del usuario"
            Write-Ok "Modo elegido: Solo Apps Script (CLASP) — se omitirá GitHub."
            Add-Informe "Flujo elegido" "OK" "Solo Apps Script (CLASP)"
        }
        else {
            $resumenFlujo = "GitHub + Apps Script (CLASP)"
            Write-Ok "Modo elegido: GitHub + Apps Script (CLASP)."
            Add-Informe "Flujo elegido" "OK" "GitHub + Apps Script (CLASP)"
        }

    # ============================================================
    # PASO 1: Verificar herramientas y configuración del proyecto
    # ============================================================
    Write-Paso -Numero 1 -Total $totalPasos -Titulo "Verificando herramientas y configuración"

    $herramientasRequeridas = if ($esSoloClasp) { @("node", "clasp") } else { @("git", "node", "clasp") }
    foreach ($cmd in $herramientasRequeridas) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
            throw "No se encontró '$cmd' en el PATH. Ejecuta primero 'scripts\preparar_instalacion_local.ps1'."
        }
        Write-Ok "Herramienta disponible: $cmd"
    }

    $claspJsonPath = Join-Path $ProyectoResuelto ".clasp.json"
    if (-not (Test-Path $claspJsonPath)) {
        throw "No se encontró .clasp.json en $ProyectoResuelto."
    }

    try {
        $claspConfig = Get-Content $claspJsonPath -Raw | ConvertFrom-Json
    }
    catch {
        throw "El archivo .clasp.json no es un JSON válido: $($_.Exception.Message)"
    }

    if ([string]::IsNullOrWhiteSpace($claspConfig.scriptId)) {
        throw "El archivo .clasp.json no contiene un 'scriptId' válido."
    }

    $rootDirRel = if ($claspConfig.rootDir) { $claspConfig.rootDir } else { "." }
    $srcDir = (Resolve-Path (Join-Path $ProyectoResuelto $rootDirRel)).Path
    Write-Ok ".clasp.json válido (scriptId: $($claspConfig.scriptId), rootDir: $rootDirRel)"
    $detalleConfig = if ($esSoloClasp) { "node, clasp y .clasp.json listos" } else { "git, node, clasp y .clasp.json listos" }
    Add-Informe "Configuración" "OK" $detalleConfig

    # ============================================================
    # PASO 2: Testeo / Compilación de Backend y Frontend (Apps Script)
    # ============================================================
    Write-Paso -Numero 2 -Total $totalPasos -Titulo "Testeando y compilando código (Backend y Frontend)"
    Write-Info "Analizando carpeta fuente: $srcDir"

    $nodeScript = @'
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const srcDir = process.argv[2];
if (!srcDir || !fs.existsSync(srcDir)) {
  console.error("Directorio fuente no encontrado:", srcDir);
  process.exit(1);
}

function walk(dir) {
  let res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) res = res.concat(walk(full));
    else res.push(full);
  }
  return res;
}

const files = walk(srcDir);
let errors = 0;
let jsonCount = 0, jsCount = 0, htmlCount = 0, scriptBlocks = 0;

for (const f of files) {
  const rel = path.relative(srcDir, f);
  const ext = path.extname(f).toLowerCase();
  const content = fs.readFileSync(f, "utf8");

  if (ext === ".json") {
    jsonCount++;
    try {
      JSON.parse(content);
      console.log(`  [JSON OK]   ${rel}`);
    } catch (e) {
      console.error(`  [JSON ERR]  ${rel}: ${e.message}`);
      errors++;
    }
  } else if (ext === ".js" || ext === ".gs") {
    jsCount++;
    try {
      new vm.Script(content, { filename: rel });
      console.log(`  [BACK OK]   ${rel}`);
    } catch (e) {
      console.error(`  [BACK ERR]  ${rel}: ${e.message}`);
      errors++;
    }
  } else if (ext === ".html") {
    htmlCount++;
    const openScripts  = (content.match(/<script(?:\s[^>]*)?>/gi) || []).length;
    const closeScripts = (content.match(/<\/script>/gi) || []).length;
    if (openScripts !== closeScripts) {
      console.error(`  [HTML ERR]  ${rel}: etiquetas <script> (${openScripts}) y </script> (${closeScripts}) desbalanceadas`);
      errors++;
    }
    const openStyles  = (content.match(/<style(?:\s[^>]*)?>/gi) || []).length;
    const closeStyles = (content.match(/<\/style>/gi) || []).length;
    if (openStyles !== closeStyles) {
      console.error(`  [HTML ERR]  ${rel}: etiquetas <style> (${openStyles}) y </style> (${closeStyles}) desbalanceadas`);
      errors++;
    }

    const re = /<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi;
    let m, idx = 0, htmlFailed = false;
    while ((m = re.exec(content)) !== null) {
      const attrs = m[1] || "";
      if (/\bsrc\s*=/i.test(attrs)) continue;
      idx++;
      scriptBlocks++;
      const code = m[2]
        .replace(/<\?!=[\s\S]*?\?>/g, "null")
        .replace(/<\?=[\s\S]*?\?>/g, "null")
        .replace(/<\?[\s\S]*?\?>/g, "/*gas*/");
      try {
        new vm.Script(code, { filename: `${rel}#script_${idx}` });
      } catch (e) {
        console.error(`  [FRONT ERR] ${rel} (bloque <script> #${idx}): ${e.message}`);
        errors++;
        htmlFailed = true;
      }
    }
    if (!htmlFailed && openScripts === closeScripts && openStyles === closeStyles) {
      console.log(`  [FRONT OK]  ${rel} (${idx} bloque(s) JS)`);
    }
  }
}

console.log(`SUMMARY|json=${jsonCount}|js=${jsCount}|html=${htmlCount}|scripts=${scriptBlocks}|errors=${errors}`);
process.exit(errors > 0 ? 1 : 0);
'@

    $tempCheckFile = [System.IO.Path]::GetTempFileName() + ".cjs"
    [System.IO.File]::WriteAllText($tempCheckFile, $nodeScript, (New-Object System.Text.UTF8Encoding($false)))

    try {
        $testOutput = & node $tempCheckFile $srcDir 2>&1
        $testExit = $LASTEXITCODE
    }
    finally {
        Remove-Item $tempCheckFile -Force -ErrorAction SilentlyContinue
    }

    $summaryLine = $null
    foreach ($line in $testOutput) {
        $texto = $line.ToString()
        if ($texto -like "SUMMARY|*") {
            $summaryLine = $texto
        }
        elseif ($texto -match "\[(JSON|BACK|FRONT|HTML) ERR\]") {
            Write-Host $texto -ForegroundColor Red
        }
        else {
            Write-Host $texto -ForegroundColor Gray
        }
    }

    if ($testExit -ne 0) {
        $resumenValidacion = "ERROR -> Fallos de sintaxis detectados en src/"
        Add-Informe "Testeo / Compilación" "ERROR" "Fallos de sintaxis detectados en src"
        throw "El testeo de compilación falló. Corrige los errores mostrados arriba antes de subir."
    }

    $packageJsonPath = Join-Path $ProyectoResuelto "package.json"
    if (Test-Path $packageJsonPath) {
        $pkg = Get-Content $packageJsonPath -Raw | ConvertFrom-Json
        if ($pkg.scripts -and $pkg.scripts.build) {
            Write-Info "Ejecutando 'npm run build' del proyecto..."
            & npm run build
            if ($LASTEXITCODE -ne 0) {
                $resumenValidacion = "ERROR -> Falló 'npm run build'"
                throw "'npm run build' falló."
            }
        }
        if ($pkg.scripts -and $pkg.scripts.test) {
            Write-Info "Ejecutando 'npm test' del proyecto..."
            & npm test
            if ($LASTEXITCODE -ne 0) {
                $resumenValidacion = "ERROR -> Falló 'npm test'"
                throw "'npm test' falló."
            }
        }
    }

    $resumenTest = if ($summaryLine) { $summaryLine.Replace("SUMMARY|", "").Replace("|", ", ") } else { "Sin errores" }
    $resumenValidacion = "OK -> $resumenTest"
    Write-Ok "Testeo y compilación EXITOSOS ($resumenTest)."
    if ($esSoloClasp) {
        Write-Ok "Se procede directamente a la subida a Google Apps Script (clasp push)."
    }
    else {
        Write-Ok "Se procede a la subida completa a GitHub (main) y luego a clasp push."
    }
    Add-Informe "Testeo / Compilación" "OK" $resumenTest

    # ============================================================
    # PASO 3: Subida completa al repositorio GitHub
    # ============================================================
    Write-Paso -Numero 3 -Total $totalPasos -Titulo "Verificación de destino y subida a GitHub"

    if ($esSoloClasp) {
        Write-Info "Modo 'Solo Apps Script (CLASP)' seleccionado: se omite la subida a GitHub."
        Write-Host ""
        Write-Host "  DESTINO VERIFICADO PARA ESTE DESPLIEGUE:" -ForegroundColor Cyan
        Write-Host "    Carpeta local: $ProyectoResuelto" -ForegroundColor Gray
        Write-Host "    Apps Script:   $($claspConfig.scriptId) (rootDir: $rootDirRel)" -ForegroundColor Gray
        Write-Host ""
        Add-Informe "GitHub" "OMITIDO" "Modo Solo CLASP seleccionado"
    }
    else {
        if (-not (Test-Path (Join-Path $ProyectoResuelto ".git"))) {
            Write-Info "Inicializando repositorio Git..."
            & git init
            if ($LASTEXITCODE -ne 0) { throw "Falló 'git init'." }
            & git branch -M main 2>$null
        }

        $ramaDestino = (& git branch --show-current 2>$null | Out-String).Trim()
        if ([string]::IsNullOrWhiteSpace($ramaDestino)) {
            $ramaDestino = "main"
            & git branch -M main 2>$null
        }
            elseif ($ramaDestino -ne "main") {
                Write-Aviso "La rama actual del proyecto es '$ramaDestino' (no 'main')."
                $selRama = Select-MenuFlechas -Titulo "¿En qué rama quieres hacer el push?" -Opciones @(
                    "Subir en la rama actual ('$ramaDestino')",
                    "Cambiar/renombrar a 'main' y subir ahí",
                    "Salir / Cancelar"
                )
                if ($selRama -eq 1) {
                    $existeMain = (& git branch --list main | Out-String).Trim()
                    if ($existeMain) { & git checkout main } else { & git branch -M main }
                    if ($LASTEXITCODE -ne 0) { throw "No se pudo cambiar a la rama 'main'." }
                    $ramaDestino = "main"
                }
                elseif ($selRama -eq 2) {
                    $canceladoPorUsuario = $true
                    $motivoCancelacion = "Cancelado al seleccionar rama Git."
                    $resumenGitHub = "Cancelado por el usuario"
                    Add-Informe "GitHub" "CANCELADO" "Usuario seleccionó Salir"
                    break
                }
            }

        $originUrl = (& git remote get-url origin 2>$null | Out-String).Trim()
        if ([string]::IsNullOrWhiteSpace($originUrl)) {
            $repoInput = Read-Host "No hay remoto 'origin'. Introduce 'usuario/repo' (ej. mi_usuario/mi_proyecto) o URL completa"
            if ([string]::IsNullOrWhiteSpace($repoInput)) {
                throw "No se indicó ningún repositorio remoto."
            }
            $limpio = $repoInput.Trim()
            if ($limpio -match "^https?://|^git@") {
                $originUrl = $limpio
            }
            elseif ($limpio -match "^[^/]+/[^/]+$") {
                $originUrl = "https://github.com/$limpio.git"
            }
            else {
                throw "Formato no válido. Usa 'usuario/repo' o la URL completa del repositorio."
            }
            & git remote add origin $originUrl
            if ($LASTEXITCODE -ne 0) { throw "Falló 'git remote add origin'." }
        }

        Write-Host ""
        Write-Host "  DESTINO VERIFICADO PARA ESTE PROYECTO:" -ForegroundColor Cyan
        Write-Host "    Carpeta local: $ProyectoResuelto" -ForegroundColor Gray
        Write-Host "    GitHub origin: $originUrl (rama: $ramaDestino)" -ForegroundColor Gray
        Write-Host "    Apps Script:   $($claspConfig.scriptId) (rootDir: $rootDirRel)" -ForegroundColor Gray
        Write-Host ""

        $confirmarDestino = Select-MenuFlechas -Titulo "¿Confirmas que este repositorio y este Apps Script son los correctos?" -Opciones @(
            "Sí, continuar con la subida a GitHub ($ramaDestino) y Apps Script",
            "Salir / Cancelar (no subir nada)"
        )
        if ($confirmarDestino -ne 0) {
            $canceladoPorUsuario = $true
            $motivoCancelacion = "Cancelado antes de subir a GitHub."
            $resumenGitHub = "Cancelado por el usuario"
            Add-Informe "GitHub" "CANCELADO" "Usuario seleccionó Salir"
            break
        }

        if ([string]::IsNullOrWhiteSpace($MensajeCommit)) {
            $defaultMsg = "Actualizacion completa del proyecto ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
            $inputMsg = Read-Host "  Mensaje de commit (Enter para '$defaultMsg')"
            $MensajeCommit = if ([string]::IsNullOrWhiteSpace($inputMsg)) { $defaultMsg } else { $inputMsg.Trim() }
        }

        Write-Info "Preparando TODOS los archivos del repositorio (scripts, docs, .agent, src, config)..."
        & git add --all
        if ($LASTEXITCODE -ne 0) { throw "Falló 'git add --all'." }

        $cambiosPendientes = & git status --short
        if ($cambiosPendientes) {
            Write-Info "Archivos incluidos en el commit:"
            $cambiosPendientes | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkGray }

            & git commit -m $MensajeCommit
            if ($LASTEXITCODE -ne 0) { throw "Falló 'git commit'." }
            Write-Ok "Commit creado: $MensajeCommit"
        }
        else {
            Write-Info "No había cambios nuevos sin commitear. Verificando push a origin/main..."
        }

        Write-Info "Subiendo a origin/$ramaDestino..."
        & git push -u origin $ramaDestino
        if ($LASTEXITCODE -ne 0) { throw "Falló 'git push -u origin $ramaDestino'." }

        Write-Ok "Subida a GitHub ($ramaDestino) completada correctamente."
        $estadoCommitResumen = if ($cambiosPendientes) { "commit: '$MensajeCommit'" } else { "sin cambios nuevos locales (push verificado)" }
        $resumenGitHub = "OK -> Rama '$ramaDestino' en $originUrl ($estadoCommitResumen)"
        Add-Informe "GitHub ($ramaDestino)" "OK" "Push completo en $originUrl ($estadoCommitResumen)"
    }

    # ============================================================
    # PASO 4: Elegir modo de despliegue en Apps Script (/dev vs /exec)
    # ============================================================
    Write-Paso -Numero 4 -Total $totalPasos -Titulo "Subida a Google Apps Script (Pruebas /dev o Producción /exec)"

    $clasprcPath = Join-Path $env:USERPROFILE ".clasprc.json"
    if (-not (Test-Path $clasprcPath)) {
        throw "No se encontró sesión de clasp ($clasprcPath). Ejecuta primero 'clasp login' o 'scripts\preparar_instalacion_local.ps1'."
    }

    $opcionesModo = @(
        "Solo pruebas (/dev) -> Sube el código (clasp push) para probar en la URL /dev sin tocar producción",
        "Producción (/exec)  -> Sube el código (clasp push) y publica una nueva versión en producción (/exec)",
        "Salir / Cancelar    -> No subir cambios a Apps Script"
    )
    $seleccionModo = Select-MenuFlechas -Titulo "¿Cómo deseas desplegar en Google Apps Script?" -Opciones $opcionesModo
    if ($seleccionModo -eq 2) {
        $canceladoPorUsuario = $true
        $motivoCancelacion = "Cancelado antes de ejecutar clasp push."
        $resumenClasp = "Cancelado por el usuario (no se subió a CLASP)"
        $resumenProd = "Omitido (cancelado)"
        Add-Informe "Apps Script (clasp push)" "CANCELADO" "Usuario seleccionó Salir"
        break
    }
    $esProduccion = ($seleccionModo -eq 1)

    Write-Info "Ejecutando 'clasp push --force' para subir el código a Apps Script..."
    & clasp push --force
    if ($LASTEXITCODE -ne 0) { throw "Falló 'clasp push --force'." }

    Write-Ok "'clasp push' completado correctamente (URL de pruebas /dev actualizada)."
    $resumenClasp = "OK -> Código subido a @HEAD (/dev) en $($claspConfig.scriptId)"
    Add-Informe "Apps Script (clasp push)" "OK" "Código subido (HEAD /dev actualizado)"

    # ============================================================
    # PASO 5: Publicación en Producción (/exec) y obtención de URLs
    # ============================================================
    Write-Paso -Numero 5 -Total $totalPasos -Titulo "Implementación de Producción (/exec) y URLs"

    Write-Info "Consultando implementaciones existentes con 'clasp deployments'..."
    $infoDeploy = Get-ClaspDeploymentsInfo
    if (-not $infoDeploy) {
        throw "No se pudieron listar las implementaciones con 'clasp deployments'."
    }

    if ($infoDeploy.HeadId) {
        $script:UrlPruebasDev = "https://script.google.com/macros/s/$($infoDeploy.HeadId)/dev"
    }

    if (-not $esProduccion) {
        Write-Info "Modo pruebas seleccionado: no se ha modificado ninguna implementación de producción (/exec)."
        if ($infoDeploy.ProdDeployments.Count -gt 0) {
            $script:UrlProduccionExec = "https://script.google.com/macros/s/$($infoDeploy.ProdDeployments[0].Id)/exec"
        }
        $resumenProd = "Omitido (solo pruebas /dev)"
        Add-Informe "Producción (/exec)" "OMITIDO" "Solo pruebas (/dev)"
    }
    else {
        $deployList = $infoDeploy.ProdDeployments
        $targetDeploymentId = $null
        if ($deployList.Count -gt 0) {
            $opcionesDeploy = @()
            foreach ($d in $deployList) {
                $opcionesDeploy += "@v$($d.Version) | $($d.Descripcion) | ID: $($d.Id)"
            }
            $opcionesDeploy += "Crear una NUEVA implementación (generará una URL /exec distinta)"
            $opcionesDeploy += "Salir / Cancelar (mantener /dev ya subido sin publicar /exec)"

            $selIdx = Select-MenuFlechas -Titulo "Elige qué implementación actualizar (se mantiene la misma URL /exec):" -Opciones $opcionesDeploy
            if ($selIdx -eq ($opcionesDeploy.Count - 1)) {
                $canceladoPorUsuario = $true
                $motivoCancelacion = "Cancelado antes de publicar versión de producción (/exec)."
                $resumenProd = "Cancelado por el usuario (/dev sí fue actualizado)"
                Add-Informe "Producción (/exec)" "CANCELADO" "Usuario seleccionó Salir"
                break
            }
            if ($selIdx -lt $deployList.Count) {
                $targetDeploymentId = $deployList[$selIdx].Id
            }
        }
        else {
            Write-Aviso "No hay implementaciones de producción previas (solo @HEAD). Se creará una nueva implementación /exec."
        }

        $defaultDeployDesc = if (-not [string]::IsNullOrWhiteSpace($MensajeCommit)) { $MensajeCommit } else { "Produccion ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))" }
        $deployDescInput = Read-Host "  Descripción de la nueva versión de producción (Enter para '$defaultDeployDesc')"
        $deployDesc = if ([string]::IsNullOrWhiteSpace($deployDescInput)) { $defaultDeployDesc } else { $deployDescInput.Trim() }

        if ($targetDeploymentId) {
            Write-Info "Actualizando implementación $targetDeploymentId con nueva versión..."
            $deployOut = & clasp deploy --deploymentId $targetDeploymentId --description $deployDesc 2>&1
        }
        else {
            Write-Info "Creando nueva implementación de producción..."
            $deployOut = & clasp deploy --description $deployDesc 2>&1
        }

        $deployOut | ForEach-Object { Write-Host "    $_" -ForegroundColor Gray }
        if ($LASTEXITCODE -ne 0) {
            throw "Falló 'clasp deploy'."
        }

        $finalId = $targetDeploymentId
        $finalVer = $null
        foreach ($l in $deployOut) {
            $cleanL = ($l.ToString() -replace '\x1B\[[0-9;]*[A-Za-z]', '').Trim()
            if ($cleanL -match '(AKfycb[A-Za-z0-9_-]+)\s+@(\d+)') {
                $finalId = $matches[1].Trim()
                $finalVer = $matches[2].Trim()
            }
        }

        if ($finalId) {
            $script:UrlProduccionExec = "https://script.google.com/macros/s/$finalId/exec"
            $verTexto = if ($finalVer) { "@v$finalVer" } else { "nueva versión" }
            Write-Ok "Producción actualizada ($verTexto)."
            $resumenProd = "OK -> $verTexto publicada (ID: $finalId, desc: '$deployDesc')"
            Add-Informe "Producción (/exec)" "OK" "$verTexto | ID: $finalId"
        }
        else {
            Write-Ok "Nueva versión publicada en producción."
            $resumenProd = "OK -> Nueva versión publicada (desc: '$deployDesc')"
            Add-Informe "Producción (/exec)" "OK" "clasp deploy completado"
        }
    }
    } while ($false)
}
catch {
    $huboErrores = $true
    Write-Host ""
    Write-Fallo $_.Exception.Message
    Add-Informe "Estado general" "ERROR" $_.Exception.Message
}

# ============================================================
# PASO 6: Informe y resumen final de toda la subida
# ============================================================
Write-Paso -Numero 6 -Total $totalPasos -Titulo "RESUMEN FINAL DE LA SUBIDA"
$script:Informe | Format-Table -AutoSize | Out-String | ForEach-Object { Write-Host $_ }

Write-Host "  DETALLE DE CÓMO HA IDO LA SUBIDA:" -ForegroundColor Cyan
Write-Host "    Proyecto:      $nombreProyecto ($ProyectoResuelto)" -ForegroundColor Gray
Write-Host "    Flujo elegido: $resumenFlujo" -ForegroundColor Gray
Write-Host "    Validación:    $resumenValidacion" -ForegroundColor Gray
Write-Host "    GitHub:        $resumenGitHub" -ForegroundColor Gray
Write-Host "    Apps Script:   $resumenClasp" -ForegroundColor Gray
Write-Host "    Producción:    $resumenProd" -ForegroundColor Gray
Write-Host "    Finalizado:    $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Gray
Write-Host ""

if ($script:UrlPruebasDev -or $script:UrlProduccionExec) {
    Write-Host "  URLS DEL PROYECTO (Ctrl+Click o seleccionar para copiar):" -ForegroundColor Cyan
    if ($script:UrlPruebasDev) {
        Write-Host "    [TESTING /dev]     " -ForegroundColor Yellow -NoNewline
        Write-Host $script:UrlPruebasDev -ForegroundColor White
    }
    if ($script:UrlProduccionExec) {
        Write-Host "    [PRODUCCION /exec] " -ForegroundColor Green -NoNewline
        Write-Host $script:UrlProduccionExec -ForegroundColor White
    }
    else {
        Write-Host "    [PRODUCCION /exec] (Sin implementación /exec creada aún)" -ForegroundColor DarkGray
    }
    Write-Host ""
}
elseif ($infoDeploy -and $infoDeploy.RawOutput) {
    Write-Aviso "No se pudieron extraer las URLs automáticamente. Salida de 'clasp deployments':"
    $infoDeploy.RawOutput | ForEach-Object { Write-Host "    $_" -ForegroundColor Gray }
    Write-Host ""
}

if ($huboErrores) {
    Write-Host "  [SUBIDA DETENIDA CON ERRORES] Revisa los errores indicados arriba." -ForegroundColor Red
}
elseif ($canceladoPorUsuario) {
    Write-Host "  [PROCESO CANCELADO POR EL USUARIO] $motivoCancelacion" -ForegroundColor Yellow
}
else {
    Write-Host "  [SUBIDA COMPLETADA SIN ERRORES] Todo el proceso finalizó correctamente." -ForegroundColor Green
}

Write-Host ""
Read-Host "Pulsa ENTER para cerrar esta ventana" | Out-Null
