$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $Root "notification_config.json"
$OutboxPath = Join-Path $Root "notification_outbox.jsonl"
$ErrorLogPath = Join-Path $Root "notification_server_errors.log"
$Prefix = "http://127.0.0.1:8765/"

function Get-Config {
    if (-not (Test-Path -LiteralPath $ConfigPath)) {
        $default = @{
            email = @{
                enabled = $false
                smtp_host = ""
                smtp_port = 587
                smtp_user = ""
                smtp_password = ""
                from_email = ""
                from_name = "Eti Task Board"
                use_tls = $true
            }
            whatsapp = @{
                enabled = $false
                provider = "meta_cloud_api"
                phone_number_id = ""
                access_token = ""
                to_number = "8801839447947"
            }
            telegram = @{
                enabled = $false
                bot_token = ""
                default_chat_id = ""
            }
        }
        $default | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $ConfigPath -Encoding UTF8
    }

    Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
}

function Add-OutboxRecord {
    param(
        [string]$Kind,
        [object]$Payload,
        [string]$Reason
    )

    $record = @{
        kind = $Kind
        reason = $Reason
        payload = $Payload
        createdAt = (Get-Date).ToString("o")
    }
    ($record | ConvertTo-Json -Depth 20 -Compress) | Add-Content -LiteralPath $OutboxPath -Encoding UTF8
}

function Send-EmailNotification {
    param(
        [object]$Config,
        [object]$Payload
    )

    $email = $Config.email
    $toEmails = @()
    foreach ($recipient in @($Payload.recipients)) {
        $emailAddress = [string]$recipient.email
        if (-not [string]::IsNullOrWhiteSpace($emailAddress) -and $toEmails -notcontains $emailAddress) {
            $toEmails += $emailAddress
        }
    }
    $fallbackEmail = [string]$Payload.ownerEmail
    if (-not [string]::IsNullOrWhiteSpace($fallbackEmail) -and $toEmails -notcontains $fallbackEmail) {
        $toEmails += $fallbackEmail
    }

    if ($toEmails.Count -eq 0) {
        Add-OutboxRecord -Kind "email" -Payload $Payload -Reason "missing_owner_email"
        return @{ sent = $false; saved = $true; reason = "missing_owner_email" }
    }

    if (-not $email.enabled) {
        Add-OutboxRecord -Kind "email" -Payload $Payload -Reason "email_provider_not_configured"
        return @{ sent = $false; saved = $true; reason = "email_provider_not_configured" }
    }

    $from = if ([string]::IsNullOrWhiteSpace($email.from_email)) { $email.smtp_user } else { $email.from_email }
    $message = [System.Net.Mail.MailMessage]::new()
    $message.From = $from
    foreach ($toEmail in $toEmails) {
        $message.To.Add($toEmail)
    }
    $message.Subject = "Task reminder: $($Payload.task.title)"
    $message.Body = [string]$Payload.message

    $client = [System.Net.Mail.SmtpClient]::new([string]$email.smtp_host, [int]$email.smtp_port)
    $client.EnableSsl = [bool]$email.use_tls
    $client.Credentials = [System.Net.NetworkCredential]::new([string]$email.smtp_user, [string]$email.smtp_password)
    $client.Send($message)
    $client.Dispose()
    $message.Dispose()

    return @{ sent = $true; saved = $false; reason = "sent" }
}

