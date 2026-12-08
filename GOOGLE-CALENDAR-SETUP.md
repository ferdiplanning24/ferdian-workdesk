# Integrasi Google Calendar — Ferdian Workdesk

## Aktivasi (sekali per OAuth project)
1. Buka https://console.cloud.google.com/ dan buat/pilih project pribadi.
2. Aktifkan **Google Calendar API** (APIs & Services → Library).
3. Di Google Auth Platform, konfigurasi Branding dan Audience. Untuk akun Gmail pribadi pilih External dan tambahkan alamat Google sendiri ke Test users jika status Testing. Jangan publikasikan kredensial atau menambahkan pengguna yang tidak diperlukan.
4. Di Data Access, tambahkan scope `https://www.googleapis.com/auth/calendar.app.created`. Scope ini hanya memberikan akses ke kalender sekunder yang dibuat oleh aplikasi.
5. Di Clients, buat OAuth client ID jenis **Web application**. Masukkan Authorized JavaScript origin `https://ferdiplanning24.github.io` (jika memakai custom domain, gunakan origin HTTPS yang benar). Jangan tambahkan path /ferdian-workdesk/ pada origin. Tidak perlu redirect URI untuk popup token model. Jangan gunakan Client Secret.
6. Setelah PR digabung dan GitHub Pages selesai deploy, buka Workdesk → Pengaturan → Google Calendar. Masukkan Client ID yang berakhiran .apps.googleusercontent.com. Klik Hubungkan; jika diminta tekan sekali lagi setelah library Google siap. Pilih akun sendiri dan berikan izin. Konfirmasi pembuatan kalender khusus **Ferdian Workdesk**.
7. Untuk perangkat lain: gunakan OAuth Client ID yang sama dan salin ID kalender dari Pengaturan perangkat pertama ke kolom ID kalender yang sudah ada sebelum menghubungkan. Gunakan akun Google yang sama. Jangan membuat kalender kedua jika ingin menggunakan kalender yang sama.

## Perilaku
- Tugas baru dicentang untuk sinkronisasi secara default; tugas lama baru diikutkan setelah diedit dan disimpan dengan pilihan sinkronisasi aktif.
- Tanggal mulai menjadi event terpisah dari deadline. Deadline dengan jam menjadi penanda 5 menit (transparan/tidak memblokir waktu). Tanggal tanpa jam adalah event sepanjang hari; pengingat kustom hanya untuk event dengan jam.
- Jam selesai opsional. Jika kosong, estimasi durasi digunakan (minimal 1 menit, maksimal 7 hari; default 1 jam jika 0 atau kosong). Jam selesai eksplisit hanya untuk tanggal yang sama. Zona waktu Asia/Jakarta.
- Link meeting yang sudah tersedia ditambahkan ke lokasi dan deskripsi event. Aplikasi tidak membuat ruang Zoom atau konferensi Google Meet baru.
- Tugas yang diselesaikan tetap ada sebagai riwayat. Menghapus tugas, menghapus tanggal atau menonaktifkan sinkronisasi menghapus event terkait yang dibuat Workdesk.
- Event menggunakan warna Google Calendar terdekat, bukan warna pastel yang persis sama.
- Agenda Harian/Mingguan/Bulanan di Workdesk membaca tugas lokal, bukan acara lain dari Google Calendar.
- Akses OAuth disimpan hanya di memori. Ketika tab ditutup, sesi kedaluwarsa, atau koneksi gagal, tugas tetap disimpan lokal; antrean perubahan dikirim setelah otorisasi ulang atau tombol Sinkronkan sekarang. Tidak ada server, refresh token, atau sinkronisasi latar belakang ketika browser ditutup. Putus sesi tidak mencabut izin Google; izin dapat dicabut melalui pengaturan akun Google.
- Client ID, ID kalender dan antrean/ID event disimpan dalam localStorage terpisah dari data tugas. Cadangan JSON lama tidak menyertakan konfigurasi/antrean kalender. Jangan hapus penyimpanan browser sebelum menyelesaikan antrean. Impor cadangan tidak otomatis mengubah event Google; periksa agenda lama setelah pemulihan. Hindari mengedit salinan data tugas yang sama dari beberapa perangkat/tab sekaligus; Workdesk belum memiliki database lintas perangkat. Memindahkan salinan tugas ke perangkat lain dan menyinkronkannya ulang dapat menghasilkan event duplikat karena pemetaan event masih lokal.
- Gunakan satu tab Workdesk ketika mengedit atau menyinkronkan. Tidak ada sinkronisasi Google → Workdesk.

## Uji penerimaan setelah deploy
1. Cadangkan data Workdesk lama. Hubungkan Google dan pastikan kalender Ferdian Workdesk muncul.
2. Tambahkan tugas uji dengan tanggal, jam mulai/selesai, deadline, link Meet/Zoom, pengingat 30 menit, dan workspace.
3. Pastikan kedua event muncul di kalender khusus dengan waktu, warna, link, dan pengingat yang benar.
4. Ubah judul dan jam, simpan. Pastikan event diperbarui, bukan bertambah. Tandai tugas selesai dan pastikan event tetap ada.
5. Putus sesi, ubah deadline, pastikan status tertunda. Hubungkan ulang dan pastikan perubahan masuk.
6. Hapus tugas uji dan pastikan event yang terkait dihapus. Coba tanggal tanpa jam dan nonaktifkan sinkronisasi untuk tugas uji lainnya.
7. Periksa Dashboard, Workspace, Pendapatan, Analytics, Pengaturan, dan backup tetap berjalan.
8. Uji di smartphone dan laptop. Verifikasi event muncul di aplikasi Google Calendar dengan akun yang sama, meskipun data tugas Workdesk sendiri tetap lokal.

## Referensi resmi
- https://developers.google.com/workspace/calendar/api/auth
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
