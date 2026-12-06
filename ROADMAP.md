# Rencana Pengembangan Platform Sosial Media Berbasis Teks (Northstar / X-Clone)

Rencana ini disusun secara bertahap agar setiap fase dapat dikerjakan satu per satu dengan fokus penuh dan konteks yang terjaga.

---

## Rekomendasi Teknologi & Library Tambahan

Saat ini proyek sudah menggunakan **React 19**, **React Router 7**, **Express 5**, **Express Session**, **Bcryptjs**, dan **Upstash Redis**. Untuk skala besar seperti Twitter (X), berikut tambahan yang direkomendasikan:

1. **Database Utama (Relasional): PostgreSQL + Prisma ORM (atau Drizzle ORM)**
   - *Alasan:* Redis sangat bagus untuk *session* dan *caching*, tetapi untuk relasi kompleks (User ↔ Post ↔ Follow ↔ Like ↔ Reply), database relasional seperti PostgreSQL jauh lebih aman, konsisten, dan mudah di-query.
2. **Validasi Input: `zod`**
   - *Alasan:* Memastikan aturan ketat di backend & frontend (misal: `username` wajib huruf kecil/lowercase, tanpa spasi, panjang karakter postingan teks, format email).
3. **State Management & Data Fetching (Frontend): `@tanstack/react-query`**
   - *Alasan:* Mempermudah *caching* feed, *infinite scroll* (pagination), *optimistic updates* (saat user klik Like/Follow langsung terasa instan).
4. **Auth Strategy:**
   - Tetap gunakan **Session-based Auth (`express-session` + Redis Store)** yang sudah ada, karena lebih aman dari pencurian token di `localStorage` dan mudah untuk fitur *revoke session* saat ganti password.

---

## Tahapan Pengerjaan (Step-by-Step)

### Fase 1: Fondasi Database & Struktur Proyek
- **Langkah 1.1:** Setup PostgreSQL (lokal/cloud seperti Neon/Supabase) dan instalasi **Prisma ORM**.
- **Langkah 1.2:** Merancang skema database awal (`User` dengan `id`, `username` [unik, lowercase], `displayName`, `email` [unik], `passwordHash`, `bio`, `isPrivate`, `createdAt`, `updatedAt`).
- **Langkah 1.3:** Merapikan struktur folder `server/` (memisahkan `routes/`, `controllers/`, `middlewares/`, `utils/`).

### Fase 2: Sistem Autentikasi & Validasi Ketat
- **Langkah 2.1:** Instalasi `zod` untuk validasi skema registrasi & login.
- **Langkah 2.2:** Implementasi aturan `username` (hanya `a-z`, `0-9`, `_`, otomatis lowercase, unik) vs `displayName` (bebas karakter, spasi, huruf besar/kecil, seperti Discord).
- **Langkah 2.3:** Integrasi `express-session` dengan Redis sebagai session store agar login tetap bertahan meski server restart.

### Fase 3: Konfigurasi Akun, Tema (Dark/Light Mode) & Halaman Profil (`/user/:username`)
- **Langkah 3.1:** Implementasi **Theme Switcher (Dark Mode & Light Mode)** menggunakan CSS variables + `localStorage` (dengan deteksi preferensi sistem sebagai default).
- **Langkah 3.2:** Endpoint & UI **Settings** untuk mengubah `displayName` dan `bio`.
- **Langkah 3.3:** Endpoint & UI untuk mengubah `username` (cek keunikan di database, validasi format lowercase).
- **Langkah 3.4:** Endpoint & UI untuk mengubah `email` dan `password` (wajib memasukkan password lama untuk keamanan).
- **Langkah 3.5:** Fitur **Public vs Private Account** (`isPrivate` toggle di settings).
- **Langkah 3.6:** Halaman Profil `/user/:username` (menampilkan `displayName`, `@username`, bio, serta menyembunyikan postingan jika akun *private* dan belum di-follow).

### Fase 4: Sistem Postingan Berbasis Teks (Text-Only Feed)
- **Langkah 4.1:** Menambahkan tabel `Post` di database (hanya `content` teks, `authorId`, `createdAt` — tanpa kolom media/gambar/video).
- **Langkah 4.2:** Validasi backend & frontend agar postingan murni teks (batas maksimal karakter, misal 280 atau 500 karakter, menolak payload file/gambar).
- **Langkah 4.3:** UI membuat postingan (*Composer*), melihat daftar postingan (*Home Feed* dengan *cursor-based pagination*), dan menghapus postingan sendiri.

### Fase 5: Interaksi Sosial (Follow, Like, Reply)
- **Langkah 5.1:** Sistem **Follow / Unfollow** (termasuk status `PENDING` untuk akun *private* yang butuh persetujuan).
- **Langkah 5.2:** Sistem **Like / Unlike** pada postingan.
- **Langkah 5.3:** Sistem **Reply / Thread** (komentar berbasis teks pada sebuah postingan).

### Fase 6: Pencarian, Notifikasi & Optimasi
- **Langkah 6.1:** Fitur **Search** (mencari user berdasarkan `@username` atau `displayName`, serta mencari postingan teks).
- **Langkah 6.2:** Sistem **Notifikasi** dasar (saat ada yang follow, like, atau reply).
- **Langkah 6.3:** Optimasi performa menggunakan **Upstash Redis** untuk *caching* feed populer & *rate limiting* pembuatan postingan.
