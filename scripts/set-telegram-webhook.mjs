const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const webhookUrl = process.env.TELEGRAM_WEBHOOK_URL;

if (!token || !secret || !webhookUrl) {
  throw new Error(
    "Isi TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, dan TELEGRAM_WEBHOOK_URL.",
  );
}

const response = await fetch(
  `https://api.telegram.org/bot${token}/setWebhook`,
  {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      secret_token: secret,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true,
    }),
  },
);

const result = await response.json();

if (!response.ok || !result.ok) {
  throw new Error(
    `Gagal mendaftarkan webhook: ${JSON.stringify(result)}`,
  );
}

console.log("Webhook Telegram berhasil didaftarkan.");
