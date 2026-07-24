import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { createClient } from "../../../../lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan." },
      { status: 401 },
    );
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME;

  if (!botUsername) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_USERNAME belum dikonfigurasi." },
      { status: 500 },
    );
  }

  await supabase
    .from("telegram_link_tokens")
    .delete()
    .eq("user_id", user.id);

  const token = randomUUID();
  const expiresAt = new Date(
    Date.now() + 15 * 60 * 1000,
  ).toISOString();

  const { error } = await supabase
    .from("telegram_link_tokens")
    .insert({
      user_id: user.id,
      token,
      expires_at: expiresAt,
    });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 },
    );
  }

  return NextResponse.json({
    url: `https://t.me/${botUsername.replace(/^@/, "")}?start=${token}`,
    expiresAt,
  });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan." },
      { status: 401 },
    );
  }

  const body = (await request.json()) as {
    connectionId?: string;
    businessId?: string;
    enabled?: boolean;
    canViewSummary?: boolean;
    canCreateSales?: boolean;
    canCreateExpenses?: boolean;
    canManageBalance?: boolean;
  };

  if (!body.connectionId || !body.businessId) {
    return NextResponse.json(
      { error: "Koneksi dan bisnis wajib dipilih." },
      { status: 400 },
    );
  }

  const { data: connection } = await supabase
    .from("telegram_connections")
    .select("id")
    .eq("id", body.connectionId)
    .eq("user_id", user.id)
    .maybeSingle();
  const { data: business } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", body.businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!connection || !business) {
    return NextResponse.json(
      { error: "Koneksi atau bisnis tidak valid." },
      { status: 404 },
    );
  }

  if (body.enabled === false) {
    const { error } = await supabase
      .from("telegram_connection_businesses")
      .delete()
      .eq("connection_id", body.connectionId)
      .eq("business_id", body.businessId);
    return error
      ? NextResponse.json({ error: error.message }, { status: 400 })
      : NextResponse.json({ success: true });
  }

  const { error } = await supabase
    .from("telegram_connection_businesses")
    .upsert(
      {
        connection_id: body.connectionId,
        business_id: body.businessId,
        can_view_summary: body.canViewSummary ?? true,
        can_create_sales: body.canCreateSales ?? false,
        can_create_expenses: body.canCreateExpenses ?? false,
        can_manage_balance: body.canManageBalance ?? false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "connection_id,business_id" },
    );

  return error
    ? NextResponse.json({ error: error.message }, { status: 400 })
    : NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan." },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    connectionId?: string;
  };

  if (!body.connectionId) {
    return NextResponse.json(
      { error: "Koneksi Telegram wajib dipilih." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("telegram_connections")
    .delete()
    .eq("id", body.connectionId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true });
}
