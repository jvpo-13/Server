# Configura a renovação automática do certificado HTTPS (Certbot / Let's Encrypt)
# Executar UMA vez em um PowerShell como Administrador:
#   powershell -ExecutionPolicy Bypass -File .\configurar_certbot.ps1

$ErrorActionPreference = 'Stop'
$domain  = 'hd2d.fem.unicamp.br'
$certbot = 'C:\Program Files\Certbot\bin\certbot.exe'
$webroot = 'C:\Certbot\webroot'
$conf    = "C:\Certbot\renewal\$domain.conf"

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Execute este script como Administrador.'
}
if (-not (Test-Path $certbot)) { throw "Certbot não encontrado em $certbot" }

# 1) Pasta do desafio HTTP-01 (servida pelo server.js)
New-Item -ItemType Directory -Force "$webroot\.well-known\acme-challenge" | Out-Null

# 2) Troca o modo 'standalone' (que exige derrubar o Node) por 'webroot'
Copy-Item $conf "$conf.bak" -Force
$text = Get-Content $conf -Raw
$text = $text -replace '(?m)^authenticator = standalone\s*$', 'authenticator = webroot'
$text = $text -replace '(?ms)^\[\[webroot_map\]\].*', ''
if ($text -notmatch '(?m)^webroot_path') {
    $text = $text -replace '(?m)^(authenticator = webroot)\s*$', "`$1`r`nwebroot_path = $webroot,"
}
$text = $text.TrimEnd() + "`r`n[[webroot_map]]`r`n$domain = $webroot`r`n"
Set-Content $conf $text -Encoding ascii
Write-Host "Configuração atualizada (backup em $conf.bak)"

# 3) Recria a tarefa agendada: SYSTEM, privilégio máximo, 2x por dia
Unregister-ScheduledTask -TaskName 'Certbot Renew' -Confirm:$false -ErrorAction SilentlyContinue
$action    = New-ScheduledTaskAction -Execute $certbot -Argument 'renew --quiet'
$triggers  = @((New-ScheduledTaskTrigger -Daily -At '03:17'), (New-ScheduledTaskTrigger -Daily -At '15:17'))
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings  = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName 'Certbot Renew' -Action $action -Trigger $triggers -Principal $principal -Settings $settings `
    -Description 'Renova certificados SSL automaticamente via Certbot (webroot, sem parar o servidor)' | Out-Null
Write-Host 'Tarefa "Certbot Renew" recriada.'

# 4) Teste (o servidor Node precisa estar rodando com o server.js atualizado)
Write-Host 'Testando renovação (dry-run)...'
& $certbot renew --dry-run
if ($LASTEXITCODE -eq 0) { Write-Host 'OK: renovação automática funcionando.' -ForegroundColor Green }
else { Write-Host 'Dry-run falhou. Veja C:\Certbot\log\letsencrypt.log' -ForegroundColor Red }
