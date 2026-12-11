import { ALL_EVENTS_BY_ID, AMBIENT_LOGS_BY_STAGE, EVENTS } from './data/events';
import { rngFloat, rngPick } from './rng';
import { CharacterState, EventCondition, GameEvent, LifeStage } from './types';

export function getCareerModeQuick(careerId: string | null): 'none' | 'ojol' | 'mandiri' | 'kantor' {
  if (!careerId) return 'none';
  if (careerId === 'ojol') return 'ojol';
  if (careerId === 'seller' || careerId === 'kreator' || careerId === 'founder' || careerId === 'ormas') return 'mandiri';
  return 'kantor';
}

export function getCurrentLifeStages(s: CharacterState): Set<LifeStage> {
  const stages = new Set<LifeStage>();
  if (s.prisonYearsLeft > 0) {
    stages.add('penjara');
    return stages;
  }
  if (s.age <= 3) {
    stages.add('balita');
    return stages;
  }
  if (s.age <= 5) {
    stages.add('pra_sd');
    return stages;
  }
  if (s.educationStage === 'sd' && s.age <= 11) {
    stages.add('sd');
    return stages;
  }
  if (s.educationStage === 'smp' && s.age <= 14) {
    stages.add('smp');
    return stages;
  }
  if (s.educationStage === 'sma' && s.age <= 17) {
    stages.add('sma');
    return stages;
  }
  if (s.educationStage === 'kuliah') {
    stages.add('kuliah');
    stages.add('kerja_awal'); // college students 18+ can also experience young adult life events
    return stages;
  }
  if (s.isRetired || s.age >= 60) {
    stages.add('pensiun');
    if (s.age <= 65 && !s.isRetired) stages.add('paruh_baya');
    return stages;
  }
  if (s.age >= 48) {
    stages.add('paruh_baya');
    if (s.age <= 55) stages.add('karier_mapan');
    return stages;
  }
  if (s.age >= 33) {
    stages.add('karier_mapan');
    if (s.age <= 38) stages.add('kerja_awal');
    return stages;
  }
  stages.add('kerja_awal');
  return stages;
}

export function matchesEventCondition(s: CharacterState, when?: EventCondition): boolean {
  if (!when) return true;
  const hasPartner = s.npcs.some((n) => n.alive && (n.role === 'pdkt' || n.role === 'pacar' || n.role === 'tunangan' || n.role === 'pasangan'));
  const isMarried = s.npcs.some((n) => n.alive && n.role === 'pasangan');
  const hasChild = s.npcs.some((n) => n.alive && n.role === 'anak');
  const mode = getCareerModeQuick(s.careerId);

  if (when.requirePrison && s.prisonYearsLeft <= 0) return false;
  if (!when.requirePrison && s.prisonYearsLeft > 0) return false;
  if (when.requireWorking && !s.careerId) return false;
  if (when.requireUnemployed && s.careerId) return false;
  if (when.careerModes && (mode === 'none' || !when.careerModes.includes(mode))) return false;
  if (when.careerIds && (!s.careerId || !when.careerIds.includes(s.careerId))) return false;
  if (when.requireViralMin !== undefined && s.stats.viral < when.requireViralMin) return false;
  if (when.requirePartner && !hasPartner) return false;
  if (when.requireSingle && hasPartner) return false;
  if (when.requireMarried && !isMarried) return false;
  if (when.requireChild && !hasChild) return false;
  if (when.requireProperty && s.properties.length === 0) return false;
  if (when.requireDebt && s.debt <= 0) return false;
  if (when.requireCollege && s.educationStage !== 'kuliah') return false;
  if (when.requireSchool && !['sd', 'smp', 'sma'].includes(s.educationStage)) return false;
  if (when.requireCityIds && !when.requireCityIds.includes(s.cityId)) return false;
  if (when.requireFlag && !s.flags[when.requireFlag]) return false;
  if (when.forbidFlag && s.flags[when.forbidFlag]) return false;

  if (when.minStat) {
    for (const [k, minVal] of Object.entries(when.minStat)) {
      if (minVal !== undefined && s.stats[k as keyof typeof s.stats] < minVal) return false;
    }
  }
  if (when.maxStat) {
    for (const [k, maxVal] of Object.entries(when.maxStat)) {
      if (maxVal !== undefined && s.stats[k as keyof typeof s.stats] > maxVal) return false;
    }
  }
  return true;
}

