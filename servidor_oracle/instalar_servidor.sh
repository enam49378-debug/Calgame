#!/bin/bash
# Se ejecuta DENTRO de la maquina de Oracle (lo lanza subir_a_oracle.ps1). Instala Node, deja el servidor del juego encendido siempre,
# lo protege y cierra el puerto 8080 al exterior (solo se entra por HTTPS con Caddy).
set -e
# Paginas autorizadas a usar este servidor (separadas por comas, sin barra final). Si agregas otra pagina (otro dominio), ponla aqui.
ORIGENES="https://calfight.vercel.app"

echo "== Instalando herramientas =="
sudo apt-get update -y
sudo apt-get install -y xz-utils curl
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y fail2ban unattended-upgrades

echo "== Instalando Node.js 20 =="
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1)" != "v20" ]; then
  cd /tmp
  case "$(uname -m)" in aarch64|arm64) NARCH=arm64 ;; *) NARCH=x64 ;; esac   # maquinas ARM (Ampere A1) o AMD/Intel
  curl -fsSLO https://nodejs.org/dist/v20.18.0/node-v20.18.0-linux-$NARCH.tar.xz
  sudo tar -xJf node-v20.18.0-linux-$NARCH.tar.xz -C /usr/local --strip-components=1
fi
node -v

echo "== Memoria de intercambio (swap) de 2 GB =="
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q swapfile /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

echo "== Red mas rapida (BBR) =="
sudo tee /etc/sysctl.d/99-calfight.conf > /dev/null <<'SYSCTL'
net.core.default_qdisc=fq
net.ipv4.tcp_congestion_control=bbr
net.ipv4.tcp_slow_start_after_idle=0
SYSCTL
sudo sysctl --system > /dev/null || true

echo "== Firewall de la maquina: abiertos 80 y 443; cerrado 8080 =="
for p in 80 443; do
  sudo iptables -C INPUT -p tcp --dport $p -j ACCEPT 2>/dev/null || sudo iptables -I INPUT -p tcp --dport $p -j ACCEPT
done
sudo iptables -D INPUT -p tcp --dport 8080 -j ACCEPT 2>/dev/null || true
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
sudo netfilter-persistent save

echo "== Proteccion contra intentos de entrar por SSH (fail2ban) =="
sudo systemctl enable --now fail2ban

echo "== Dejando el servidor del juego encendido siempre (y protegido) =="
TOTALMB=$(free -m | awk '/^Mem:/{print $2}'); if [ "$TOTALMB" -gt 3000 ]; then MEMMAX=$((TOTALMB * 70 / 100))M; else MEMMAX=700M; fi   # 70% de la RAM (o 700 MB si la maquina es chica)
sudo tee /etc/systemd/system/calfight.service > /dev/null <<UNIT
[Unit]
Description=Servidor de CalFight
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/calfight
Environment=PORT=8080
Environment=HOST=127.0.0.1
Environment=ALLOWED_ORIGINS=$ORIGENES
Environment=MAX_CONN_IP=12
ExecStart=/usr/local/bin/node server/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=read-only
MemoryMax=$MEMMAX
LimitNOFILE=4096

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable calfight
sudo systemctl restart calfight   # (si ya estaba encendido, lo reinicia con los archivos nuevos)
sleep 3

if [ -f /etc/caddy/Caddyfile ]; then   # el servidor ahora solo escucha en 127.0.0.1: Caddy debe usar esa misma direccion
  sudo sed -i 's/localhost:8080/127.0.0.1:8080/' /etc/caddy/Caddyfile
  sudo systemctl reload caddy || sudo systemctl restart caddy
fi

echo "== Comprobando =="
systemctl is-active calfight
curl -s http://127.0.0.1:8080/bs-server || echo "el servidor no respondio"
echo
echo "LISTO"
