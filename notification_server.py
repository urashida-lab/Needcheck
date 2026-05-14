from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from email.message import EmailMessage
from pathlib import Path
import json
import os
import smtplib
import ssl
import urllib.error
import urllib.request


ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "notification_config.json"
OUTBOX_PATH = ROOT / "notification_outbox.jsonl"
HOST = "127.0.0.1"
PORT = 8765


DEFAULT_CONFIG = {
    "email": {
        "enabled": False,
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_password": "",
        "from_email": "",
        "from_name": "Eti Task Board",
        "use_tls": True,
    },
    "whatsapp": {
        "enabled": False,
        "provider": "meta_cloud_api",
        "phone_number_id": "",
        "access_token": "",
        "to_number": "8801839447947",
    },
    "telegram": {
        "enabled": False,
        "bot_token": "",
        "default_chat_id": "",
    },
}


def load_config():
    if not CONFIG_PATH.exists():
        CONFIG_PATH.write_text(json.dumps(DEFAULT_CONFIG, indent=2), encoding="utf-8")
        return DEFAULT_CONFIG

    with CONFIG_PATH.open("r", encoding="utf-8") as file:
      config = json.load(file)

    merged = DEFAULT_CONFIG.copy()
    merged["email"] = {**DEFAULT_CONFIG["email"], **config.get("email", {})}
    merged["whatsapp"] = {**DEFAULT_CONFIG["whatsapp"], **config.get("whatsapp", {})}
    merged["telegram"] = {**DEFAULT_CONFIG["telegram"], **config.get("telegram", {})}
    return merged


def append_outbox(kind, payload, reason):
    record = {
        "kind": kind,
        "reason": reason,
        "payload": payload,
    }
    with OUTBOX_PATH.open("a", encoding="utf-8") as file:
        file.write(json.dumps(record, ensure_ascii=True) + "\n")


def send_email(config, payload):
    email_config = config["email"]
    task = payload["task"]
    message_text = payload["message"]
    recipients = payload.get("recipients") or []
    to_emails = []

    for recipient in recipients:
        email = (recipient.get("email") or "").strip()
        if email and email not in to_emails:
            to_emails.append(email)

    fallback_email = (payload.get("ownerEmail") or "").strip()
    if fallback_email and fallback_email not in to_emails:
        to_emails.append(fallback_email)

    if not to_emails:
        append_outbox("email", payload, "missing_owner_email")
        return {"sent": False, "saved": True, "reason": "missing_owner_email"}

    if not email_config["enabled"]:
        append_outbox("email", payload, "email_provider_not_configured")
        return {"sent": False, "saved": True, "reason": "email_provider_not_configured"}

    message = EmailMessage()
    message["Subject"] = f"Task reminder: {task.get('title', '')}"
    message["From"] = email_config["from_email"] or email_config["smtp_user"]
    message["To"] = ", ".join(to_emails)
    message.set_content(message_text)

    context = ssl.create_default_context()
    with smtplib.SMTP(email_config["smtp_host"], int(email_config["smtp_port"]), timeout=20) as server:
        if email_config["use_tls"]:
            server.starttls(context=context)
        server.login(email_config["smtp_user"], email_config["smtp_password"])
        server.send_message(message)

    return {"sent": True, "saved": False, "reason": "sent"}


