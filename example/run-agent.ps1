#Requires -Version 7.3
# Koşucu: toplayıcı -> istem -> ajan -> log. Logun son satırı her zaman exit=N olur.
param([string]$Config = (Join-Path $PSScriptRoot 'config.json'))

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$log = Join-Path $PSScriptRoot 'out/last-run.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
Set-Content $log "[$(Get-Date -Format s)] başladı"
function Write-Log([string]$Text) { Add-Content $log $Text }
function Complete-Run([int]$Code) { Write-Log "exit=$Code"; exit $Code }

try {
    $Config = (Resolve-Path $Config).Path
    $cfg = Get-Content $Config -Raw | ConvertFrom-Json
    Set-Location (Split-Path $Config)

    $out = & node (Join-Path $PSScriptRoot 'collect.mjs') $Config 2>&1 | Out-String
    $code = $LASTEXITCODE
    Write-Log $out.Trim()
    if ($code -ne 0) { Write-Log 'ajan başlatılmadı'; Complete-Run $code }

    $prompt = @(
        Get-Content $cfg.promptFile -Raw
        "OLGULAR`n$(Get-Content $cfg.factsFile -Raw)"
        "GİRDİ`n<input>`n$(Get-Content (Join-Path $cfg.outDir 'input.json') -Raw)`n</input>"
    ) -join "`n"

    $agentArgs = @($cfg.agent.args | ForEach-Object { $_.Replace('{PROMPT}', $prompt) })
    $out = & $cfg.agent.command @agentArgs 2>&1 | Out-String
    $code = $LASTEXITCODE
    Write-Log $out.Trim()
    if ($code -eq 0 -and [string]::IsNullOrWhiteSpace($out)) { Write-Log 'ajan çıktı üretmedi'; $code = 1 }
    if ($code -eq 0) { Set-Content (Join-Path $cfg.outDir 'drafts.md') $out }
    Complete-Run $code
} catch {
    Write-Log "hata: $_"
    Complete-Run 1
}
