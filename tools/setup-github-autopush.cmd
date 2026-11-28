@echo off
setlocal enabledelayedexpansion
echo ============================================================================
echo   SETUP AUTO-PUSH GITHUB UNTUK MACHINE INI
echo ============================================================================
echo.

where gh >nul 2>&1
if errorlevel 1 (
  echo [ERROR] GitHub CLI (gh) tidak dijumpai.
  pause
  exit /b 1
)

echo [1/4] Menyemak status log masuk GitHub...
gh auth status >nul 2>&1
if errorlevel 1 (
  echo.
  echo Browser akan dibuka untuk log masuk GitHub secara rasmi dan selamat.
  echo Pilih akaun GitHub anda dan sahkan kod di browser.
  echo.
  gh auth login --hostname github.com --git-protocol https --scopes workflow --web --clipboard
  if errorlevel 1 (
    echo [ERROR] Log masuk GitHub dibatalkan atau gagal.
    pause
    exit /b 1
  )
) else (
  echo Sudah log masuk ke GitHub.
)

echo.
echo [2/4] Menyambungkan kredensial GitHub CLI ke Git pada machine ini...
gh auth setup-git --hostname github.com
git config --global credential.helper manager
git config --global push.autoSetupRemote true
git config --global init.defaultBranch main
git config --global core.autocrlf true

echo.
echo [3/4] Menetapkan nama dan emel Git global daripada profil GitHub anda...
for /f "delims=" %%i in ('gh api user --jq ".name // .login"') do set "GH_NAME=%%i"
for /f "delims=" %%i in ('gh api user --jq "(.id | tostring) + \"+\" + .login + \"@users.noreply.github.com\""') do set "GH_EMAIL=%%i"

if not "%GH_NAME%"=="" (
  git config --global user.name "%GH_NAME%"
  git config --local --unset user.name >nul 2>&1
  echo   user.name  = %GH_NAME%
)
if not "%GH_EMAIL%"=="" (
  git config --global user.email "%GH_EMAIL%"
  git config --local --unset user.email >nul 2>&1
  echo   user.email = %GH_EMAIL%
)

echo.
echo [4/4] Menyemak remote 'origin' bagi projek ini...
cd /d "%~dp0.."
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  echo Remote 'origin' belum wujud. Mencipta repo GitHub 'sksj-annual-dinner-2026' dan push...
  gh repo create sksj-annual-dinner-2026 --public --source=. --remote=origin --push
  if errorlevel 1 (
    echo [INFO] Jika nama repo sudah wujud, tambah remote secara manual:
    echo        git remote add origin https://github.com/USERNAME/REPO.git
    echo        git push -u origin main
  )
) else (
  echo Remote 'origin' sudah wujud. Melakukan git push...
  git push -u origin main
)

echo.
echo ============================================================================
echo   SELESAI! Machine ini kini sedia untuk auto-push ke GitHub.
echo   - Setiap kali anda jalankan "git commit", ia akan auto-push ke GitHub.
echo   - Atau jalankan "tools\autopush.cmd" untuk add + commit + push sekali gus.
echo ============================================================================
pause
