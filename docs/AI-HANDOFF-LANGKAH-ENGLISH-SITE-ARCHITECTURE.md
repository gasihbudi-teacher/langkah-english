# Handoff AI • Arsitektur situs Langkah English

Gunakan dokumen ini untuk mengintegrasikan materi, kuis, atau kosakata ke paket situs. Untuk menulis atau mengubah isi pelajaran, gunakan juga `AI-HANDOFF-LANGKAH-ENGLISH-MATERIAL-PAGES-ARCHITECTURE-AND-RANGKUMAN-STANDARDS.md`. Pedoman ini menjelaskan versi yang memiliki tiga panel pilihan pada setiap materi.

## Cara situs menemukan konten

Langkah English adalah situs statis. HTML memuat modul JavaScript dan CSS langsung. Browser mengambil JSON melalui HTTP dari folder yang sama dengan situs. GitHub menyimpan sumber dan Cloudflare Pages menyajikan berkas statis. Jalankan server dari folder yang berisi `index.html`. Situs ini bisa disajikan tanpa kompilasi npm.

1. Halaman daftar atau pencarian membaca `resources` dalam `data/catalog.json`.
2. Kartu memakai judul dan deskripsi katalog. Tujuannya dibentuk dari `type` dan `id`, misalnya `lesson.html?id=grade12-discussion-text`.
3. `resource(id,type)` di `js/core.js` mencari entri, mengambil berkas pada `file`, dan mencocokkan ID di dalam berkas dengan ID katalog.
4. Modul halaman merender JSON. Untuk materi, nama, urutan, tautan terkait, dan lokasi di jalur berasal dari katalog. Isi ketiga panel (Rangkuman, Penjelasan Bertahap, dan Latihan) serta daftar kuis lanjutannya berasal dari berkas pelajaran.
5. Identitas yang sama dipakai kembali untuk tautan dan progres. Ganti judul lewat katalog jika diperlukan dan pertahankan ID yang sudah diterbitkan.

## Peta halaman dan dependensi

| Halaman | Berkas utama | Sumber data dan perilaku |
| --- | --- | --- |
| Beranda | `index.html`, `js/home.js`, `css/home.css` | Roda enam jalur dan pencarian. Bagian progres memakai katalog, pelajaran selesai, riwayat kuis, dan draf lokal. Ekspor/impor melalui `js/backup.js` dan `js/backup-format.mjs`. |
| Grammar, Materi Sekolah, UTBK, SAS | `grammar.html`, `school.html`, `utbk.html`, `sas.html`, `js/pathway.js` | Atribut `data-pathway` memilih isi. Grammar dikelompokkan menurut tingkat kesulitan, sekolah menurut kelas 9–12, UTBK menurut jenis latihan, SAS menurut kelas dan semester. Daftar topik memakai panel yang awalnya tertutup. |
| TKA | `tka.html`, `js/tka.js` | Membaca katalog serta peta modul, sumber pendukung, dan simulasi terpilih. Untuk memasang pasangan materi dan kuis pada modul bernomor tertentu, cek peta `published` di sini. |
| Soal Berbasis Teks | `text-based.html`, `js/text-based.js` | Kuis dikelompokkan menurut keterampilan dan tingkat. Setiap pasangan keterampilan dan tingkat hanya mempunyai satu slot. |
| Pencarian | `search.html?q=...`, `js/search.js` | Mencari pada judul, deskripsi, jenis, tingkat, tag, topik tata bahasa, keterampilan membaca, dan penempatan. Frasa seperti “kelas 12” dikenali. Isi paragraf dalam JSON materi tidak menjadi indeks pencarian. |
| Materi | `lesson.html?id=...`, `js/lesson.js` | Tiga pilihan panel sejajar: Rangkuman, Penjelasan Bertahap, dan Latihan. Pemilihan bersifat sementara dan hanya satu panel terbuka pada satu waktu. Tindakan selesai dan tautan kuis digunakan bersama. |
| Kuis | `quiz.html?id=...`, `js/quiz.js` | Pengantar, kosakata opsional, pilihan mode yang tersedia, pertanyaan, bacaan, jarak teks, navigasi, tanda soal, draf, dan pengumpulan. Durasi serta mode menentukan perilaku waktu. |
| Hasil | `results.html?attempt=...`, `js/results.js` | Mencari percobaan yang tersimpan berdasarkan ID percobaan. Menggunakan salinan soal dan jawaban dari saat kuis diselesaikan. |

