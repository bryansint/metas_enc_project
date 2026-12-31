<#
.SYNOPSIS
    Prepara el entorno local para proyectos de Google Apps Script (Node.js, npm, clasp, dependencias y login).
.DESCRIPTION
    Script portable para copiar en cualquier proyecto de Google Apps Script.
    Si se ejecuta sin -EnVentanaNueva, abre automáticamente una ventana nueva de PowerShell
    para mostrar el progreso paso a paso sin cerrar la ventana al finalizar.
#>
param(
    [switch]$EnVentanaNueva,
    [string]$ProyectoDir = ""
)

$ErrorActionPreference = "Stop"

# --- Utilidades de interfaz y registro ---
$script:Resumen = New-Object System.Collections.Generic.List[PSObject]

function Add-Resultado {
    param(
        [string]$Componente,
        [string]$Estado,
        [string]$Detalle
    )
    $script:Resumen.Add([PSCustomObject]@{
        Componente = $Componente
        Estado     = $Estado
        Detalle    = $Detalle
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
    } catch {}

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
                } else {
                    Write-Host $texto -ForegroundColor Gray
                }
            }

            $tecla = [Console]::ReadKey($true)
            switch ($tecla.Key) {
                "UpArrow"   { $indice = ($indice - 1 + $Opciones.Count) % $Opciones.Count }
                "DownArrow" { $indice = ($indice + 1) % $Opciones.Count }
                "Enter"     { return $indice }
            }
        }
    } finally {
        try { [Console]::CursorVisible = $cursorPrev } catch {}
    }
}

function Get-NombreRepoCompleto {
    param([string]$RemoteUrl)
    if ($RemoteUrl -match '[:/]([^/:]+/[^/]+?)(?:\.git)?$') {
        return $matches[1]
    }
    return $RemoteUrl
}

function ConvertTo-GitRemoteUrl {
    param([string]$Entrada)
    $limpio = $Entrada.Trim()
    if ($limpio -match "^https?://|^git@") {
        return $limpio
    }
    if ($limpio -match "^[^/]+/[^/]+$") {
        return "https://github.com/$limpio.git"
    }
    throw "Formato no válido ('$limpio'). Usa 'usuario/repo' o la URL completa del repositorio."
}

