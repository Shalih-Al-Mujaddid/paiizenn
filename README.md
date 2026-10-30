# PAIIZENN
1. Buat proyek di supabase.com, jalankan `supabase/schema.sql` di SQL Editor.
2. Authentication → Users → tambahkan user admin, lalu jalankan: `insert into admins(user_id,role) values('<UUID>','owner');`
3. Salin `.env.example` ke `.env.local`, isi URL, anon key, dan service_role key (Settings → API). Service key hanya di server.
4. `npm install && npm run dev` → situs di `/`, admin di `/admin`.
5. Deploy ke Vercel dengan 3 variabel env yang sama.