function isEventEligible(s: CharacterState, ev: GameEvent, allowedStages: Set<LifeStage>, pickedThisYear: Set<string>): boolean {
  if (pickedThisYear.has(ev.id)) return false;
  if (s.age < ev.minAge || s.age > ev.maxAge) return false;
  if (!ev.isCallback && !allowedStages.has(ev.stage)) return false;

  // Strict no-repeat & cooldown rules
  const lastAge = s.eventHistory?.[ev.id];
  if (lastAge !== undefined) {
    if (ev.onceOnly) return false;
    const minCd = Math.max(5, ev.cooldown ?? 5);
    if (s.age - lastAge < minCd) return false;
  }
  if (s.lastYearEventIds?.includes(ev.id)) return false;

  // Prison isolation
  if (s.prisonYearsLeft > 0 && !ev.when?.requirePrison && !ev.isCallback) return false;
  if (s.prisonYearsLeft === 0 && ev.when?.requirePrison) return false;

  return matchesEventCondition(s, ev.when);
}

function weightedPick(s: CharacterState, pool: GameEvent[]): GameEvent {
  const total = pool.reduce((sum, ev) => sum + Math.max(1, ev.weight ?? 10), 0);
  let r = rngFloat(s) * total;
  for (const ev of pool) {
    r -= Math.max(1, ev.weight ?? 10);
    if (r <= 0) return ev;
  }
  return pool[pool.length - 1];
}

/**
 * Generates repeatable stage-safe fallback choice event ONLY if the rich authored pool
 * is temporarily exhausted by cooldowns in a given year, so density >= 85% across ages 4-60
 * while strictly respecting age range & never repeating consecutive years!
 */
