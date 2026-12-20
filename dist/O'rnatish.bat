@echo off
title SomaGame - O'zbekcha tarjima o'rnatish
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================
echo   SomaGame - O'zbekcha til paketi
echo ============================================
echo.

set "ZIP=%~dp0SomaGame-Uzbek-v1.1.zip"
if not exist "%ZIP%" (
  echo [XATO] Paket fayli topilmadi:
  echo        %ZIP%
  echo.
  echo Bu faylni .bat bilan bir papkada saqlang.
  pause
  exit /b 1
)

set "MC=%APPDATA%\.minecraft"
if not exist "%MC%" (
  echo [XATO] Minecraft papkasi topilmadi:
  echo        %MC%
  echo.
  echo 1^) Minecraft'ni bir marta ishga tushiring
  echo 2^) O'yindan chiqing
  echo 3^) Bu faylni qayta ishga tushiring
  pause
  exit /b 1
)

set "RP=%MC%\resourcepacks"
if not exist "%RP%" mkdir "%RP%"

copy /Y "%ZIP%" "%RP%\" >nul
if errorlevel 1 (
  echo [XATO] Faylni nusxalab bo'lmadi. Ruxsatni tekshiring.
  pause
  exit /b 1
)

echo [OK] Paket o'rnatildi:
echo      %RP%\SomaGame-Uzbek-v1.0.zip
echo.
echo Endi Minecraft ichida:
echo   1. Options / Sozlamalar
echo   2. Resource Packs / Resurs paketlari
echo   3. SomaGame-Uzbek ni tanlang va Done bosing
echo   4. Language / Til - O'zbekcha ni tanlang
echo.
start "" "%RP%"
pause
