@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Render final
set "PY="
for %%D in ("%~dp0..\garaje-render" "%USERPROFILE%\Documents\garaje-render" "%USERPROFILE%\OneDrive\Documents\garaje-render" "%USERPROFILE%\OneDrive\Documentos\garaje-render" "%USERPROFILE%\Documentos\garaje-render" "%~dp0.") do if not defined PY if exist "%%~D\.venv\Scripts\python.exe" set "PY=%%~D\.venv\Scripts\python.exe"
if defined PY goto listo
echo No encontre el entorno de los garajes; preparo uno nuevo. Tarda unos minutos.
where uv >nul 2>nul || winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
set "UV=uv"
where uv >nul 2>nul || set "UV=%LOCALAPPDATA%\Microsoft\WinGet\Links\uv.exe"
"%UV%" venv --python 3.13 .venv || goto mal
"%UV%" pip install --python .venv\Scripts\python.exe bpy==5.3.1 numpy opencv-python-headless imageio-ffmpeg || goto mal
set "PY=%~dp0.venv\Scripts\python.exe"
:listo
echo Uso "%PY%"
if exist prueba\ok2.txt goto todo
"%PY%" -W ignore en_tu_compu.py prueba || goto mal
echo ok> prueba\ok2.txt
echo.
echo Mira las imagenes de la carpeta "prueba". Si se ven bien, sigue el video completo.
pause
:todo
"%PY%" -W ignore en_tu_compu.py todo || goto mal
echo.
echo LISTO: el video esta en esta carpeta
start "" .
pause
exit /b 0
:mal
echo.
echo Algo fallo. Mandame una foto de esta ventana. Si se corto a medias, vuelve a abrir este archivo: continua donde iba.
pause
exit /b 1
