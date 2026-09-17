@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ===========================================
echo   MyMeal - envoi du code sur GitHub
echo ===========================================
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo [X] git est introuvable.
  echo     Installe-le depuis https://git-scm.com/download/win puis relance ce fichier.
  echo.
  pause
  exit /b 1
)

if not exist ".git" (
  echo [1/3] Initialisation du depot...
  git init -b main >nul
) else (
  echo [1/3] Depot git deja initialise.
)

echo [2/3] Commit...
git add -A
git diff --cached --quiet
if errorlevel 1 (
  git commit -F MESSAGE-COMMIT.txt
) else (
  echo       Rien de nouveau a committer.
)

echo.
echo [3/3] Creation du depot distant et push...
echo.

where gh >nul 2>&1
if errorlevel 1 goto sans_gh

gh auth status >nul 2>&1
if errorlevel 1 (
  echo       GitHub CLI n'est pas connecte. Lancement de la connexion...
  echo       Choisis : GitHub.com  ^>  HTTPS  ^>  Login with a web browser
  echo.
  gh auth login
)

git remote get-url origin >nul 2>&1
if errorlevel 1 (
  gh repo create mymeal --private --source=. --remote=origin --push
) else (
  git push -u origin main
)
goto fin

:sans_gh
echo       GitHub CLI ^(gh^) n'est pas installe.
echo.
echo       Option A - l'installer ^(recommande^) :
echo           winget install --id GitHub.cli
echo       puis relance ce fichier.
echo.
echo       Option B - a la main :
echo           1. Cree un depot vide "mymeal" sur https://github.com/new
echo              ^(prive, SANS README ni .gitignore^)
echo           2. Puis colle ces deux lignes ici :
echo              git remote add origin https://github.com/TON-COMPTE/mymeal.git
echo              git push -u origin main
echo.

:fin
echo.
echo ===========================================
echo   Termine. Regarde le resultat ci-dessus.
echo ===========================================
echo.
pause
