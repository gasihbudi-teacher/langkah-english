# Handoff AI • Arsitektur halaman materi Langkah English dan standar Rangkuman

Gunakan panduan ini jika tugasmu adalah membuat **Rangkuman**, mengubah **Penjelasan Bertahap**, atau mengintegrasikan satu materi lengkap. Hasil penulisan materi adalah JSON UTF-8. Satu materi memakai satu ID, satu berkas konten, satu entri katalog, dan satu catatan selesai.

## Pilih bagian yang memang diminta

| Permintaan | Lokasi yang diedit |
| --- | --- |
| “Ganti Rangkuman” | Hanya objek `rangkuman` di akar `data/lessons/<id>.json`. Pertahankan seluruh bidang lain. |
| “Ganti contoh pada salah satu langkah” | Langkah yang dimaksud di akar `blocks` → blok `scaffold` → `steps`. |
| “Ganti ringkasan di akhir penjelasan bertahap” | Blok `{"type":"summary",...}` dalam akar `blocks`. Tanyakan maksudnya jika pengguna menyebut “ringkasan” dan lokasinya ambigu. |
| “Tambah latihan singkat dalam materi” | Array akar `practice`, yang ditampilkan pada panel Latihan tersendiri. |
| “Hubungkan tes topik” | ID kuis yang terdaftar di array akar `assessments`. Berkas tes lengkap berada di `data/quizzes/`. |
| “Ganti judul di menu” | `title` entri materi di `data/catalog.json`. Nama berkas dan ID stabil. |

Jika penulis memberi naskah final dan meminta kata demi kata, pertahankan kalimat, contoh, urutan, tanda baca, dan paragraf. Materi `grade12-discussion-text` menjadi contoh penting. Rangkuman membahas ponsel di sekolah; Penjelasan Bertahap dan Latihan aslinya membahas perjalanan ke sekolah. Kedua bacaan memiliki sumber masing-masing.

## Apa yang dilihat siswa

| Keadaan | Tombol yang ditekan | Hasil |
| --- | --- | --- |
| Baru datang atau memuat ulang | Belum ada | Judul, navigasi, petunjuk memilih, dan tiga tombol (Rangkuman, Penjelasan Bertahap, Latihan) terlihat. Ketiga panel tersembunyi. |
| Belum memilih | Salah satu | Hanya panel pilihan terbuka. Bagian tindakan bersama muncul; Latihan hanya terlihat saat tombol Latihan dipilih. |
| Sudah memilih | Tombol lain | Tampilan langsung berpindah. Hanya satu yang terlihat. |
| Sudah memilih | Tombol yang sedang aktif | Pilihan kembali kosong dan bagian bersama tersembunyi. |

`lesson.html?id=<id>` adalah halaman bersama. `js/lesson.js` memegang nilai sementara `activeView` berupa `null`, `summary`, `full`, atau `practice`. Ketiga kontrol adalah tombol asli dengan `aria-controls` dan `aria-pressed`; panel masing-masing memakai `hidden`. Hanya satu panel yang terbuka pada satu waktu, dan menekan tombol yang sedang aktif menutup semua panel. Latihan memiliki panel mandiri, bukan bagian dari Rangkuman atau Penjelasan Bertahap. Pergantian panel pada halaman yang sama mempertahankan pilihan jawaban Latihan. Mengganti bahasa menggambar ulang UI sambil mempertahankan panel terpilih dan pilihan jawaban latihan. Kunjungan baru selalu dimulai dengan tiga tombol nonaktif, termasuk ketika URL mempunyai fragmen. Tautan isi materi yang mengarah ke panel tersembunyi akan membuka panel yang sesuai.

## Format berkas materi

Enam bidang akar wajib adalah `id`, `rangkuman`, `objectives`, `blocks`, `practice`, dan `assessments`. Berikut contoh berkas kecil yang lengkap secara struktur. Untuk materi terbit, sesuaikan banyaknya langkah dan latihan dengan tujuan.

