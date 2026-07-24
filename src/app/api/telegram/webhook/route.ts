import { NextResponse } from "next/server";

import { createAdminClient } from "../../../../lib/supabase/admin";
import {
  answerCallbackQuery,
  sendTelegramMessage,
  type InlineKeyboard,
} from "../../../../lib/telegram";

type TelegramUser = {
  id: number;
  username?: string;
};

type TelegramMessage = {
  chat: { id: number };
  from?: TelegramUser;
  text?: string;
};

type TelegramCallbackQuery = {
  id: string;
  from: TelegramUser;
  data?: string;
  message?: TelegramMessage;
};

type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
};

type Connection = {
  id: string;
  user_id: string;
  telegram_chat_id: number | string;
  active_business_id: string | null;
};

type BusinessPermission = {
  can_view_summary: boolean;
  can_create_sales: boolean;
  can_create_expenses: boolean;
  can_manage_balance: boolean;
};

type TelegramSession = {
  id: string;
  user_id: string;
  business_id: string;
  command: "sale" | "expense" | "addition" | "withdrawal";
  step: string;
  payload: Record<string, string | number>;
};

const HELP_TEXT = [
  "Perintah Finora:",
  "/bisnis — pilih bisnis aktif",
  "/jual — catat penjualan",
  "/keluar — catat pengeluaran",
  "/modal — tambah modal",
  "/tarik — catat penarikan",
  "/ringkasan — ringkasan hari ini",
  "/batal — batalkan input",
  "/bantuan — tampilkan bantuan",
].join("\n");

function localDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function rupiah(value: number): string {
  return `Rp${value.toLocaleString("id-ID")}`;
}

function sessionExpiry(): string {
  return new Date(
    Date.now() + 60 * 60 * 1000,
  ).toISOString();
}

async function getConnection(
  telegramUserId: string,
): Promise<Connection | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("telegram_connections")
    .select(
      "id, user_id, telegram_chat_id, active_business_id",
    )
    .eq("telegram_user_id", telegramUserId)
    .maybeSingle();

  return data as Connection | null;
}

async function getBusinessPermission(
  connectionId: string,
  businessId: string,
): Promise<BusinessPermission | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("telegram_connection_businesses")
    .select(
      "can_view_summary, can_create_sales, can_create_expenses, can_manage_balance",
    )
    .eq("connection_id", connectionId)
    .eq("business_id", businessId)
    .maybeSingle();

  return data as BusinessPermission | null;
}

function commandAllowed(
  permission: BusinessPermission,
  command: TelegramSession["command"],
) {
  if (command === "sale") {
    return permission.can_create_sales;
  }
  if (command === "expense") {
    return permission.can_create_expenses;
  }
  return permission.can_manage_balance;
}

