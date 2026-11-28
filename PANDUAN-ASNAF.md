# Status Asnaf dan panduan had pendapatan

## Status Asnaf ialah penilaian jawatankuasa

**Status Asnaf** isi rumah ditentukan secara manual oleh Pentadbir/Petugas di borang ahli, bahagian **Penilaian kebajikan**: **Disahkan**, **Siasat**, **Bukan asnaf** atau **Belum dinilai**, beserta golongan asnaf (8 golongan) dan keadaan isi rumah. Ahli tidak boleh mengubahnya melalui portal. Lihat Manual pengguna, bahagian *Penilaian kebajikan isi rumah*.

Status inilah yang digunakan oleh penapis senarai ahli, Laporan Semakan Asnaf, Ringkasan zon dan syarat pemilihan agihan. Rekod sedia ada bermula sebagai **Belum dinilai** sehingga jawatankuasa mengisinya.

Kiraan had pendapatan per kapita di bawah **tidak lagi menentukan status Asnaf**. Ia dipaparkan sebagai **panduan** (Bawah had / Atas had / Belum lengkap) untuk membantu jawatankuasa semasa menilai.

## Had pendapatan per kapita (panduan)

Pentadbir membuka **Pentadbiran → Tetapan sistem → Had pendapatan per kapita Asnaf**. Nilai awal ialah **RM350.00 seorang sebulan**. Masukkan had baharu dan kata laluan pentadbir semasa, kemudian pilih **Simpan had Asnaf**. Had boleh diubah tanpa mengubah kod atau memulakan semula pelayan. Nilai yang diterima ialah RM0.00 hingga RM99,999,999.99 dengan maksimum dua perpuluhan.

## Formula

**Purata per kapita = jumlah pendapatan bulanan penghuni yang dikira ÷ bilangan penghuni tersebut.**

- Ahli utama dikira sebagai seorang penghuni.
- Ahli keluarga dikira jika **Tinggal bersama ahli utama = Ya**.
- Keluarga yang tinggal berasingan tidak menyumbang pendapatan atau bilangan penghuni.
- Individu yang telah disahkan meninggal dunia melalui kelulusan rekod kematian dikecualikan. Jika ahli utama meninggal dunia, pengiraan menggunakan keluarga hidup yang tinggal bersama sehingga pertukaran ketua diuruskan.
- Gunakan medan **Pendapatan bulanan (RM)** setiap individu. Isi jumlah bulanan yang hendak diambil kira dalam medan tersebut. Amaun bantuan OKU yang disimpan berasingan tidak ditambah secara automatik, untuk mengelakkan kiraan berganda.

Panduan **Bawah had** dipaparkan apabila purata **kurang daripada** had. Purata yang tepat sama dengan had tidak memenuhi formula ini. Perbandingan menggunakan jumlah pendapatan dalam sen dan bilangan penghuni sebelum pembundaran paparan.

| Jumlah pendapatan | Penghuni | Purata | Had | Panduan |
| --- | --- | --- | --- | --- |
| RM900.00 | 3 | RM300.00 | RM350.00 | Bawah had |
| RM1,050.00 | 3 | RM350.00 | RM350.00 | Atas had |
| RM1,050.00 | 3 | RM350.00 | RM400.00 | Bawah had |

## Data belum lengkap

Pendapatan kosong atau tidak sah **tidak dianggap RM0**. Isi `0` jika individu memang tiada pendapatan, termasuk anak atau tanggungan yang tidak berpendapatan. Status tinggal bersama yang belum dinyatakan juga memerlukan semakan. Rekod keluarga tidak sah/berulang atau isi rumah tanpa penghuni hidup yang boleh dikira dipaparkan sebagai panduan **Belum lengkap**.

Senarai **Ahli & isi rumah** memaparkan panduan **Belum lengkap** bersama bilangan medan yang belum lengkap. Buka rekod ahli untuk melengkapkan maklumat. Perubahan profil Ahli yang masih menunggu kelulusan belum digunakan; pengiraan menggunakan maklumat rasmi yang telah disimpan/diluluskan.

## Kesan perubahan had