function Send-TelegramNotification {
    param(
        [object]$Config,
        [object]$Payload
    )

    $telegram = $Config.telegram
    $chatIds = @()

    foreach ($recipient in @($Payload.recipients)) {
        $chatId = [string]$recipient.telegram
        if (-not [string]::IsNullOrWhiteSpace($chatId) -and $chatIds -notcontains $chatId) {
            $chatIds += $chatId
        }
    }

    if ($telegram -and -not [string]::IsNullOrWhiteSpace([string]$telegram.default_chat_id) -and $chatIds -notcontains [string]$telegram.default_chat_id) {
        $chatIds += [string]$telegram.default_chat_id
    }

    if ($chatIds.Count -eq 0) {
        Add-OutboxRecord -Kind "telegram" -Payload $Payload -Reason "missing_telegram_chat_id"
        return @{ sent = $false; saved = $true; reason = "missing_telegram_chat_id" }
    }

    if (-not $telegram -or -not $telegram.enabled) {
        Add-OutboxRecord -Kind "telegram" -Payload $Payload -Reason "telegram_provider_not_configured"
        return @{ sent = $false; saved = $true; reason = "telegram_provider_not_configured" }
    }

    if ([string]::IsNullOrWhiteSpace([string]$telegram.bot_token)) {
        Add-OutboxRecord -Kind "telegram" -Payload $Payload -Reason "missing_telegram_bot_token"
        return @{ sent = $false; saved = $true; reason = "missing_telegram_bot_token" }
    }

    $sentCount = 0
    foreach ($chatId in $chatIds) {
        $body = @{
            chat_id = $chatId
            text = [string]$Payload.message
            disable_web_page_preview = $true
        } | ConvertTo-Json -Depth 5

        try {
            Invoke-RestMethod -Uri "https://api.telegram.org/bot$($telegram.bot_token)/sendMessage" -Method Post -Body $body -ContentType "application/json" | Out-Null
            $sentCount += 1
        } catch {
            Add-OutboxRecord -Kind "telegram" -Payload $Payload -Reason "telegram_error"
        }
    }

    if ($sentCount -gt 0) {
        return @{ sent = $true; saved = ($sentCount -lt $chatIds.Count); reason = "sent"; count = $sentCount }
    }

    return @{ sent = $false; saved = $true; reason = "telegram_send_failed" }
}

function Send-WhatsAppNotification {
    param(
        [object]$Config,
        [object]$Payload
    )

    $whatsapp = $Config.whatsapp

    if (-not $whatsapp.enabled) {
        Add-OutboxRecord -Kind "whatsapp" -Payload $Payload -Reason "whatsapp_provider_not_configured"
        return @{ sent = $false; saved = $true; reason = "whatsapp_provider_not_configured" }
    }

    if ([string]::IsNullOrWhiteSpace($whatsapp.phone_number_id) -or [string]::IsNullOrWhiteSpace($whatsapp.access_token)) {
        Add-OutboxRecord -Kind "whatsapp" -Payload $Payload -Reason "missing_whatsapp_provider_settings"
        return @{ sent = $false; saved = $true; reason = "missing_whatsapp_provider_settings" }
    }

    $toNumber = if ([string]::IsNullOrWhiteSpace($whatsapp.to_number)) { $Payload.whatsappNumber } else { $whatsapp.to_number }
    $body = @{
        messaging_product = "whatsapp"
        to = $toNumber
        type = "text"
        text = @{ body = [string]$Payload.message }
    } | ConvertTo-Json -Depth 5

    $headers = @{ Authorization = "Bearer $($whatsapp.access_token)" }
    $uri = "https://graph.facebook.com/v20.0/$($whatsapp.phone_number_id)/messages"
    Invoke-RestMethod -Uri $uri -Method Post -Headers $headers -Body $body -ContentType "application/json" | Out-Null

    return @{ sent = $true; saved = $false; reason = "sent" }
}

function Send-Response {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$Body
    )

    $headers = @(
        "HTTP/1.1 $StatusCode $StatusText",
        "Content-Type: $ContentType",
        "Content-Length: $($Body.Length)",
        "Access-Control-Allow-Origin: *",
        "Access-Control-Allow-Headers: Content-Type",
        "Access-Control-Allow-Methods: GET, POST, OPTIONS",
        "Connection: close",
        "",
        ""
    ) -join "`r`n"
    $headerBytes = [Text.Encoding]::ASCII.GetBytes($headers)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($Body.Length -gt 0) {
        $Stream.Write($Body, 0, $Body.Length)
    }
}

function Send-JsonResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [object]$Value
    )

    $json = $Value | ConvertTo-Json -Depth 20
    Send-Response -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType "application/json" -Body ([Text.Encoding]::UTF8.GetBytes($json))
}

function Send-FileResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [string]$Path
    )

    $resolvedRoot = (Resolve-Path -LiteralPath $Root).Path
    $resolvedPath = [IO.Path]::GetFullPath($Path)

    if (-not $resolvedPath.StartsWith($resolvedRoot, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $resolvedPath -PathType Leaf)) {
        Send-Response -Stream $Stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain" -Body ([Text.Encoding]::UTF8.GetBytes("Not found"))
        return
    }

    $extension = [IO.Path]::GetExtension($resolvedPath).ToLowerInvariant()
    $contentType = switch ($extension) {
        ".html" { "text/html" }
        ".css" { "text/css" }
        ".js" { "application/javascript" }
        ".json" { "application/json" }
        default { "text/plain" }
    }

    Send-Response -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType $contentType -Body ([IO.File]::ReadAllBytes($resolvedPath))
}

