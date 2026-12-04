# Activa HTTPS en el servidor de Oracle (con Caddy y un nombre gratis de sslip.io que apunta a la IP). Se ejecuta en TU PC (PowerShell):
#   powershell -ExecutionPolicy Bypass -File F:\blockstrike\servidor_oracle\activar_https.ps1
$IP   = '163.176.41.73'
$KEY  = 'F:\descargas de go\ssh-key-2026-11-21.key'
$ROOT = 'F:\blockstrike'

$ErrorActionPreference = 'Stop'
$DEST = "ubuntu@$IP"
$HOST_NAME = ($IP -replace '\.', '-') + '.sslip.io'
$SSHO = @('-i', $KEY, '-o', 'StrictHostKeyChecking=accept-new')

Write-Host "Nombre del servidor: $HOST_NAME"
scp @SSHO "$ROOT\servidor_oracle\instalar_https.sh" "${DEST}:~/"
ssh @SSHO $DEST "sed -i 's/\r$//' ~/instalar_https.sh && bash ~/instalar_https.sh $HOST_NAME"
Write-Host ''
Write-Host "Si arriba dice LISTO y salio el JSON, la direccion del servidor es: https://$HOST_NAME"