```json
{
  "id": "reading-time-signals",
  "rangkuman": {
    "idea": "Kata penunjuk waktu membantu kita mengurutkan kejadian.",
    "example": "After lunch, we visited the library.",
    "exampleExplanation": "[[After lunch]] menunjukkan bahwa kunjungan terjadi sesudah makan siang."
  },
  "objectives": ["Menentukan urutan dua kegiatan dari kata penunjuk waktu."],
  "blocks": [
    {"type": "definition", "title": "Mana yang lebih dulu?", "text": "Cari kegiatan yang disebut sesudah [[after]]. Kegiatan itu terjadi lebih dulu."},
    {"type": "scaffold", "steps": [
      {"title": "Temukan petunjuk waktu", "explanation": "Mulailah dari kata [[after]], lalu baca kegiatan yang mengikutinya.", "english": "After breakfast, I read a book.", "indonesian": "Sesudah sarapan, aku membaca buku.", "why": "Sarapan terjadi lebih dulu. Membaca terjadi sesudahnya."}
    ]}
  ],
  "practice": [
    {"id": "p1", "prompt": "After dinner, we called Maya. What happened first?", "choices": ["We had dinner.", "We called Maya."], "answer": 0, "explanation": "[[After dinner]] menempatkan makan malam sebelum panggilan.", "translationId": {"prompt": "Sesudah makan malam, kami menelepon Maya. Mana yang terjadi lebih dulu?", "choices": ["Kami makan malam.", "Kami menelepon Maya."]}}
  ],
  "assessments": []
}
```

Untuk menerbitkan contoh seperti ini, buat entri `type: "lesson"` di katalog dengan ID yang sama dan `file: "data/lessons/reading-time-signals.json"`. Salin bidang metadata dari entri nyata yang penempatannya sesuai. Lihat `data/schemas/catalog.schema.json` untuk nama dan tipe yang diizinkan.

## Standar penulisan Rangkuman

- Gunakan naskah yang diberikan pengguna sebagai sumber. Pertahankan isi, urutan, judul, penomoran, contoh, paragraf, dan penjelasan dari naskah. Jika naskah belum diberikan, minta naskah kepada pengguna. Penjelasan Bertahap memiliki naskah dan tujuan tersendiri.
- Jika batas bagian, judul, atau penomoran belum jelas, tanyakan kepada pengguna sebelum menyusun JSON. Jika ada beberapa judul tanpa nomor, pastikan apakah pengguna ingin memberi nomor atau membiarkannya tanpa nomor. Setelah dikonfirmasi, hanya gunakan nomor yang disetujui.
- Setiap bagian utama mempunyai satu kotak putih. Kotak tersusun satu kolom pada desktop maupun ponsel. Semua kotak langsung terlihat saat Rangkuman dipilih. Bantuan tambahan boleh berbentuk buka-tutup bila diminta atau tersedia sebagai bantuan opsional dalam naskah.
- Simpan nomor judul utama di dalam teks sumber, misalnya `2. Struktur Discussion Text (Sederhana)`. Perender memindahkan angka itu ke lencana pastel berteks gelap dan menampilkan judul di sebelahnya. Angkanya muncul sekali dan mengikuti sumber, termasuk jika dimulai dari `3.`. Judul tunggal tanpa nomor tampil dalam satu kotak tanpa lencana.
- Subbagian memakai `subheading`. Pertahankan angka subbagian sebagai teks biasa jika ada. Simpan pemisah `---` sebagai blok `text` tersendiri. Pemisah tersebut disembunyikan pada tampilan Rangkuman.
- Gunakan `grade12-discussion-text` sebagai contoh empat kotak. Materi lain akan diperbarui satu per satu ketika pengguna memberi naskahnya.

## Dua format Rangkuman

**Ringkas.** Jika naskah mengikuti bentuk ini, gunakan `idea` (gagasan inti dalam bahasa Indonesia), `example` (contoh Inggris), dan `exampleExplanation` (apa yang perlu diperhatikan dalam contoh, dalam bahasa Indonesia). Ketiganya wajib dan berisi teks. Untuk pasangan kalimat, pisahkan dengan `\n`. Penjelasan contoh selalu terlihat. Satu bantuan tambahan bersifat opsional, misalnya `"extra": {"label":"Arti kata kunci","text":"[[After]] berarti sesudah."}`. Label boleh sesuai kebutuhan materi. Hilangkan seluruh `extra` jika tidak diperlukan. Latihan sudah tersedia setelah tampilan dipilih.

**Naskah berbagian.** Gunakan objek dengan satu array `blocks` berisi satu atau lebih blok. Empat jenis yang didukung adalah `heading`, `subheading`, `text`, dan `example`. Urutan array adalah urutan baca. Setiap `heading` memulai kotak baru. Isi sebelum judul pertama, jika ada dalam naskah yang sudah dikonfirmasi, tampil di kotak pembuka tersendiri. Contoh fragmen yang menggantikan nilai properti `rangkuman`:

```json
{
  "blocks": [
    {"type": "heading", "text": "1. Apa itu isu?"},
    {"type": "text", "text": "Isu adalah pertanyaan yang bisa dilihat dari beberapa sisi."},
    {"type": "subheading", "text": "Contoh di sekolah"},
    {"type": "example", "text": "Should students bring mobile phones to school?", "note": "Pertanyaan ini membuka ruang untuk alasan yang mendukung maupun menentang."}
  ]
}
```

