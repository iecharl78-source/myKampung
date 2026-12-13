# Manual pengguna myKampung

Manual ini meliputi fungsi semasa untuk Pentadbir, Petugas dan Ahli. Untuk memasang dan membuka aplikasi pada komputer sendiri, mulakan dengan [Panduan rakan — pemasangan tempatan](PANDUAN-RAKAN-LOCAL.md). Panduan teknikal dan pemulihan data tersedia dalam [PANDUAN-TEMPATAN.md](PANDUAN-TEMPATAN.md).

## 1. Peranan dan akses

| Fungsi | Pentadbir | Petugas | Ahli |
| --- | --- | --- | --- |
| Papan pemuka | Ringkasan komuniti dan semakan | Ringkasan komuniti dan pertanyaan | Ringkasan isi rumah serta permohonan sendiri |
| Rekod ahli/keluarga | Urus semua rekod | Urus semua rekod | Lihat sendiri; cadangkan perubahan untuk kelulusan |
| Daftar ahli terus melalui direktori | Ya | Ya | Melalui borang pendaftaran penduduk |
| Lulus pendaftaran/perubahan profil/maklumat bantuan | Ya | Tidak | Tidak |
| Rekod bantuan diterima | Urus rekod komuniti | Urus rekod komuniti | Tambah/ubah isi rumah sendiri untuk kelulusan |
| Aktiviti dan hebahan | Cipta, sunting, siar/nyahsiar | Cipta, sunting, siar/nyahsiar | Lihat siaran diterbitkan |
| Pertanyaan | Lihat/balas semua, urus status | Lihat/balas semua, urus status | Hantar/lihat/balas pertanyaan sendiri |
| Notifikasi | Milik sendiri | Milik sendiri | Milik sendiri |
| Katalog zon dan jenis rumah | Urus | Pilih pada profil | Pilih pada profil sendiri |
| Akaun pengguna, laporan, audit dan sandaran | Ya | Tidak | Tidak |
| Padam rekod ahli utama/bantuan rasmi | Ya, dengan pengesahan | Tidak | Tidak |
| Tukar kata laluan sendiri | Ya | Ya | Ya |

Ahli keluarga ialah tanggungan dalam profil ahli utama. Mereka tidak mendapat akaun berasingan secara automatik. Penyuntingan terus melalui direktori oleh Pentadbir/Petugas menggunakan aliran pengurusan sedia ada; cadangan daripada portal Ahli memerlukan kelulusan Pentadbir.

## 2. Log masuk, kata laluan dan log keluar

Buka alamat aplikasi yang diberikan. Pada pemasangan tempatan lalai, alamatnya `http://127.0.0.1:3000` pada komputer pelayan sendiri.

1. Masukkan ID/nama pengguna dan kata laluan. Pentadbir pemasangan baharu menggunakan ID `admin` dengan kata laluan ciptaan sendiri.
2. **Tunjuk kata laluan** membantu menyemak taipan sebelum log masuk.
3. **Tukar kata laluan** memerlukan kata laluan semasa, kata laluan baharu dan pengesahan. Cadangan kata laluan serta penunjuk Weak/Medium/Strong/Strongest disediakan; panjang minimum ialah 12 aksara.
4. Selepas pertukaran berjaya, log masuk semula menggunakan kata laluan baharu.
5. **Log keluar** membuka pengesahan. **Batal** mengekalkan sesi; pengesahan keluar memaparkan **Sedang log keluar…** sehingga selesai.

Sesi tamat selepas 8 jam atau apabila pelayan dimulakan semula. Jika terlupa kata laluan, hubungi pentadbir untuk tetapan semula akaun lain. Tiada pemulihan automatik melalui e-mel. Menukar ADMIN_PASSWORD pada terminal tidak menukar kata laluan akaun sedia ada.

## 3. Papan pemuka

Papan pemuka ialah paparan pertama selepas log masuk. Tekan kad ringkasan untuk membuka bahagian berkaitan.

- **Pentadbir:** pendaftaran, perubahan profil dan maklumat bantuan yang menunggu semakan; jumlah ahli/keluarga serta pautan sandaran penuh.
- **Petugas:** ringkasan komuniti dan pertanyaan yang boleh diurus, tanpa kad kelulusan pentadbir.
- **Ahli:** permohonan sendiri yang menunggu semakan, jumlah keputusan, lima keputusan terkini, keluarga serta bantuan rasmi sendiri.
- **Semua peranan:** notifikasi sendiri yang belum dibaca, pertanyaan terbuka mengikut akses, lima aktiviti akan datang/berlangsung dan tiga hebahan diterbitkan terkini.

Tekan **Muat semula ringkasan** untuk jumlah terkini. Masa kemas kini dipaparkan dalam waktu Malaysia.

### Susunan papan pemuka

Bahagian dipaparkan mengikut susunan berikut (bahagian yang tiada akses tidak dipaparkan):

1. **Kad ringkasan**: keselamatan akaun, pusat tugasan, permohonan menunggu semakan, notifikasi dan pertanyaan.
2. **Analisis komuniti** (Pentadbir dan Petugas yang mempunyai akses modul Ahli; lihat di bawah).
3. **Aktiviti akan datang & sedang berlangsung** dan **Hebahan terkini**, bersebelahan. Bagi Ahli, **Keputusan permohonan terkini** turut dipaparkan dalam baris ini.
4. **Ringkasan komuniti**: bilangan ahli aktif, ahli keluarga dan ahli tidak aktif, dengan butang **Buka direktori ahli** dan **Ringkasan komuniti mengikut zon** (Pentadbir).
5. **Panduan pengguna**: manual penuh dalam talian, PDF dan panduan ahli.
6. **Sandaran & pemulihan sistem** (Pentadbir).

### Analisis komuniti

Bahagian ini ialah **contoh awal** ringkasan data dan mungkin diubah mengikut keperluan jawatankuasa. Ia tidak dipaparkan kepada Ahli.

| Paparan | Maksud |
| --- | --- |
| Jumlah penduduk | Ahli utama dan ahli keluarga dalam isi rumah aktif |
| Isi rumah aktif | Bilangan rekod ahli utama yang aktif |
| Isi rumah menerima bantuan | Isi rumah yang mempunyai sekurang-kurangnya satu rekod bantuan diterima, serta jumlah rekod |
| Individu menerima bantuan | Ahli utama atau ahli keluarga yang menerima bantuan atas nama sendiri, dan peratusnya daripada jumlah penduduk; bantuan untuk isi rumah tidak dikira di sini |
| Jumlah nilai bantuan | Jumlah nilai RM bantuan diterima (semua tahun), dan nilai serta bilangan isi rumah bagi tahun semasa; bantuan berbentuk barang tanpa nilai RM tidak dijumlahkan |
| Menerima bantuan agensi lain | Isi rumah yang menandakan sekurang-kurangnya satu agensi dalam **Bantuan agensi lain**, dengan jumlah amaun sebulan |
| Penduduk mengikut umur | Bilangan mengikut kumpulan umur 0–6, 7–12, 13–17, 18–35, 36–59 dan 60 tahun ke atas, dipecahkan kepada ahli utama dan keluarga |
| Penduduk mengikut negeri | Bilangan mengikut negeri; ahli keluarga yang **tinggal berasingan** dikira mengikut negeri kediaman sendiri |
| Isi rumah mengikut status Asnaf | Asnaf disahkan, Dalam siasatan, Bukan asnaf dan Belum dinilai |

Cara kiraan:

- Hanya **isi rumah aktif** dikira. Ahli yang telah dinyahaktifkan dan keluarganya tidak termasuk.
- Orang yang mempunyai **rekod kematian yang diluluskan** tidak dikira.
- Seseorang yang tercatat dalam dua isi rumah (contoh: anak berkahwin bertanda *Tinggal bersama = Tidak* di rumah ibu bapa, dan sebagai pasangan di rumah sendiri) **dikira sekali sahaja** berdasarkan No. pengenalan, di isi rumah tempat dia tinggal. Oleh itu, bilangan keluarga dalam Analisis komuniti mungkin kurang sedikit daripada bilangan dalam Ringkasan komuniti, yang mengira setiap catatan keluarga.
- Baris **Tiada tarikh lahir** atau **Belum dinyatakan** (negeri) menunjukkan rekod yang belum lengkap. Lengkapkan maklumat tersebut dalam rekod ahli untuk analisis yang lebih tepat.
- Halakan tetikus pada sesuatu baris bar untuk melihat bilangan penuh. Pada telefon, bar dipaparkan di bawah label.

## 4. Daftar sendiri sebagai penduduk

