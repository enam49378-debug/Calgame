# Copia el servidor del juego a la maquina de Oracle y lo instala. Se ejecuta en TU PC (PowerShell):
#   powershell -ExecutionPolicy Bypass -File F:\blockstrike\servidor_oracle\subir_a_oracle.ps1
# Cambia estas tres lineas si algo cambia (por ejemplo, si la IP publica es otra).
$IP   = '163.176.41.73'
$KEY  = 'F:\descargas de go\ssh-key-2026-11-21.key'
$ROOT = 'F:\blockstrike'

$ErrorActionPreference = 'Stop'
$DEST = "ubuntu@$IP"
$SSHO = @('-i', $KEY, '-o', 'StrictHostKeyChecking=accept-new')

Write-Host '1/4 Creando carpetas en el servidor...'
ssh @SSHO $DEST 'mkdir -p ~/calfight/js'
Write-Host '2/4 Copiando el servidor del juego...'
scp @SSHO -r "$ROOT\server" "${DEST}:~/calfight/"
scp @SSHO "$ROOT\js\arbitro.js" "$ROOT\js\ambiente.js" "${DEST}:~/calfight/js/"   # ambiente.js: el clima compartido (server/ambiente.js lo usa)
scp @SSHO "$ROOT\servidor_oracle\instalar_servidor.sh" "${DEST}:~/"
Write-Host '3/4 Instalando y encendiendo (tarda un par de minutos)...'
ssh @SSHO $DEST "sed -i 's/\r$//' ~/instalar_servidor.sh && bash ~/instalar_servidor.sh"
Write-Host '4/4 Terminado. Si arriba dice LISTO, el servidor esta encendido.'
