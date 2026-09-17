@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo ===========================================
echo   MyMeal - deploiement direct sur Vercel
echo   (sans passer par GitHub)
echo ===========================================
echo.
echo   A n'utiliser que si tu ne veux PAS de depot GitHub.
echo   Sinon, prends plutot 1-pousser-sur-github.bat puis
echo   l'import depuis le tableau de bord Vercel.
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [X] Node.js est introuvable.
  echo     Installe-le depuis https://nodejs.org puis relance ce fichier.
  echo.
  pause
  exit /b 1
)

echo   Une page de connexion Vercel va s'ouvrir dans ton navigateur.
echo   Connecte-toi, puis reviens ici.
echo.
pause

call npx --yes vercel@latest login
call npx --yes vercel@latest --prod

echo.
echo ===========================================
echo   Termine. L'URL de l'app est affichee ci-dessus.
echo   Pense ensuite a ajouter la base Neon :
echo   projet Vercel ^> Storage ^> Create Database ^> Neon
echo ===========================================
echo.
pause
