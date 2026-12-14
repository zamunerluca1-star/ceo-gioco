# Crea index.html (la pagina pubblicata su GitHub Pages) a partire da scalata-ceo.html.
# Va rieseguito dopo ogni modifica al gioco, prima del commit:
#   powershell -ExecutionPolicy Bypass -File crea-index.ps1
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$body = [IO.File]::ReadAllText((Join-Path $dir 'scalata-ceo.html'), [Text.Encoding]::UTF8)
$head = @'
<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>CEO</title>
<meta name="description" content="CEO, il gioco manageriale">
<meta name="theme-color" content="#05060a">
<link rel="icon" type="image/png" sizes="192x192" href="logo/png/icona-192.png">
<link rel="apple-touch-icon" href="logo/png/icona-192.png">
</head>
<body>
'@
$html = $head + "`n" + $body + "`n</body>`n</html>`n"
[IO.File]::WriteAllText((Join-Path $dir 'index.html'), $html, (New-Object Text.UTF8Encoding($false)))
Write-Output "index.html aggiornato"
