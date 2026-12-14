# Crea index.html (la pagina pubblicata su GitHub Pages) da index-head.html + scalata-ceo.html.
# Su GitHub lo fa da sola l'azione .github/workflows/pubblica.yml a ogni invio:
# questo script serve solo per provare il gioco sul PC.
#   powershell -ExecutionPolicy Bypass -File crea-index.ps1
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$enc = New-Object Text.UTF8Encoding($false)
$head = [IO.File]::ReadAllText((Join-Path $dir 'index-head.html'), $enc)
$body = [IO.File]::ReadAllText((Join-Path $dir 'scalata-ceo.html'), $enc)
[IO.File]::WriteAllText((Join-Path $dir 'index.html'), $head + $body + "`n</body>`n</html>`n", $enc)
Write-Output "index.html aggiornato"
