import "server-only";

type InlineButton = {
  text: string;
  callback_data: string;
};

export type InlineKeyboard = InlineButton[][];

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN belum tersedia.");
  }

  return token;
}

async function callTelegram(
  method: string,
  payload: Record<string, unknown>,
) {
  const response = await fetch(
    `https://api.telegram.org/bot${getBotToken()}/${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Telegram API gagal (${response.status}).`,
    );
  }
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  keyboard?: InlineKeyboard,
) {
  await callTelegram("sendMessage", {
    chat_id: chatId,
    text,
    ...(keyboard
      ? { reply_markup: { inline_keyboard: keyboard } }
      : {}),
  });
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
) {
  await callTelegram("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}
