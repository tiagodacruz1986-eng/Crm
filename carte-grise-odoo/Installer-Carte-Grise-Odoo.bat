@echo off
setlocal
title Installation de Carte Grise - Odoo
rem ============================================================================
rem  Installer-Carte-Grise-Odoo.bat
rem  Double-cliquez sur ce fichier pour INSTALLER ou METTRE A JOUR le programme
rem  "Carte Grise - Odoo" sur ce PC (Windows 10 ou 11). Il installe Node.js si
rem  besoin, copie le programme, telecharge ses composants et cree un raccourci
rem  sur le bureau. Vos reglages (cles Odoo et Anthropic) ne sont jamais effaces.
rem ============================================================================
set "CGO_SELF=%~f0"
set "CGO_HERE=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "if($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage'){Write-Host 'Windows bloque ce programme sur ce PC (mode protege). Montrez ce message a la personne qui gere ce PC.'; exit 1}; $t=[IO.File]::ReadAllText($env:CGO_SELF); $i=$t.LastIndexOf('#CGO' + '_POWERSHELL#'); if($i -lt 0){Write-Host 'Fichier incomplet : telechargez-le de nouveau.'; exit 1}; try{Invoke-Expression $t.Substring($i)}catch{Write-Host ''; Write-Host ('ERREUR inattendue : ' + $_.Exception.Message) -ForegroundColor Red; Write-Host 'Relancez ce fichier ; si le message revient, photographiez cette fenetre.' -ForegroundColor Yellow; exit 1}" & echo. & pause & exit /b
#CGO_POWERSHELL#
# --------------------------------------------------------------------------
# Suite du fichier : programme d'installation (PowerShell, fourni avec Windows)
# --------------------------------------------------------------------------
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
try { [Net.WebRequest]::DefaultWebProxy.Credentials = [Net.CredentialCache]::DefaultCredentials } catch { }

$ZipUrl = 'https://github.com/tiagodacruz1986-eng/Crm/archive/refs/heads/main.zip'
$Dir = Join-Path $env:LOCALAPPDATA 'CarteGriseOdoo\programme'
$Port = 5199
$tmp = $null

function Say([string]$text, [string]$color = 'Gray') { Write-Host $text -ForegroundColor $color }
function Step([string]$text) { Write-Host ''; Write-Host ('> ' + $text) -ForegroundColor Cyan }
function Remove-Temp { if ($tmp -and (Test-Path -LiteralPath $tmp)) { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue } }
function Fail([string]$text) {
  Remove-Temp
  Write-Host ''
  Write-Host ('ERREUR : ' + $text) -ForegroundColor Red
  Write-Host 'Vos reglages sont intacts. Vous pouvez relancer ce fichier quand vous voulez.' -ForegroundColor Yellow
  exit 1
}

Say ''
Say '  ==============================================' 'White'
Say '   Carte Grise - Odoo : installation / mise a jour' 'White'
Say '  ==============================================' 'White'
Say ('  Dossier du programme : ' + $Dir)

# --- 1. Le programme ne doit pas tourner pendant la mise a jour ---------------
function Test-Running {
  try { $null = Invoke-WebRequest -Uri ('http://127.0.0.1:' + $Port + '/api/reglages') -UseBasicParsing -TimeoutSec 3; return $true } catch { return $false }
}
$tries = 0
while ((Test-Running) -and ($tries -lt 5)) {
  $tries++
  Say ''
  Say '  Le programme Carte Grise - Odoo est ouvert en ce moment.' 'Yellow'
  Say '  Fermez sa fenetre noire (ou Ctrl+C dedans), puis appuyez sur Entree ici.' 'Yellow'
  $null = Read-Host
}
if (Test-Running) { Fail 'Le programme est toujours ouvert. Fermez sa fenetre noire, puis relancez ce fichier.' }

# --- 2. Node.js -------------------------------------------------------------
function Add-NodeToPath {
  foreach ($p in @((Join-Path $env:ProgramFiles 'nodejs'), (Join-Path $env:LOCALAPPDATA 'Programs\nodejs'))) {
    if ((Test-Path -LiteralPath (Join-Path $p 'node.exe')) -and (($env:Path -split ';') -notcontains $p)) { $env:Path = $p + ';' + $env:Path }
  }
}
function Test-Node {
  try {
    $v = & node -v
    if ("$v" -match '^v(\d+)\.(\d+)') { $maj = [int]$Matches[1]; $min = [int]$Matches[2]; return (($maj -gt 22) -or (($maj -eq 22) -and ($min -ge 13))) }
  } catch { }
  return $false
}
Step 'Verification de Node.js (le moteur du programme)'
Add-NodeToPath
if (Test-Node) {
  Say ('  Node.js ' + (& node -v) + ' est deja installe.') 'Green'
} else {
  Say '  Node.js 22.13 ou plus recent est necessaire : installation...'
  Say '  Windows va demander votre accord (fenetre "Voulez-vous autoriser...") : repondez Oui.' 'Yellow'
  $ok = $false
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    try { & winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements } catch { }
    Add-NodeToPath
    $ok = Test-Node
  }
  if (-not $ok) {
    try {
      Say '  Telechargement de l''installateur officiel de Node.js...'
      $index = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json' -UseBasicParsing
      $lts = $index | Where-Object { $_.lts -and ($_.files -contains 'win-x64-msi') } | Select-Object -First 1
      $arch = 'x64'
      if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { $arch = 'arm64' }
      $msi = Join-Path $env:TEMP ('node-' + $lts.version + '-' + $arch + '.msi')
      Invoke-WebRequest -Uri ('https://nodejs.org/dist/' + $lts.version + '/node-' + $lts.version + '-' + $arch + '.msi') -OutFile $msi -UseBasicParsing
      $proc = [System.Diagnostics.Process]::Start('msiexec.exe', ('/i "' + $msi + '" /passive /norestart'))
      $proc.WaitForExit()
      Remove-Item -LiteralPath $msi -Force -ErrorAction SilentlyContinue
    } catch { }
    Add-NodeToPath
    $ok = Test-Node
  }
  if (-not $ok) {
    try { $null = [System.Diagnostics.Process]::Start('https://nodejs.org') } catch { }
    Fail 'Node.js n''a pas pu etre installe automatiquement. La page https://nodejs.org vient de s''ouvrir : installez la version LTS, puis relancez ce fichier.'
  }
  Say ('  Node.js ' + (& node -v) + ' installe.') 'Green'
}