`js/core.js` menyediakan pemuatan data, tautan, pengurutan judul, format aman untuk istilah Inggris, blok pelajaran, dan akses progres. `js/i18n.js` memuat label ID/EN. `js/translations.js` menyajikan bantuan terjemahan soal. `js/shell.js` mengatur navigasi bersama. `js/motion.js` dan `css/motion.css` mengatur animasi. Gaya bersama ada di `css/style.css`, gaya jalur di `css/pathways.css`. Ikon, ilustrasi, serta font berada di `assets/`. Markup navigasi juga ada di HTML tiap halaman. Saat menyunting navigasi global, periksa semua halaman yang memakainya.

## Berkas yang diperlukan untuk pembaruan

| Tujuan | Berkas yang disiapkan |
| --- | --- |
| Perbarui Rangkuman materi yang sudah ada | `data/lessons/<id>.json`, ubah hanya properti `rangkuman`. |
| Tambah materi | `data/lessons/<id>.json` dan satu entri `type: "lesson"` di `data/catalog.json`. |
| Tambah tes suatu topik | `data/quizzes/<quiz-id>.json`, satu entri katalog kuis, dan ID kuis dalam `assessments` materi jika perlu tautan langsung dari halaman topik. |
| Tambah kosakata pra-kuis | `data/glossaries/<quiz-id>.json` dan `glossaryFile` pada entri katalog kuis. |
| Ganti judul daftar atau tingkatkan hasil pencarian | Entri katalog yang sesuai. Periksa juga daftar pilihan terkurasi jika judul itu ditulis manual. |
| Tambah jenis blok atau jenis soal | Schema, validator jika perlu, perender dan pengujian terkait. Untuk jenis soal baru, periksa juga penilaian, draf, hasil, ekspor dan impor. Perubahan ini lebih luas daripada penambahan konten. |

### Kontrak katalog

Simpan konten pada `data/lessons/<id>.json` atau `data/quizzes/<id>.json`. Gunakan slug unik berhuruf kecil ASCII dengan angka atau tanda hubung. Entri katalog memerlukan `id`, `title`, `description`, `type`, `placements`, `difficulty`, `grammarTopics`, `readingSkills`, `tags`, `relatedLessons`, `file`, `aiGenerated`, dan `unofficial`. Untuk kuis, sertakan juga `kind` dengan nilai `practice` atau `test`. `difficulty` menerima `Beginner`, `Intermediate`, atau `Advanced`. Array tautan dan label boleh kosong jika memang sesuai.

Penempatan pertama menjadi rute kembali dari materi. Salin pola entri sejenis untuk kolom opsional seperti `order`, `estimatedMinutes`, `prerequisites`, `curriculumAlignment`, atau `examFormat`. Prasyarat harus menunjuk ke materi lain yang terdaftar. Untuk materi khusus kelas, pakai judul seperti `Discussion Text (Grade 12)` dan isi kelas numerik pada penempatan. Topik lintas kelas boleh memakai judul tanpa label kelas.

| Contoh penempatan | Pemakaian |
| --- | --- |
| `{"pathway":"grammar"}` | Tingkat daftar ditentukan oleh `difficulty` sumber. |
| `{"pathway":"school","grade":12}` | Materi atau kuis untuk kelas 12. |
| `{"pathway":"utbk"}`, `{"pathway":"tka"}` | Latihan atau materi di jalur ujian. Periksa inventaris khusus TKA ketika menambah modul bernomor. |
| `{"pathway":"sas","grade":11,"semester":1}` | Kuis SAS. Kelas dan semester wajib. |
| `{"pathway":"text-based","skillGroup":"inference","level":2}` | Kuis berbasis teks. Tingkat 1–5. Grup sah adalah `central-meaning`, `writer-purpose`, `information`, `inference`, `words-references`, dan `organization`. |

### Kontrak kuis, bacaan, dan kosakata

Akar JSON kuis memiliki `id`, `questionCount`, `durationSeconds`, `passages`, dan `questions`. Jumlah soal harus sama dengan panjang array. Gunakan `passages: []` untuk latihan tanpa bacaan. Setiap bacaan mempunyai ID, judul, dan teks. Hubungkan soal dengan `passageId` yang tepat dan isi `evidence` dengan kutipan persis dari teks bacaan itu. Pertahankan paragraf dengan `\n\n`. Untuk konversi PDF yang mempunyai bagian bernomor, gunakan `sections` sesuai schema dan contoh ASAS di repo. Nomor bagian dan rentang soal harus berurutan serta mencakup setiap soal tepat sekali.

