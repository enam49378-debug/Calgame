$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outZip = Join-Path $root 'CalFight-PC.zip'
$stage = Join-Path $env:TEMP ('calfight_pc_stage_' + [guid]::NewGuid().ToString('N').Substring(0,8))

$files = @(
  'CalFight_Launcher.exe',
  'CalFight_Rust.exe',
  'WebView2Loader.dll',
  'index.html',
  'descargar.html',
  'launcher.html',
  'manifest.webmanifest'
)

$dirs = @(
  'assets',
  'caras',
  'ciudad',
  'config',
  'css',
  'emotes',
  'js',
  'lib',
  'modelos',
  'musica',
  'personajes',
  'skins_juego',
  'sonidos'
)

try {
  New-Item -ItemType Directory -Path $stage -Force | Out-Null
  $pkgDir = Join-Path $stage 'CalFight-PC'
  New-Item -ItemType Directory -Path $pkgDir -Force | Out-Null

  foreach ($f in $files) {
    $src = Join-Path $root $f
    if (Test-Path $src) {
      Copy-Item -Path $src -Destination (Join-Path $pkgDir $f) -Force
    }
  }

  foreach ($d in $dirs) {
    $src = Join-Path $root $d
    if (Test-Path $src) {
      Copy-Item -Path $src -Destination (Join-Path $pkgDir $d) -Recurse -Force
    }
  }

  # Incluir solo las 6 capturas que usan launcher.html y descargar.html (sin los 150 MB extra)
  $promoDir = Join-Path $pkgDir 'itch_promo'
  New-Item -ItemType Directory -Path $promoDir -Force | Out-Null
  foreach ($img in @('test_plaza.png','berpol_ult_2.png','mapa_B_0.png','fb_2.png','soru_mace_4.png','mapa_J_0.png')) {
    $srcImg = Join-Path (Join-Path $root 'itch_promo') $img
    if (Test-Path $srcImg) { Copy-Item -Path $srcImg -Destination (Join-Path $promoDir $img) -Force }
  }

  # Seguridad: borrar cualquier archivo sensible o temporal si se coló
  Get-ChildItem -Path $pkgDir -Recurse -File -Include 'CLAVE_DUENO.txt','*.bak','*.tmp','Thumbs.db','.DS_Store' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

  # Incluir un LEEME corto para el jugador
  $readme = @"
========================================
  CALFIGHT - EDICION PC (WINDOWS)
========================================

COMO JUGAR:
1. Extrae toda esta carpeta en tu PC.
2. Abre CalFight_Launcher.exe (o CalFight_Rust.exe directo).
3. Pulsa F11 o Alt + Enter para pantalla completa.

Discord Rich Presence se conecta automaticamente si tienes Discord abierto.
Web oficial: https://calfight.vercel.app/
Descargas oficiales: https://github.com/enam49378-debug/Calgame/releases/latest
"@
  Set-Content -Path (Join-Path $pkgDir 'LEEME.txt') -Value $readme -Encoding UTF8

  if (Test-Path $outZip) { Remove-Item -Path $outZip -Force }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::CreateFromDirectory($pkgDir, $outZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)

  $info = Get-Item $outZip
  $mb = [math]::Round($info.Length / 1MB, 2)
  $sha = (Get-FileHash $outZip -Algorithm SHA256).Hash.ToLower()
  Write-Output "OK: $outZip ($mb MB)"
  Write-Output "SHA256_ZIP: $sha"
} finally {
  if (Test-Path $stage) { Remove-Item -Path $stage -Recurse -Force -ErrorAction SilentlyContinue }
}