# --- 3. Fichiers du programme -------------------------------------------------
# Lance depuis le dossier du programme (copie du depot) : on prend ces fichiers-la.
# Sinon : telechargement de la derniere version.
Step 'Fichiers du programme'
$here = ($env:CGO_HERE).TrimEnd('\')
$srcDir = $null
if ((Test-Path -LiteralPath (Join-Path $here 'server.js')) -and (Test-Path -LiteralPath (Join-Path $here 'src\lecture.js')) -and ($here.TrimEnd('\') -ine $Dir.TrimEnd('\'))) {
  $srcDir = $here
  Say ('  Copie depuis : ' + $srcDir)
} else {
  $tmp = Join-Path $env:TEMP ('carte-grise-odoo-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
  $null = [IO.Directory]::CreateDirectory($tmp)
  $zip = Join-Path $tmp 'programme.zip'
  Say '  Telechargement de la derniere version...'
  try { Invoke-WebRequest -Uri $ZipUrl -OutFile $zip -UseBasicParsing }
  catch { Fail ('Telechargement impossible. Verifiez la connexion internet, puis relancez ce fichier. (' + $_.Exception.Message + ')') }
  try { Expand-Archive -LiteralPath $zip -DestinationPath $tmp -Force }
  catch { Fail ('Le fichier telecharge est illisible. Relancez ce fichier. (' + $_.Exception.Message + ')') }
  $found = Get-ChildItem -LiteralPath $tmp -Directory -Recurse -Filter 'carte-grise-odoo' | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'src\lecture.js') } | Select-Object -First 1
  if (-not $found) { Fail 'Le telechargement ne contient pas le programme. Relancez ce fichier.' }
  $srcDir = $found.FullName
}
$null = [IO.Directory]::CreateDirectory($Dir)
foreach ($item in @('server.js', 'package.json', 'package-lock.json', 'demarrer.bat', 'Installer-Carte-Grise-Odoo.bat', 'LISEZMOI.md')) {
  $f = Join-Path $srcDir $item
  if (Test-Path -LiteralPath $f) { Copy-Item -LiteralPath $f -Destination $Dir -Force }
}
foreach ($sub in @('src', 'public')) {
  $dst = Join-Path $Dir $sub
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
  Copy-Item -LiteralPath (Join-Path $srcDir $sub) -Destination $dst -Recurse -Force
}
Say '  Fichiers copies.' 'Green'

# --- 4. Composants (une minute) -----------------------------------------------
Step 'Telechargement des composants'
try {
  $px = [Net.WebRequest]::GetSystemWebProxy().GetProxy([Uri]'https://registry.npmjs.org/')
  if ($px -and ($px.Host -ne 'registry.npmjs.org') -and (-not $env:HTTPS_PROXY)) { $env:HTTPS_PROXY = $px.AbsoluteUri; $env:HTTP_PROXY = $px.AbsoluteUri }
} catch { }
$npmCode = 1
Push-Location -LiteralPath $Dir
try {
  & cmd.exe /d /c 'npm ci --omit=dev --no-audit --no-fund'
  $npmCode = $LASTEXITCODE
} finally { Pop-Location }
if (($npmCode -ne 0) -or (-not (Test-Path -LiteralPath (Join-Path $Dir 'node_modules\@anthropic-ai\sdk')))) {
  Fail 'Les composants n''ont pas pu etre telecharges. Verifiez la connexion internet (proxy d''entreprise : demandez a votre informaticien), puis relancez ce fichier.'
}
Say '  Composants installes.' 'Green'
Remove-Temp

# --- 5. Raccourci sur le bureau ------------------------------------------------
Step 'Raccourci sur le bureau'
$desktopDir = [Environment]::GetFolderPath('Desktop')
$shortcutOk = $false
try {
  $shell = New-Object -ComObject WScript.Shell
  $link = $shell.CreateShortcut((Join-Path $desktopDir 'Carte Grise Odoo.lnk'))
  $link.TargetPath = Join-Path $Dir 'demarrer.bat'
  $link.WorkingDirectory = $Dir
  $link.WindowStyle = 7
  $link.Description = 'Glisser une carte grise : client, vehicule et job card dans Odoo'
  $edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'
  if (Test-Path -LiteralPath $edge) { $link.IconLocation = $edge + ',0' }
  $link.Save()
  $shortcutOk = $true
  Say '  Raccourci "Carte Grise Odoo" cree sur le bureau.' 'Green'
} catch { Say '  Le raccourci n''a pas pu etre cree.' 'Yellow' }

Say ''
Say '  ==============================================' 'Green'
Say '   Installation terminee.' 'Green'
Say '  ==============================================' 'Green'
Say ''
if ($shortcutOk) { Say '  Pour demarrer : double-cliquez sur "Carte Grise Odoo" sur le bureau.' } else { Say ('  Pour demarrer : double-cliquez sur demarrer.bat dans ' + $Dir) }
Say '  Au premier lancement, la fenetre "Reglages" s''ouvre : adresse Odoo, base, identifiant,'
Say '  cle API Odoo et cle Anthropic. Cliquez sur "Tester", puis "Enregistrer".'
Say '  Pour mettre a jour plus tard : relancez ce fichier.'