async function requireActiveBusiness(
  connection: Connection,
  chatId: string,
): Promise<string | null> {
  if (!connection.active_business_id) {
    await sendTelegramMessage(
      chatId,
      "Pilih bisnis terlebih dahulu dengan /bisnis.",
    );
    return null;
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("telegram_connection_businesses")
    .select("business_id")
    .eq("connection_id", connection.id)
    .eq("business_id", connection.active_business_id)
    .maybeSingle();

  if (!data) {
    await sendTelegramMessage(
      chatId,
      "Bisnis aktif tidak valid. Pilih ulang dengan /bisnis.",
    );
    return null;
  }

  return data.business_id as string;
}

async function startSession(
  connection: Connection,
  chatId: string,
  command: TelegramSession["command"],
) {
  const businessId = await requireActiveBusiness(
    connection,
    chatId,
  );

  if (!businessId) {
    return;
  }

  const permission = await getBusinessPermission(
    connection.id,
    businessId,
  );
  if (!permission || !commandAllowed(permission, command)) {
    await sendTelegramMessage(
      chatId,
      "Anda tidak memiliki izin untuk perintah ini pada bisnis aktif.",
    );
    return;
  }

  const admin = createAdminClient();
  const firstStep =
    command === "sale"
      ? "product_name"
      : command === "expense"
        ? "category"
        : "amount";

  await admin.from("telegram_sessions").upsert(
    {
      telegram_chat_id: chatId,
      user_id: connection.user_id,
      business_id: businessId,
      command,
      step: firstStep,
      payload: {},
      expires_at: sessionExpiry(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "telegram_chat_id" },
  );

  const question =
    command === "sale"
      ? "Masukkan nama produk."
      : command === "expense"
        ? "Masukkan kategori pengeluaran."
        : command === "addition"
          ? "Masukkan nominal tambahan modal."
          : "Masukkan nominal penarikan.";

  await sendTelegramMessage(chatId, question);
}

async function showBusinesses(
  connection: Connection,
  chatId: string,
) {
  const admin = createAdminClient();
  const { data: accessRows, error } = await admin
    .from("telegram_connection_businesses")
    .select("business_id")
    .eq("connection_id", connection.id);

  const businessIds = (accessRows ?? []).map(
    (row) => row.business_id as string,
  );
  const { data } = businessIds.length
    ? await admin
        .from("businesses")
        .select("id, name")
        .in("id", businessIds)
        .order("created_at")
    : { data: null };

  if (error || !data?.length) {
    await sendTelegramMessage(
      chatId,
      "Belum ada bisnis. Buat bisnis melalui aplikasi Finora.",
    );
    return;
  }

  const keyboard: InlineKeyboard = data.map((business) => [
    {
      text: business.name as string,
      callback_data: `business:${business.id}`,
    },
  ]);

  await sendTelegramMessage(
    chatId,
    "Pilih bisnis yang ingin dikelola:",
    keyboard,
  );
}

async function showSummary(
  connection: Connection,
  chatId: string,
) {
  const businessId = await requireActiveBusiness(
    connection,
    chatId,
  );

  if (!businessId) {
    return;
  }

  const permission = await getBusinessPermission(
    connection.id,
    businessId,
  );
  if (!permission?.can_view_summary) {
    await sendTelegramMessage(
      chatId,
      "Anda tidak memiliki izin melihat ringkasan bisnis ini.",
    );
    return;
  }

  const admin = createAdminClient();
  const today = localDate();
  const [business, sales, expenses] = await Promise.all([
    admin
      .from("businesses")
      .select("name")
      .eq("id", businessId)
      .single(),
    admin
      .from("sales")
      .select("quantity, total_amount")
      .eq("business_id", businessId)
      .eq("sale_date", today),
    admin
      .from("expenses")
      .select("amount")
      .eq("business_id", businessId)
      .eq("expense_date", today),
  ]);

  const salesTotal = (sales.data ?? []).reduce(
    (total, item) =>
      total + Number(item.total_amount ?? 0),
    0,
  );
  const quantity = (sales.data ?? []).reduce(
    (total, item) => total + Number(item.quantity ?? 0),
    0,
  );
  const expenseTotal = (expenses.data ?? []).reduce(
    (total, item) => total + Number(item.amount ?? 0),
    0,
  );

  await sendTelegramMessage(
    chatId,
    [
      `Ringkasan ${business.data?.name ?? "Bisnis"}`,
      `Tanggal: ${today}`,
      "",
      `Penjualan: ${rupiah(salesTotal)}`,
      `Pengeluaran: ${rupiah(expenseTotal)}`,
      `Profit: ${rupiah(salesTotal - expenseTotal)}`,
      `Produk terjual: ${quantity}`,
    ].join("\n"),
  );
}

async function connectAccount(
  message: TelegramMessage,
  token: string,
) {
  const chatId = String(message.chat.id);
  const telegramUserId = String(
    message.from?.id ?? message.chat.id,
  );
  const admin = createAdminClient();
  const { data: linkToken } = await admin
    .from("telegram_link_tokens")
    .select("id, user_id")
    .eq("token", token)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!linkToken) {
    await sendTelegramMessage(
      chatId,
      "Tautan tidak valid atau sudah kedaluwarsa. Buat tautan baru dari aplikasi Finora.",
    );
    return;
  }

  await admin
    .from("telegram_connections")
    .delete()
    .or(
      `telegram_user_id.eq.${telegramUserId},telegram_chat_id.eq.${chatId}`,
    );

  const { error } = await admin
    .from("telegram_connections")
    .insert({
      user_id: linkToken.user_id,
      telegram_user_id: telegramUserId,
      telegram_chat_id: chatId,
      telegram_username: message.from?.username ?? null,
    });

  if (error) {
    await sendTelegramMessage(
      chatId,
      `Gagal menghubungkan akun: ${error.message}`,
    );
    return;
  }

  await admin
    .from("telegram_link_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("id", linkToken.id);

  await sendTelegramMessage(
    chatId,
    "Akun Telegram berhasil terhubung ke Finora.\n\nTunggu pemilik memberikan akses bisnis, lalu gunakan /bisnis.",
  );
}

async function getSession(
  chatId: string,
): Promise<TelegramSession | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("telegram_sessions")
    .select(
      "id, user_id, business_id, command, step, payload",
    )
    .eq("telegram_chat_id", chatId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  return data as TelegramSession | null;
}

async function updateSessionFromText(
  session: TelegramSession,
  chatId: string,
  text: string,
) {
  const admin = createAdminClient();
  const payload = { ...session.payload };
  let nextStep = session.step;
  let response = "";
  let ready = false;

  if (session.command === "sale") {
    if (session.step === "product_name") {
      payload.product_name = text;
      nextStep = "quantity";
      response = "Masukkan jumlah produk.";
    } else if (session.step === "quantity") {
      const quantity = Number(text);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        await sendTelegramMessage(
          chatId,
          "Jumlah harus berupa bilangan bulat lebih dari 0.",
        );
        return;
      }
      payload.quantity = quantity;
      nextStep = "unit_price";
      response = "Masukkan harga satuan.";
    } else {
      const price = Number(text);
      if (!Number.isFinite(price) || price < 0) {
        await sendTelegramMessage(
          chatId,
          "Harga harus berupa angka 0 atau lebih.",
        );
        return;
      }
      payload.unit_price = price;
      ready = true;
    }
  } else if (session.command === "expense") {
    if (session.step === "category") {
      payload.category = text;
      nextStep = "amount";
      response = "Masukkan nominal pengeluaran.";
    } else {
      const amount = Number(text);
      if (!Number.isFinite(amount) || amount <= 0) {
        await sendTelegramMessage(
          chatId,
          "Nominal harus berupa angka lebih dari 0.",
        );
        return;
      }
      payload.amount = amount;
      ready = true;
    }
  } else {
    const amount = Number(text);
    if (!Number.isFinite(amount) || amount <= 0) {
      await sendTelegramMessage(
        chatId,
        "Nominal harus berupa angka lebih dari 0.",
      );
      return;
    }
    payload.amount = amount;
    ready = true;
  }

  await admin
    .from("telegram_sessions")
    .update({
      step: ready ? "confirmation" : nextStep,
      payload,
      expires_at: sessionExpiry(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.id);

  if (!ready) {
    await sendTelegramMessage(chatId, response);
    return;
  }

  const lines =
    session.command === "sale"
      ? [
          "Konfirmasi penjualan:",
          `Produk: ${payload.product_name}`,
          `Jumlah: ${payload.quantity}`,
          `Harga satuan: ${rupiah(Number(payload.unit_price))}`,
          `Total: ${rupiah(Number(payload.quantity) * Number(payload.unit_price))}`,
        ]
      : session.command === "expense"
        ? [
            "Konfirmasi pengeluaran:",
            `Kategori: ${payload.category}`,
            `Nominal: ${rupiah(Number(payload.amount))}`,
          ]
        : [
            session.command === "addition"
              ? "Konfirmasi tambahan modal:"
              : "Konfirmasi penarikan:",
            `Nominal: ${rupiah(Number(payload.amount))}`,
          ];

  await sendTelegramMessage(chatId, lines.join("\n"), [
    [
      {
        text: "✅ Simpan",
        callback_data: `confirm:${session.id}`,
      },
      {
        text: "❌ Batal",
        callback_data: `cancel:${session.id}`,
      },
    ],
  ]);
}

async function confirmSession(
  sessionId: string,
  chatId: string,
) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("telegram_sessions")
    .select(
      "id, user_id, business_id, command, step, payload",
    )
    .eq("id", sessionId)
    .eq("telegram_chat_id", chatId)
    .eq("step", "confirmation")
    .maybeSingle();
  const session = data as TelegramSession | null;

  if (!session) {
    await sendTelegramMessage(
      chatId,
      "Sesi tidak ditemukan atau sudah diproses.",
    );
    return;
  }

  const { data: business } = await admin
    .from("businesses")
    .select("id")
    .eq("id", session.business_id)
    .eq("user_id", session.user_id)
    .maybeSingle();

  if (!business) {
    await sendTelegramMessage(
      chatId,
      "Bisnis tidak valid. Transaksi dibatalkan.",
    );
    return;
  }

  const { data: connection } = await admin
    .from("telegram_connections")
    .select("id")
    .eq("telegram_chat_id", chatId)
    .eq("user_id", session.user_id)
    .maybeSingle();
  const permission = connection
    ? await getBusinessPermission(
        connection.id as string,
        session.business_id,
      )
    : null;

  if (!permission || !commandAllowed(permission, session.command)) {
    await admin
      .from("telegram_sessions")
      .delete()
      .eq("id", session.id);
    await sendTelegramMessage(
      chatId,
      "Izin Anda telah berubah. Transaksi tidak disimpan.",
    );
    return;
  }

  const payload = session.payload;
  let errorMessage: string | null = null;

  if (session.command === "sale") {
    const { error } = await admin.from("sales").insert({
      user_id: session.user_id,
      business_id: session.business_id,
      sale_date: localDate(),
      product_name: payload.product_name,
      quantity: payload.quantity,
      unit_price: payload.unit_price,
      notes: "Input melalui Telegram",
    });
    errorMessage = error?.message ?? null;
  } else if (session.command === "expense") {
    const { error } = await admin.from("expenses").insert({
      user_id: session.user_id,
      business_id: session.business_id,
      expense_date: localDate(),
      category: payload.category,
      amount: payload.amount,
      notes: "Input melalui Telegram",
    });
    errorMessage = error?.message ?? null;
  } else {
    const { error } = await admin
      .from("balance_adjustments")
      .insert({
        user_id: session.user_id,
        business_id: session.business_id,
        adjustment_date: localDate(),
        adjustment_type: session.command,
        amount: payload.amount,
        notes: "Input melalui Telegram",
      });
    errorMessage = error?.message ?? null;
  }

  if (errorMessage) {
    await sendTelegramMessage(
      chatId,
      `Gagal menyimpan transaksi: ${errorMessage}`,
    );
    return;
  }

  await admin
    .from("telegram_sessions")
    .delete()
    .eq("id", session.id);
  await sendTelegramMessage(
    chatId,
    "✅ Transaksi berhasil disimpan.",
  );
}

async function handleCallback(
  callback: TelegramCallbackQuery,
) {
  const data = callback.data ?? "";
  const chatId = String(callback.message?.chat.id ?? "");
  const telegramUserId = String(callback.from.id);

  if (!chatId) {
    return;
  }

  const connection = await getConnection(telegramUserId);

  if (!connection) {
    await answerCallbackQuery(
      callback.id,
      "Akun belum terhubung.",
    );
    return;
  }

  if (data.startsWith("business:")) {
    const businessId = data.slice("business:".length);
    const admin = createAdminClient();
    const { data: business } = await admin
      .from("telegram_connection_businesses")
      .select("business_id, businesses(name)")
      .eq("connection_id", connection.id)
      .eq("business_id", businessId)
      .maybeSingle();

    if (!business) {
      await answerCallbackQuery(
        callback.id,
        "Bisnis tidak valid.",
      );
      return;
    }

    await admin
      .from("telegram_connections")
      .update({
        active_business_id: business.business_id,
        updated_at: new Date().toISOString(),
      })
      .eq("telegram_user_id", telegramUserId);

    await answerCallbackQuery(callback.id, "Bisnis dipilih.");
    await sendTelegramMessage(
      chatId,
      `Bisnis aktif: ${
        (business.businesses as unknown as { name: string })
          .name
      }\n\nGunakan /jual, /keluar, /modal, /tarik, atau /ringkasan.`,
    );
    return;
  }

  if (data.startsWith("confirm:")) {
    await answerCallbackQuery(callback.id);
    await confirmSession(
      data.slice("confirm:".length),
      chatId,
    );
    return;
  }

  if (data.startsWith("cancel:")) {
    const admin = createAdminClient();
    await admin
      .from("telegram_sessions")
      .delete()
      .eq("id", data.slice("cancel:".length))
      .eq("telegram_chat_id", chatId);
    await answerCallbackQuery(callback.id, "Dibatalkan.");
    await sendTelegramMessage(chatId, "Input dibatalkan.");
  }
}

async function handleMessage(message: TelegramMessage) {
  const text = message.text?.trim();
  const chatId = String(message.chat.id);

  if (!text) {
    return;
  }

  if (text.startsWith("/start ")) {
    await connectAccount(
      message,
      text.slice("/start ".length).trim(),
    );
    return;
  }

  const telegramUserId = String(
    message.from?.id ?? message.chat.id,
  );
  const connection = await getConnection(telegramUserId);

  if (!connection) {
    await sendTelegramMessage(
      chatId,
      "Akun Telegram belum terhubung. Buat tautan dari menu Pengaturan Telegram di aplikasi Finora.",
    );
    return;
  }

  const command = text.split(/\s+/)[0].toLowerCase();

  if (command === "/start" || command === "/bantuan") {
    await sendTelegramMessage(chatId, HELP_TEXT);
    return;
  }

  if (command === "/bisnis") {
    await showBusinesses(connection, chatId);
    return;
  }

  if (command === "/batal") {
    const admin = createAdminClient();
    await admin
      .from("telegram_sessions")
      .delete()
      .eq("telegram_chat_id", chatId);
    await sendTelegramMessage(chatId, "Input dibatalkan.");
    return;
  }

  if (command === "/ringkasan") {
    await showSummary(connection, chatId);
    return;
  }

  const commands: Record<
    string,
    TelegramSession["command"]
  > = {
    "/jual": "sale",
    "/keluar": "expense",
    "/modal": "addition",
    "/tarik": "withdrawal",
  };

  if (commands[command]) {
    await startSession(
      connection,
      chatId,
      commands[command],
    );
    return;
  }

  const session = await getSession(chatId);

  if (session) {
    await updateSessionFromText(session, chatId, text);
    return;
  }

  await sendTelegramMessage(
    chatId,
    `Perintah tidak dikenali.\n\n${HELP_TEXT}`,
  );
}

export async function POST(request: Request) {
  const expectedSecret =
    process.env.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = request.headers.get(
    "x-telegram-bot-api-secret-token",
  );

  if (
    !expectedSecret ||
    receivedSecret !== expectedSecret
  ) {
    return NextResponse.json(
      { error: "Webhook tidak sah." },
      { status: 401 },
    );
  }

  const update = (await request.json()) as TelegramUpdate;
  let admin: ReturnType<typeof createAdminClient>;

  try {
    admin = createAdminClient();
  } catch (error) {
    console.error(
      "Telegram webhook configuration error:",
      error,
    );
    return NextResponse.json(
      { error: "Konfigurasi server Telegram belum lengkap." },
      { status: 500 },
    );
  }

  const { error: processedError } = await admin
    .from("telegram_processed_updates")
    .insert({ update_id: update.update_id });

  if (processedError?.code === "23505") {
    return NextResponse.json({ ok: true });
  }

  if (processedError) {
    console.error(
      "Telegram processed update error:",
      processedError,
    );
    return NextResponse.json(
      { error: "Pencatatan update Telegram gagal." },
      { status: 500 },
    );
  }

  try {
    if (update.callback_query) {
      await handleCallback(update.callback_query);
    } else if (update.message) {
      await handleMessage(update.message);
    }
  } catch (error) {
    await admin
      .from("telegram_processed_updates")
      .delete()
      .eq("update_id", update.update_id);
    console.error("Telegram webhook error:", error);
    return NextResponse.json(
      { error: "Gagal memproses update." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
