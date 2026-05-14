$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $Root "notification_config.json"

function New-DefaultConfig {
    [pscustomobject]@{
        email = [pscustomobject]@{
            enabled = $false
            smtp_host = ""
            smtp_port = 587
            smtp_user = ""
            smtp_password = ""
            from_email = ""
            from_name = "Accord Task Board"
            use_tls = $true
        }
        whatsapp = [pscustomobject]@{
            enabled = $false
            provider = "meta_cloud_api"
            phone_number_id = ""
            access_token = ""
            to_number = "8801818726478"
        }
        telegram = [pscustomobject]@{
            enabled = $false
            bot_token = ""
            default_chat_id = ""
        }
    }
}

function Get-Config {
    if (Test-Path -LiteralPath $ConfigPath) {
        return Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
    }

    $config = New-DefaultConfig
    Save-Config $config
    return $config
}

function Save-Config {
    param([object]$Config)
    $Config | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $ConfigPath -Encoding UTF8
}

function Read-Required {
    param([string]$Prompt)
    do {
        $value = Read-Host $Prompt
        if (-not [string]::IsNullOrWhiteSpace($value)) {
            return $value.Trim()
        }
        Write-Host "This is required. Please type a value." -ForegroundColor Yellow
    } while ($true)
}

function Setup-Email {
    $config = Get-Config
    Write-Host ""
    Write-Host "Email Auto-Send Setup" -ForegroundColor Cyan
    Write-Host "For Gmail, use an App Password, not your normal Gmail password." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. Gmail"
    Write-Host "2. Custom/company email"
    $choice = Read-Host "Choose email type"

    if ($choice -eq "1") {
        $config.email.smtp_host = "smtp.gmail.com"
        $config.email.smtp_port = 587
        $config.email.use_tls = $true
        $email = Read-Required "Your Gmail address"
        $config.email.smtp_user = $email
        $config.email.from_email = $email
    } else {
        $config.email.smtp_host = Read-Required "SMTP host, example mail.yourdomain.com"
        $port = Read-Host "SMTP port, press Enter for 587"
        if ([string]::IsNullOrWhiteSpace($port)) { $port = "587" }
        $config.email.smtp_port = [int]$port
        $config.email.use_tls = $true
        $config.email.smtp_user = Read-Required "Email username"
        $from = Read-Host "From email, press Enter to use username"
        if ([string]::IsNullOrWhiteSpace($from)) { $from = $config.email.smtp_user }
        $config.email.from_email = $from.Trim()
    }

    $config.email.smtp_password = Read-Required "Email app password / SMTP password"
    $name = Read-Host "Sender name, press Enter for Accord Task Board"
    if ([string]::IsNullOrWhiteSpace($name)) { $name = "Accord Task Board" }
    $config.email.from_name = $name.Trim()
    $config.email.enabled = $true

    Save-Config $config
    Write-Host ""
    Write-Host "Email auto-send is now enabled." -ForegroundColor Green
}

function Setup-Telegram {
    $config = Get-Config
    Write-Host ""
    Write-Host "Telegram Auto-Send Setup" -ForegroundColor Cyan
    Write-Host "You need a Telegram bot token and chat ID. Phone numbers do not work for bot sending." -ForegroundColor Yellow
    Write-Host ""
    $config.telegram.bot_token = Read-Required "Telegram bot token"
    $config.telegram.default_chat_id = Read-Required "Telegram chat ID"
    $config.telegram.enabled = $true
    Save-Config $config
    Write-Host ""
    Write-Host "Telegram auto-send is now enabled." -ForegroundColor Green
}

function Disable-AutoSend {
    $config = Get-Config
    $config.email.enabled = $false
    $config.telegram.enabled = $false
    Save-Config $config
    Write-Host "Email and Telegram auto-send are now disabled." -ForegroundColor Green
}

function Show-Status {
    $config = Get-Config
    Write-Host ""
    Write-Host "Current Notification Settings" -ForegroundColor Cyan
    Write-Host "Email enabled:    $($config.email.enabled)"
    Write-Host "Email user:       $($config.email.smtp_user)"
    Write-Host "SMTP host:        $($config.email.smtp_host)"
    Write-Host "Telegram enabled: $($config.telegram.enabled)"
    if ($config.telegram.default_chat_id) {
        Write-Host "Telegram chat ID: $($config.telegram.default_chat_id)"
    }
    Write-Host "Config file:      $ConfigPath"
}

while ($true) {
    Clear-Host
    Write-Host "Accord Dashboard Notification Setup" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. Set up Email auto-send"
    Write-Host "2. Set up Telegram auto-send"
    Write-Host "3. Show current settings"
    Write-Host "4. Disable Email/Telegram auto-send"
    Write-Host "5. Exit"
    Write-Host ""
    $choice = Read-Host "Choose an option"

    switch ($choice) {
        "1" { Setup-Email; Read-Host "Press Enter to continue" | Out-Null }
        "2" { Setup-Telegram; Read-Host "Press Enter to continue" | Out-Null }
        "3" { Show-Status; Read-Host "Press Enter to continue" | Out-Null }
        "4" { Disable-AutoSend; Read-Host "Press Enter to continue" | Out-Null }
        "5" { break }
        default { Write-Host "Please choose 1, 2, 3, 4, or 5." -ForegroundColor Yellow; Start-Sleep -Seconds 1 }
    }
}