function Update-PathSesion {
    $pathMachine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $pathUser    = [Environment]::GetEnvironmentVariable("Path", "User")
    $rutasExtra  = @(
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
    if ((Test-Path (Join-Path $scriptDir ".clasp.json")) -or (Test-Path (Join-Path $scriptDir "package.json"))) {
        return $scriptDir
    }

    $parentDir = Split-Path $scriptDir -Parent
    if ($parentDir -and ((Test-Path (Join-Path $parentDir ".clasp.json")) -or (Test-Path (Join-Path $parentDir "package.json")))) {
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

    Write-Host "Abriendo ventana nueva para ejecutar la instalación local..." -ForegroundColor Cyan
    Start-Process -FilePath $psExe -ArgumentList $argumentos -WorkingDirectory $ProyectoResuelto | Out-Null
    exit 0
}

# --- Ejecución dentro de la ventana nueva ---
$nombreProyecto = Split-Path $ProyectoResuelto -Leaf
try {
    $host.UI.RawUI.WindowTitle = "Instalación Local Apps Script - $nombreProyecto"
} catch {}

Set-Location $ProyectoResuelto

Write-Host ""
Write-Host "************************************************************" -ForegroundColor Cyan
Write-Host "   PREPARACIÓN DE ENTORNO LOCAL - GOOGLE APPS SCRIPT" -ForegroundColor White
Write-Host "   Proyecto: $nombreProyecto" -ForegroundColor Gray
Write-Host "   Ruta:     $ProyectoResuelto" -ForegroundColor Gray
Write-Host "************************************************************" -ForegroundColor Cyan

$totalPasos = 7
$huboErrores = $false

try {
    # ============================================================
    # PASO 1: Verificar configuración del proyecto (.clasp.json)
    # ============================================================
    Write-Paso -Numero 1 -Total $totalPasos -Titulo "Verificando archivos del proyecto"

    $claspJsonPath = Join-Path $ProyectoResuelto ".clasp.json"
    $packageJsonPath = Join-Path $ProyectoResuelto "package.json"

    if (Test-Path $claspJsonPath) {
        try {
            $claspConfig = Get-Content $claspJsonPath -Raw | ConvertFrom-Json
            Write-Ok "Encontrado .clasp.json"
            Write-Info "scriptId: $($claspConfig.scriptId)"
            if ($claspConfig.rootDir) {
                Write-Info "rootDir:  $($claspConfig.rootDir)"
            }
            Add-Resultado ".clasp.json" "OK" "Configurado (scriptId detectado)"
        } catch {
            Write-Aviso "Existe .clasp.json pero no se pudo parsear como JSON: $($_.Exception.Message)"
            Add-Resultado ".clasp.json" "AVISO" "Archivo presente pero con formato inválido"
        }
    } else {
        Write-Aviso "No se encontró .clasp.json en $ProyectoResuelto."
        Write-Info "Podrás vincularlo después con 'clasp clone <scriptId>' o 'clasp create'."
        Add-Resultado ".clasp.json" "OMITIDO" "No existe en el proyecto"
    }

    # ============================================================
    # PASO 2: Verificar repositorio Git y rama (main)
    # ============================================================
    Write-Paso -Numero 2 -Total $totalPasos -Titulo "Verificando repositorio Git y rama (main)"
    Update-PathSesion

    $gitCmd = Get-Command git -ErrorAction SilentlyContinue
    if (-not $gitCmd) {
        Write-Aviso "No se encontró 'git' en el PATH. Instálalo para gestionar el repositorio."
        Add-Resultado "Repositorio Git" "AVISO" "git no encontrado en PATH"
    } else {
        $gitDir = Join-Path $ProyectoResuelto ".git"
        if (-not (Test-Path $gitDir)) {
            Write-Aviso "Esta carpeta no tiene un repositorio Git inicializado (.git)."
            $opcionesInit = @(
                "Inicializar Git en rama 'main' y configurar remoto 'origin'",
                "Omitir configuración de Git por ahora"
            )
            $selInit = Select-MenuFlechas -Titulo "¿Deseas inicializar Git ahora?" -Opciones $opcionesInit
            if ($selInit -eq 0) {
                & git init
                if ($LASTEXITCODE -ne 0) { throw "Falló 'git init'." }
                & git branch -M main 2>$null
                $repoInput = Read-Host "  Introduce 'usuario/repo' (ej. mi_usuario/mi_proyecto) o URL completa"
                if (-not [string]::IsNullOrWhiteSpace($repoInput)) {
                    $nuevaUrl = ConvertTo-GitRemoteUrl -Entrada $repoInput
                    & git remote add origin $nuevaUrl
                    if ($LASTEXITCODE -ne 0) { throw "Falló 'git remote add origin'." }
                    $nombreRepoCompleto = Get-NombreRepoCompleto -RemoteUrl $nuevaUrl
                    Write-Ok "Repositorio configurado: $nombreRepoCompleto (rama: main)"
                    Add-Resultado "Repositorio Git" "CONFIGURADO" "$nombreRepoCompleto (main)"
                } else {
                    Add-Resultado "Repositorio Git" "AVISO" "Inicializado sin remoto origin"
                }
            } else {
                Add-Resultado "Repositorio Git" "OMITIDO" "Sin .git"
            }
        } else {
            $originUrl = (& git remote get-url origin 2>$null | Out-String).Trim()
            $ramaActual = (& git branch --show-current 2>$null | Out-String).Trim()
            if ([string]::IsNullOrWhiteSpace($ramaActual)) { $ramaActual = "(sin commits aún)" }

            if ([string]::IsNullOrWhiteSpace($originUrl)) {
                Write-Aviso "El repositorio no tiene remoto 'origin' configurado."
                $repoInput = Read-Host "  Introduce 'usuario/repo' (ej. mi_usuario/mi_proyecto) o URL completa"
                if (-not [string]::IsNullOrWhiteSpace($repoInput)) {
                    $originUrl = ConvertTo-GitRemoteUrl -Entrada $repoInput
                    & git remote add origin $originUrl
                    if ($LASTEXITCODE -ne 0) { throw "Falló 'git remote add origin'." }
                }
            }

            $nombreRepoCompleto = if ($originUrl) { Get-NombreRepoCompleto -RemoteUrl $originUrl } else { "(sin remoto origin)" }
            Write-Ok "Repositorio detectado: $nombreRepoCompleto"
            Write-Info "URL remota (origin):   $originUrl"
            Write-Info "Rama actual:           $ramaActual"

            if ($ramaActual -ne "main" -and $ramaActual -ne "(sin commits aún)") {
                Write-Aviso "La rama actual es '$ramaActual' en lugar de 'main'."
                $opcionesRama = @(
                    "Cambiar / asegurar rama 'main' (recomendado para deploy_completo.ps1)",
                    "Mantener la rama '$ramaActual'"
                )
                $selRama = Select-MenuFlechas -Titulo "¿Quieres cambiar a la rama 'main'?" -Opciones $opcionesRama
                if ($selRama -eq 0) {
                    $existeMain = (& git branch --list main | Out-String).Trim()
                    if ($existeMain) {
                        & git checkout main
                    } else {
                        & git branch -M main
                    }
                    if ($LASTEXITCODE -ne 0) { throw "No se pudo cambiar a la rama 'main'." }
                    $ramaActual = "main"
                    Write-Ok "Rama cambiada a 'main'."
                }
            }

            $opcionesRepo = @(
                "Sí, es el repositorio correcto ($nombreRepoCompleto | rama: $ramaActual)",
                "No, cambiar la URL del remoto 'origin'"
            )
            $selRepo = Select-MenuFlechas -Titulo "Confirma que estás en el repositorio correcto:" -Opciones $opcionesRepo
            if ($selRepo -eq 1) {
                $repoInput = Read-Host "  Nueva URL completa o 'usuario/repo' (ej. mi_usuario/mi_proyecto)"
                if ([string]::IsNullOrWhiteSpace($repoInput)) {
                    throw "No se indicó ninguna URL de repositorio."
                }
                $originUrl = ConvertTo-GitRemoteUrl -Entrada $repoInput
                & git remote set-url origin $originUrl
                if ($LASTEXITCODE -ne 0) { throw "Falló 'git remote set-url origin'." }
                $nombreRepoCompleto = Get-NombreRepoCompleto -RemoteUrl $originUrl
                Write-Ok "Remoto 'origin' actualizado a: $nombreRepoCompleto ($originUrl)"
            }

            Add-Resultado "Repositorio Git" "OK" "$nombreRepoCompleto (rama: $ramaActual)"
        }
    }

    # ============================================================
    # PASO 3: Comprobar / Instalar Node.js y npm
    # ============================================================
    Write-Paso -Numero 3 -Total $totalPasos -Titulo "Comprobando Node.js y npm"
    Update-PathSesion

    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $npmCmd  = Get-Command npm -ErrorAction SilentlyContinue

    if ($nodeCmd -and $npmCmd) {
        $nodeVer = (& node -v).Trim()
        $npmVer  = (& npm -v).Trim()
        Write-Ok "Node.js ya está instalado ($nodeVer)"
        Write-Ok "npm ya está instalado (v$npmVer)"
        Add-Resultado "Node.js" "YA INSTALADO" $nodeVer
        Add-Resultado "npm" "YA INSTALADO" "v$npmVer"
    } else {
        Write-Info "Node.js o npm no están disponibles en el sistema. Buscando winget..."
        $wingetCmd = Get-Command winget -ErrorAction SilentlyContinue
        if (-not $wingetCmd) {
            throw "No se encontró 'winget' para instalar Node.js automáticamente. Instálalo manualmente desde https://nodejs.org/ y vuelve a ejecutar este script."
        }

        Write-Info "Instalando OpenJS.NodeJS.LTS mediante winget (esto puede tardar unos minutos)..."
        & winget install --id OpenJS.NodeJS.LTS --exact --accept-source-agreements --accept-package-agreements
        if ($LASTEXITCODE -ne 0) {
            throw "winget falló al instalar OpenJS.NodeJS.LTS (código de salida: $LASTEXITCODE)."
        }

        Write-Info "Actualizando variables de entorno (PATH) en esta sesión..."
        Update-PathSesion

        $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
        $npmCmd  = Get-Command npm -ErrorAction SilentlyContinue

        if (-not ($nodeCmd -and $npmCmd)) {
            throw "Node.js se instaló pero 'node' o 'npm' siguen sin reconocerse en el PATH. Cierra esta ventana, abre una nueva y vuelve a ejecutar el script."
        }

        $nodeVer = (& node -v).Trim()
        $npmVer  = (& npm -v).Trim()
        Write-Ok "Node.js instalado correctamente ($nodeVer)"
        Write-Ok "npm disponible (v$npmVer)"
        Add-Resultado "Node.js" "INSTALADO" $nodeVer
        Add-Resultado "npm" "INSTALADO" "v$npmVer"
    }

    # ============================================================
    # PASO 4: Comprobar / Instalar @google/clasp
    # ============================================================
    Write-Paso -Numero 4 -Total $totalPasos -Titulo "Comprobando @google/clasp"
    Update-PathSesion

    $claspCmd = Get-Command clasp -ErrorAction SilentlyContinue
    if ($claspCmd) {
        $claspVer = (& clasp --version 2>&1 | Out-String).Trim()
        Write-Ok "clasp ya está instalado ($claspVer)"
        Add-Resultado "@google/clasp" "YA INSTALADO" $claspVer
    } else {
        Write-Info "Instalando @google/clasp globalmente con npm..."
        & npm install -g @google/clasp
        if ($LASTEXITCODE -ne 0) {
            throw "npm install -g @google/clasp falló (código de salida: $LASTEXITCODE)."
        }

        Update-PathSesion
        $claspCmd = Get-Command clasp -ErrorAction SilentlyContinue
        if (-not $claspCmd) {
            throw "@google/clasp se instaló pero el comando 'clasp' no aparece en el PATH."
        }

        $claspVer = (& clasp --version 2>&1 | Out-String).Trim()
        Write-Ok "@google/clasp instalado correctamente ($claspVer)"
        Add-Resultado "@google/clasp" "INSTALADO" $claspVer
    }

    # ============================================================
    # PASO 5: Dependencias locales del proyecto (package.json)
    # ============================================================
    Write-Paso -Numero 5 -Total $totalPasos -Titulo "Dependencias locales del proyecto"

    if (Test-Path $packageJsonPath) {
        Write-Info "Se encontró package.json. Ejecutando 'npm install'..."
        & npm install
        if ($LASTEXITCODE -ne 0) {
            throw "'npm install' en el proyecto falló (código de salida: $LASTEXITCODE)."
        }
        Write-Ok "Dependencias de package.json instaladas correctamente."
        Add-Resultado "Dependencias npm" "INSTALADO" "npm install completado"
    } else {
        Write-Info "Este proyecto no tiene package.json. No requiere dependencias npm adicionales."
        Add-Resultado "Dependencias npm" "OMITIDO" "Sin package.json"
    }

    # ============================================================
    # PASO 6: Comprobar / Iniciar sesión en clasp (.clasprc.json)
    # ============================================================
    Write-Paso -Numero 6 -Total $totalPasos -Titulo "Verificando sesión de Google (clasp login)"

    $clasprcPath = Join-Path $env:USERPROFILE ".clasprc.json"
    if (Test-Path $clasprcPath) {
        Write-Ok "Ya existe una sesión guardada en $clasprcPath"
        Add-Resultado "Sesión clasp" "YA INICIADA" $clasprcPath
    } else {
        Write-Info "No se encontró $clasprcPath."
        Write-Aviso "Se abrirá tu navegador para iniciar sesión con la cuenta de Google del proyecto."
        Write-Info "Ejecutando 'clasp login'..."
        & clasp login
        if ($LASTEXITCODE -ne 0) {
            throw "'clasp login' no se completó correctamente (código de salida: $LASTEXITCODE)."
        }

        if (Test-Path $clasprcPath) {
            Write-Ok "Sesión iniciada y credenciales guardadas en $clasprcPath"
            Add-Resultado "Sesión clasp" "INICIADA" $clasprcPath
        } else {
            Write-Aviso "'clasp login' terminó pero no se detectó $clasprcPath."
            Add-Resultado "Sesión clasp" "AVISO" "Verificar credenciales manualmente"
        }
    }

    # ============================================================
    # PASO 7: Verificación final de conexión con Apps Script
    # ============================================================
    Write-Paso -Numero 7 -Total $totalPasos -Titulo "Verificación final del proyecto"

    if ((Test-Path $claspJsonPath) -and (Test-Path $clasprcPath)) {
        Write-Info "Comprobando estado con 'clasp status'..."
        $statusSalida = & clasp status 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Ok "'clasp status' respondió correctamente. El proyecto está listo para 'clasp push' / 'clasp pull'."
            Add-Resultado "Conexión proyecto" "OK" "clasp status correcto"
        } else {
            $statusTexto = ($statusSalida | Out-String).Trim()
            Write-Aviso "'clasp status' devolvió un error:"
            Write-Host $statusTexto -ForegroundColor Yellow
            Write-Info "Si el error menciona la API de Apps Script, actívala en: https://script.google.com/home/usersettings"
            Write-Info "Si el error es de permisos, asegúrate de haber iniciado sesión con la cuenta correcta (clasp logout && clasp login)."
            Add-Resultado "Conexión proyecto" "AVISO" "Revisar permisos o API de Apps Script"
        }
    } else {
        Write-Info "Se omite 'clasp status' porque falta .clasp.json o .clasprc.json."
        Add-Resultado "Conexión proyecto" "OMITIDO" "Falta .clasp.json o sesión"
    }

} catch {
    $huboErrores = $true
    Write-Host ""
    Write-Fallo $_.Exception.Message
    Add-Resultado "Proceso general" "ERROR" $_.Exception.Message
}

# --- Resumen final ---
Write-Host ""
Write-Host "============================================================" -ForegroundColor DarkCyan
Write-Host "  RESUMEN DE LA INSTALACIÓN" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor DarkCyan
$script:Resumen | Format-Table -AutoSize | Out-String | ForEach-Object { Write-Host $_ }

if (-not $huboErrores) {
    Write-Host "  Todo listo. Ya puedes usar 'clasp push', 'clasp pull' o 'clasp open'." -ForegroundColor Green
} else {
    Write-Host "  La instalación terminó con errores. Revisa los mensajes anteriores." -ForegroundColor Red
}

Write-Host ""
Read-Host "Pulsa ENTER para cerrar esta ventana" | Out-Null
