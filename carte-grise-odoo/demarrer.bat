@echo off
chcp 65001 >nul
title Carte Grise - Odoo
cd /d "%~dp0"
set "CGO_URL=http://127.0.0.1:5199"
if /i "%~1"=="ouvrir" goto ouvrir

rem Deja ouvert : on affiche simplement la fenetre
powershell -NoProfile -Command "try { $null = Invoke-WebRequest -Uri '%CGO_URL%/api/reglages' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }"
if not errorlevel 1 goto ouvrir

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js n'est pas installe : relancez "Installer-Carte-Grise-Odoo.bat".
  echo.
  pause
  exit /b
)
if not exist node_modules (
  echo  Premiere utilisation : installation des composants, patientez une minute...
  call npm ci --omit=dev --no-audit --no-fund
)

echo.
echo  Carte Grise - Odoo demarre. Laissez cette fenetre ouverte (vous pouvez la reduire).
echo.
start "" /min cmd /c "timeout /t 2 /nobreak >nul & call "%~f0" ouvrir"
node server.js
echo.
echo  Le programme s'est arrete. Si un message d'erreur est affiche ci-dessus, notez-le.
pause
exit /b

:ouvrir
rem Edge en mode application (fenetre sans barre d'adresse) ; sinon le navigateur par defaut
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app=%CGO_URL%
) else (
  start "" %CGO_URL%
)
exit /b
