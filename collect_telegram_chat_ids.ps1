$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $Root "notification_config.json"
$OutputPath = Join-Path $Root "telegram_chat_ids_found.txt"

if (-not (Test-Path -LiteralPath $ConfigPath)) {
    Write-Host "notification_config.json was not found." -ForegroundColor Red
    exit 1
}

$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$token = [string]$config.telegram.bot_token

if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Host "Telegram bot token is missing in notification_config.json." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Before this works, each person must open your Telegram bot and send: Hi" -ForegroundColor Yellow
Write-Host ""
Write-Host "Checking Telegram updates now..." -ForegroundColor Cyan
Write-Host ""

$uri = "https://api.telegram.org/bot$token/getUpdates"
$response = Invoke-RestMethod -Uri $uri -Method Get -TimeoutSec 20

if (-not $response.ok) {
    Write-Host "Telegram returned an error. Please check the bot token." -ForegroundColor Red
    exit 1
}

$people = @{}
foreach ($item in @($response.result)) {
    $chat = $null
    if ($item.message -and $item.message.chat) {
        $chat = $item.message.chat
    } elseif ($item.edited_message -and $item.edited_message.chat) {
        $chat = $item.edited_message.chat
    }

    if ($chat -and $chat.id) {
        $username = if ($chat.username) { "@$($chat.username)" } else { "" }
        $name = (($chat.first_name, $chat.last_name) | Where-Object { $_ }) -join " "
        if ([string]::IsNullOrWhiteSpace($name)) { $name = $chat.title }
        if ([string]::IsNullOrWhiteSpace($name)) { $name = "Unknown" }

        $line = "Name: $name | Username: $username | Chat ID: $($chat.id)"
        $people[[string]$chat.id] = $line
    }
}

if ($people.Count -eq 0) {
    Write-Host "No chat IDs found yet." -ForegroundColor Yellow
    Write-Host "Ask each person to open the bot and send Hi, then run this file again."
    exit 0
}

$lines = $people.Values | Sort-Object
$lines | Set-Content -LiteralPath $OutputPath -Encoding UTF8

Write-Host "Found chat IDs:" -ForegroundColor Green
Write-Host ""
$lines | ForEach-Object { Write-Host $_ }
Write-Host ""
Write-Host "Saved here: $OutputPath" -ForegroundColor Green
Write-Host ""
Write-Host "Send these Chat ID lines to Codex, and I will place them into your dashboard."