1. Pada skrin log masuk, pilih **Daftar sebagai penduduk / Semak permohonan**, atau buka `/daftar` pada alamat aplikasi.
2. Tetapkan ID pengguna 3–40 aksara dan kata laluan minimum 12 aksara. Isi pengesahan kata laluan.
3. Lengkapkan maklumat diri, alamat dan status pekerjaan. Maklumat pendidikan/majikan serta keluarga diisi mengikut keadaan. Pelajar memerlukan tahap pendidikan; universiti memerlukan tahap pengajian. **No. pengenalan (MyKad/pasport/surat beranak)** wajib diisi bagi pemohon dan setiap ahli keluarga (rujuk [Semakan rekod berganda](#semakan-rekod-berganda)).
4. Sahkan persetujuan dan hantar permohonan.
5. Simpan kod rujukan **MK-…** secara peribadi. Gunakan kod itu untuk menyemak status dan catatan pentadbir.
6. Akaun belum boleh digunakan sehingga pentadbir meluluskan pendaftaran. Selepas diluluskan, log masuk di halaman utama menggunakan ID/kata laluan yang telah dipilih.

Jika ditolak, baca catatan dan hantar permohonan baharu yang dibetulkan. Jika kod rujukan atau kata laluan hilang, hubungi pentadbir. Akaun ahli tidak aktif atau ahli yang sudah dinyahaktifkan tidak boleh mengakses portal.

## 5. Pentadbir/Petugas: rekod ahli dan keluarga

Buka **Ahli & isi rumah → Daftar ahli**, atau ikon pensel **Lihat / edit** pada rekod sedia ada. Tindakan direktori menggunakan ikon: pensel biru untuk lihat/edit, bulatan bergaris kuning untuk nyahaktif, tanda semak hijau untuk aktifkan semula, dan tong sampah merah untuk padam. Tuding ikon untuk keterangannya; label tindakan turut tersedia kepada pembaca skrin.

### Tab borang ahli

Borang ahli dibahagikan kepada tab:

| Tab | Kandungan | Butang Simpan |
|---|---|---|
| **Maklumat ahli** | Maklumat diri, pengenalan & kebajikan, alamat kediaman, rumah & zon, pekerjaan, majikan, kemudian **Bantuan agensi lain** dan **Penilaian kebajikan** di bahagian bawah | Ya |
| **Ahli keluarga** (bilangan) | Senarai keluarga dan butang **Tambah keluarga** | Ya |
| **Bantuan diterima** (bilangan) | Rekod bantuan diterima ahli dan keluarga sahaja | Tiada (bantuan disimpan melalui butangnya sendiri) |

- **Simpan maklumat** menyimpan tab Maklumat ahli dan Ahli keluarga serentak, walaupun ditekan dari mana-mana tab. **Catatan perubahan (pilihan)** dipaparkan di atas butang Simpan pada kedua-dua tab tersebut.
- Tab **Bantuan diterima** hanya dipaparkan bagi ahli yang telah didaftarkan dan pengguna yang mempunyai akses modul bantuan. Semasa mendaftar ahli baharu, hanya dua tab pertama dipaparkan.
- Ikon pensel **Lihat / edit** membuka tab Maklumat ahli. Butang **X bantuan** dalam lajur Bantuan diterima di direktori membuka terus tab Bantuan diterima.
- Jika medan wajib dalam tab lain belum diisi semasa menyimpan, borang bertukar ke tab tersebut dan kursor diletakkan pada medan berkenaan.

**Jika maklumat tidak dapat disimpan**, kotak merah **Maklumat belum dapat disimpan** dipaparkan di atas butang Batal/Simpan bersama sebabnya. Medan yang perlu dibetulkan ditandakan dengan garis merah apabila dapat dikenal pasti; tekan butang dalam kotak tersebut (contoh **Semak medan bertanda merah** atau **Semak tab Ahli keluarga**) untuk terus ke medan itu. Tanda merah hilang apabila medan diisi semula. Nombor telefon ahli utama yang mengandungi huruf atau aksara lain disekat sebelum dihantar.

### Mengisi borang

- Isi nama, telefon dan tarikh lahir. Umur dikira secara automatik.
- Bahagian **Maklumat pengenalan & kebajikan** (No. pengenalan, nama panggilan, e-mel, status perkahwinan, pendapatan dan OKU) berada terus di atas **Alamat kediaman**.
- **No. pengenalan (MyKad/pasport/surat beranak)** wajib bagi ahli utama dan setiap ahli keluarga. Rekod lama yang belum mempunyai nombor perlu dilengkapkan sebelum isi rumah itu boleh disimpan semula.
- Alamat mempunyai Alamat 1, Alamat 2, Daerah, Poskod, Negeri dan Negara. Poskod boleh dikosongkan jika belum diketahui. Negeri/daerah sahaja tidak menentukan satu poskod yang pasti; semak cadangan sebelum menggunakannya.
- Isi pekerjaan dan pendidikan. Maklumat majikan adalah pilihan; alamatnya juga menggunakan medan berasingan.
- **Tambah keluarga** untuk pasangan/anak/tanggungan. Lengkapkan hubungan, tarikh lahir jika diketahui dan status pekerjaan. Jika pelajar, pilih tahap pendidikan dan tahap pengajian universiti yang berkaitan. **No. telefon** ahli keluarga adalah pilihan; jika diisi, gunakan 7–30 aksara (nombor, ruang, +, - atau tanda kurung).
- **Padam** pada baris keluarga membuangnya daripada borang; simpan perubahan untuk mengesahkan rekod rasmi.

### Susunan direktori ahli

Penapis di bahagian atas: **Zon** (Semua, setiap zon dalam katalog, atau *Belum diisi*), **Status ahli**, **Status Asnaf** dan kotak carian. Carian memadankan nama, nama panggilan, telefon, alamat, kod zon dan ID peta.

| Lajur | Kandungan |
|---|---|
| **Ahli komuniti** | Nama, nama panggilan, telefon, nombor ahli dan umur |
| **Asnaf & khairat** | Status Asnaf dan panduan had, diikuti status **keahlian khairat** tahun semasa (dipaparkan kepada pengguna yang mempunyai akses modul Khairat) |
| **Alamat** | Zon dan ID peta (contoh **Zon B (003)**), alamat, jenis kediaman dan butang **Lihat di Google Maps** |
| **Pekerjaan & pendapatan** | Pekerjaan/jawatan, status pekerjaan dan pendapatan bulanan (*Belum diketahui* jika kosong, *Tiada pendapatan* jika 0) |
| **Keluarga**, **Bantuan diterima**, **Status** | Seperti sebelum ini |

### Senarai keluarga dalam direktori

Lajur **Keluarga** dalam direktori ahli memaparkan jumlah ahli keluarga (contoh **2 orang**) serta bilangan yang tinggal bersama dan tinggal berasingan. Tekan lencana **X orang** untuk membuka senarai keluarga ahli tersebut tanpa membuka borang edit. Senarai dikumpulkan mengikut:

1. **Tinggal bersama ahli utama**
2. **Tinggal berasingan**
3. **Belum dinyatakan** (dipaparkan hanya jika ada keluarga yang status kediamannya belum diisi)

Setiap baris memaparkan:

| Lajur | Maklumat |
|---|---|
| # dan hubungan | Nombor urutan dalam kumpulan, huruf awal nama dan hubungan (Pasangan, Anak dan lain-lain) |
| Identiti | Nama, nama panggilan, no. pengenalan, umur, no. telefon, e-mel serta alamat sendiri jika tinggal berasingan. Label **Meninggal dunia** dipaparkan jika rekod kematian telah diluluskan. |
| Status | Status perkahwinan, status pekerjaan, pendapatan bulanan dan tahap pendidikan/pengajian bagi pelajar |
| OKU | Dipaparkan jika Status OKU = Ya: no. kad OKU, manfaat dan nilai bantuan OKU |
| Daftar / Kemas kini | Tarikh dan masa (waktu Malaysia) rekod keluarga didaftarkan dan dikemas kini, serta nama pengguna yang membuatnya |

Senarai ini untuk paparan sahaja. Untuk mengubah maklumat, gunakan ikon pensel **Lihat / edit** pada rekod ahli.

**Rekod daftar dan kemas kini keluarga** ditetapkan oleh sistem secara automatik dan tidak boleh diubah melalui borang:

- **Daftar** dicatat kali pertama ahli keluarga disimpan.
- **Kemas kini** dicatat hanya apabila maklumat ahli keluarga tersebut benar-benar berubah. Menyimpan borang tanpa perubahan tidak mengubah tarikh kemas kini.
- **Oleh** ialah nama Pentadbir/Petugas yang menyimpan. Bagi perubahan melalui portal ahli, nama pemohon dan pentadbir yang meluluskan dicatat (contoh *Nama ahli · diluluskan Nama pentadbir*). Bagi pendaftaran sendiri, dicatat *Pendaftaran awam · diluluskan Nama pentadbir*.
- Rekod keluarga yang wujud sebelum ciri ini diperkenalkan memaparkan **Tiada rekod** bagi Daftar. Tarikh kemas kini akan dicatat apabila rekod tersebut diubah selepas ini.
- Pertukaran ketua isi rumah dan pemulihan sandaran mengekalkan rekod daftar/kemas kini sedia ada.

### Semakan rekod berganda

Sistem menyemak setiap ahli utama dan ahli keluarga semasa menyimpan, serta semasa Pentadbir meluluskan pendaftaran awam, perubahan profil daripada portal dan pertukaran ketua isi rumah.

**1. No. pengenalan sama: disekat.** No. pengenalan yang sama bermaksud orang yang sama, jadi rekod **tidak boleh disimpan** dan tiada pilihan *Simpan sebagai rekod berasingan*. Kotak merah menunjukkan nombor tersebut serta individu dan isi rumah yang sudah menggunakannya; medan berkenaan ditandakan merah. Betulkan nombor yang tersalah taip, atau buang rekod yang berganda. Ruang dan sengkang diabaikan, jadi `120101-01-0001` dan `120101010001` dianggap nombor yang sama.

- Nombor yang sama tidak boleh digunakan dua kali dalam borang yang sama.
- **Pengecualian tinggal berasingan:** individu yang sama boleh tercatat dalam dua isi rumah jika salah satu catatan ialah ahli keluarga dengan **Tinggal bersama ahli utama = Tidak**. Contoh: anak yang sudah berkahwin dicatat sebagai *Anak, tinggal berasingan* di rumah ibu bapa, dan sebagai ahli utama atau pasangan di rumah sendiri. Dua ahli utama, atau dua catatan yang kedua-duanya tinggal bersama, tetap disekat.

**2. Nama sama atau hampir sama: amaran.** Kotak kuning **Semak kemungkinan rekod berganda** menyenaraikan padanan berikut. Semak identiti dahulu; tekan **Simpan sebagai rekod berasingan** hanya jika mereka benar-benar individu berbeza.

| Padanan | Bila diberi amaran |
|---|---|
| Nama atau telefon ahli utama sama | Dengan ahli utama lain |
| Nama ahli keluarga sama | Dalam borang ini atau isi rumah lain |
| **Nama ringkas/separa** (contoh *Afi* dan *Afi Zahin*, *Ali* dan *Ali Bin Abu*) | Dalam borang yang sama: sentiasa. Isi rumah lain: hanya jika tarikh lahir juga sama |

Bagi nama ringkas/separa, hanya nama diri sebelum *bin/binti/a/l/a/p/anak* dibandingkan. Oleh itu bapa *Abu* tidak dipadankan dengan anak *Ali Bin Abu*, dan kembar *Afiqah Zahra* serta *Afi Zahin* tidak dipadankan walaupun tarikh lahir sama.

Gunakan carian serta penapis Aktif/Tidak aktif/Semua untuk mencari rekod.

**Nyahaktif** digunakan apabila ahli berpindah keluar; rekod dan sejarah bantuan dikekalkan. **Aktifkan semula** digunakan apabila kembali. **Padam** ahli utama terhad kepada Pentadbir dengan pengesahan dan kata laluan. Ahli yang mempunyai rekod bantuan rasmi tidak boleh dipadam terus; gunakan Nyahaktif untuk mengekalkan sejarah.

## 6. Ahli: kemas kini profil/keluarga sendiri

1. Buka **Profil saya**. Borang dikunci secara lalai dan butang penghantaran disembunyikan.
2. Tekan **Kemaskini** untuk membuka borang. Ubah maklumat diri, alamat, pekerjaan, majikan atau keluarga.
3. **Batal kemaskini** (jingga) membuang suntingan yang belum dihantar dan memaparkan semula rekod rasmi.
4. Selepas ada perubahan, **Hantar untuk kelulusan** boleh ditekan. Baca dialog pengesahan: **OK** menghantar; **Batal** mengekalkan suntingan untuk semakan semula tanpa menghantar.
5. Selepas penghantaran berjaya, profil dikunci semula dan status permohonan dipaparkan. Rekod rasmi masih menggunakan maklumat terdahulu.
6. Semak keputusan serta catatan dalam profil, papan pemuka atau notifikasi.

Penambahan dan pemadaman keluarga juga memerlukan kelulusan. **No. pengenalan (MyKad/pasport/surat beranak)** wajib bagi ahli utama dan setiap ahli keluarga sebelum permohonan boleh dihantar. Hanya satu permohonan profil boleh menunggu semakan bagi setiap akaun. Jika ditolak, betulkan borang dan hantar semula selepas membaca sebab penolakan.

## 7. Pentadbir: semak dan luluskan

### Pendaftaran ahli baharu

Buka **Permohonan ahli**. Semak maklumat pemohon/keluarga, ID pengguna dan persetujuan. Kelulusan mewujudkan rekod ahli serta mengaktifkan akaun pemohon. Penolakan memerlukan sebab yang boleh disemak melalui kod rujukan.

### Perubahan profil/keluarga

Buka **Semakan perubahan**. Bandingkan rekod rasmi semasa dengan cadangan ahli; medan berbeza ditandakan. Luluskan jika tepat/lengkap, atau tolak dengan catatan pembetulan.

### Maklumat bantuan

Dalam **Semakan perubahan → Permohonan maklumat bantuan**, semak penerima, pemberi, tarikh dan nilai/kuantiti. Untuk kemaskini, rekod rasmi semasa turut dipaparkan.

Semua semakan ini terhad kepada Pentadbir. Amaran pendua memerlukan semakan sebelum pengesahan tambahan. No. pengenalan yang sama dengan individu lain menyekat kelulusan sepenuhnya (rujuk [Semakan rekod berganda](#semakan-rekod-berganda)); tolak permohonan dengan sebab dan minta nombor dibetulkan. Permohonan yang dihantar sebelum No. pengenalan diwajibkan masih boleh diluluskan tanpa nombor; lengkapkan nombor kemudian melalui borang ahli. Jika rekod rasmi telah berubah, dipadam atau keahlian/pautan akaun tidak lagi sesuai sejak penghantaran, kelulusan boleh dihalang. Tolak dengan sebab yang jelas dan minta ahli menghantar semula maklumat terkini. Permohonan yang sudah diproses tidak boleh diluluskan dua kali.

## 8. Jenis bantuan dan rekod bantuan diterima

**Bantuan** menyediakan katalog jenis bantuan dan senarai rekod diterima dalam sistem. Pentadbir/Petugas boleh menambah jenis, kategori, pemberi asal dan penerangan. Jenis tidak aktif kekal dalam sejarah tetapi tidak ditawarkan untuk rekod baharu.

Halaman **Bantuan** dibahagikan kepada tab mengikut aliran kerja: **Jenis bantuan** (cipta jenis dahulu) → **Agihan & penerima** → **Bantuan diterima**, serta **Tetapan kad jemputan** (Pentadbir sahaja). Halaman dibuka pada tab Agihan & penerima; jika belum ada jenis bantuan aktif, tab Jenis bantuan dibuka dahulu. Dalam borang **Agihan baharu**, Pentadbir boleh menekan **＋ Jenis bantuan baharu** untuk terus ke tab Jenis bantuan. Senarai jenis bantuan, agihan dan bantuan diterima dipaparkan mengikut halaman; pilih bilangan **Baris** (10, 25, 50 atau 100) dan gunakan **Sebelum** / **Seterusnya**. Menukar penapis kembali ke halaman pertama.

**Melalui pentadbir/petugas:** buka rekod ahli → tab **Bantuan diterima** (atau tekan butang **X bantuan** di direktori) untuk menambah atau menyunting bantuan diterima. Pilih penerima ahli utama, keluarga atau isi rumah. Isi tarikh sudah diterima, pemberi dan nilai RM atau kuantiti beserta unit. Semak amaran pendua. Pemadaman bantuan rasmi terhad kepada Pentadbir.

**Melalui ahli:** dalam **Profil saya**, gunakan **Tambah maklumat bantuan** atau **Kemaskini bantuan** pada rekod sendiri. Pilih jenis daripada katalog atau isi sendiri jika belum disenaraikan. Tekan **Hantar untuk kelulusan** dan sahkan dialog. Permohonan/status dipaparkan berasingan daripada rekod rasmi sehingga diluluskan.

Ini merekodkan **bantuan yang telah diterima**, bukan permohonan untuk mendapatkan bantuan baharu. Jika maklumat keluarga baharu masih menunggu kelulusan, tunggu kelulusan sebelum memilih keluarga itu sebagai penerima rasmi.

### Katalog pemberi bantuan

Nama agensi atau pihak pemberi bantuan diseragamkan melalui **Katalog komuniti → Pemberi bantuan** (Pentadbir). Setiap pemberi mempunyai kod (contoh: `MADA`), nama penuh (contoh: *Lembaga Kemajuan Pertanian Muda (MADA)*) dan status. Katalog dimulakan dengan JKM, e-Kasih, Zakat, Khairat, MADA, KPKM, LZNK Bulanan, LZNK Rumah, Agensi Swasta, NGO, PERKESO (SOCSO) dan Lain-lain; tambah atau nyahaktif mengikut keperluan kampung.

| Tempat | Cara pemberi dipilih |
|---|---|
| **Jenis bantuan** dan **agihan** | Dropdown daripada katalog. Pemberi di luar katalog ditolak. |
| **Rekod bantuan** (staf) dan **permohonan bantuan ahli** di portal | Cadangan daripada katalog semasa menaip. Nama lain masih boleh ditaip untuk pemberi yang belum disenaraikan. |
| **Bantuan agensi lain** pada profil isi rumah | Kotak semak daripada katalog. |

- **Menukar nama pemberi** turut mengemas kini jenis bantuan dan agihan berstatus Draf yang menggunakan nama lama. Rekod bantuan yang sudah direkod kekal dengan nama asal sebagai sejarah.
- **Papar dalam borang:** tandakan sama ada pemberi dipaparkan dalam **Borang bantuan** (jenis bantuan, agihan, rekod bantuan dan permohonan portal), **Borang Maklumat ahli & keluarga** (Bantuan agensi lain), atau kedua-duanya. Sekurang-kurangnya satu mesti ditanda. Contoh: *Masjid Rahmani Tgk2* yang hanya memberi agihan boleh ditanda Borang bantuan sahaja supaya tidak muncul dalam senarai Bantuan agensi lain. Pemberi sedia ada dipaparkan dalam kedua-dua borang; pilihan lama pada rekod kekal walaupun borang ditukar.
- **Nyahaktif** pemberi yang tidak digunakan lagi. Ia tidak lagi ditawarkan untuk pilihan baharu, tetapi kekal pada rekod lama.
- **Nama pemberi lama yang belum dipadankan:** bahagian di bawah senarai pemberi memaparkan nama yang ditaip dalam jenis bantuan, agihan atau rekod bantuan tetapi belum ada dalam katalog, bersama bilangan rekod. Tekan **Tambah ke katalog** untuk mengisi borang (kod dicadangkan daripada huruf awal nama), semak kod dan simpan. Jenis bantuan lama yang pemberinya belum dipadankan dipaparkan sebagai *(nama lama)* semasa disunting.

### Senarai jenis bantuan

Senarai jenis bantuan memaparkan **Tarikh dicipta** sebagai lajur pertama dan disusun daripada yang terbaharu. Gunakan penapis **Status** (Semua / Aktif / Tidak aktif), **Dicipta dari** dan **Dicipta hingga**, serta kotak carian (nama, kategori atau pemberi). Bilangan yang dipaparkan berbanding jumlah keseluruhan ditunjukkan di bawah senarai.

### Tetapan agihan pada jenis bantuan

Borang jenis bantuan (Pentadbir) mempunyai tiga medan tambahan. Nilainya menjadi nilai lalai apabila agihan baharu dicipta, dan boleh diubah pada agihan itu sendiri:

| Medan | Pilihan |
|---|---|
| **Tempoh penerima** | Sekali (one-off), Mingguan, Bulanan, Tahunan atau Lain-lain |
| **Syarat pemilihan** | **Ketat**: Status Asnaf **Disahkan** sahaja, untuk bantuan yang mesti ikut hukum (contoh: beras fidyah, zakat). **Sederhana**: Disahkan atau **Siasat**. **Biasa**: semua isi rumah aktif. |
| **Max jumlah penerima** | Had bilangan isi rumah dalam satu agihan. Kosongkan jika tiada had. |

Syarat pemilihan berdasarkan **Status Asnaf (penilaian)** yang diisi jawatankuasa pada profil isi rumah. Lihat [Penilaian kebajikan isi rumah](#penilaian-kebajikan-isi-rumah). Kiraan had pendapatan per kapita dalam **Tetapan** hanya dipaparkan sebagai panduan dan tidak menentukan kelayakan agihan.

### Agihan dan senarai penerima

Bahagian **Bantuan → Agihan & senarai penerima** digunakan untuk agihan berjadual seperti Foodbank: pilih penerima, dapatkan kelulusan JK, kemudian rekod siapa yang telah menerima. Bahagian ini tersedia untuk Pentadbir dan Petugas yang mempunyai akses modul **Bantuan** serta **Ahli & keluarga**.

1. **Cipta agihan.** Tekan **＋ Agihan baharu** dan pilih jenis bantuan. Syarat, had penerima dan pemberi diisi daripada jenis bantuan. Isi nama agihan, **Tarikh masuk bantuan** (tarikh bantuan/stok diterima daripada pemberi, pilihan), **Tarikh agihan** (tarikh majlis, dicetak pada kad jemputan) dan **Tarikh akhir tuntutan** (tarikh terakhir penerima boleh mengambil bantuan; dalaman, tidak dicetak pada kad atau senarai tandatangan), zon jika agihan pusingan mengikut zon, lokasi (contoh: masjid) dan nilai RM atau kuantiti setiap penerima (contoh: 1 pek).
2. **Pilih penerima (status Draf).** Ada dua cara:
   - **Dari agihan:** buka agihan → tab **Pilih penerima**. Senarai isi rumah aktif dikumpulkan mengikut zon dengan lajur Ketua keluarga, No KP, No HP, Umur, Pekerjaan, Pendapatan isi rumah, Per kapita (dengan panduan had: Bawah had / Atas had / Belum lengkap), Bil anak, Bil anak sekolah, Status Asnaf beserta golongan, Keadaan (contoh: IT, SU, serta keadaan lain yang dinyatakan), Borang (tarikh borang diterima), OKU, Bantuan agensi lain beserta jumlah sebulan, Bil terima bantuan dan Tarikh akhir terima. Tapis mengikut carian, zon, **Borang** (diterima / belum), **Keadaan**, **Layak sahaja** dan **Belum dipilih sahaja**, kemudian tekan **Tambah**. Penapis Keadaan boleh menanda lebih daripada satu; isi rumah yang mempunyai **mana-mana** keadaan ditanda akan dipaparkan (contoh: tanda IT dan BT untuk semua ibu atau bapa tunggal).
   - **Dari profil:** buka rekod ahli → tab **Bantuan diterima** → **＋ Tambah ke agihan** → pilih agihan berstatus Draf.

   Sistem menolak isi rumah yang tidak memenuhi syarat pemilihan, berada di luar zon agihan, tidak aktif atau melebihi had penerima. Sebab penolakan dipaparkan pada baris calon.

   **Penerima sebenar:** agihan dipilih mengikut isi rumah, tetapi orang yang menerima boleh ialah ketua isi rumah atau **ahli keluarga** (contoh: isteri atau anak). Dalam tab **Penerima dipilih**, lajur **Penerima** mempunyai pilihan nama setiap ahli isi rumah yang masih hidup. Penerima boleh ditukar sehingga penerimaan direkodkan. Nama, No. KP dan No. HP penerima itu digunakan pada senarai tandatangan, kad jemputan dan rekod bantuan diterima (penerima: keluarga).
3. **Hantar untuk kelulusan JK.** Senarai pendek dikunci dan berstatus **Menunggu kelulusan JK**. Gunakan **Cetak senarai penuh (JK)** untuk mesyuarat. Cetakan mengandungi lajur tandatangan dan ruang *Disediakan oleh* / *Disahkan JK*.
4. **Luluskan (Pentadbir).** Tekan **Luluskan (JK)** dan isi catatan kelulusan, contohnya tarikh mesyuarat. Nama pelulus dan tarikh direkodkan. Jika senarai perlu diubah, gunakan **Kembalikan ke Draf**.
5. **Rekod penerimaan.** Selepas lulus, tanda penerima yang hadir, pilih tarikh diterima dan tekan **Rekod penerimaan bagi yang ditanda**. Setiap penerimaan menjadi rekod bantuan diterima biasa (penerima: isi rumah) dan dipaparkan dalam senarai bantuan, profil ahli, laporan dan pengakuan penerimaan.
   **Ganti penerima (Pentadbir):** penerima yang belum hadir boleh diganti tanpa mengembalikan agihan ke Draf. Selepas Tarikh akhir tuntutan, baris yang belum terima ditanda **Belum hadir – lepas tarikh akhir**. Tekan **Ganti** pada baris itu, isi **sebab** (wajib), pilih isi rumah ganti yang layak mengikut syarat dan zon agihan, kemudian **Sahkan penggantian** (butang aktif selepas isi rumah dipilih). Senarai isi rumah ganti disusun daripada yang paling kurang menerima bantuan dan memaparkan No. KP, zon, Status Asnaf serta bilangan kali terima; gunakan **Tapis isi rumah ganti** (Cari, Zon, Status Asnaf, Keadaan, **Belum pernah terima bantuan**) jika senarai panjang. Jika tiada pilihan, mesej menerangkan sebabnya (contohnya semua isi rumah aktif sudah dalam senarai, atau yang lain tidak layak). Penerima asal ditanda **Gugur** dan kekal dalam rekod; penerima ganti mengambil **No. Bilangan yang sama** dan ditanda *Ganti untuk …*. Tekan **Cetak kad** pada baris penerima ganti untuk mencetak satu kad sahaja. Semua penggantian disenaraikan dalam bahagian **Penggantian selepas kelulusan JK** pada agihan, senarai penuh (JK) dan senarai tandatangan, serta direkodkan dalam sejarah tindakan. Isi rumah yang telah gugur tidak boleh ditambah semula ke agihan yang sama.
6. **Tandakan selesai (Pentadbir)** apabila tempoh agihan tamat. **Nyahaktif / Aktifkan semula (Pentadbir):** agihan yang dicipta tersilap dan belum merekod sebarang penerimaan boleh dinyahaktif terus daripada senarai agihan (butang **Nyahaktif**) atau dalam maklumat agihan (**Nyahaktif agihan**). Sebab wajib diisi dan dipaparkan bersama nama pentadbir dan tarikh. Agihan **Tidak aktif** disembunyikan daripada senarai *Belum selesai*; pilih **Status agihan: Tidak aktif** untuk melihatnya, kemudian tekan **Aktifkan semula**. Agihan kembali ke status **Draf** dan perlu dihantar untuk kelulusan JK semula. Senarai penerima kekal sepanjang masa. Agihan yang telah Selesai atau sudah merekod penerimaan tidak boleh dinyahaktif.

**Kunci selepas Selesai:** agihan berstatus **Selesai** dipaparkan dengan ikon kunci 🔒 pada senarai dan maklumat agihan. Nama agihan, maklumat lain, senarai penerima dan pilihan penerima tidak lagi boleh diubah. Dokumen masih boleh **ditambah** (contohnya senarai bertandatangan yang diterima kemudian) tetapi tidak boleh dibuang.

**Dokumen agihan:** bahagian **Dokumen agihan** dalam maklumat agihan menerima fail PDF, JPG atau PNG (maksimum 5 MB):

| Jenis dokumen | Bila dimuat naik |
|---|---|
| **Delivery Order / dokumen terima barang** | Bila-bila masa (jika ada), contohnya semasa bantuan/stok diterima daripada pemberi |
| **Senarai penerima bertandatangan** | Selepas agihan diluluskan JK, biasanya selepas majlis agihan |

Tekan **Muat turun** untuk membuka dokumen. Dokumen boleh dibuang sebelum agihan Selesai.

**Cetakan:**

| Butang | Kandungan |
|---|---|
| **Cetak senarai penuh (JK)** | Semua lajur profil isi rumah untuk mesyuarat JK (A4 melintang) |
| **Cetak senarai tandatangan** | Bil, **Nama penerima**, **No. KP**, **No. HP**, **Zon** dan ruang **Tandatangan** sahaja (A4 menegak). Jika penerima ahli keluarga, hubungan dengan ketua dicatat di bawah nama. |
| **Cetak kad jemputan (A5)** | Satu kad A5 bagi setiap penerima: pemberi dan lokasi, **No. Bilangan**, nama agihan, nama dan No. KP penerima, **Tarikh** agihan sahaja (dengan hari; Tarikh akhir tuntutan tidak dicetak), **Tempat**, **Masa** serta ruang *Disahkan oleh*. |

Nombor pada senarai tandatangan sama dengan **No. Bilangan** pada kad jemputan. Isi **Masa agihan** (contoh *4.30 petang*) dan **Lokasi** dalam borang agihan supaya kad lengkap. Dalam dialog cetak pelayar, pilih saiz kertas **A5** jika pencetak tidak menukarnya secara automatik.

**Tetapan kad jemputan (Pentadbir):** buka **Bantuan → Tetapan kad jemputan**. Bahagian **Kepala surat** menerima **logo kiri** dan **logo kanan** (PNG/JPG, maksimum 1 MB, disimpan serta-merta), **Nama organisasi**, **Alamat** dan **Telefon / e-mel**. Bahagian **Teks kad** mengawal label nombor (contoh *No. Siri*; kosongkan untuk sembunyi), **Tajuk kad**, ayat pembuka, ayat jemputan, catatan selepas masa (contoh *(sila tepati masa)*), **Nota kad** dan label pengesahan. Teks boleh menggunakan pemegang tempat {agihan}, {pemberi}, {tarikh}, {tempat} dan {masa}; tulis `**teks**` untuk huruf tebal. **Pratonton** dikemas kini semasa menaip; tekan **Simpan tetapan kad** untuk menggunakannya pada semua kad. **Pulihkan teks asal** mengisi semula teks lalai dalam borang (belum disimpan). Jika tiada kepala surat diisi, kad memaparkan nama pemberi dan lokasi seperti sebelum ini.

**Tajuk pada kad jemputan:** dalam borang agihan, medan pilihan **Tajuk pada kad jemputan** (contoh *Penyampaian Wang Zakat Aidilfitri 1446H/2025*) menggantikan {agihan} pada kad. Jika kosong, nama agihan digunakan. Medan ini boleh diubah semasa agihan berstatus Draf.

Semua tindakan agihan direkodkan dalam sejarah tindakan. Ahli yang berada dalam senarai agihan tidak boleh dipadam; gunakan Nyahaktif.

> **Sandaran:** selepas agihan pertama dicipta, pemulihan **Sandaran rekod JSON** disekat supaya senarai penerima dan kelulusan JK tidak hilang. Gunakan **Sandaran penuh sistem** (SQLite), seperti untuk pengakuan penerimaan bantuan.

## 9. Aktiviti dan hebahan

Pentadbir/Petugas membuka **Aktiviti & hebahan** untuk mencipta pengumuman atau aktiviti dengan tarikh/masa, lokasi dan keterangan. Pilih Draf jika belum mahu dipaparkan kepada ahli. Edit siaran untuk mengubah maklumat atau menariknya daripada paparan. Pilihan beritahu semula boleh digunakan bagi perubahan siaran sedia ada.

Ahli hanya melihat siaran diterbitkan. Pada kalendar:

- Gunakan **Bulan sebelum / Bulan selepas** atau pemilih bulan.
- Nama hari dipaparkan penuh; hari beraktiviti disorot kuning dengan tajuk hijau.
- Aktiviti berbilang hari disorot sepanjang tarikh mula hingga tamat.
- Tekan tajuk untuk melihat butiran. Tarikh hari ini dibulatkan biru.
- Pada telefon, leret kalendar mendatar untuk melihat semua hari.

Masa dipaparkan mengikut Malaysia. Papan pemuka turut menyediakan pautan terus ke aktiviti akan datang/berlangsung.

## 10. Pertanyaan dan notifikasi

**Pertanyaan:** ahli menghantar tajuk dan mesej, kemudian membaca/balas jawapan pada pertanyaan sendiri. Pentadbir/Petugas boleh melihat serta membalas semua pertanyaan dan menutup atau membuka semula statusnya. Pertanyaan tertutup tidak menerima balasan sehingga dibuka semula. Mesej tidak mengubah rekod rasmi profil/bantuan.

**Notifikasi:** lihat 100 pemberitahuan terkini dan tandakan satu atau semua sebagai dibaca. Bilangan dikemas kini ketika membuka menu dan sekitar setiap seminit apabila aplikasi aktif. Notifikasi ini berada dalam aplikasi sahaja; tiada e-mel, SMS atau pemberitahuan telefon di luar aplikasi.

## 11. Akaun pengguna dan sejarah tindakan

Pentadbir membuka **Akaun pengguna → Tambah pengguna** untuk mencipta akaun Pentadbir, Petugas atau Ahli. Bagi akaun Ahli, pautkan rekod ahli aktif yang belum mempunyai akaun. Ini juga boleh digunakan untuk ahli sedia ada yang didaftarkan terus melalui direktori.

Sampaikan kata laluan awal secara peribadi dan minta pengguna menukarnya. Pentadbir boleh menetapkan semula kata laluan akaun lain, mengaktifkan/menyahaktif akaun dan memautkan semula akaun ahli selepas semakan identiti. Tindakan akaun yang berkaitan memutuskan sesi sasaran. Jangan bergantung pada nombor ID rekod sahaja untuk mengesahkan identiti.

**Sejarah tindakan** memaparkan rekod tindakan sistem yang diaudit. Jangan padam data untuk menyelesaikan masalah akaun; gunakan fungsi pengurusan akaun yang tersedia.

## 12. Laporan

Pentadbir membuka **Laporan** untuk laporan ahli, keluarga dan bantuan. Pilih penapis, kemudian tekan **Jana laporan**. Paparan/cetakan terhad kepada 500 rekod pertama; eksport CSV merangkumi semua hasil sepadan.

**Cetak / Simpan PDF** menggunakan dialog cetak pelayar. Untuk mengekalkan sifar awal telefon/poskod dalam Excel, import CSV dan tetapkan lajur itu sebagai Text. CSV ialah laporan, bukan fail sandaran yang boleh dipulihkan. Menukar penapis memerlukan laporan dijana semula sebelum eksport/cetakan.

## 13. Sandaran dan pemulihan

| Pilihan | Kandungan / cara guna |
| --- | --- |
| **Papan pemuka → Sandaran penuh sistem** | Fail SQLite lengkap: rekod, akaun, permohonan, mesej, notifikasi dan audit. Pentadbir mengesahkan kata laluan. Gunakan untuk pemindahan/pemulihan sistem lengkap. |
| **Ahli & isi rumah → Sandaran rekod JSON** | Rekod ahli/keluarga, bantuan rasmi, katalog bantuan, permohonan pendaftaran serta hebahan/aktiviti. Tidak merangkumi semua jadual portal atau akaun. |
| **Pulihkan data** | Memulihkan JSON melalui pratonton dan pengesahan. Ia menggantikan rekod komuniti dalam pemasangan semasa, bukan keseluruhan sistem. |

Simpan sandaran penuh yang selesai dimuat turun pada pemacu lain. Sandaran manual tidak mengaktifkan jadual sandaran automatik. Panduan [pemulihan penuh ke folder baharu](PANDUAN-TEMPATAN.md#sandaran-penuh-dan-latihan-pemulihan-tempatan) menerangkan penggunaan skrip dan DATA_DIR; hentikan pelayan sebelum bertukar pemasangan dan kekalkan data asal.

## 14. Semasa borang sedang diproses

Apabila **Sedang menyimpan…**, **Sedang menghantar…** atau mesej proses lain dipaparkan, tunggu sehingga selesai. Medan, butang dan navigasi dikunci untuk mengelakkan penghantaran berulang. Jika ralat dipaparkan, baca sebab dan cuba semula selepas membetulkan maklumat. Bezakan penghantaran berjaya daripada kelulusan pentadbir: status menunggu semakan belum mengubah rekod rasmi.

Jika tidak boleh membuka sistem tempatan, pastikan pelayan Node.js masih berjalan pada komputer yang sama. Gunakan [jadual penyelesaian masalah pemasangan](PANDUAN-RAKAN-LOCAL.md#10-penyelesaian-masalah-ringkas) sebelum mengubah data.

## 15. Fasa pertama: pengenalan, kebajikan, rumah dan zon

Pentadbir membuka **Katalog komuniti** untuk mencipta katalog komuniti. Pilih tab **Zon komuniti**, **Jenis rumah**, **Keadaan isi rumah** atau **Pemberi bantuan**; setiap tab mempunyai borang tambah/kemas kini dan senarai rekod sendiri. Isi kod unik dalam kategori tersebut (contoh `ZON_A` untuk zon atau `TERES` untuk jenis rumah), nama dan status. Kod menggunakan huruf besar/nombor/garis bawah/sengkang. Nama/status boleh dikemas kini; kod kekal selepas dicipta. Nyahaktif pilihan yang tidak digunakan. Katalog bermula kosong supaya pentadbir boleh menggunakan zon dan jenis rumah sebenar komuniti, tanpa data contoh dimasukkan secara automatik. Pertukaran tab mengekalkan draf borang masing-masing; butang Simpan hanya menyimpan kategori tab tersebut. **Batal suntingan** mengosongkan borang tab berkenaan. Tab juga boleh ditukar menggunakan kekunci anak panah, Home dan End.

Borang ahli utama, portal ahli dan pendaftaran penduduk memaparkan **Maklumat pengenalan & kebajikan** terus di atas **Alamat kediaman**, manakala **Maklumat rumah & zon** kekal sebelum bahagian pekerjaan/majikan. Dalam borang Pentadbir/Petugas, bahagian **Bantuan agensi lain** dan **Penilaian kebajikan** diletakkan di bahagian bawah tab Maklumat ahli, sebelum Catatan perubahan. Selain No. pengenalan, medan tambahan adalah pilihan supaya rekod lama boleh dilengkapkan secara berperingkat:

- **No. pengenalan (MyKad/pasport/surat beranak)** — wajib, 5–30 huruf/nombor. Disimpan sebagai teks supaya sifar awal kekal; ruang/sengkang dibuang dan huruf dijadikan huruf besar. Nama panggilan, e-mel dan status perkahwinan adalah pilihan.
- Pendapatan bulanan: kosong untuk belum diketahui, `0` jika tiada pendapatan. Nilai RM menerima maksimum dua tempat perpuluhan dan tidak menerima nilai negatif.
- Status OKU: pilih Ya untuk memaparkan nombor kad, manfaat/bantuan dan nilai bantuan bulanan. Jika status bukan Ya, butiran berkaitan dikosongkan. **Manfaat/bantuan OKU** dipilih daripada JKM, Agensi Swasta, Persendirian, NGO, Tiada Bantuan atau Lain-lain; bagi Lain-lain, isi **Sila nyatakan**. Teks bebas pada rekod lama dipaparkan sebagai Lain-lain dengan keterangan asal dikekalkan.
- Zon, jenis rumah dan nombor rujukan rumah/peta. Senarai **Kod zon** dan **Kod jenis rumah** hanya memaparkan pilihan yang aktif. Lihat [Kod zon atau jenis rumah tidak aktif](#kod-zon-atau-jenis-rumah-tidak-aktif) di bawah.
- **Bantuan agensi lain yang diterima isi rumah:** tandakan agensi daripada [katalog pemberi bantuan](#katalog-pemberi-bantuan) (contoh: JKM, Zakat, MADA) jika isi rumah menerima bantuan berkala daripada agensi tersebut, kemudian isi amaun **RM sebulan** di sebelah agensi itu. Medan amaun hanya boleh diisi selepas agensi ditandakan; *LAIN · Lain-lain* sentiasa di hujung senarai. **Jumlah bantuan agensi bulanan** di bahagian atas dikira secara automatik dan tidak boleh ditaip (contoh: RM500 Zakat + RM500 JKM = RM1,000). Membuang tanda agensi turut membuang amaunnya daripada jumlah. Medan ini boleh diisi oleh pemohon sendiri.
  - Rekod lama yang hanya mempunyai jumlah tanpa pecahan agensi mengekalkan jumlah tersebut, dengan nota *Isi amaun setiap agensi untuk mengira semula*. Sebaik sahaja satu amaun diisi, jumlah dikira semula daripada amaun agensi.
  - Senarai penerima agihan memaparkan amaun setiap agensi (contoh *JKM RM 300.00*) serta jumlah sebulan.
- Latitud dan longitud mesti diisi bersama-sama atau dikosongkan kedua-duanya. Julat latitud −90 hingga 90 dan longitud −180 hingga 180. Koordinat tidak ditentukan secara automatik daripada alamat.

Ahli keluarga turut mempunyai medan pengenalan (wajib), no. telefon, nama panggilan, e-mel, status perkahwinan, pendapatan dan OKU masing-masing. Rumah/zon merujuk isi rumah ahli utama. Untuk peraturan nombor pengenalan sama dan amaran nama, rujuk [Semakan rekod berganda](#semakan-rekod-berganda).

Ahli menggunakan **Profil saya → Kemaskini → Hantar untuk kelulusan** seperti biasa. Pentadbir dapat membandingkan medan baharu dengan rekod rasmi sebelum meluluskan. Perubahan keluarga, rumah atau pendapatan daripada portal tidak terus menggantikan rekod rasmi.

Laporan ahli/keluarga dan CSV menyertakan medan tambahan; laporan ahli juga mengandungi kod zon/jenis rumah, rujukan rumah dan koordinat. Penapis **Kod zon** menggunakan kod tepat dan boleh digunakan untuk laporan ahli, keluarga atau bantuan berdasarkan isi rumah. Import nombor pengenalan sebagai Text dalam Excel untuk mengekalkan sifar awal.

### Penilaian kebajikan isi rumah

Borang ahli Pentadbir/Petugas mempunyai bahagian **Penilaian kebajikan (diisi Pentadbir/Petugas)**. Bahagian ini **tidak dipaparkan** dalam portal ahli dan borang pendaftaran awam. Jika ahli menghantar kemas kini profil, nilai rasmi jawatankuasa dikekalkan semasa kelulusan.

- **Status Asnaf:** Belum dinilai, **Disahkan**, **Siasat** (masih disiasat) atau **Bukan asnaf**. Status ini digunakan oleh penapis Status Asnaf dalam senarai ahli, Laporan Semakan Asnaf, Ringkasan zon dan syarat pemilihan agihan. Kiraan had pendapatan per kapita hanya dipaparkan sebagai panduan (lihat [Panduan Asnaf](PANDUAN-ASNAF.md)).
- **Golongan asnaf:** pilih satu atau lebih daripada 8 golongan: Fakir, Miskin, Amil, Muallaf, Riqab, Gharimin, Fisabilillah dan Ibnu sabil. Dipaparkan hanya apabila status Disahkan atau Siasat.
- **Keadaan isi rumah:** keadaan semasa untuk membantu pemilihan penerima, contohnya IT (ibu tunggal), SU (susah), OKU, SATUA (sakit tua), BT (bapa tunggal), SA (sakit) dan POSKRO (penjaga sakit kronik). Tanda lebih daripada satu jika perlu; contohnya ibu tunggal yang susah ditanda **IT** dan **SU**. Jika keadaan tiada dalam senarai, isi **Keadaan lain (nyatakan)**.
- **Tarikh borang diterima:** tarikh borang permohonan/maklumat isi rumah diterima jawatankuasa. Kosongkan jika belum diterima. Senarai calon agihan boleh ditapis mengikut borang diterima atau belum.

Senarai keadaan diurus Pentadbir di **Katalog komuniti → Keadaan isi rumah**. Kod di atas, serta TERLANTAR (sakit terlantar), disediakan semasa naik taraf. Tambah kod baharu atau nyahaktif kod yang tidak digunakan; kod tidak aktif kekal pada rekod lama, sama seperti zon.

Penilaian ini, bersama zon dan bantuan agensi, dibawa kepada ketua baharu semasa pertukaran ketua isi rumah. Semak semula selepas pertukaran.

### Kod zon atau jenis rumah tidak aktif

Pentadbir boleh menyahaktifkan zon atau jenis rumah yang tidak lagi digunakan. Kod itu tidak dipadam:

- **Rekod lama tidak berubah.** Penduduk yang sudah memilih kod itu kekal dengan kod tersebut. Kod itu juga masih dikira dalam laporan dan ringkasan zon, dengan status katalog **Tidak aktif**.
- **Rekod baharu tidak boleh memilihnya.** Kod tidak aktif tidak dipaparkan dalam borang daftar ahli, borang pendaftaran awam (`/daftar`) atau semasa menukar zon/jenis rumah rekod lain.
- **Rekod lama masih boleh dikemas kini.** Apabila rekod lama dibuka, kod asalnya dipaparkan bertanda **(tidak aktif)** dan kekal jika disimpan tanpa diubah. Ini juga terpakai kepada permohonan kemas kini profil ahli dan pertukaran ketua isi rumah.
- **Kod yang telah ditukar tidak boleh dipilih semula.** Jika zon/jenis rumah rekod lama ditukar kepada kod lain dan disimpan, kod tidak aktif itu tidak lagi tersenarai. Untuk menggunakannya semula, pentadbir perlu mengaktifkannya dahulu dalam **Katalog komuniti**.
- **Permohonan pendaftaran yang masih menunggu** tetap boleh diluluskan jika kod yang dipilih pemohon dinyahaktifkan selepas borang dihantar.

Sistem turut menyemak perkara ini semasa menyimpan. Jika kod tidak aktif dihantar untuk rekod baharu, mesej seperti *"Sila pilih kod yang aktif: Kod zon KUARTERS tidak aktif lagi."* dipaparkan dan rekod tidak disimpan.

## 16. Butang ikon dan carian yang lebih mudah

Semua butang tindakan kini mempunyai ikon. Tindakan berulang dalam senarai (lihat/semak, sunting, nyahaktif, pautkan ahli dan tetap semula kata laluan) menggunakan butang ikon ringkas dengan keterangan apabila dituding serta label pembaca skrin. Tindakan penting seperti Simpan, Hantar dan Luluskan menggunakan ikon bersama teks supaya tujuan tindakan jelas. Label proses dan ikon dikemas kini semasa borang sedang diproses; pengesahan dan kunci borang dikekalkan.

**Semakan perubahan** memaparkan permohonan Menunggu semakan secara lalai, dengan jumlah profil/bantuan menunggu dan lencana status. Pilih **Semua status**, **Diluluskan** atau **Ditolak** untuk melihat sejarah; gunakan carian nama/ID permohonan atau nama bantuan untuk mengecilkan senarai. Kad disusun lebih padat pada komputer dan menyesuaikan diri pada telefon.

**Akaun pengguna** mempunyai carian nama/ID pengguna serta penapis peranan dan status, dengan bilangan hasil. Rekod ahli turut menunjukkan pautan ID ahli. Tekan bahagian **Tambah pengguna** untuk membuka borang penciptaan akaun; borang ditutup semula selepas akaun berjaya dicipta. Tajuk di bahagian atas kini mengikut halaman yang sedang dibuka.

## 17. Kediaman ahli keluarga

Setiap baris keluarga mempunyai pilihan **Tinggal bersama ahli utama?**:

- **Ya:** alamat kediaman merujuk alamat ahli utama. Alamat berasingan tidak perlu diisi dan butirannya dikosongkan jika pilihan ditukar kepada Ya. Apabila alamat ahli utama berubah, laporan keluarga merujuk alamat utama terkini.
- **Tidak:** isi Alamat keluarga 1, Alamat keluarga 2, Daerah, Poskod, Negeri dan Negara. Alamat 1 serta negara wajib. Poskod Malaysia menerima 5 digit jika diisi, tetapi boleh dikosongkan jika belum diketahui. Negeri boleh dipilih atau ditaip, termasuk negeri/provinsi luar Malaysia.

Pilihan ini tersedia dalam pendaftaran penduduk, borang pentadbir/petugas dan portal ahli. Borang meminta pilihan Ya/Tidak sebelum menyimpan keluarga. Rekod lama kekal **belum diisi** sehingga disemak; sistem tidak menganggap keluarga lama tinggal bersama.

Perubahan oleh ahli memerlukan pengesahan penghantaran dan kelulusan pentadbir, termasuk pertukaran status kediaman atau alamat keluarga. Pentadbir boleh melihat butiran dalam semakan perubahan dan semakan pendaftaran. Laporan keluarga/CSV mempunyai status tinggal bersama, medan alamat berasingan dan alamat kediaman yang digunakan. Bilangan keluarga masih merujuk semua rekod keluarga yang dipautkan, bukan jumlah orang yang tinggal serumah sahaja. Tekan lencana bilangan keluarga dalam direktori untuk melihat senarai keluarga mengikut status kediaman (rujuk bahagian 5, *Senarai keluarga dalam direktori*).

## Pertukaran ketua isi rumah

1. Buka **Pertukaran ketua**. Ahli hanya melihat isi rumah sendiri; pentadbir/petugas boleh memilih ahli. Gunakan penapis status dan carian untuk menyemak sejarah.
2. Lengkapkan maklumat calon melalui profil dahulu jika perlu. Calon mesti ahli keluarga rasmi dengan status **tinggal bersama: Ya** dan status pekerjaan diisi. Perubahan profil itu perlu diluluskan sebelum memohon pertukaran.
3. Tekan **Permohonan baharu**, pilih calon, isi nombor telefon ketua baharu, tarikh berkuat kuasa dan sebab. Tarikh masa hadapan tidak diterima; sistem tidak menjadualkan pertukaran automatik.
4. Tentukan sama ada ketua lama masih tinggal bersama. Jika Tidak, isi alamat berasingan. Semak hubungan setiap ahli keluarga terhadap ketua baharu, termasuk ketua lama. Sahkan penghantaran. Rekod rasmi kekal sehingga diluluskan.
5. Pentadbir membuka permohonan untuk menyemak cadangan dan profil asal. Untuk meluluskan, tandakan pengesahan kesan akaun dan masukkan kata laluan pentadbir semasa. Untuk menolak, isi sebab penolakan. Petugas dan ahli tidak boleh meluluskan. Jika rekod asal telah berubah, tolak permohonan lapuk dan hantar semula selepas semakan.

Permohonan pertukaran tidak boleh bertindih dengan permohonan profil/bantuan yang masih menunggu untuk isi rumah sama. Selesaikan permohonan itu dahulu. Semasa pertukaran menunggu, ahli tidak boleh menghantar perubahan profil atau bantuan baharu.

Selepas kelulusan, ketua lama berada dalam senarai keluarga. Alamat dan identiti isi rumah dikekalkan. Nombor telefon ketua baharu dimasukkan sendiri; maklumat majikan ketua lama tidak diwariskan kepada calon. Maklumat yang tidak tersedia dalam borang keluarga, seperti majikan ketua lama, kekal dalam salinan profil asal yang boleh dirujuk pentadbir melalui sejarah permohonan. Lengkapkan maklumat pekerjaan ketua baharu selepas pertukaran jika diperlukan.

**Akaun ketua lama dinyahaktif, pautan ahli dikosongkan dan sesi ditamatkan.** Akaun itu tidak menjadi akaun ketua baharu. Pentadbir perlu membuka **Akaun pengguna** untuk mencipta akaun berasingan atau memautkan akaun milik individu ketua baharu selepas mengesahkan identiti.

Bantuan terdahulu kekal dengan nama/tarikh lahir penerima asal. Nama isi rumah yang dipaparkan boleh mengikut ketua semasa. Gunakan sandaran penuh untuk menyimpan semua permohonan, sejarah pertukaran serta akaun. Rekod kematian tersedia melalui menu berasingan. Tuntutan khairat diurus melalui menu Khairat kematian.

## Lokasi rumah di Google Maps

Isi Latitud dan Longitud dalam Maklumat rumah & zon, contohnya `2.9492` dan `101.6785`. Apabila kedua-duanya sah, butang **Lihat di Google Maps** dipaparkan dan membuka lokasi dalam tab baharu. Simpan maklumat (atau hantar untuk kelulusan bagi ahli) untuk mengekalkan koordinat. Butang juga membolehkan semakan lokasi sebelum menyimpan. Pautan menghantar koordinat kepada Google Maps apabila ditekan dan memerlukan internet; tiada API key diperlukan. Koordinat ini merujuk rumah ahli, bukan rekod katalog zon/jenis rumah.

Dalam **Direktori ahli**, butang **Lihat di Google Maps** turut dipaparkan di bawah alamat apabila rekod mempunyai kedua-dua koordinat yang sah. Tekan untuk membuka lokasi tanpa membuka borang ahli.

## Rekod kematian

1. Buka **Rekod kematian**. Ahli hanya boleh menghantar dan melihat rekod isi rumah sendiri. Pentadbir/petugas memilih isi rumah daripada senarai.
2. Tekan **Tambah rekod kematian**. Pilih ahli utama atau ahli keluarga, isi tarikh kematian serta catatan/sumber maklumat untuk semakan. Tarikh tidak boleh mendahului tarikh lahir atau berada pada masa hadapan.
3. Tandakan pengesahan dan sahkan penghantaran. Rekod berstatus **Menunggu semakan** belum mengubah status rasmi atau akses akaun. Individu dengan permohonan menunggu atau kematian diluluskan tidak boleh dihantar sekali lagi.
4. Pentadbir membuka **Lihat / semak**. Untuk meluluskan, semak identiti, tarikh dan sumber maklumat, tandakan pengesahan kesan kepada akaun serta masukkan kata laluan pentadbir semasa. Untuk menolak, isi sebab penolakan. Petugas dan ahli tidak boleh membuat keputusan.
5. Gunakan penapis status dan carian untuk menyemak rekod. Permohonan ditolak boleh dihantar semula dengan maklumat yang betul. Papan pemuka pentadbir turut menyediakan bilangan rekod kematian menunggu semakan.

Selesaikan permohonan profil/pertukaran ketua yang menunggu sebelum menghantar rekod kematian. Jika nama, tarikh lahir atau kedudukan individu dalam isi rumah sudah berubah semasa semakan, pentadbir perlu menolak permohonan lapuk dan meminta penghantaran semula.

Selepas kelulusan, **Meninggal dunia** dipaparkan pada ahli utama dalam direktori dan pada maklumat ahli keluarga. Akaun ahli yang dipautkan kepada individu tersebut dinyahaktif dan sesinya ditamatkan. Sistem turut menghalang akaun individu itu daripada diaktifkan atau dilog masuk semula. Akaun pentadbir/petugas diurus berasingan; mereka bukan akaun portal yang dipautkan kepada rekod penduduk.

Profil, ahli keluarga dan rekod bantuan tidak dipadam. Status keahlian Aktif/Tidak aktif kekal berasingan daripada status kematian; jumlah keluarga/statistik sedia ada masih mengira rekod yang dikekalkan. Jika ketua meninggal dunia, pentadbir/petugas mengurus pengganti melalui **Pertukaran ketua**. Individu yang diluluskan meninggal dunia tidak boleh dipilih sebagai ketua baharu. Status kematian ketua lama kekal apabila menjadi rekod keluarga.

Kelulusan kematian tidak boleh dibatalkan atau disunting melalui borang ini; semak dengan teliti sebelum meluluskan. Fungsi pembetulan rekod kematian rasmi belum disediakan. Tuntutan khairat tersedia melalui menu berasingan. Simpan **sandaran penuh SQLite** untuk semua permohonan, keputusan dan akaun; JSON rekod komuniti tidak mengandungi rekod kematian.

## Khairat kematian

Menu **Khairat kematian** mengurus tuntutan dan rekod bayaran. Jenis khairat dan jumlah disediakan pentadbir melalui **Khairat kematian → Urus jenis & kadar khairat**. Pemohon memilih jenis yang berkenaan; kadar semasa disalin ke tuntutan.

### Menghantar tuntutan

1. Pastikan rekod kematian telah **Diluluskan** melalui menu Rekod kematian. Rekod yang masih menunggu/ditolak tidak boleh digunakan.
2. Buka **Khairat kematian → Tuntutan baharu**, pilih rekod kematian dan jenis khairat, lampirkan sijil kematian (PDF/JPG/PNG maksimum 5 MB), kemudian isi nama penuh waris/penerima bayaran, hubungan dengan si mati, telefon dan catatan tuntutan.
3. Tandakan pengesahan dan sahkan penghantaran. Ahli hanya boleh melihat/memohon untuk isi rumah sendiri; pentadbir/petugas boleh membantu menyediakan tuntutan.
4. Satu rekod kematian hanya boleh mempunyai satu tuntutan menunggu, diluluskan atau dibayar. Jika ditolak, baca catatan dan hantar tuntutan baharu dengan maklumat yang betul. Tuntutan yang dihantar tidak boleh disunting terus.

Jika ketua meninggal dunia dan akaunnya disekat, pentadbir/petugas boleh menyediakan tuntutan bagi waris. Selepas pengganti dilantik dan akaun disediakan, ketua baharu boleh melihat tuntutan isi rumah yang sama. Akaun orang yang meninggal dunia tidak perlu diaktifkan semula.

### Semakan pentadbir

Buka kad **Tuntutan khairat menunggu semakan** pada papan pemuka, atau buka menu Khairat kematian dan pilih status Menunggu semakan. Tekan ikon **Lihat / semak** untuk menyemak si mati, waris dan catatan.

Untuk meluluskan, muat turun dan semak sijil kematian serta kadar pada tuntutan. **Jumlah diluluskan (RM)** diisi mengikut kadar jenis khairat ketika tuntutan dihantar dan dikunci. Tandakan pengesahan dan isi kata laluan pentadbir semasa. Bagi rekod lama tanpa jenis, pentadbir masih memasukkan jumlah dengan maksimum dua tempat perpuluhan. Untuk menolak, nyatakan sebab penolakan. Hanya pentadbir boleh membuat keputusan. Status **Diluluskan · Belum dibayar** tidak bermaksud wang telah diserahkan.

### Merekod bayaran

1. Buat bayaran di luar sistem kepada waris/penerima yang dinyatakan, mengikut jumlah diluluskan. Aplikasi ini tidak memindahkan wang.
2. Pentadbir membuka tuntutan berstatus **Diluluskan · Belum dibayar**, kemudian mengisi tarikh bayaran, kaedah (Tunai/Pindahan bank/Cek), nombor rujukan transaksi/resit dan catatan jika perlu.
3. Tandakan pengesahan bahawa bayaran penuh telah dibuat dan masukkan kata laluan pentadbir semasa. Sahkan tindakan. Jumlah bayaran menggunakan jumlah diluluskan dan tidak boleh diubah pada borang bayaran.
4. Status bertukar kepada **Dibayar**. Tarikh, kaedah, rujukan dan pentadbir yang merekodkan bayaran dipaparkan dalam sejarah. Sistem menyekat rekod bayaran kedua untuk tuntutan sama.

Gunakan carian nama si mati/waris/ID dan penapis status. Ringkasan jumlah **Diluluskan belum dibayar** serta **Dibayar** mengikut rekod yang sedang ditapis. Rekod khairat diasingkan daripada bantuan biasa dan tidak menambah bilangan bantuan dalam direktori.

Fasa ini menyokong satu bayaran penuh bagi tuntutan, tanpa ansuran, pembatalan, suntingan kelulusan/bayaran atau pengiraan baki tabung/yuran ahli. Semak jumlah, waris dan rujukan sebelum mengesahkan. Semua borang dikunci semasa permintaan diproses. Gunakan **sandaran penuh SQLite** untuk memindahkan tuntutan, keputusan, bayaran dan akaun; JSON versi 8 tidak mengandungi jadual khairat.

## Keahlian khairat

Keahlian khairat meliputi **seluruh isi rumah** dan diperbaharui **setiap tahun**. Yuran dibayar di luar sistem; sistem merekod permohonan dan pengesahan bayaran.

Kad **Keahlian khairat** di bahagian atas halaman Khairat kematian memaparkan jubin ringkasan tahun semasa (Ahli aktif, Menunggu pengesahan, Tamat tempoh, Bukan ahli dan Yuran tahunan), diikuti tetapan yuran (Pentadbir) dan **Senarai permohonan** dengan penapis status dan carian. Ahli hanya melihat status isi rumah sendiri.

1. **Tetapkan yuran (Pentadbir):** buka **Khairat kematian → Keahlian khairat**, isi **Yuran keahlian tahunan (RM)** dan tekan **Simpan yuran**. Permohonan tidak boleh dihantar selagi yuran belum ditetapkan. Permohonan sedia ada mengekalkan yuran asal.
2. **Ahli memohon:** melalui menu Khairat kematian, tekan **Mohon / perbaharui keahlian**, pilih tahun semasa atau tahun hadapan, isi tarikh, kaedah dan nombor resit/rujukan bayaran, kemudian hantar.
3. **Petugas/Pentadbir merekod di kaunter:** tekan **Rekod permohonan keahlian** dan pilih ahli utama. Tahun lepas (sehingga 5 tahun) boleh direkod untuk sejarah. Pentadbir boleh menandakan *luluskan keahlian terus* jika yuran diterima sendiri.
4. **Pengesahan (Pentadbir):** permohonan menunggu muncul dalam senarai dan Pusat tugasan. Tekan **Sahkan bayaran & luluskan** selepas menyemak yuran, atau **Tolak** dengan sebab.

Status keahlian dalam lajur **Asnaf & khairat** di Direktori ahli dikira bagi tahun semasa: *Ahli khairat aktif*, *Menunggu pengesahan*, *Tamat tempoh* (pernah aktif tetapi belum diperbaharui) atau *Bukan ahli khairat*. Tuntutan khairat kematian bagi isi rumah yang bukan ahli aktif pada tahun kematian masih boleh dihantar, tetapi ditandakan dengan amaran untuk semakan pentadbir.

## Sijil kematian sebagai dokumen sokongan

Tuntutan khairat baharu wajib mempunyai sijil kematian dalam format **PDF, JPG/JPEG atau PNG**, maksimum **5 MB**. Semak fail yang dipilih sebelum menghantar. Sistem menyemak format/saiz fail; pentadbir tetap perlu menyemak kandungan dan kesahihan sijil.

Buka tuntutan melalui ikon Lihat / semak dan tekan **Muat turun sijil kematian**. Dokumen hanya boleh dimuat turun oleh pentadbir, petugas serta ahli daripada isi rumah tuntutan yang mempunyai akses Khairat. Dokumen tidak disediakan melalui pautan awam. Muat turun dicatat dalam sejarah tindakan.

Tuntutan lama yang masih menunggu dan belum mempunyai sijil menyediakan borang **Lampirkan sijil kematian** dalam paparan tuntutan. Sijil wajib dilampirkan sebelum kelulusan. Lampiran yang telah dihantar tidak boleh diganti melalui borang ini; jika tersilap semasa menunggu, pentadbir menolak dengan catatan dan pemohon menghantar tuntutan baharu. Rekod lama yang sudah diluluskan/dibayar dikekalkan tanpa mengubah keputusan atau mewajibkan penghantaran semula.

## Pengurusan jenis dan kadar khairat

Pentadbir membuka **Khairat kematian → Urus jenis & kadar khairat**, mengisi kod unik, nama, jumlah bayaran RM dan status Aktif. Contoh: kod `ASAS`, nama `Khairat kematian asas`; jumlah mengikut keputusan komuniti. Tiada jenis atau kadar sebenar dicipta secara automatik.

Tekan ikon Kemaskini untuk mengubah nama, kadar atau status. Kod kekal; nyahaktif jenis yang tidak lagi digunakan. Tuntutan baharu hanya menerima jenis aktif. Perubahan katalog tidak menukar nama/kadar yang telah disalin pada tuntutan sedia ada, termasuk yang masih menunggu. Pentadbir meluluskan mengikut kadar yang dipaparkan pada tuntutan itu. Satu rekod kematian masih terhad kepada satu tuntutan menunggu/diluluskan/dibayar, walaupun terdapat beberapa jenis khairat.

## Pengurusan akses modul Ahli dan Petugas

Buka **Tetapan sistem → Akses modul pengguna**, atau **Akaun pengguna → Tetapan akses modul pengguna**. Pilih peranan **Ahli** atau **Petugas**, tandakan modul yang dibenarkan, masukkan kata laluan pentadbir semasa dan sahkan penyimpanan.

Pilihan ini digunakan untuk **semua akaun dalam peranan yang dipilih**, bukan tetapan berasingan bagi setiap individu. Tetapan Ahli dan Petugas disimpan berasingan; mengubah satu peranan tidak mengubah peranan lain. Modul yang boleh ditetapkan ialah Profil/keluarga/bantuan sendiri, Aktiviti & hebahan, Pertanyaan, Notifikasi, Pertukaran ketua, Rekod kematian dan Khairat kematian. Profil, keluarga dan bantuan sendiri ialah satu pilihan kerana dikendalikan dalam portal yang sama.

Bagi **Petugas**, pilihan ialah Ahli & keluarga komuniti, Bantuan komuniti, Aktiviti & hebahan, Pertanyaan, Notifikasi, Pertukaran ketua, Rekod kematian dan Khairat. Direktori ahli dan bantuan boleh dibenarkan secara berasingan. Modul bantuan/pertukaran ketua/kematian masih menyediakan maklumat rujukan individu yang diperlukan untuk tugasan berkenaan walaupun direktori penuh disekat.

Pentadbir mengekalkan akses penuh; tetapan modul tidak memberi kuasa kelulusan, akaun pengguna, laporan, sandaran atau tetapan sistem kepada Petugas. Papan pemuka, tukar kata laluan dan log keluar sentiasa tersedia. Penyekatan modul berkuat kuasa pada permintaan seterusnya termasuk API dan dokumen. Ahli/Petugas perlu memuat semula pelayar untuk mengemas kini menu. Bahagian papan pemuka yang berkaitan turut disembunyikan. Rekod/permohonan tidak dipadam apabila akses dimatikan dan boleh dilihat semula selepas dibenarkan.

Jenis khairat, salinan kadar tuntutan, sijil dan tetapan akses memerlukan **sandaran penuh SQLite** untuk pemindahan lengkap. Sandaran JSON versi 8 tidak mengandungi data ini.

Akses Petugas sedia ada dikekalkan semasa naik taraf sehingga pentadbir mengubah pilihan. Jika modul bantuan dimatikan tetapi direktori dibenarkan, bilangan bantuan dan bahagian bantuan dalam borang ahli disembunyikan. Jika direktori dimatikan, ringkasan jumlah ahli pada papan pemuka turut disembunyikan. Notifikasi dan aktiviti yang dimatikan tidak dipaparkan melalui ringkasan papan pemuka.

Pengurusan **Jenis & kadar khairat** berada dalam bahagian boleh dikembangkan **Urus jenis & kadar khairat** pada skrin Khairat kematian, untuk Pentadbir sahaja. Tetapan sistem mengandungi pengurusan akses modul Ahli/Petugas.

## Kumpulan menu utama

Menu disusun dalam lima kumpulan:

| Kumpulan | Menu |
| --- | --- |
| Umum | Papan pemuka, Profil saya |
| Komuniti & Kebajikan | Ahli & isi rumah, Bantuan, Khairat kematian |
| Permohonan & Kelulusan | Permohonan ahli, Semakan perubahan, Pertukaran ketua, Rekod kematian |
| Maklumat & Komunikasi | Aktiviti & hebahan, Pertanyaan, Notifikasi |
| Pentadbiran | Akaun pengguna, Tetapan sistem, Katalog komuniti, Laporan, Sejarah tindakan |

Tekan nama kumpulan untuk membuka atau menutup senarai menu. Pada telefon, kumpulan menu yang dipilih dibuka secara automatik dan kumpulan lain diringkaskan. Pada komputer, kumpulan boleh dikembangkan mengikut keperluan; tatal menu sisi jika senarai panjang. Pengguna papan kekunci boleh menggunakan Tab untuk memilih tajuk kumpulan dan Enter/Space untuk membuka atau menutupnya.

Selepas menekan menu, **bar hijau nipis bergerak di bahagian atas skrin** dan menu yang ditekan menjadi pudar sehingga halaman siap dimuatkan. Tunggu bar tersebut hilang; tidak perlu menekan menu berulang kali. Tekanan berulang pada menu yang sedang dimuatkan diabaikan, dan jika anda menekan menu lain, halaman yang terakhir ditekan akan dipaparkan. Kali pertama sistem dibuka selepas lama tidak digunakan, pelayan mungkin mengambil masa beberapa saat untuk bermula.

Menu tetap mengikut peranan dan tetapan akses Ahli/Petugas. Kumpulan tanpa sebarang menu yang dibenarkan tidak dipaparkan. Tukar kata laluan dan Log keluar kekal di ruangan akaun. Pengurusan jenis/kadar khairat berada di dalam Khairat kematian dan hanya tersedia kepada Pentadbir.

## Sijil kematian dan tuntutan khairat

Semasa memilih **Tambah rekod kematian**, lampirkan sijil PDF, JPG atau PNG (maksimum 5 MB). Jika sijil belum tersedia, rekod boleh dihantar dahulu. Buka **Rekod kematian → Lihat / semak → Lampirkan sijil kematian** untuk menambahnya kemudian pada rekod menunggu atau diluluskan yang belum mempunyai sijil.

Selepas rekod kematian diluluskan, pilih rekod tersebut ketika membuat tuntutan khairat. Sijil pada rekod kematian digunakan semula tanpa muat naik berulang. Pentadbir boleh membaca tarikh, status dan catatan rekod kematian serta memuat turun sijil dari paparan semakan khairat. Jika rekod lama belum mempunyai sijil, borang khairat masih membenarkan muat naik.

Bagi tuntutan lama tanpa lampiran, buka **Khairat kematian → Lihat / semak → Muat naik sijil kematian**. Ini tersedia untuk tuntutan menunggu, diluluskan dan dibayar. Penambahan lampiran tidak mengubah keputusan, jumlah atau butiran bayaran. Sijil yang sudah dilampirkan tidak boleh ditindih melalui borang ini. Lampiran tuntutan lama dikekalkan.

Ahli hanya boleh mengakses sijil isi rumah sendiri melalui modul yang dibenarkan. Akaun individu yang telah meninggal kekal disekat; pentadbir atau akaun ahli aktif yang dipautkan kepada isi rumah berkenaan boleh mengurus lampiran. Dokumen disertakan dalam **Sandaran penuh sistem (SQLite)**; sandaran JSON bukan sandaran lampiran. Buat sandaran penuh sebelum memasang versi baharu, kekalkan direktori/volume data, kemudian bina dan mulakan semula aplikasi menggunakan kaedah pemasangan sedia ada.

## Bukti pembayaran khairat

Setiap bayaran baharu memerlukan **No. resit bayaran** dan **Lampiran resit bayaran** (PDF, JPG atau PNG, maksimum 5 MB), bersama tarikh, kaedah bayaran, pengesahan dan kata laluan pentadbir. No. resit menggunakan medan rujukan bayaran sedia ada; butiran transaksi tambahan boleh dicatat dalam Catatan bayaran. Bayaran direkodkan hanya setelah bayaran sebenar selesai di luar sistem. Sistem menyimpan bukti yang dimuat naik dan tidak mengesahkan ketulenan resit secara automatik.

Jika resit tiada atau tidak sah, status kekal Diluluskan · Belum dibayar. Lampiran, rekod bayaran, audit dan notifikasi disimpan dalam satu transaksi. Resit yang telah disimpan tidak boleh ditindih melalui borang bayaran.

Buka **Khairat kematian → Lihat / semak → Muat turun resit bayaran** untuk melihat bukti. Akses tertakluk kepada kebenaran modul; ahli hanya boleh memuat turun resit isi rumah sendiri. Bayaran lama dikekalkan dan ditandakan tanpa lampiran jika resit belum tersedia. Resit disertakan dalam **Sandaran penuh sistem (SQLite)**, bukan sandaran JSON. Buat sandaran penuh sebelum pemasangan dan kekalkan direktori/volume data sedia ada.

## Keselamatan akaun dan pusat tugasan

Buka **Umum → Keselamatan akaun** untuk menyediakan 2FA dan menamatkan sesi lain. Pentadbir boleh membuka **Permohonan & Kelulusan → Pusat tugasan** untuk menyemak usia permohonan dan menetapkan pegawai. Panduan pemasangan kunci penyulitan, kod pemulihan, had sesi dan penggunaan: [PANDUAN-KESELAMATAN.md](PANDUAN-KESELAMATAN.md). Buat sandaran penuh sebelum menaik taraf.

## Zon kubur dan nombor batu nisan

Borang **Rekod kematian → Tambah rekod kematian** mempunyai medan pilihan **Zon kubur** dan **Nombor batu nisan**, setiap satu maksimum 100 aksara. Contoh: `Zon A` dan `0012-A`. Nombor batu nisan disimpan sebagai teks supaya sifar awal, huruf dan tanda sempang dikekalkan. Zon ini merujuk kepada kawasan perkuburan, berasingan daripada zon kediaman komuniti.

Maklumat dipaparkan dalam **Lihat / semak**. Carian senarai rekod kematian juga menerima zon kubur dan nombor batu nisan. Rekod lama memaparkan **Belum diisi** sehingga dilengkapkan.

Pentadbir boleh membuka **Lihat / semak → Kemas kini maklumat perkuburan** untuk melengkapkan atau membetulkan kedua-dua medan pada rekod menunggu atau diluluskan. Ahli dan petugas boleh mengisi semasa menghantar rekod baharu, tetapi kemas kini selepas penghantaran terhad kepada pentadbir dan diaudit. Perubahan serentak ditolak jika versi maklumat perkuburan sudah berubah. Perubahan ini tidak mengubah keputusan kematian, kelayakan akaun, tuntutan khairat atau bayaran.

Naik taraf menambah medan kosong tanpa meneka atau memadam maklumat lama. Buat sandaran penuh sebelum pemasangan, kekalkan direktori/volume data dan mulakan semula aplikasi. Maklumat perkuburan disertakan dalam sandaran penuh SQLite. Fungsi ini tidak memerlukan pengaktifan 2FA.

### Pilihan zon kubur

Dalam borang Tambah rekod kematian dan Kemas kini maklumat perkuburan, pilih **Zon A, Zon B, Zon C, Zon D, Zon E atau Zon F** melalui senarai pilihan. Pilih **Belum ditentukan** jika zon belum diketahui; medan ini kekal pilihan. Nombor batu nisan diisi seperti biasa. Nilai zon lama di luar enam pilihan kekal dipaparkan sebagai pilihan bertanda **(rekod lama)** ketika disunting, supaya menyimpan nombor batu nisan tidak memadam zon asal. Pentadbir boleh menukarnya kepada zon yang betul selepas semakan.

### Lampiran permit kubur

Dalam **Rekod kematian → Tambah rekod kematian**, pilih fail pada medan **Permit kubur**. Sijil kematian dan permit kubur ialah dua lampiran berasingan; setiap fail menerima PDF, JPG atau PNG sehingga 5 MB. Kedua-duanya boleh dihantar serentak. Zon kubur dipilih daripada Zon A hingga Zon F.

Jika permit belum tersedia semasa penghantaran, buka **Lihat / semak → Lampirkan permit kubur** kemudian. Ahli boleh melampirkan permit bagi isi rumah sendiri; Pentadbir dan Petugas mengikut akses modul Rekod kematian. Rekod mesti berstatus menunggu semakan atau diluluskan dan belum mempunyai permit. Rekod ditolak tidak menerima tambahan permit. Lampiran sedia ada tidak boleh ditindih atau dipadam melalui fungsi ini.

Selepas disimpan, pilih **Muat turun permit kubur** dalam maklumat rekod. Muat naik tambahan dan muat turun direkodkan dalam sejarah tindakan. Permit tidak menggantikan sijil kematian untuk tuntutan khairat; kelulusan rekod dan bayaran tidak berubah ketika permit ditambah. Jika akaun individu telah disekat selepas kelulusan kematian, dapatkan bantuan pentadbir atau pengguna isi rumah yang masih mempunyai akses.

Permit disimpan dalam SQLite dan disertakan dalam **sandaran penuh sistem**; eksport JSON tidak merangkuminya. Ambil sandaran penuh sebelum naik taraf, kekalkan direktori/volume data dan mulakan semula aplikasi. Jadual permit dicipta secara automatik; rekod lama dipaparkan tanpa permit sehingga dilampirkan. Fungsi ini tidak memerlukan pengaktifan 2FA.

Bagi hosting, had badan permintaan aplikasi untuk penghantaran rekod baharu ialah 16 MiB, bagi menampung dua lampiran 5 MB dalam JSON/base64. Konfigurasi Caddy diselaraskan kepada 17 MB; semak juga had proxy/Passenger/cPanel penyedia hosting (sekurang-kurangnya 16 MiB). Had setiap fail kekal 5 MB dan kandungan fail disemak sebelum disimpan.

### Pelapor kematian dan akaun penghantar

Borang rekod kematian baharu memerlukan **pelapor / waris yang melaporkan** serta **Hubungan pelapor dengan si mati**. Pilih pelapor melalui dropdown rekod isi rumah; nama diisi daripada individu yang dipilih dan disahkan semula oleh pelayan. Sistem tidak mengisi nama pelapor daripada nama akaun yang log masuk. Pilihan **Lain-lain / tidak tersenarai** membenarkan nama orang luar dimasukkan; untuk nama manual, nama si mati selepas penyeragaman huruf besar/kecil dan ruang ditolak.

Paparan semakan membezakan tiga perkara: nama si mati, pelapor/waris sebenar dan **Akaun penghantar (rekod sistem)**. Akaun penghantar menunjukkan akaun yang digunakan ketika rekod dihantar; ia bukan pengesahan identiti orang yang melaporkan. Dalam tuntutan khairat, nama akaun turut dilabel **Akaun penghantar tuntutan**, berasingan daripada waris/penerima bayaran.

Rekod lama tidak mempunyai maklumat pelapor yang berasingan. Sistem memaparkan **Maklumat pelapor belum direkodkan**, tanpa menyalin nama akaun atau meneka nama waris. Pentadbir boleh membuka **Lihat / semak → Betulkan maklumat pelapor** pada rekod menunggu atau diluluskan, mengisi nama serta hubungan yang telah disahkan, kemudian memilih **Simpan maklumat pelapor**. Ahli dan Petugas tidak boleh membetulkan maklumat selepas penghantaran. Rekod ditolak tidak menerima pembetulan ini.

Pembetulan diaudit bersama nilai sebelum/selepas dan dilindungi daripada perubahan serentak. Akaun penghantar asal, status kelulusan kematian, lampiran sijil/permit, zon kubur, nombor batu nisan dan bayaran dikekalkan. Maklumat pelapor disertakan dalam sandaran penuh SQLite. Naik taraf menambah medan kosong secara automatik; sandarkan sistem dahulu dan mulakan semula aplikasi dengan direktori data asal.

### Dropdown pelapor daripada isi rumah

Dropdown **Pilih pelapor daripada isi rumah** tersedia pada borang rekod baharu dan pembetulan pelapor oleh pentadbir. Senarai menggunakan isi rumah semasa, termasuk ketua dan ahli keluarga berdaftar. Si mati serta individu yang mempunyai rekod kematian menunggu/diluluskan dikecualikan. Individu daripada isi rumah lain tidak boleh dipautkan melalui pilihan keluarga.

Hubungan juga dipilih melalui dropdown. Apabila si mati ialah ketua isi rumah semasa, hubungan sedia ada keluarga dicadangkan dan masih perlu disemak. Jika si mati ialah ahli keluarga lain, pilih hubungan kepada si mati sendiri; hubungan dalam profil asal merujuk kepada ketua isi rumah dan tidak boleh dianggap sama. Menukar individu si mati mengosongkan pilihan pelapor untuk semakan semula. Pilih Lain-lain pada hubungan untuk menyatakan hubungan khusus.

Gunakan **Lain-lain / tidak tersenarai** bagi waris belum didaftarkan, jiran, petugas atau pelapor di luar senarai. Isi nama dan hubungan sebenar. Rekod pelapor lama dikekalkan sebagai maklumat tersimpan tanpa dipadankan secara automatik berdasarkan nama. Jika pelapor yang pernah dipilih sudah tiada dalam isi rumah atau tidak lagi layak, nama lama kekal untuk semakan dalam pilihan Lain-lain; pentadbir perlu mengesahkan sebelum menyimpan semula.

Identiti individu yang dipilih serta nama/hubungan ketika disimpan disertakan dalam sandaran penuh. Perubahan nama atau isi rumah kemudian tidak menukar rekod sejarah secara automatik. Naik taraf menambah medan identiti pelapor kosong tanpa memadankan rekod lama secara andaian.