const DYNAMIC_STAGE_EVENTS: GameEvent[] = [
  {
    id: 'dyn_sd_kerja_bakti',
    tag: 'KEGIATAN SD',
    category: 'life',
    stage: 'sd',
    minAge: 6,
    maxAge: 11,
    cooldown: 5,
    onceOnly: false,
    weight: 4,
    title: 'Jumat Bersih & Menghias Kelas SD',
    body: 'Wali kelas mengajak seluruh murid merapikan pojok baca dan menanam bunga di pot depan kelas.',
    choices: [
      { id: 'aktif_hias', label: 'Semangat menata buku dan menyiram pot', hint: 'Menyehatkan · melatih tanggung jawab', tone: 'primary', effects: { disiplin: 4, karma: 4, bahagia: 4, logText: 'Kelasmu terpilih sebagai kelas terbersih bulan ini!' } },
      { id: 'ngobrol_santai', label: 'Bantu seperlunya sambil bercanda dengan teman', hint: 'Santai & menyenangkan', effects: { bahagia: 5, karisma: 3, logText: 'Pekerjaan selesai diiringi banyak tawa.' } },
    ],
  },
  {
    id: 'dyn_smp_lomba_kelas',
    tag: 'KEGIATAN SMP',
    category: 'life',
    stage: 'smp',
    minAge: 12,
    maxAge: 14,
    cooldown: 5,
    onceOnly: false,
    weight: 4,
    title: 'Pekan Olahraga & Seni Antar-Kelas',
    body: 'Kelasmu butuh perwakilan untuk lomba cerdas tangkas dan estafet menjelang pembagian rapor.',
    choices: [
      { id: 'maju_wakil', label: 'Ajukan diri mewakili kelas di lapangan', hint: 'Menguji fisik & percaya diri', tone: 'primary', effects: { sehat: 4, karisma: 5, bahagia: 6, logText: 'Sorakan teman sekelas membuatmu makin bersemangat!' } },
      { id: 'jadi_suporter', label: 'Pimpin barisan suporter di pinggir lapangan', hint: 'Seru & akrab', effects: { bahagia: 6, karisma: 4, logText: 'Suaramu hampir habis tapi kekompakan kelas makin terasa.' } },
    ],
  },
  {
    id: 'dyn_sma_try_out',
    tag: 'PERSIAPAN SMA',
    category: 'career',
    stage: 'sma',
    minAge: 15,
    maxAge: 17,
    cooldown: 5,
    onceOnly: false,
    weight: 4,
    title: 'Tryout Evaluasi Semester Bersama',
    body: 'Sekolah mengadakan ujian simulasi serentak untuk mengukur kesiapan akademik tiap siswa.',
    choices: [
      { id: 'siapkan_matang', label: 'Kurangi main dua hari untuk fokus latihan soal', hint: 'Mengasah kecerdasan · sedikit melelahkan', tone: 'primary', effects: { pintar: 5, disiplin: 4, stres: 3, logText: 'Hasil simulasi menunjukkan grafik nilaimu terus menanjak.' } },
      { id: 'kerjakan_santai', label: 'Hadapi dengan santai mengandalkan pemahaman harian', hint: 'Bebas stres · hasil standar', effects: { stres: -3, bahagia: 3, logText: 'Kamu mengerjakan soal dengan kepala dingin tanpa panik.' } },
    ],
  },
  {
    id: 'dyn_dewasa_anggaran',
    tag: 'KEHIDUPAN DEWASA',
    category: 'money',
    stage: 'kerja_awal',
    minAge: 18,
    maxAge: 38,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Ajakan Liburan Singkat Akhir Pekan Bareng Teman',
    body: 'Lingkaran pertemananmu merencanakan perjalanan dua hari ke luar kota. Biayanya lumayan, tapi rutinitas belakangan ini juga terasa melelahkan.',
    choices: [
      { id: 'ikut_liburan', label: 'Ikut berangkat demi melepas penat', hint: 'Keluar uang · stres turun dan bahagia naik', tone: 'primary', effects: { cash: -1_600_000, bahagia: 10, stres: -12, karisma: 3, logText: 'Udara segar dan obrolan panjang mengisi ulang tenagamu untuk bulan-bulan berikutnya.' } },
      { id: 'hemat_di_kota', label: 'Tolak halus dan pilih istirahat hemat di kota', hint: 'Tabungan aman · istirahat ringan', effects: { disiplin: 4, sehat: 3, stres: -4, logText: 'Kamu mengisi akhir pekan dengan tidur cukup dan merapikan rencana keuangan.' } },
    ],
  },
  {
    id: 'dyn_dewasa_seminar',
    tag: 'PENGEMBANGAN DIRI',
    category: 'career',
    stage: 'kerja_awal',
    minAge: 19,
    maxAge: 45,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Undangan Lokakarya Keterampilan Profesional',
    body: 'Komunitas praktisi di kotamu menggelar lokakarya intensif akhir pekan dengan pembicara berpengalaman.',
    choices: [
      { id: 'hadir_aktif', label: 'Daftar, hadir penuh, dan aktif bertanya', hint: 'Biaya registrasi · menambah ilmu dan koneksi', tone: 'primary', effects: { cash: -950_000, pintar: 5, karisma: 5, disiplin: 3, logText: 'Kamu pulang membawa wawasan praktis dan beberapa kontak berharga.' } },
      { id: 'belajar_mandiri', label: 'Pelajari materinya dari sumber gratis di rumah', hint: 'Hemat biaya · peningkatan lebih bertahap', effects: { pintar: 3, disiplin: 3, logText: 'Kamu mencatat poin-poin penting secara mandiri sambil menyeduh kopi.' } },
    ],
  },
  {
    id: 'dyn_dewasa_tagihan_darurat',
    tag: 'KEJADIAN TAK TERDUGA',
    category: 'money',
    stage: 'kerja_awal',
    minAge: 18,
    maxAge: 58,
    cooldown: 6,
    onceOnly: false,
    weight: 5,
    title: 'Peralatan Utama Mendadak Rusak Jelang Tanggal Tua',
    body: 'Ponsel atau laptop andalanmu mendadak mati total saat sedang dibutuhkan untuk urusan penting.',
    choices: [
      { id: 'servis_resmi', label: 'Bawa ke pusat servis resmi agar awet', hint: 'Biaya sedang · hasil terjamin', tone: 'primary', effects: { cash: -1_750_000, stres: 3, logText: 'Teknisi resmi memperbaiki komponennya dalam dua hari dan perangkat kembali normal.' } },
      {
        id: 'servis_pinggir',
        label: 'Coba bengkel murah dekat rumah',
        hint: 'Lebih hemat · ada risiko perbaikan kurang awet',
        roll: {
          baseChance: 0.58,
          stat: 'pintar',
          statWeight: 0.004,
          success: { cash: -650_000, bahagia: 4, logText: 'Beruntung! Teknisi lokal itu piawai dan ongkosnya jauh lebih hemat.' },
          fail: { cash: -2_200_000, stres: 8, bahagia: -4, logText: 'Ternyata komponen lain ikut bermasalah sehingga kamu harus keluar biaya dua kali.' },
        },
      },
    ],
  },
  {
    id: 'dyn_mapan_networking',
    tag: 'JEJARING MAPAN',
    category: 'career',
    stage: 'karier_mapan',
    minAge: 33,
    maxAge: 58,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Jamuan Makan Malam Forum Profesional Kota',
    body: 'Kamu diundang menghadiri jamuan lintas industri yang dihadiri para pengambil keputusan dan pemilik usaha.',
    choices: [
      {
        id: 'hadir_jejaring',
        label: 'Hadir dan bangun percakapan strategis',
        hint: 'Biaya jamuan · membuka peluang proyek atau reputasi',
        tone: 'primary',
        roll: {
          baseChance: 0.65,
          stat: 'karisma',
          statWeight: 0.005,
          success: { cash: 4_500_000, karisma: 6, performanceDelta: 6, bahagia: 6, logText: 'Obrolanmu berujung pada tawaran konsultasi singkat yang menguntungkan!' },
          fail: { cash: -1_200_000, karisma: 3, logText: 'Belum ada proyek langsung, tapi kartu namamu kini tersebar di lingkaran penting.' },
        },
      },
      { id: 'makan_keluarga', label: 'Pilih pulang makan malam hangat di rumah', hint: 'Menurunkan stres · dekat dengan keluarga', effects: { bahagia: 6, stres: -6, logText: 'Makan malam tenang di rumah terasa jauh lebih berharga daripada basa-basi formal.' } },
    ],
  },
  {
    id: 'dyn_mapan_sosial',
    tag: 'KEPEDULIAN',
    category: 'life',
    stage: 'karier_mapan',
    minAge: 33,
    maxAge: 62,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Penggalangan Dana Renovasi Perpustakaan Lingkungan',
    body: 'Warga sekitar menghimpun sumbangan untuk memperbaiki taman bacaan anak di dekat komplek.',
    choices: [
      { id: 'donasi_buku', label: 'Sumbang dana dan beberapa rak buku layak baca', hint: 'Keluar uang · karma & kepuasan batin tinggi', tone: 'primary', effects: { cash: -2_000_000, karma: 10, bahagia: 8, stres: -4, logText: 'Anak-anak sekitar tampak antusias membaca di ruang yang kini terang dan bersih.' } },
      { id: 'bantu_tenaga', label: 'Bantu tenaga merapikan katalog di akhir pekan', hint: 'Hemat biaya · tetap bermanfaat', effects: { karma: 7, bahagia: 5, sehat: -2, logText: 'Akhir pekan penuh makna bersama para relawan warga.' } },
    ],
  },
  {
    id: 'dyn_paruh_evaluasi',
    tag: 'KESEIMBANGAN HIDUP',
    category: 'life',
    stage: 'paruh_baya',
    minAge: 48,
    maxAge: 65,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Momen Menata Ulang Prioritas di Usia Matang',
    body: 'Rutinitas yang cepat membuatmu ingin berhenti sebentar dan menentukan fokus utama tahun ini.',
    choices: [
      { id: 'fokus_kesehatan', label: 'Prioritaskan kebugaran dan cek kesehatan menyeluruh', hint: 'Biaya medis ringan · perkuat kesehatan jangka panjang', tone: 'primary', effects: { cash: -1_800_000, sehat: 10, stres: -7, logText: 'Hasil pemeriksaan rapi dan kamu merasa lebih bugar menghadapi tahun mendatang.' } },
      { id: 'fokus_aset', label: 'Tinjau ulang seluruh tabungan dan rencana hari tua', hint: 'Mengasah kesiapan finansial', effects: { pintar: 4, disiplin: 6, stres: -3, logText: 'Catatan keuanganmu kini jauh lebih tertata dan tenang.' } },
    ],
  },
  {
    id: 'dyn_pensiun_hobi',
    tag: 'HARI TUA BERMAKNA',
    category: 'life',
    stage: 'pensiun',
    minAge: 58,
    maxAge: 98,
    cooldown: 5,
    onceOnly: false,
    weight: 5,
    title: 'Mengisi Hari dengan Hobi Baru di Masa Pensiun',
    body: 'Banyak waktu luang di pagi dan sore hari membuatmu ingin menyalurkan minat lama yang dulu selalu tertunda karena kesibukan.',
    choices: [
      { id: 'berkebun_hobi', label: 'Mulai berkebun hidroponik atau melukis di rumah', hint: 'Biaya perlengkapan ringan · menenangkan pikiran', tone: 'primary', effects: { cash: -800_000, bahagia: 10, stres: -9, sehat: 4, logText: 'Melihat hasil panen kecil di teras sendiri menghadirkan kebahagiaan sederhana.' } },
      { id: 'komunitas_baca', label: 'Gabung kelompok diskusi buku & catur lingkungan', hint: 'Gratis · menjaga ketajaman pikiran', effects: { pintar: 4, bahagia: 8, karisma: 4, stres: -6, logText: 'Pertandingan catur sore di pos warga selalu penuh gelak tawa.' } },
    ],
  },
];

