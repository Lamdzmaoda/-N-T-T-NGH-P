@echo off
chcp 65001 >nul
setlocal
set "PROJECT=D:\appchitieu\Frontend"

echo ============================================================
echo    Deploy web MoniQ len Vercel (cho iPhone dung)
echo ============================================================
echo.

if not exist "%PROJECT%\package.json" (
  echo [LOI] Khong tim thay %PROJECT%\package.json
  pause
  exit /b 1
)

pushd "%PROJECT%"

echo === Buoc 1: Kiem tra dang nhap Vercel ===
call npx vercel@latest whoami >nul 2>&1
if errorlevel 1 (
  echo Chua dang nhap. Trinh duyet se mo trang dang nhap.
  echo Hay bam Continue/Approve tren trinh duyet roi quay lai cua so nay.
  echo.
  call npx vercel@latest login
  if errorlevel 1 (
    echo [LOI] Dang nhap that bai. Thu lai hoac dung token.
    popd
    pause
    exit /b 1
  )
) else (
  echo Da dang nhap san.
)

echo.
echo === Buoc 2: Deploy production (co the mat 2-4 phut) ===
call npx vercel@latest deploy --prod --yes
if errorlevel 1 (
  echo [LOI] Deploy that bai.
  popd
  pause
  exit /b 1
)

popd
echo.
echo ============================================================
echo    XONG. Link web la dong https://....vercel.app o tren.
echo    Mo link do tren iPhone la dung duoc.
echo ============================================================
pause
