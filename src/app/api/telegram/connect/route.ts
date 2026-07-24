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

export async function DELETE() {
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

  const { error } = await supabase
    .from("telegram_connections")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true });
}
