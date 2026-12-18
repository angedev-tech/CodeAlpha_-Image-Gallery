# Régénérer les images WebP

Les 12 fichiers PNG restent dans `images/`. Les variantes sont déjà incluses dans le projet.
GitHub Pages ne doit exécuter aucune commande.

## Préparer cwebp sous Windows x64

Téléchargez [cwebp depuis le site de Google](https://developers.google.com/speed/webp/download).
Les commandes suivantes récupèrent la version 1.6.0 utilisée pour la galerie, vérifient que l'archive
correspond à celle utilisée ici et extraient uniquement l'encodeur. Lancez-les dans PowerShell
depuis la racine du projet si l'outil n'est plus présent.

```powershell
$work = Join-Path $env:TEMP 'CodeAlpha-gallery-assets'
New-Item -ItemType Directory -Force -Path $work | Out-Null
$zip = Join-Path $work 'libwebp-1.6.0.zip'
$url = 'https://storage.googleapis.com/downloads.webmproject.org/releases/webp/libwebp-1.6.0-windows-x64.zip'
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
$hash = '48886F506B21F62E4661F0F4CBFCA19800897C385128E8902542D29A950C93F1'
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $hash) { throw 'Archive différente de celle attendue.' }
tar.exe -xf $zip -C $work 'libwebp-1.6.0-windows-x64/bin/cwebp.exe'
```

## Convertir

Depuis la racine du projet, si votre système autorise les scripts PowerShell, lancez la commande suivante.

```powershell
.\tools\optimize-images.ps1
```

Le paramètre facultatif `-Encoder` accepte aussi le chemin d'une autre installation de cwebp.
Le script conserve les proportions et limite la largeur à celle du fichier source.

Si Windows bloque les fichiers PS1, utilisez directement ces commandes pour les 12 originaux de
1 200 px. Elles ne changent aucun réglage de sécurité.

```powershell
$encoder = Join-Path $env:TEMP 'CodeAlpha-gallery-assets/libwebp-1.6.0-windows-x64/bin/cwebp.exe'
foreach ($variant in @(@('thumbnails', 400, 80), @('medium', 800, 83), @('full', 1200, 88))) {
    $folder, $width, $quality = $variant
    $path = Join-Path 'images' $folder
    New-Item -ItemType Directory -Force -Path $path | Out-Null
    foreach ($photo in Get-ChildItem -LiteralPath 'images' -File -Filter '*.png') {
        $output = Join-Path $path ($photo.BaseName + '.webp')
        & $encoder -quiet -m 6 -q $quality -resize $width 0 $photo.FullName -o $output
        if ($LASTEXITCODE -ne 0) { throw "Erreur de conversion pour $($photo.Name)" }
    }
}
```

Vérifiez les variantes avant de les ajouter au dépôt. Si les dimensions des originaux changent,
ajustez les attributs `width`, `height`, `srcset` et la propriété `--ratio` de chaque figure dans
`index.html` pour conserver le cadrage.