const FULL_POOL: GameEvent[] = [...EVENTS, ...DYNAMIC_STAGE_EVENTS];

/**
 * Selects 0-3 choice events for the new year according to P0-1 rules:
 * - Age 0-3: flavor only (0 choice events)
 * - Age 4-17: 1 choice event (+ callback if due -> up to 2)
 * - Age 18-65: 1-2 choice events (up to 3 when a delayed callback triggers)
 * - Age 66+: 1 choice event (plus due callbacks)
 * Strictly enforces: minAge/maxAge, stage isolation, onceOnly no-repeat, cooldown >= 5, no consecutive repeats.
 */
export function pickEventsForYear(s: CharacterState): GameEvent[] {
  if (s.age <= 3) return [];

  const picked: GameEvent[] = [];
  const pickedIds = new Set<string>();
  const allowedStages = getCurrentLifeStages(s);

  // 1. Check due delayed callbacks first!
  const remainingCallbacks = [];
  for (const cb of s.pendingCallbacks ?? []) {
    if (s.age >= cb.triggerAge && picked.length < 2) {
      const ev = ALL_EVENTS_BY_ID[cb.callbackId];
      if (
        ev &&
        s.age >= ev.minAge &&
        s.age <= ev.maxAge &&
        s.eventHistory?.[ev.id] === undefined &&
        !pickedIds.has(ev.id)
      ) {
        picked.push(ev);
        pickedIds.add(ev.id);
        continue;
      }
    }
    // Drop expired callbacks past maxAge so queue stays clean
    const evCheck = ALL_EVENTS_BY_ID[cb.callbackId];
    if (!evCheck || s.age <= evCheck.maxAge) {
      remainingCallbacks.push(cb);
    }
  }
  s.pendingCallbacks = remainingCallbacks;

  // Determine target event count for this year
  let targetCount = 1;
  if (s.age >= 18 && s.age <= 60 && s.prisonYearsLeft === 0) {
    const r = rngFloat(s);
    targetCount = r < 0.45 ? 2 : 1;
    if (picked.length > 0 && targetCount === 2 && rngFloat(s) < 0.35) {
      targetCount = 3; // callback + 2 life events on dramatic adult years!
    }
  }

  // Mandatory milestone priority (SIM C @ 17, UTBK @ 17-18)
  const priorityIds = ['sma_sim_c', 'sma_utbk'];
  for (const pid of priorityIds) {
    if (picked.length >= targetCount) break;
    const ev = FULL_POOL.find((e) => e.id === pid);
    if (ev && isEventEligible(s, ev, allowedStages, pickedIds)) {
      picked.push(ev);
      pickedIds.add(ev.id);
    }
  }

  // Fill remaining slots from eligible pool
  while (picked.length < targetCount) {
    const candidates = FULL_POOL.filter((ev) => isEventEligible(s, ev, allowedStages, pickedIds));
    if (candidates.length === 0) break;
    // Prefer rich authored events over fallback dynamic ones when available
    const authored = candidates.filter((e) => !e.id.startsWith('dyn_'));
    const chosen = weightedPick(s, authored.length > 0 ? authored : candidates);
    picked.push(chosen);
    pickedIds.add(chosen.id);
  }

  // Record history & lastYearEventIds strictly!
  const nextHistory = { ...(s.eventHistory ?? {}) };
  for (const ev of picked) {
    nextHistory[ev.id] = s.age;
    if (!s.firedEvents.includes(ev.id)) {
      s.firedEvents = [...s.firedEvents, ev.id];
    }
  }
  s.eventHistory = nextHistory;
  s.lastYearEventIds = picked.map((e) => e.id);

  return picked;
}

export function pickAmbientFlavor(s: CharacterState): string {
  const stageKey: keyof typeof AMBIENT_LOGS_BY_STAGE =
    s.age <= 3
      ? 'balita'
      : s.age <= 5
      ? 'pra_sd'
      : s.educationStage === 'sd'
      ? 'sd'
      : s.educationStage === 'smp'
      ? 'smp'
      : s.educationStage === 'sma'
      ? 'sma'
      : s.educationStage === 'kuliah'
      ? 'kuliah'
      : s.age >= 60 || s.isRetired
      ? 'lansia'
      : 'dewasa';
  const pool = AMBIENT_LOGS_BY_STAGE[stageKey];
  const filtered = pool.filter((line) => line !== s.lastAmbientText);
  const chosen = rngPick(s, filtered.length > 0 ? filtered : pool);
  s.lastAmbientText = chosen;
  return chosen;
}