def send_telegram(config, payload):
    telegram_config = config["telegram"]
    recipients = payload.get("recipients") or []
    chat_ids = []

    for recipient in recipients:
        chat_id = str(recipient.get("telegram") or "").strip()
        if chat_id and chat_id not in chat_ids:
            chat_ids.append(chat_id)

    default_chat_id = str(telegram_config.get("default_chat_id") or "").strip()
    if default_chat_id and default_chat_id not in chat_ids:
        chat_ids.append(default_chat_id)

    if not chat_ids:
        append_outbox("telegram", payload, "missing_telegram_chat_id")
        return {"sent": False, "saved": True, "reason": "missing_telegram_chat_id"}

    if not telegram_config["enabled"]:
        append_outbox("telegram", payload, "telegram_provider_not_configured")
        return {"sent": False, "saved": True, "reason": "telegram_provider_not_configured"}

    bot_token = telegram_config["bot_token"]
    if not bot_token:
        append_outbox("telegram", payload, "missing_telegram_bot_token")
        return {"sent": False, "saved": True, "reason": "missing_telegram_bot_token"}

    sent_count = 0
    for chat_id in chat_ids:
        body = {
            "chat_id": chat_id,
            "text": payload["message"],
            "disable_web_page_preview": True,
        }
        request = urllib.request.Request(
            f"https://api.telegram.org/bot{bot_token}/sendMessage",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                response.read()
                sent_count += 1
        except urllib.error.HTTPError as error:
            append_outbox("telegram", {**payload, "failedChatId": chat_id}, f"telegram_http_{error.code}")

    if sent_count:
        return {"sent": True, "saved": sent_count < len(chat_ids), "reason": "sent", "count": sent_count}

    return {"sent": False, "saved": True, "reason": "telegram_send_failed"}


def send_whatsapp(config, payload):
    whatsapp_config = config["whatsapp"]

    if not whatsapp_config["enabled"]:
        append_outbox("whatsapp", payload, "whatsapp_provider_not_configured")
        return {"sent": False, "saved": True, "reason": "whatsapp_provider_not_configured"}

    phone_number_id = whatsapp_config["phone_number_id"]
    access_token = whatsapp_config["access_token"]
    to_number = payload.get("whatsappNumber", "") or whatsapp_config["to_number"]

    if not phone_number_id or not access_token or not to_number:
        append_outbox("whatsapp", payload, "missing_whatsapp_provider_settings")
        return {"sent": False, "saved": True, "reason": "missing_whatsapp_provider_settings"}

    body = {
        "messaging_product": "whatsapp",
        "to": to_number,
        "type": "text",
        "text": {"body": payload["message"]},
    }
    request = urllib.request.Request(
        f"https://graph.facebook.com/v20.0/{phone_number_id}/messages",
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            response.read()
    except urllib.error.HTTPError as error:
        append_outbox("whatsapp", payload, f"whatsapp_http_{error.code}")
        return {"sent": False, "saved": True, "reason": f"whatsapp_http_{error.code}"}

    return {"sent": True, "saved": False, "reason": "sent"}


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/status":
            self.write_json({"ok": True, "config": str(CONFIG_PATH), "outbox": str(OUTBOX_PATH)})
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/notify-task":
            self.send_error(404)
            return

        length = int(self.headers.get("Content-Length", "0"))
        payload = json.loads(self.rfile.read(length).decode("utf-8"))
        config = load_config()

        result = {"email": {}, "telegram": {}, "whatsapp": {}}
        try:
            result["email"] = send_email(config, payload)
        except Exception as error:
            append_outbox("email", payload, f"email_error_{type(error).__name__}")
            result["email"] = {"sent": False, "saved": True, "reason": f"email_error_{type(error).__name__}"}

        try:
            result["telegram"] = send_telegram(config, payload)
        except Exception as error:
            append_outbox("telegram", payload, f"telegram_error_{type(error).__name__}")
            result["telegram"] = {"sent": False, "saved": True, "reason": f"telegram_error_{type(error).__name__}"}

        try:
            result["whatsapp"] = send_whatsapp(config, payload)
        except Exception as error:
            append_outbox("whatsapp", payload, f"whatsapp_error_{type(error).__name__}")
            result["whatsapp"] = {"sent": False, "saved": True, "reason": f"whatsapp_error_{type(error).__name__}"}

        self.write_json(result)

    def write_json(self, value):
        data = json.dumps(value).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    os.chdir(ROOT)
    load_config()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Task website running at http://{HOST}:{PORT}/index.html")
    print(f"Notification config: {CONFIG_PATH}")
    server.serve_forever()
