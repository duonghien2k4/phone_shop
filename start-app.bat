@echo off
setlocal
chcp 65001 >nul

set "ROOT=%~dp0"
set "BACKEND=%ROOT%my-web\backend"
set "FRONTEND=%ROOT%my-web\frontend"

echo Dang kiem tra moi truong...
where node >nul 2>nul
if errorlevel 1 (
    echo [LOI] Khong tim thay Node.js. Hay cai Node.js roi thu lai.
    pause
    exit /b 1
)

if not exist "%BACKEND%\node_modules" (
    echo Dang cai dat dependencies cho backend...
    call npm install --prefix "%BACKEND%"
    if errorlevel 1 (
        echo [LOI] Cai dat backend that bai.
        pause
        exit /b 1
    )
)

if not exist "%FRONTEND%\node_modules" (
    echo Dang cai dat dependencies cho frontend...
    call npm install --prefix "%FRONTEND%"
    if errorlevel 1 (
        echo [LOI] Cai dat frontend that bai.
        pause
        exit /b 1
    )
)

echo.
echo Dang mo Backend va Frontend...

start "PHONE SHOP - Backend" /D "%BACKEND%" cmd /k "npm run start:dev"
start "PHONE SHOP - Frontend" /D "%FRONTEND%" cmd /k "npm run dev"

echo Da khoi dong thanh cong.
timeout /t 3 >nul
exit /b 0