Selepas pentadbir menyimpan had, panduan dalam senarai yang dimuatkan pada pelayarnya dikemas kini. Status Asnaf (penilaian) tidak berubah. Pengguna lain membuka semula menu Ahli & isi rumah atau memuat semula aplikasi untuk mendapatkan pengiraan terkini. Pentadbir dan Petugas yang mempunyai akses Ahli boleh melihat label; **hanya Pentadbir** boleh membaca/mengubah tetapan had. Portal peribadi Ahli belum memaparkan label ini. Pentadbir boleh mendapatkan laporan dan eksport melalui menu Laporan seperti diterangkan di bawah.

Had ini terpakai kepada seluruh sistem. Ia ialah penanda formula komuniti; ia tidak meluluskan permohonan bantuan, bayaran khairat atau memindahkan wang. Menukar had tidak mengubah maklumat pendapatan, sejarah profil, rekod bantuan atau keputusan lama. Rekod tidak aktif masih boleh diperiksa dengan formula semasa apabila dipaparkan dalam senarai.

## Audit, pemasangan dan sandaran

Perubahan had direkodkan dalam sejarah tindakan bersama had sebelum/selepas. Kata laluan tidak dimasukkan ke dalam audit. Jika pentadbir lain sudah mengubah tetapan, sistem menolak simpanan menggunakan versi lama; pilih **Muat semula** dan semak nilai terkini dahulu.

Ambil **sandaran penuh SQLite** sebelum naik taraf. Kekalkan folder/volume data dan mulakan semula aplikasi. Jadual tetapan dicipta automatik dengan RM350.00 hanya jika belum wujud. Tetapan yang telah disimpan dikekalkan selepas mula semula dan disertakan dalam sandaran/pemulihan penuh. Eksport JSON ahli tidak membawa tetapan ini. 2FA boleh kekal tidak aktif.

## Penapis senarai ahli

Dalam **Ahli & isi rumah**, gunakan **Status Asnaf** untuk memilih Semua, Asnaf disahkan, Asnaf dalam siasatan, Bukan asnaf atau Belum dinilai. Penapis ini mengikut penilaian jawatankuasa dan digabungkan dengan status aktif/tidak aktif serta carian nama, telefon atau alamat. Setiap baris memaparkan status penilaian dan, di bawahnya, panduan had per kapita. Petugas yang mempunyai akses Ahli boleh menggunakan penapis ini.

## Laporan, cetakan dan CSV

Pentadbir membuka **Pentadbiran → Laporan → Jenis laporan: Semakan Asnaf**. Pilih status Asnaf, status ahli/isi rumah, negeri, daerah, kod zon atau carian, kemudian jana laporan. Had semasa dipaparkan bersama masa laporan dijana; ringkasan memaparkan bilangan setiap status selepas penapis digunakan.

Setiap baris laporan menunjukkan ahli utama, telefon/alamat/zon, **Status Asnaf (penilaian)**, golongan asnaf, keadaan isi rumah, **Panduan had per kapita**, bilangan penghuni yang dikira, jumlah pendapatan bulanan, purata per kapita, had serta maklumat yang memerlukan semakan. Rekod tidak lengkap mempunyai nilai pendapatan/purata kosong; ia tidak dieksport sebagai sifar. Formula dan pengecualian individu meninggal dunia sama seperti senarai ahli.

Gunakan **Cetak / PDF** untuk mencetak paparan atau memilih Simpan sebagai PDF dalam pelayar. Paparan/cetakan terhad kepada 500 rekod pertama; **Muat turun CSV** membawa semua rekod sepadan. CSV menyertakan had dan masa pengiraan UTC pada setiap baris. Cetakan memaparkan masa Malaysia. Laporan/CSV terhad kepada Pentadbir dan tindakan melihat/mengeksport diaudit.

Laporan ialah pengiraan pada masa dijana, bukan keputusan bantuan atau sejarah kelayakan yang dibekukan. CSV mengira semula menggunakan rekod rasmi semasa eksport. Jika had telah berubah sejak pratonton, eksport ditolak dengan arahan **Jana laporan semula** supaya had baharu tidak digunakan tanpa pengetahuan pengguna. Perubahan profil sejak pratonton juga boleh mengubah hasil eksport. Fail laporan mengandungi maklumat kewangan; simpan mengikut kawalan akses komuniti.
