# Kipay

Kipay adalah aplikasi web frontend untuk simulasi pembayaran tagihan, biaya kuliah, pulsa, dan paket data. Aplikasi menggunakan HTML5, CSS3, dan Vanilla JavaScript tanpa backend; transaksi dan saldo tidak melibatkan uang sungguhan.

Pengguna demo yang ditampilkan: **Riski**.

## Menjalankan aplikasi

1. Unduh/ekstrak folder proyek.
2. Buka `index.html` di browser modern. Tidak diperlukan instalasi atau server.
3. Aplikasi dapat digunakan offline, tetapi Google Fonts dan QR code yang dapat dipindai memerlukan koneksi internet. QR code hanya berisi teks demo Kipay dan bukan kode pembayaran yang valid.

## Fitur

- Dashboard dengan saldo simulasi, layanan cepat, dan transaksi terbaru.
- PLN, PDAM, internet, dan tiket seminar/event; validasi pelanggan, detail nominal, denda, periode, dan jatuh tempo.
- Tiga pilihan metode simulasi: Virtual Account (BCA, BNI, Mandiri), QRIS, dan teller/kasir.
- Cicilan kuliah untuk tiga NIM demo, masing-masing dengan delapan tagihan; pilih beberapa cicilan dan lihat total otomatis.
- Pencarian tagihan kuliah berdasarkan nomor tagihan atau deskripsi.
- Pulsa dan paket data untuk Telkomsel, XL Axiata, Indosat Ooredoo, Tri, Smartfren, dan AXIS; termasuk lima pilihan nominal pulsa, preview, dan deteksi provider dari prefix.
- Top up saldo demo dengan pilihan nominal; saldo baru dan transaksinya tersimpan di `localStorage`.
- Struk transaksi yang dapat dicetak.
- Riwayat yang disimpan di `localStorage`, dapat difilter, dihapus, serta dilengkapi statistik dan grafik pengeluaran enam bulan.
- Tema terang/gelap yang tersimpan di browser.
- FAQ dalam modal, umpan balik tombol notifikasi, navigasi responsif desktop/mobile, validasi input, status loading, toast, dan modal aksesibel.

## Penerapan capaian pembelajaran

1. **Layout responsif:** CSS Grid dan Flexbox menyusun halaman, dengan media query untuk desktop, tablet, dan mobile.
2. **DOM dan event JavaScript:** `app.js` merender konten dinamis dan menangani navigasi, form, pilihan produk, serta modal menggunakan Vanilla JavaScript.
3. **Form dan validasi:** nomor pelanggan, NIM, dan nomor HP divalidasi; pesan kesalahan, status loading, dan toast memberi umpan balik.
4. **State client-side:** data transaksi, saldo, dan status pembayaran dikelola dalam object JavaScript dan disimpan pada `localStorage`.
5. **Alur pengguna:** pengguna mengisi data, melihat hasil/preview, memilih metode, mengonfirmasi pembayaran, lalu memperoleh struk simulasi.
6. **Aksesibilitas:** HTML semantik, label form, atribut ARIA, notifikasi live, tombol yang dapat diakses keyboard, fokus modal, dan tampilan responsif.
7. **Dokumentasi:** README menjelaskan cara menjalankan, fitur, data demo, struktur file, serta batasan simulasi; komentar kode menjelaskan migrasi state lama.

## Data demo

### Tagihan

- PLN: `123456789012`, `123456789013`, `123456789014`, `123456789015`, `123456789016`
- PDAM: `8001234567`, `8002345678`, `8003456789`
- Internet: `8800123456`, `8800234567`, `8800345678`
- Seminar: `SEMINAR2026A`, `EVENTWEB2026B`, `TIKETKULIAH03`

### Biaya kuliah

- `202310000001`
- `202310000002`
- `202310000003`

## Screenshot

![Kipay pada tampilan desktop](screenshots/kipay-desktop.png)

![Kipay pada tampilan mobile](screenshots/kipay-mobile.png)

## Cakupan terhadap rubrik

| Aspek | Implementasi |
| --- | --- |
| Fungsionalitas | Lima view, empat kategori tagihan, tiga metode pembayaran, cicilan multi-item dan pencarian tagihan, pulsa/paket, top up saldo demo, struk, dan histori lokal. |
| UI/UX | Layout responsif, validasi, loading, toast, konfirmasi, tema terang/gelap, dan navigasi mobile. |
| JavaScript | Vanilla JS, data demo terpisah, render dinamis, status pembayaran, dan `localStorage`. |
| Nilai tambah | Grafik pengeluaran, dark mode, QR code demo, cetak struk, deteksi prefix provider, FAQ, dan top up saldo simulasi. |
| Dokumentasi/presentasi | README dan screenshot disediakan. Video tutorial YouTube masih perlu direkam dan tautannya ditambahkan. |

## Struktur berkas

- `index.html` — struktur halaman dan komponen UI.
- `styles.css` — tema, layout responsif, mode gelap, dan aturan cetak.
- `data.js` — data pelanggan, tagihan, mahasiswa, provider, dan produk demo.
- `app.js` — navigasi, validasi, alur pembayaran, grafik, dan penyimpanan lokal.
- `screenshots/` — screenshot desktop dan mobile.

## Batasan simulasi

VA, kode teller, QRIS, saldo, dan status pembayaran hanya untuk demonstrasi. Tidak ada integrasi bank atau provider telekomunikasi dan tidak ada dana yang dipindahkan. Data disimpan hanya pada browser perangkat ini.
