@echo off
rem ==================================================================
rem  Bon Manje Kreyol - setup and launch for Windows
rem
rem  Double-click this file, or run "setup.bat" in a terminal.
rem  It installs Node.js if needed, then runs scripts\setup.mjs, which
rem  installs the libraries, prepares the MySQL database and opens the
rem  app in your browser. Extra options are passed along, for example:
rem    setup.bat --skip-db --port 4000
rem ==================================================================
setlocal
title Bon Manje Kreyol setup
cd /d "%~dp0"

call :check_node
if not errorlevel 1 goto run

echo.
echo Node.js 20.9 or newer is required but was not found.
where winget >nul 2>nul
if errorlevel 1 goto manual_node

choice /C YN /M "Install Node.js LTS now using winget"
if errorlevel 2 goto manual_node

winget install --id OpenJS.NodeJS.LTS --exact --accept-source-agreements --accept-package-agreements
rem This window does not see the updated PATH yet, so add the default install folder.
set "PATH=%ProgramFiles%\nodejs;%PATH%"
call :check_node
if not errorlevel 1 goto run

echo.
echo Node.js was installed, but this window cannot find it yet.
echo Close this window and run setup.bat again.
goto fail

:manual_node
echo.
echo Please install Node.js LTS from https://nodejs.org and run setup.bat again.
goto fail

:run
node "scripts\setup.mjs" %*
if errorlevel 1 goto fail
exit /b 0

:fail
echo.
pause
exit /b 1

:check_node
where node >nul 2>nul || exit /b 1
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)"
exit /b %errorlevel%