Gunakan satu format per Rangkuman. Jika naskah satu bagian tidak memiliki susunan gagasan, contoh, dan penjelasan, pakai format `blocks` dalam satu kotak sesuai naskah. Bentuk berbagian memakai perender teks aman yang sama dengan materi penuh. Bentuk ini tidak memuat kontrol latihan, scaffold, atau salinan navigasi.

Kedua format dapat menambahkan `rangkuman.faq`, sebuah daftar objek dengan `question` dan `answer`. Pertanyaan tampil di akhir Rangkuman. Jawaban terbuka saat pertanyaan dipilih. Utamakan dua pertanyaan yang membantu siswa memahami materi, dengan jawaban singkat dalam bahasa Indonesia.

## Urutan Penjelasan Bertahap dan bidang blok

`js/lesson.js` menampilkan alat baca, lalu mengelompokkan blok `definition` sebagai pembuka. Sesudahnya muncul tujuan yang bisa dibuka, prasyarat jika ada, dan blok isi dalam urutan penulis. Satu glosarium pembuka opsional memakai blok `vocabulary` dengan `"position":"opening"` dan tampil sebelum definisi. Blok `vocabulary` penutup diletakkan terakhir dalam JSON dan tampil sesudah isi. Latihan ditampilkan dalam panel ketiga yang berdiri sendiri. Tindakan selesai, kuis lanjutan, navigasi materi, dan materi terkait tetap berada di bagian bersama setelah panel yang dipilih. `js/core.js` memetakan data blok ke HTML.

| Jenis blok akar | Isi dan tampilan |
| --- | --- |
| `definition`, `synthesis` | `title`, `text`. Definisi memperkenalkan konsep. Sintesis mengaitkan gagasan yang sudah dipelajari. |
| `heading`, `subheading`, `rule` | `text`. Judul, subjudul, atau sorotan aturan. |
| `text` | `text`, opsional `idText` untuk paragraf tambahan. |
| `example` | `text` berbahasa Inggris, opsional `note` Indonesia. Cocok untuk satu contoh atau bacaan. |
| `example_group` | `title`, boolean `collapsed`, serta `items` berisi minimal dua objek dengan `english`, `indonesian`, dan `note`. Nilai `true` membuat grup terbuka atas pilihan siswa. |
| `scaffold` | Minimal satu langkah di `steps`. Bidang opsional dan posisi model dijelaskan di bawah. |
| `breakdown` | `sentence` dan minimal dua `parts`, masing-masing dengan `english` dan `meaning`. Pilih potongan terkecil yang membantu siswa memahami contoh. |
| `table` | `headers` dan `rows`. Tiap baris mempunyai jumlah sel yang sama dengan jumlah judul kolom. |
| `mistake` | `incorrect`, `correct`, `explanation`. Pilih kekeliruan yang masuk akal dan jelaskan perbedaannya. |
| `checkpoint` | `id`, `prompt`, `translation`, tiga `choices`, tiga `translationChoices` berurutan, indeks `answer` 0–2, `hint`, dan `explanation`. Umpan balik langsung, tanpa nilai ujian. |
| `reflection` | `prompt` Inggris, `translation` Indonesia, dan `answer` Indonesia. Jika diminta membandingkan A/B, tampilkan kedua contoh saat pertanyaan dibaca. |
| `self_check` | `title`, `prompt`, `model` Inggris, `modelTranslation`, dan `criteria`. Jawaban ketikan untuk memeriksa diri. Model harus memenuhi instruksi yang diberikan. |
| `vocabulary` | `title` dan `items` yang masing-masing berisi `english` dan `indonesian`. Gunakan `"position":"opening"` hanya untuk glosarium pembuka opsional. Pilih arti yang sesuai konteks. |
| `summary` | `title` dan minimal dua string pada `items`. Ini adalah pengingat di dalam materi lengkap. |

Schema di `data/schemas/lesson.schema.json` adalah kontrak penulisan. Perender juga mengenal representasi internal seperti `reference`; gunakan jenis yang diizinkan schema untuk JSON baru.

### Menulis scaffold

Setiap langkah wajib memiliki `title` dan `explanation`. Tulis judul tanpa nomor karena perender menyediakan lencana nomor. Bidang opsional adalah `english`, `indonesian`, `why`, `phase`, dan pasangan `check` serta `checkAnswer`. Tempatkan arti dan alasan bersama contoh Inggris yang dirujuk. Setiap langkah punya tujuan tersendiri. Contoh boleh dipakai kembali untuk pertanyaan yang berbeda.

