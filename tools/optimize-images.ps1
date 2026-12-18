# Depuis la racine du projet, lancer .\tools\optimize-images.ps1
# Le programme cwebp peut aussi être indiqué avec le paramètre -Encoder.
param([string]$Encoder = 'cwebp.exe')

$ErrorActionPreference = 'Stop'
$encoderPath = (Get-Command $Encoder -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $encoderPath -and $Encoder -eq 'cwebp.exe') {
    $encoderPath = Join-Path $env:TEMP 'CodeAlpha-gallery-assets/libwebp-1.6.0-windows-x64/bin/cwebp.exe'
}
if (-not $encoderPath -or -not (Test-Path -LiteralPath $encoderPath -PathType Leaf)) {
    throw 'Installez cwebp ou indiquez son chemin avec -Encoder.'
}

# Les originaux restent dans images et ne sont jamais remplacés.
$root = Join-Path (Split-Path -Parent $PSScriptRoot) 'images'
$photos = @(Get-ChildItem -LiteralPath $root -File -Filter '*.png')
if (-not $photos.Count) { throw 'Aucun fichier PNG dans images.' }

$variants = @(
    @{ Name = 'thumbnails'; Width = 400; Quality = 80 }
    @{ Name = 'medium'; Width = 800; Quality = 83 }
    @{ Name = 'full'; Width = 1200; Quality = 88 }
)

Add-Type -AssemblyName System.Drawing
foreach ($variant in $variants) {
    $destination = Join-Path $root $variant.Name
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    $total = 0
    foreach ($photo in $photos) {
        $source = [Drawing.Image]::FromFile($photo.FullName)
        try {
            $width = [Math]::Min($source.Width, $variant.Width)
        } finally {
            $source.Dispose()
        }
        $output = Join-Path $destination ($photo.BaseName + '.webp')
        & $encoderPath -quiet -m 6 -q $variant.Quality -resize $width 0 $photo.FullName -o $output
        if ($LASTEXITCODE -ne 0) { throw "Erreur de conversion pour $($photo.Name)" }
        $total += (Get-Item -LiteralPath $output).Length
    }
    Write-Output "$($variant.Name) : $($photos.Count) WebP, $total octets"
}