function Read-HttpRequest {
    param([System.Net.Sockets.NetworkStream]$Stream)

    $buffer = New-Object byte[] 65536
    $memory = [IO.MemoryStream]::new()
    $contentLength = 0
    $headerText = ""

    while ($true) {
        $count = $Stream.Read($buffer, 0, $buffer.Length)
        if ($count -le 0) { break }
        $memory.Write($buffer, 0, $count)
        $rawText = [Text.Encoding]::UTF8.GetString($memory.ToArray())
        $headerEnd = $rawText.IndexOf("`r`n`r`n")
        if ($headerEnd -lt 0) { continue }

        $headerText = $rawText.Substring(0, $headerEnd)
        foreach ($line in $headerText -split "`r`n") {
            if ($line -match "^Content-Length:\s*(\d+)") {
                $contentLength = [int]$Matches[1]
            }
        }

        $bodyStart = $headerEnd + 4
        if (($memory.Length - $bodyStart) -ge $contentLength) { break }
    }

    $allBytes = $memory.ToArray()
    $allText = [Text.Encoding]::UTF8.GetString($allBytes)
    $headerEndText = $allText.IndexOf("`r`n`r`n")
    $requestLine = ($headerText -split "`r`n")[0]
    $parts = $requestLine -split " "
    $body = ""
    if ($contentLength -gt 0 -and $headerEndText -ge 0) {
        $bodyStart = $headerEndText + 4
        $body = [Text.Encoding]::UTF8.GetString($allBytes, $bodyStart, $contentLength)
    }

    return @{ method = $parts[0]; path = $parts[1]; body = $body }
}

$listener = [System.Net.Sockets.TcpListener]::new([Net.IPAddress]::Parse("127.0.0.1"), 8765)
$listener.Start()
Write-Host "Task website running at $($Prefix)index.html"
Write-Host "Notification config: $ConfigPath"

while ($true) {
    $client = $null
    $stream = $null
    try {
        $client = $listener.AcceptTcpClient()
        $client.ReceiveTimeout = 3000
        $client.SendTimeout = 3000
        $stream = $client.GetStream()
        $request = Read-HttpRequest -Stream $stream
        $pathOnly = ($request.path -split "\?")[0]

        if ($request.method -eq "OPTIONS") {
            Send-Response -Stream $stream -StatusCode 204 -StatusText "No Content" -ContentType "text/plain" -Body ([byte[]]::new(0))
        } elseif ($pathOnly -eq "/api/status") {
            Send-JsonResponse -Stream $stream -Value @{ ok = $true; config = $ConfigPath; outbox = $OutboxPath }
        } elseif ($pathOnly -eq "/api/notify-task" -and $request.method -eq "POST") {
            $payload = $request.body | ConvertFrom-Json
            $config = Get-Config

            try {
                $emailResult = Send-EmailNotification -Config $config -Payload $payload
            } catch {
                Add-OutboxRecord -Kind "email" -Payload $payload -Reason "email_error"
                $emailResult = @{ sent = $false; saved = $true; reason = "email_error" }
            }

            try {
                $telegramResult = Send-TelegramNotification -Config $config -Payload $payload
            } catch {
                Add-OutboxRecord -Kind "telegram" -Payload $payload -Reason "telegram_error"
                $telegramResult = @{ sent = $false; saved = $true; reason = "telegram_error" }
            }

            Send-JsonResponse -Stream $stream -Value @{ email = $emailResult; telegram = $telegramResult }
        } else {
            $relativePath = [Uri]::UnescapeDataString($pathOnly.TrimStart("/"))
            if ([string]::IsNullOrWhiteSpace($relativePath)) {
                $relativePath = "index.html"
            }
            Send-FileResponse -Stream $stream -Path (Join-Path $Root $relativePath)
        }
    } catch {
        $_ | Out-String | Add-Content -LiteralPath $ErrorLogPath -Encoding UTF8
        if ($stream) {
            try {
                Send-Response -Stream $stream -StatusCode 500 -StatusText "Server Error" -ContentType "text/plain" -Body ([Text.Encoding]::UTF8.GetBytes("Server error"))
            } catch {
                $_ | Out-String | Add-Content -LiteralPath $ErrorLogPath -Encoding UTF8
            }
        }
    } finally {
        if ($stream) { try { $stream.Close() } catch { } }
        if ($client) { try { $client.Close() } catch { } }
    }
}
