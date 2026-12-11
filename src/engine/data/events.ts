import { GameEvent } from '../types';
import { CALLBACK_EVENTS } from './callbacks';
import { ADULT_EVENTS } from './eventsAdult';
import { EARLY_EVENTS } from './eventsEarly';

export const EVENTS: GameEvent[] = [...EARLY_EVENTS, ...ADULT_EVENTS];
export const ALL_EVENTS_BY_ID: Record<string, GameEvent> = Object.fromEntries(
  [...EVENTS, ...CALLBACK_EVENTS].map((e) => [e.id, e])
);

export { CALLBACK_EVENTS };

/**
 * Strictly stage-isolated ambient flavor logs (P0-1).
 * Balita (0-3) NEVER gets school, kelereng, or exam flavor text!
 */
export const AMBIENT_LOGS_BY_STAGE: Record<
  'balita' | 'pra_sd' | 'sd' | 'smp' | 'sma' | 'kuliah' | 'dewasa' | 'lansia',
  string[]
> = {
  balita: [
    'Mulai belajar membalikkan badan dan tertawa keras saat diajak cilukba.',
    'Tumbuh gigi pertama membuatmu rewel semalaman namun makin lucu saat tersenyum.',
    'Berhasil melangkah tertatih-tatih di ruang tamu sambil disorak gembira seisi rumah.',
    'Mengucapkan kata pertama dengan jelas dan langsung jadi topik hangat keluarga.',
    'Asyik menyusun cangkir plastik warna-warni di karpet ruang keluarga.',
    'Tidur siang pulas ditemani suara hujan deras dan kipas angin pelan.',
    'Menunjuk-nunjuk kucing komplek yang lewat di depan pagar dengan penuh rasa ingin tahu.',
    'Makan bubur hangat sambil bertepuk tangan setiap mendengar lagu anak.',
  ],
  pra_sd: [
    'Mencoret-coret buku gambar dengan penuh imajinasi tentang awan dan pesawat.',
    'Senang diajak jalan sore mengelilingi taman komplek mencari kupu-kupu.',
    'Belajar mengikat tali sepatu sendiri meski masih butuh bantuan di simpul akhir.',
    'Menyanyikan lagu anak-anak sepanjang perjalanan di boncengan motor.',
    'Hafal nama-nama warna dan mulai penasaran membaca tulisan papan toko.',
    'Bermain rumah-rumahan dari kardus bekas di teras bersama anak tetangga.',
  ],
  sd: [
    'Berlari pulang sekolah melewati gerbang sambil bercerita tentang pelajaran hari ini.',
    'Sore hari bermain layangan di tanah lapang hingga adzan maghrib berkumandang.',
    'Menyampul buku tulis baru dengan kertas cokelat menjelang semester baru.',
    'Jajan pentol kuah pedas sepulang pramuka bareng teman satu regu.',
    'Berlatih mencongak perkalian di ruang tamu sebelum jadwal ulangan.',
    'Mewarnai peta pulau-pulau Nusantara untuk tugas pelajaran geografi.',
  ],
  smp: [
    'Pulang sekolah sambil membahas musik dan gim terbaru bersama geng kelas.',
    'Mengisi akhir pekan dengan mengerjakan tugas kliping di rumah teman.',
    'Menikmati semangkuk mie rebus hangat saat hujan deras seusai latihan ekskul.',
    'Mulai aktif di kegiatan sekolah dan mengenal banyak teman lintas kelas.',
    'Begadang sebentar menyelesaikan poster mading sebelum hari perlombaan.',
    'Bersepeda sore keliling jalanan kota mencari jajanan baru.',
  ],
  sma: [
    'Duduk lama di warung kopi dekat sekolah membahas rencana kuliah dan masa depan.',
    'Berlatih presentasi bersama teman sekelas menjelang ujian praktik.',
    'Mengikuti kegiatan angkatan yang membuat masa putih abu-abu penuh cerita.',
    'Menyusun catatan ringkas untuk persiapan ujian akhir semester.',
    'Berjalan santai di koridor sekolah sambil bercanda saat jam istirahat.',
    'Mencari referensi jurusan kuliah dan profesi impian di perpustakaan.',
  ],
  kuliah: [
    'Menghabiskan sore di perpustakaan kampus dikelilingi tumpukan jurnal dan kopi.',
    'Berbagi makan malam hemat akhir bulan bersama teman-teman kos.',
    'Berdiskusi panjang di kantin fakultas soal proyek tugas besar semester ini.',
    'Menghadiri seminar umum kampus yang membuka wawasan baru soal dunia kerja.',
    'Begadang merapikan slide presentasi kelompok sebelum kelas pagi.',
    'Menikmati jeda antar-semester dengan mengunjungi tempat baru yang terjangkau.',
  ],
  dewasa: [
    'Menembus kemacetan jam pulang sambil mendengarkan daftar lagu favorit.',
    'Menata ulang anggaran bulanan dan mengecek perkembangan tabungan di akhir pekan.',
    'Menikmati akhir pekan yang tenang dengan istirahat cukup setelah pekan yang padat.',
    'Bertemu kenalan lama secara tak sengaja di pusat kota dan saling bertukar kabar.',
    'Menyempatkan olahraga ringan pagi hari sebelum kesibukan harian dimulai.',
    'Merenungkan langkah karier beberapa tahun ke depan sambil menyeduh kopi.',
    'Membereskan rumah dan menyingkirkan barang lama yang sudah tidak terpakai.',
    'Mencoba resep masakan baru di rumah untuk menghemat pengeluaran makan.',
  ],
  lansia: [
    'Menikmati teh hangat pagi di teras rumah sambil membaca kabar harian.',
    'Jalan santai mengelilingi taman komplek menyapa tetangga yang ramah.',
    'Merawat pot tanaman hias yang mulai berbunga di halaman depan.',
    'Membuka album foto lama sambil tersenyum mengenang perjalanan panjang hidupmu.',
    'Mendengarkan siaran radio klasik saat sore hujan turun perlahan.',
    'Menulis catatan kecil berisi nasihat kehidupan untuk generasi berikutnya.',
  ],
};
