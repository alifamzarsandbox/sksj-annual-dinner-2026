@echo off
setlocal
cd /d "%~dp0.."

set "MSG=%~1"
if "%MSG%"=="" (
  for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set "D=%%a-%%b-%%c"
  set "MSG=Update photobooth (%DATE% %TIME:~0,5%)"
)

git add -A
git diff --cached --quiet
if %errorlevel%==0 (
  echo Tiada perubahan baharu untuk di-commit. Menyemak push...
  git push
  exit /b %errorlevel%
)

echo Committing: %MSG%
git commit -m "%MSG%"
REM Nota: .git\hooks\post-commit akan auto-push secara automatik selepas commit.
exit /b %errorlevel%
