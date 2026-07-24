# Setup Bot Telegram

1. Jalankan migrasi berikut secara berurutan melalui Supabase SQL
   Editor:

   - `supabase/migrations/telegram_bot.sql`
   - `supabase/migrations/telegram_multi_admin.sql`

   Jika bot sebelumnya sudah berhasil digunakan, cukup jalankan
   `telegram_multi_admin.sql`.
2. Buat bot dengan `/newbot` melalui `@BotFather`.
3. Tambahkan environment variables dari `.env.example` ke Vercel.
4. Gunakan secret webhook berisi 1–256 karakter: `A-Z`, `a-z`,
   `0-9`, `_`, atau `-`.
5. Deploy ulang aplikasi ke Vercel.
6. Isi environment variables yang sama pada terminal lokal, lalu
   jalankan:

   ```powershell
   npm run telegram:webhook
   ```

7. Buka dashboard Finora, pilih **Bot Telegram**, lalu tekan
   **Hubungkan Admin Telegram**. Tautan dapat dikirim kepada admin
   kedua dan berikutnya.
8. Buka tautan yang dihasilkan dan tekan **Start** pada bot.
9. Di halaman Bot Telegram, atur bisnis dan izin setiap admin.
10. Di Telegram, jalankan `/bisnis` dan pilih bisnis aktif.
11. Uji `/jual`, `/keluar`, `/modal`, `/tarik`, dan `/ringkasan`.

Token bot dan Supabase secret key tidak boleh dimasukkan ke source
code, commit Git, atau dibagikan kepada orang lain.
