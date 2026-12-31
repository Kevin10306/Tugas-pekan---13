# Catatan (NestJS + React + PostgreSQL)

## Menjalankan
1. `docker compose up -d` (atau pakai PostgreSQL lokal, sesuaikan DATABASE_URL)
2. `cd backend && cp .env.example .env && npm install && npm run build && npm run start:prod`
3. Terminal lain: `cd frontend && npm install && npm run dev`, buka http://localhost:5173


Skema database dibuat lewat migrasi. Jika database lokal lama dibuat dengan `synchronize`, hapus dulu (`docker compose down -v`, data hilang).

## Fitur AI
Isi `GROQ_API_KEY` di `backend/.env`. `POST /ai/draft-note` (perlu login, maks 5 per menit) mengubah teks bebas menjadi draf judul, isi, dan kategori. Draf baru tersimpan setelah pengguna menekan tombol simpan.

## Penjelasan Singkat
JWT Auth (backend/src/auth. ts). Ketika pendaftaran dilakukan, kata sandi diubah menjadi hash menggunakan bcrypt. hash (cost 10), sehingga database hanya menyimpan versi hash-nya. Pada saat proses login, bcrypt.compare digunakan untuk memeriksa kesesuaian kata sandi. Jika valid, server mengeluarkan token yang berisi id dan email yang memiliki masa berlaku 1 jam. Frontend (frontend/src/main. jsx) mengirimkan token tersebut melalui header Authorization: Bearer.

Proteksi endpoint. JwtGuard memeriksa keabsahan token. Jika token hilang, tidak valid, atau masa berlakunya telah lewat, server akan memberikan respons 401. Guard ini diterapkan di seluruh NotesController (backend/src/notes. ts), dan setiap permintaan disaring berdasarkan userId dari token, sehingga pengguna hanya bisa mengakses catatan miliknya sendiri.

Keamanan dasar. helmet() di backend/src/main. ts menambahkan header keamanan. ThrottlerGuard pada endpoint login membatasi hingga 5 percobaan per menit dari setiap IP untuk menghambat serangan brute force. ValidationPipe akan menolak setiap input yang tidak sesuai.

Mitigasi SQL Injection. Akses ke database dilakukan melalui repository TypeORM yang menggunakan parameterized query, yang memastikan bahwa input pengguna diperlakukan sebagai data, bukan bagian dari perintah SQL.
