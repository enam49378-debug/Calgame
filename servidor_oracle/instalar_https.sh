#!/bin/bash
# Se ejecuta DENTRO de la maquina de Oracle (lo lanza activar_https.ps1). Instala Caddy, que consigue solo el certificado HTTPS (Let's Encrypt)
# y reenvia al servidor del juego. Uso: bash instalar_https.sh NOMBRE   (por ejemplo 167-234-237-155.sslip.io)
set -e
HOST="$1"
[ -n "$HOST" ] || { echo "Falta el nombre del servidor (ej. 167-234-237-155.sslip.io)"; exit 1; }

echo "== Instalando Caddy (repositorio oficial) =="
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y caddy

echo "== Configurando $HOST -> servidor del juego (puerto 8080) =="
sudo tee /etc/caddy/Caddyfile > /dev/null <<CADDY
$HOST {
    reverse_proxy 127.0.0.1:8080
}
CADDY
sudo systemctl enable caddy
sudo systemctl restart caddy
echo "Esperando el certificado (unos segundos)..."
sleep 10
systemctl is-active caddy
echo "== Comprobando https://$HOST/bs-server =="
curl -s "https://$HOST/bs-server" || echo "todavia no responde por https (revisa: sudo journalctl -u caddy -n 30)"
echo
echo "LISTO"