- `phase` mengelompokkan langkah berurutan ke panel fase yang awalnya tertutup. Jika menggunakan fase, beri nama fase yang jelas pada setiap langkah.
- `check` adalah pertanyaan spesifik (minimal 20 karakter). Jika dipakai, sertakan `checkAnswer` (minimal 10 karakter) yang menjawab pertanyaan dengan jelas. Jawaban tampil sesudah dibuka.
- Blok dapat mempunyai `title` dan `intro`. Model opsional memuat `modelEnglish`, `modelTitle`, `modelIndonesian`, dan `modelNote` sesuai kebutuhan. `modelPosition` menerima `before` atau `after`, dengan posisi awal sebelum langkah. `modelImage` menunjuk berkas gambar dan `modelImageAlt` mendeskripsikannya.
- Jika siswa sedang mengikuti satu bacaan, pertahankan tokoh, fakta, waktu, dan urutan yang relevan dari pengantar sampai model. Pastikan versi Indonesia menyampaikan makna dan paragraf yang sama. Untuk pelajaran grammar, gunakan pasangan kalimat pendek saat itu membantu melihat perubahan bentuk.
- Pakai bahasa Indonesia yang ramah untuk penjelasan, makna, petunjuk, tujuan, catatan, dan umpan balik. Dalam bidang pengajaran yang mendukungnya, tandai istilah Inggris dengan `[[...]]`. Dalam bidang Inggris murni, tulis kalimat secara langsung. HTML dan Markdown tebal bukan format markup pelajaran.

## Latihan, penyelesaian, dan tautan

`practice` adalah latihan satu jawaban. Setiap item mempunyai `id` unik dalam materi, `prompt`, `choices` berbeda, `answer` berupa indeks mulai dari 0, dan `explanation`. Validator umum menerima 2–8 pilihan. Ikuti jumlah yang ditentukan untuk materi tersebut. Jika `translationId.choices` disediakan, jumlah dan urutannya harus sama. Terjemahan pilihan boleh dihilangkan bila perbedaan bentuk grammar hilang dalam bahasa Indonesia. Jangan membocorkan kunci lewat terjemahan atau petunjuk. Bacaan materi disajikan dalam blok; `passageId` dengan rujukan bacaan digunakan pada kuis tersendiri.

Hanya ada satu DOM `#practice`, satu peta jawaban selama halaman terbuka, dan satu tombol selesai. Panel Latihan dibuka secara terpisah dari Rangkuman dan Penjelasan Bertahap. Jika soal mengacu pada bacaan lengkap, siswa perlu membaca teks sumber di Penjelasan Bertahap. Saat menyusun materi baru, buat konteks soal jelas juga bagi siswa yang masuk melalui Rangkuman atau langsung ke Latihan. Menekan tombol selesai mencatat ID materi di `langkah.progress.v1`. Pilihan tampilan sendiri tidak dicatat. `assessments` menghubungkan ke kuis yang terdaftar. Kuis mengelola mode, penilaian, waktu, dan drafnya sendiri.

## Pemeriksaan sebelum penyerahan

1. Tunjukkan berkas yang diubah dan bidang yang disentuh. Untuk revisi Rangkuman, bandingkan objek lama dan baru setelah mengeluarkan kunci `rangkuman`; sisanya harus identik.
2. Jalankan `python3 -B tools/validate.py` dan `python3 -B -m unittest discover -s tests -p 'test_*.py'`. Periksa juga apakah contoh menjelaskan konsep, terjemahan setia, kunci tepat, dan seluruh tautan punya tujuan.
3. Jalankan `python3 tests/lesson-views-browser.py` dengan Playwright dan Chromium. Tes ini menyediakan server HTTP sementara. Untuk melihatnya sendiri, jalankan `python3 -m http.server 8000` dari akar repo, lalu buka `http://localhost:8000/lesson.html?id=<id>`.
4. Coba mulai tanpa pilihan, buka masing-masing panel, tekan pilihan yang sama dua kali, berpindah langsung ke pilihan lain, dan muat ulang. Uji lewat keyboard serta pada layar ponsel. Periksa ketiga panel secara terpisah, buka Latihan dari tombolnya dan dari daftar isi, pastikan jawaban tetap tersimpan saat berpindah panel atau bahasa, lalu periksa progres selesai dan tautan kuis.
5. Sertakan laporan validasi saat menyerahkan JSON atau ZIP. Contoh pembanding yang terbit adalah `negative-inversion-grade-12` untuk Rangkuman ringkas dan `grade12-discussion-text` untuk Rangkuman dengan bagian-bagian tersendiri.
