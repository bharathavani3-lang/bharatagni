param(
    [string]$sourcePath,
    [string]$destRoot
)

Add-Type -AssemblyName System.Drawing

function Resize-Image {
    param(
        [string]$source,
        [string]$dest,
        [int]$width,
        [int]$height
    )
    $img = [System.Drawing.Image]::FromFile($source)
    $bmp = New-Object System.Drawing.Bitmap($width, $height)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    
    $g.DrawImage($img, 0, 0, $width, $height)
    
    $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
    
    $g.Dispose()
    $bmp.Dispose()
    $img.Dispose()
}

$sizes = @{
    "mipmap-mdpi"    = 48
    "mipmap-hdpi"    = 72
    "mipmap-xhdpi"   = 96
    "mipmap-xxhdpi"  = 144
    "mipmap-xxxhdpi" = 192
}

foreach ($folder in $sizes.Keys) {
    $size = $sizes[$folder]
    $dir = Join-Path $destRoot "app/src/main/res/$folder"
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force }
    
    $outPath = Join-Path $dir "ic_launcher.png"
    $outPathRound = Join-Path $dir "ic_launcher_round.png"
    
    Write-Host "Generating $size x $size for $folder..."
    Resize-Image -source $sourcePath -dest $outPath -width $size -height $size
    Copy-Item $outPath $outPathRound
}

Write-Host "Icons generated successfully!"
