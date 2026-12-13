# Tự động tắt tiến trình cũ đang giữ cổng 8083 (nếu có) rồi khởi động Backend
$ErrorActionPreference = 'SilentlyContinue'
$pids = (Get-NetTCPConnection -LocalPort 8083 -State Listen).OwningProcess | Select-Object -Unique
foreach ($p in $pids) {
    if ($p) {
        Write-Host "Dang tat tien trinh cu tren cong 8083 (PID: $p)..." -ForegroundColor Yellow
        Stop-Process -Id $p -Force
    }
}
Start-Sleep -Milliseconds 500
Set-Location $PSScriptRoot
.\mvnw.cmd spring-boot:run
