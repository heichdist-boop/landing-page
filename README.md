# Katalog APK Kang Ocit

Buka [landing page](site/index.html) untuk melihat katalog lokal. Klik logo kecil di footer **tiga kali**, lalu pilih **Masuk admin**. Dashboard juga bisa dibuka lewat `admin.html`.

## Upload ke GitHub dan Vercel

1. Upload **isi** folder repo ini ke GitHub. Taruh `site/`, `scripts/`, `supabase/`, `README.md`, `.gitignore`, dan `vercel.json` langsung di root repo.
2. Impor repo itu ke Vercel. Biarkan **Root Directory** di root repo. [vercel.json](vercel.json) menjalankan `node scripts/build.mjs` untuk menghasilkan situs statis di `dist/`.
3. Buka URL Vercel untuk melihat katalog. Sambungkan Supabase untuk mengaktifkan dashboard admin.

[Upload file ke GitHub](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) · [Konfigurasi Vercel](https://vercel.com/docs/project-configuration/vercel-json)

## Sambungkan Supabase

1. Buat proyek Supabase. Di **SQL Editor**, jalankan [001_catalog.sql](supabase/001_catalog.sql) untuk membuat tabel, bucket thumbnail, dan aturan akses. Tema Sasuke ikut masuk sebagai entri awal.
2. Di **Authentication → Users**, buat akun dengan email dan kata sandi, lalu salin UID-nya. Jalankan perintah ini di **SQL Editor** dengan UID akun tersebut.

   ```sql
   insert into catalog_private.admins (user_id)
   values ('GANTI-DENGAN-UID-AKUN-ADMIN')
   on conflict do nothing;
   ```

3. Hubungkan proyek Supabase dengan proyek Vercel. Di **Settings → Environment Variables** Vercel, pastikan `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY` berlaku untuk **Production**. Build juga mengenali nama dengan awalan `NEXT_PUBLIC_` dan legacy `SUPABASE_ANON_KEY`.
4. Deploy ulang setelah environment variables tersimpan. Build mengisi `dist/config.js` otomatis dengan Project URL dan key publik. [site/config.js](site/config.js) boleh tetap kosong. Setelah deploy, masuk ke dashboard dan edit **Tema Sasuke** untuk mengisi URL unduhannya.

[Integrasi Supabase di Vercel](https://supabase.com/docs/guides/integrations/vercel-marketplace) · [Environment variables Vercel](https://vercel.com/docs/environment-variables)

## Tambah atau edit tema

1. Masuk dengan akun admin yang sudah diizinkan.
2. Isi judul tema, versi, dan URL tujuan. Upload thumbnail JPG, PNG, atau WebP hingga 6 MB. Untuk mengganti link atau judul tema lama, pilih **Edit**. Thumbnail yang lama tetap dipakai jika lo tidak memilih gambar baru.
3. Centang **Tampilkan di katalog** untuk menayangkan tema. Klik **Simpan tema**. Perubahan muncul saat halaman katalog dibuka ulang tanpa deploy lagi.

Simpan APK di layanan unduhan pilihan lo dan masukkan URL publiknya di **Link tujuan**. Di katalog, thumbnail dan tautan **Download APK nya di sini!** menuju URL yang sama. Thumbnail yang diunggah ke bucket bisa diakses lewat URL publik, termasuk thumbnail entri yang disembunyikan. Gambar lama tetap tersedia di Storage setelah penggantian.