| Jenis soal di `js/question-types.mjs` | Kunci dan cara penilaian |
| --- | --- |
| `single` atau `questionType` dihilangkan | `choices` dan satu `answer` berupa indeks mulai dari 0. |
| `multiple` | `choices` dan `answers` berisi sekurangnya dua indeks unik. Semua pilihan harus cocok untuk memperoleh nilai soal tersebut. |
| `category` | `categories` dan `statements` dengan `text` serta `answerCategory` yang cocok persis dengan salah satu kategori. Semua baris harus benar. |

Setiap soal punya ID stabil, `prompt`, dan `explanation`. Cocokkan jumlah pilihan dengan format tes. Jika ada `translationId.choices`, berikan satu terjemahan Indonesia untuk setiap pilihan dalam urutan asli. Untuk kategori, terjemahan kategori dan pernyataan mengikuti urutan aslinya. Kunci dan penjelasan jawaban hanya berada di bidang yang memang ditujukan untuk itu. Untuk detail pembuatan ujian, lihat `docs/MOCK-TEST-HANDOFF.md` dan `data/schemas/quiz.schema.json`.

Glosarium adalah pendamping kuis. Isinya `quizId` dan `sections`. Setiap bagian mengacu pada `passageId` dan mempunyai `entries` dengan `expression` (ungkapan Inggris), `meaningId` (arti Indonesia sesuai konteks), `level`, dan `priority` (boolean). `js/quiz-glossary.js` menampilkannya pada pengantar, dikelompokkan menurut tingkat dari Pre-A1 sampai C2. Contoh dan batasan ada di `data/schemas/glossary.schema.json` dan `docs/GLOSSARY-AI-HANDOFF.md`.

## Progres dan kompatibilitas

- `langkah.progress.v1` menyimpan pelajaran selesai, percobaan kuis, dan aktivitas pada browser perangkat itu.
- `langkah.draft.<quiz-id>` menyimpan posisi, jawaban, tanda, waktu, mode, dan salinan kuis. Perubahan isi kuis dapat membuat draf lama tidak bisa dilanjutkan karena aplikasi membandingkan isi kuis dengan salinannya.
- `langkah.language.v2` dan `langkah.quizSpacing` menyimpan preferensi. `langkah.last` pada session storage membantu halaman hasil mencari percobaan terakhir.
- Jawaban latihan di dalam materi dan pilihan panel Rangkuman/Penjelasan Bertahap/Latihan hidup di halaman yang sedang terbuka. Jawaban tetap dipertahankan ketika siswa berpindah panel atau mengganti bahasa. Tombol selesai menggunakan satu ID materi untuk seluruh panel.

## Cara mengintegrasikan dan memeriksa

1. Gunakan salinan terbaru `main`. Bandingkan isi ZIP dengan versi itu. Ambil hanya penambahan atau perubahan yang diminta. Letakkan `index.html` di akar situs.
2. Baca `AGENTS.md`, schema jenis konten di `data/schemas/`, dan satu contoh terbit dalam jalur yang sama. Pertahankan semua ID lama serta tautan yang masih dipakai.
3. Dari akar repo, jalankan perintah berikut. Perintah terakhir menyalakan pratinjau lokal.

   ```sh
   python3 -m pip install -r tools/requirements.txt
   python3 -B tools/validate.py
   python3 -B -m unittest discover -s tests -p 'test_*.py'
   node tests/scoring.mjs
   python3 -m http.server 8000
   ```

4. Buka `http://localhost:8000/`. Cari sumber lewat pencarian dan jalur yang benar, lalu buka tautannya langsung. Untuk kuis, cek bacaan, kunci, terjemahan, penyimpanan draf, pengumpulan, dan halaman hasil. Untuk materi, jalankan `python3 tests/lesson-views-browser.py` dengan Playwright dan Chromium terpasang.
5. Periksa `git diff` dan daftar berkas yang akan dikirim. Laporkan hasil validator dan uji browser. Sesudah push, periksa commit di GitHub dan rute publik sesudah deploy Cloudflare selesai.
