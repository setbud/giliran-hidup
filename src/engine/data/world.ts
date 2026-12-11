import {
  CareerDef,
  CityDef,
  FamilyStructure,
  FamilyTier,
  InvestmentDef,
  LifestyleTier,
  MarketNews,
  PropertyDef,
  Ribbon,
  SocialChannel,
  VehicleDef,
} from '../types';

export const CITIES: CityDef[] = [
  { id: 'jkt', name: 'Jakarta', country: 'Indonesia', abroad: false, salaryMult: 1.15, costMult: 1.2, moveCost: 5_000_000, desc: 'Gaji tertinggi di dalam negeri, macet & biaya kos paling pedas.' },
  { id: 'bdg', name: 'Bandung', country: 'Indonesia', abroad: false, salaryMult: 0.95, costMult: 0.9, moveCost: 3_500_000, desc: 'Kota kreatif, sejuk, pusat startup & anak nongkrong.' },
  { id: 'jog', name: 'Yogyakarta', country: 'Indonesia', abroad: false, salaryMult: 0.78, costMult: 0.65, moveCost: 3_000_000, desc: 'Biaya hidup hemat, nyaman buat bangun usaha & kos-kosan.' },
  { id: 'sby', name: 'Surabaya', country: 'Indonesia', abroad: false, salaryMult: 1.05, costMult: 0.95, moveCost: 4_000_000, desc: 'Pusat dagang & industri Jawa Timur.' },
  { id: 'dps', name: 'Bali', country: 'Indonesia', abroad: false, salaryMult: 1.0, costMult: 1.05, moveCost: 6_000_000, desc: 'Surga remote worker, kreator, dan bisnis villa.' },
  { id: 'sgp', name: 'Singapura', country: 'Singapura', abroad: true, salaryMult: 2.8, costMult: 2.4, moveCost: 35_000_000, desc: 'Visa kerja ketat, gaji dolar Singapura langsung melesat.' },
  { id: 'tyo', name: 'Tokyo', country: 'Jepang', abroad: true, salaryMult: 2.4, costMult: 2.0, moveCost: 45_000_000, desc: 'Disiplin tinggi, teknologi maju, dan kultur lembur.' },
  { id: 'mel', name: 'Melbourne', country: 'Australia', abroad: true, salaryMult: 2.6, costMult: 2.1, moveCost: 50_000_000, desc: 'Favorit alumni LPDP & working holiday visa.' },
];

export const LIFESTYLE_TIERS: Record<
  LifestyleTier,
  { label: string; foodAnnual: number; housingAnnual: number; extraAnnual: number; happyBonus: number; stressDelta: number; desc: string }
> = {
  hemat: {
    label: 'Hemat (Kos Kipas & Masak)',
    foodAnnual: 9_600_000,
    housingAnnual: 7_200_000,
    extraAnnual: 1_800_000,
    happyBonus: -2,
    stressDelta: 2,
    desc: 'Irit maksimal, cocok buat baru mulai atau nabung ketat.',
  },
  standar: {
    label: 'Standar (Kos AC & Makan Layak)',
    foodAnnual: 14_400_000,
    housingAnnual: 14_400_000,
    extraAnnual: 4_200_000,
    happyBonus: 0,
    stressDelta: 0,
    desc: 'Seimbang antara kenyamanan dan tabungan.',
  },
  nyaman: {
    label: 'Nyaman (Apartemen & Nongkrong)',
    foodAnnual: 24_000_000,
    housingAnnual: 30_000_000,
    extraAnnual: 12_000_000,
    happyBonus: 4,
    stressDelta: -3,
    desc: 'Mengurangi stres harian, butuh penghasilan mapan.',
  },
  mewah: {
    label: 'Mewah (Sultan & Fine Dining)',
    foodAnnual: 54_000_000,
    housingAnnual: 78_000_000,
    extraAnnual: 42_000_000,
    happyBonus: 8,
    stressDelta: -6,
    desc: 'Gaya hidup kelas atas — bikin bahagia tapi menguras kas cepat.',
  },
};

export const MALE_FIRST = ['Raka', 'Dimas', 'Bagas', 'Fajar', 'Bima', 'Ilham', 'Satrio', 'Reza', 'Yoga', 'Arif', 'Rendra', 'Kevin', 'Naufal'];
export const FEMALE_FIRST = ['Nadia', 'Alya', 'Rani', 'Salsa', 'Putri', 'Citra', 'Dinda', 'Maya', 'Tania', 'Laras', 'Tiara', 'Vina', 'Keisha'];
export const LAST_NAMES = ['Pratama', 'Wijaya', 'Saputra', 'Santoso', 'Hidayat', 'Nugroho', 'Kusuma', 'Permana', 'Ramadhan', 'Utomo', 'Gunawan', 'Setiawan'];

export const FAMILY_TIERS: Record<
  FamilyTier,
  { label: string; adultStartCash: number; schoolAllowance: number; inheritMult: number; desc: string }
> = {
  miskin: {
    label: 'Keluarga Kontrakan Petak (Prasejahtera)',
    adultStartCash: 100_000,
    schoolAllowance: 30_000,
    inheritMult: 1_000_000,
    desc: 'Hidup sangat sederhana di gang sempit. Semua harus diperjuangkan dari nol.',
  },
  warung: {
    label: 'Keluarga Warung Sederhana',
    adultStartCash: 450_000,
    schoolAllowance: 80_000,
    inheritMult: 8_000_000,
    desc: 'Modal pas-pasan, mental baja, terbiasa membantu usaha kecil orang tua.',
  },
  pns: {
    label: 'Keluarga Menengah / PNS',
    adultStartCash: 1_500_000,
    schoolAllowance: 200_000,
    inheritMult: 32_000_000,
    desc: 'Hidup teratur dan cukup, ekspektasi orang tua tinggi soal pendidikan.',
  },
  ruko: {
    label: 'Keluarga Pengusaha Ruko (Mapan)',
    adultStartCash: 5_000_000,
    schoolAllowance: 550_000,
    inheritMult: 120_000_000,
    desc: 'Akrab dengan omzet dan dunia dagang; kuliah dibantu penuh keluarga.',
  },
  oldmoney: {
    label: 'Keluarga Konglomerat Old Money',
    adultStartCash: 18_000_000,
    schoolAllowance: 1_500_000,
    inheritMult: 550_000_000,
    desc: 'Privilese kelas atas sejak lahir, fasilitas elite, dan drama warisan besar.',
  },
};

export const FAMILY_STRUCTURES: Record<FamilyStructure, { label: string; desc: string }> = {
  lengkap: { label: 'Orang Tua Lengkap', desc: 'Tumbuh bersama Ayah dan Mama di rumah yang hangat.' },
  lengkap_saudara: { label: 'Keluarga Besar (Punya Saudara)', desc: 'Ayah, Mama, dan saudara kandung yang siap jadi teman maupun saingan.' },
  ibu_tunggal: { label: 'Orang Tua Tunggal (Ibu)', desc: 'Dibesarkan oleh Mama yang tangguh dan bekerja keras seorang diri.' },
  ayah_tunggal: { label: 'Orang Tua Tunggal (Ayah)', desc: 'Dibesarkan oleh Ayah yang tegas namun sangat menyayangimu.' },
  yatim_piatu: { label: 'Yatim Piatu (Panti Asuhan)', desc: 'Tumbuh besar di Panti Asuhan Harapan bersama Ibu Pengasuh dan teman seperjuangan.' },
};

export const MAJORS = [
  { id: 'teknik', name: 'Teknik Informatika', tuition: 9_500_000, desc: 'Pintu ke Software Engineer & Startup.' },
  { id: 'ekonomi', name: 'Manajemen & Keuangan', tuition: 8_000_000, desc: 'Pintu ke Bankir, Korporat, dan Analis.' },
  { id: 'kedokteran', name: 'Pendidikan Dokter', tuition: 24_000_000, desc: 'Biaya tinggi, gaji dan respek sosial puncak.' },
  { id: 'hukum', name: 'Ilmu Hukum', tuition: 7_500_000, desc: 'Pintu ke Pengacara, Notaris, & Politisi.' },
  { id: 'dkv', name: 'DKV & Komunikasi', tuition: 8_500_000, desc: 'Pintu ke Kreator, Agensi, & Sutradara.' },
];

export const CAREERS: CareerDef[] = [
  { id: 'ojol', title: 'Driver Ojol', category: 'jalanan', monthlyGross: 4_300_000, minAge: 17, minSmart: 10, stressLoad: 6, desc: 'Fleksibel di jalanan kota. Wajib SIM C biar aman razia. Tanpa dana pensiun negara.' },
  { id: 'barista', title: 'Barista Kopi Kekinian', category: 'entry', monthlyGross: 4_900_000, minAge: 18, minSmart: 20, stressLoad: 5, desc: 'Kerja di coffee shop hits, jam shift berdiri, relasi luas.' },
  { id: 'admin', title: 'Staff Admin Kantor', category: 'korporat', monthlyGross: 5_800_000, minAge: 18, minSmart: 35, allowsCorruption: true, stressLoad: 6, desc: 'Gaji UMR, lembur spreadsheet, rawan godaan vendor.' },
  { id: 'seller', title: 'Juragan Online Shop', category: 'kreatif', monthlyGross: 7_800_000, minAge: 18, minSmart: 30, stressLoad: 7, desc: 'Kejar paket harbolnas dan live jualan tengah malam.' },
  { id: 'pns', title: 'ASN / PNS Kementerian', category: 'publik', monthlyGross: 8_800_000, minAge: 21, minSmart: 55, allowsCorruption: true, hasStatePension: true, stressLoad: 4, desc: 'Stabil, dapat dana pensiun bulanan negara, idaman calon mertua.' },
  { id: 'kreator', title: 'Konten Kreator & Streamer', category: 'kreatif', monthlyGross: 14_000_000, minAge: 18, minSmart: 25, minViral: 25, stressLoad: 8, desc: 'Cuan deras dari live & endorse, rawan di-cancel netizen.' },
  { id: 'swe', title: 'Software Engineer', category: 'profesional', monthlyGross: 17_500_000, minAge: 21, minSmart: 65, requiresDegree: ['teknik'], stressLoad: 8, desc: 'Gaji dua digit, lembur deploy Jumat sore.' },
  { id: 'pengacara', title: 'Pengacara Korporat', category: 'profesional', monthlyGross: 19_500_000, minAge: 22, minSmart: 68, requiresDegree: ['hukum'], allowsCorruption: true, stressLoad: 9, desc: 'Tarif tinggi, tangani sengketa artis sampai konglomerat.' },
  { id: 'dokter', title: 'Dokter Rumah Sakit', category: 'profesional', monthlyGross: 22_000_000, minAge: 23, minSmart: 75, requiresDegree: ['kedokteran'], stressLoad: 9, desc: 'Shift IGD melelahkan, respek & penghasilan top.' },
  { id: 'bankir', title: 'Investment Banker SCBD', category: 'korporat', monthlyGross: 27_000_000, minAge: 22, minSmart: 72, requiresDegree: ['ekonomi', 'teknik'], allowsCorruption: true, stressLoad: 11, desc: 'Bonus jumbo, jam kerja ekstrem, akses rumor pasar.' },
  { id: 'founder', title: 'Founder Startup Tech', category: 'kreatif', monthlyGross: 32_000_000, minAge: 21, minSmart: 60, allowsCorruption: true, stressLoad: 11, desc: 'Tekanan investor tinggi — bisa exit besar atau gulung tikar.' },
  { id: 'politisi', title: 'Anggota Dewan / Politisi', category: 'publik', monthlyGross: 46_000_000, minAge: 25, minSmart: 50, minViral: 35, allowsCorruption: true, hasStatePension: true, stressLoad: 10, desc: 'Kekuasaan besar, fasilitas & pensiun pejabat, selalu diawasi KPK.' },
  { id: 'ormas', title: 'Koordinator Lapangan Ormas', category: 'jalanan', monthlyGross: 12_000_000, minAge: 19, minSmart: 15, allowsCorruption: true, stressLoad: 8, desc: 'Jalur abu-abu lapangan. Cepat kaya, rawan konflik & masuk sel.' },
];

/**
 * SINGLE SOURCE OF TRUTH for offered monthly gross salary.
 * Used identically in Lowongan Kerja, Interview/Kontrak, Payslip, and Annual Cash Ledger!
 */
export function getOfferedMonthlySalary(def: CareerDef, cityId: string): number {
  const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  return Math.round((def.monthlyGross * city.salaryMult) / 100_000) * 100_000;
}

export const INITIAL_SOCIALS: SocialChannel[] = [
  { id: 'toktok', name: 'TokTok (Video Pendek)', active: true, followers: 1850, postsThisYear: 0, verified: false },
  { id: 'gramid', name: 'GramID (Foto & Story)', active: true, followers: 940, postsThisYear: 0, verified: false },
  { id: 'cuit', name: 'CuitX (Drama & Opini)', active: false, followers: 0, postsThisYear: 0, verified: false },
  { id: 'tubeid', name: 'TubeID (Vlog & Longform)', active: false, followers: 0, postsThisYear: 0, verified: false },
  { id: 'podcast', name: 'Podcast Obrolan Malam', active: false, followers: 0, postsThisYear: 0, verified: false },
];

export const PET_CATALOG = [
  { species: 'Kucing Oyen Kampung', price: 350_000, annualCost: 1_200_000, desc: 'Bar-bar, pemberani, sering ngajak ribut kucing tetangga.' },
  { species: 'Kucing British Shorthair', price: 6_500_000, annualCost: 3_600_000, desc: 'Gembul, kalem, cocok buat konten estetik.' },
  { species: 'Anjing Shiba Inu', price: 14_000_000, annualCost: 5_000_000, desc: 'Setia, ekspresif, teman jogging pagi.' },
  { species: 'Burung Murai Batu Juara', price: 9_500_000, annualCost: 2_200_000, desc: 'Bisa ikut kontes kicau & bikin tetangga terkesan.' },
];

export const BLACK_MARKET_ITEMS = [
  { name: 'Jam Tangan Vintage Langka', basePrice: 28_000_000, realMult: 2.1 },
  { name: 'Keris Pusaka Era Majapahit', basePrice: 45_000_000, realMult: 2.6 },
  { name: 'Lukisan Maestro Asli (Konon)', basePrice: 90_000_000, realMult: 2.4 },
  { name: 'Kartu Koleksi Hologram 1999', basePrice: 15_000_000, realMult: 2.9 },
];

export const PROPERTIES: PropertyDef[] = [
  { id: 'kontrakan', name: 'Kontrakan 3 Pintu Pinggiran', price: 240_000_000, annualRent: 24_000_000, annualUpkeep: 5_500_000, desc: 'Yield realistis ~8%/thn bersih, peminat stabil.' },
  { id: 'kos12', name: 'Kos-Kosan Eksklusif 12 Kamar', price: 850_000_000, annualRent: 108_000_000, annualUpkeep: 26_000_000, desc: 'Aset produktif dekat kampus, butuh rawat rutin.' },
  { id: 'ruko', name: 'Ruko 3 Lantai Jalan Utama', price: 1_750_000_000, annualRent: 190_000_000, annualUpkeep: 36_000_000, desc: 'Disewa minimarket atau kafe waralaba.' },
  { id: 'villa', name: 'Villa Estetik Canggu, Bali', price: 3_800_000_000, annualRent: 460_000_000, annualUpkeep: 115_000_000, desc: 'Sewa turis tinggi, biaya perawatan juga pedas.' },
  { id: 'penthouse', name: 'Penthouse Mewah PIK 2', price: 11_000_000_000, annualRent: 920_000_000, annualUpkeep: 220_000_000, desc: 'Puncak prestise konglomerat muda.' },
];

export const VEHICLES: VehicleDef[] = [
  { id: 'beat', name: 'Motor Matic Sejuta Umat', price: 18_500_000, prestige: 3, annualCost: 1_500_000, desc: 'Irit dan lincah selap-selip macet.' },
  { id: 'vespa', name: 'Vespa Matic Anak Jaksel', price: 54_000_000, prestige: 9, annualCost: 3_500_000, desc: 'Langsung naik level di tongkrongan.' },
  { id: 'avanza', name: 'MPV Keluarga Sejuta Umat', price: 245_000_000, prestige: 14, annualCost: 12_000_000, desc: 'Siap mudik Lebaran bawa oleh-oleh.' },
  { id: 'fortuner', name: 'SUV Gagah Strobo Opsional', price: 620_000_000, prestige: 25, annualCost: 28_000_000, desc: 'Mobil depan otomatis minggir.' },
  { id: 'supercar', name: 'Supercar Kuning Parkir SCBD', price: 4_800_000_000, prestige: 48, annualCost: 160_000_000, desc: 'Auto masuk konten TikTok tiap lewat.' },
];

export const INVESTMENTS: InvestmentDef[] = [
  { id: 'bbca', name: 'Bank Sentral Asia', ticker: 'BBCA', assetClass: 'saham', sector: 'bank', basePrice: 1_020_000, volatility: 0.14, drift: 0.09, dividendYield: 0.032, desc: 'Bluechip perbankan paling kokoh + dividen 3,2%/thn.' },
  { id: 'tlkm', name: 'Telkom Nusantara', ticker: 'TLKM', assetClass: 'saham', sector: 'telko', basePrice: 380_000, volatility: 0.17, drift: 0.06, dividendYield: 0.048, desc: 'Emiten telko BUMN dengan dividen gemuk 4,8%/thn.' },
  { id: 'goto', name: 'GigaTech Ekosistem', ticker: 'GTECH', assetClass: 'saham', sector: 'tech', basePrice: 250_000, volatility: 0.44, drift: 0.08, dividendYield: 0, desc: 'Saham tech volatil — bisa terbang atau tidur di gocap.' },
  { id: 'adro', name: 'Adaro Energi Raya', ticker: 'ADRO', assetClass: 'saham', sector: 'energi', basePrice: 410_000, volatility: 0.28, drift: 0.07, dividendYield: 0.085, desc: 'Siklikal batu bara, dividen jumbo 8,5%/thn saat komoditas panas.' },
  { id: 'spx', name: 'S&P 500 Index USA (VOO)', ticker: 'SPX', assetClass: 'usa', sector: 'us_index', basePrice: 8_400_000, volatility: 0.16, drift: 0.115, dividendYield: 0.015, desc: 'Indeks 500 perusahaan terbesar AS — mesin compounding jangka panjang.' },
  { id: 'ndx', name: 'Nasdaq-100 Index USA (QQQ)', ticker: 'NDX', assetClass: 'usa', sector: 'us_tech', basePrice: 7_600_000, volatility: 0.25, drift: 0.145, dividendYield: 0.008, desc: 'Indeks 100 raksasa teknologi & AI Wall Street (Apple, MSFT, NVDA).' },
  { id: 'dji', name: 'Dow Jones Industrial (DIA)', ticker: 'DJI', assetClass: 'usa', sector: 'us_index', basePrice: 6_850_000, volatility: 0.14, drift: 0.095, dividendYield: 0.021, desc: 'Indeks 30 bluechip legendaris Wall Street, stabil & berdividen USD.' },
  { id: 'nvda', name: 'NVIDIA Corp (AI Wall Street)', ticker: 'NVDA', assetClass: 'usa', sector: 'us_tech', basePrice: 2_350_000, volatility: 0.48, drift: 0.2, dividendYield: 0.002, desc: 'Raja chip AI dunia — bisa multi-bagger atau koreksi tajam!' },
  { id: 'btc', name: 'Bitcoin (0.01 BTC)', ticker: 'BTC', assetClass: 'kripto', sector: 'kripto_utama', basePrice: 14_500_000, volatility: 0.52, drift: 0.16, dividendYield: 0, desc: 'Raja kripto global. Siklus halving bikin jutawan dadakan.' },
  { id: 'eth', name: 'Ethereum (0.1 ETH)', ticker: 'ETH', assetClass: 'kripto', sector: 'kripto_utama', basePrice: 4_800_000, volatility: 0.56, drift: 0.14, dividendYield: 0.03, desc: 'Kripto smart-contract + staking yield 3%/thn.' },
  { id: 'pepeid', name: 'Koin Micin Garuda', ticker: 'GRDA', assetClass: 'kripto', sector: 'kripto_micin', basePrice: 500_000, volatility: 0.92, drift: 0.12, dividendYield: 0, desc: 'Ekstrem! Bisa +200% dalam setahun atau rugpull -85%.' },
  { id: 'sbn', name: 'SBN Ritel Negara (ORI)', ticker: 'ORI27', assetClass: 'obligasi', sector: 'sbn', basePrice: 1_000_000, volatility: 0.02, drift: 0.01, dividendYield: 0.068, desc: 'Dijamin negara, kupon cair 6,8%/thn tanpa deg-degan.' },
  { id: 'emas', name: 'Emas Antam (1 gram)', ticker: 'EMAS', assetClass: 'komoditas', sector: 'emas', basePrice: 1_550_000, volatility: 0.1, drift: 0.085, dividendYield: 0, desc: 'Safe haven anti-krisis, meroket saat pasar panik.' },
];

export const MARKET_NEWS_POOL: MarketNews[] = [
  {
    id: 'bull_ihsg',
    headline: 'IHSG & S&P 500 Cetak Rekor All-Time High!',
    detail: 'Dana asing deras masuk ke perbankan RI serta indeks Wall Street.',
    bias: { bank: 0.14, telko: 0.1, tech: 0.12, us_index: 0.16, us_tech: 0.18 },
    tone: 'bull',
  },
  {
    id: 'fed_ai_boom',
    headline: 'The Fed Pangkas Bunga — AI Boom Ledakkan Nasdaq!',
    detail: 'S&P 500, Nasdaq-100, NVIDIA, dan kripto berpesta menyambut likuiditas dolar murah.',
    bias: { us_index: 0.2, us_tech: 0.34, tech: 0.24, kripto_utama: 0.28, kripto_micin: 0.35, bank: 0.08 },
    tone: 'bull',
  },
  {
    id: 'krisis_global',
    headline: 'Sentimen Resesi AS & Global Hantam Bursa Dunia',
    detail: 'Wall Street dan IHSG terkoreksi; investor kabur ke Emas & SBN.',
    bias: { bank: -0.1, tech: -0.28, us_index: -0.18, us_tech: -0.28, kripto_utama: -0.32, kripto_micin: -0.5, emas: 0.22, sbn: 0.04 },
    tone: 'bear',
  },
  {
    id: 'booming_komoditas',
    headline: 'Harga Batu Bara & Energi Dunia Melejit',
    detail: 'Emiten energi bagi-bagi dividen super jumbo; Dow Jones ikut menguat.',
    bias: { energi: 0.3, us_index: 0.09, bank: 0.05, emas: 0.06 },
    tone: 'bull',
  },
  {
    id: 'crypto_altseason',
    headline: 'Altseason Kripto! Media Sosial Penuh Pamer Cuan',
    detail: 'BTC menembus rekor baru, Nasdaq ikut hijau, dan koin micin lokal terbang liar.',
    bias: { kripto_utama: 0.42, kripto_micin: 0.78, us_tech: 0.15, tech: 0.1 },
    tone: 'bull',
  },
  {
    id: 'crypto_winter',
    headline: 'Bursa Kripto Besar Kolaps — Crypto Winter!',
    detail: 'Banyak investor ritel nyangkut parah di koin micin; dana pindah ke S&P 500 & Emas.',
    bias: { kripto_utama: -0.38, kripto_micin: -0.68, us_index: 0.08, emas: 0.14 },
    tone: 'bear',
  },
  {
    id: 'stabil_sideways',
    headline: 'Ekonomi RI & AS Tumbuh Stabil Sesuai Target',
    detail: 'Pasar bergerak sehat; indeks S&P 500, dividen saham, dan kupon SBN jadi andalan.',
    bias: { bank: 0.05, telko: 0.04, us_index: 0.1, us_tech: 0.08, sbn: 0.02, emas: 0.04 },
    tone: 'mixed',
  },
];

export const RIBBONS: Record<string, Ribbon> = {
  sultan_pik: { id: 'sultan_pik', title: 'Sultan PIK', subtitle: 'Kekayaan bersih menembus Rp 5 Miliar+.', rarity: 'legendaris' },
  bandar_ihsg: { id: 'bandar_ihsg', title: 'Bandar Bursa & Kripto', subtitle: 'Portofolio investasi menembus Rp 1 Miliar+.', rarity: 'legendaris' },
  raja_kos: { id: 'raja_kos', title: 'Raja Kos-Kosan', subtitle: 'Menguasai 3+ properti sewa & hidup dari passive income.', rarity: 'langka' },
  buronan_kpk: { id: 'buronan_kpk', title: 'Buronan KPK', subtitle: 'Terlibat jalur gelap/korupsi berkali-kali hingga jadi legenda.', rarity: 'legendaris' },
  legenda_sel: { id: 'legenda_sel', title: 'Legenda Penjara', subtitle: 'Menghabiskan banyak tahun di sel atau berhasil kabur.', rarity: 'langka' },
  viral_nasional: { id: 'viral_nasional', title: 'Ikon Viral Nasional', subtitle: 'Puncak ketenaran medsos & 100K+ followers.', rarity: 'langka' },
  perantau_global: { id: 'perantau_global', title: 'Diaspora Sukses', subtitle: 'Merantau ke luar negeri dan sukses membangun hidup baru.', rarity: 'langka' },
  budak_korporat: { id: 'budak_korporat', title: 'Budak Korporat Abadi', subtitle: 'Setia bekerja 15+ tahun tanpa pernah masuk penjara.', rarity: 'biasa' },
  anak_berbakti: { id: 'anak_berbakti', title: 'Anak Berbakti', subtitle: 'Karma tinggi & menjaga keluarga tetap hangat.', rarity: 'langka' },
  terjerat_pinjol: { id: 'terjerat_pinjol', title: 'Korban Gali Lubang', subtitle: 'Meninggalkan utang pinjol yang mencekik.', rarity: 'biasa' },
  korban_rungkad: { id: 'korban_rungkad', title: 'Duta Rungkad', subtitle: 'Terjebak situs judi online hingga rekening terpantau PPATK.', rarity: 'langka' },
  panjang_umur: { id: 'panjang_umur', title: 'Sesepuh Bijak', subtitle: 'Bertahan hidup sehat melampaui usia 80 tahun.', rarity: 'langka' },
  hidup_santai: { id: 'hidup_santai', title: 'Warga +62 Santuy', subtitle: 'Menjalani hidup apa adanya dengan santai.', rarity: 'biasa' },
};

export interface ExamQuestion {
  q: string;
  options: string[];
  correct: number;
}

export const EXAMS: Record<'simC' | 'utbk' | 'cpns', { title: string; subtitle: string; passScore: number; questions: ExamQuestion[] }> = {
  simC: {
    title: 'Ujian Teori SIM C',
    subtitle: 'Jawab minimal 3 dari 4 soal untuk lolos tanpa calo.',
    passScore: 3,
    questions: [
      { q: 'Garis putih utuh di tengah jalan raya artinya...', options: ['Boleh menyalip kalau sepi', 'Dilarang melintasi atau menyalip', 'Jalur khusus motor', 'Area parkir sementara'], correct: 1 },
      { q: 'Usia minimal resmi untuk membuat SIM C di Indonesia adalah...', options: ['15 tahun', '16 tahun', '17 tahun', '18 tahun'], correct: 2 },
      { q: 'Rambu huruf P dicoret merah menandakan...', options: ['Dilarang parkir', 'Parkir gratis', 'Dilarang putar balik', 'Khusus pejalan kaki'], correct: 0 },
      { q: 'Saat ada pejalan kaki menyeberang di zebra cross, kamu harus...', options: ['Klakson biar cepat', 'Tancap gas duluan', 'Berhenti dan dahulukan pejalan kaki', 'Salip dari bahu jalan'], correct: 2 },
    ],
  },
  utbk: {
    title: 'Simulasi UTBK / SNBT',
    subtitle: 'Skor minimal 3/4 untuk tembus PTN & beasiswa Rp 5 juta.',
    passScore: 3,
    questions: [
      { q: 'Jika 3x + 7 = 22, maka nilai 2x - 1 adalah...', options: ['7', '9', '11', '13'], correct: 1 },
      { q: 'Semua anak kos suka mie instan. Sebagian anak kos kuliah di Bandung. Simpulan yang tepat:', options: ['Semua mahasiswa Bandung anak kos', 'Sebagian mahasiswa Bandung suka mie instan', 'Tidak ada anak kos di Bandung', 'Semua penyuka mie instan kuliah'], correct: 1 },
      { q: 'Sinonim baku dari kata "Niscaya" adalah...', options: ['Mustahil', 'Ragu-ragu', 'Pasti', 'Sementara'], correct: 2 },
      { q: 'Inflasi 10% per tahun membuat uang Rp 10 juta yang didiamkan tahun depan daya belinya setara...', options: ['Tetap Rp 10 juta', 'Sekitar Rp 11 juta', 'Sekitar Rp 9,09 juta', 'Hilang seluruhnya'], correct: 2 },
    ],
  },
  cpns: {
    title: 'Tes SKD CPNS Kilat',
    subtitle: 'Jawab minimal 3/4 untuk langsung lolos formasi ASN.',
    passScore: 3,
    questions: [
      { q: 'Dasar negara Indonesia yang tercantum dalam Pembukaan UUD 1945 alinea ke-4 adalah...', options: ['Bhinneka Tunggal Ika', 'Pancasila', 'Sumpah Pemuda', 'Proklamasi'], correct: 1 },
      { q: 'Deret angka: 2, 6, 12, 20, 30, ... Angka selanjutnya adalah...', options: ['40', '42', '44', '46'], correct: 1 },
      { q: 'Saat warga marah karena antrean layanan lambat, sikap ASN profesional adalah...', options: ['Ikut marah dan menutup loket', 'Pura-pura istirahat siang', 'Tetap tenang, jelaskan prosedur, dan percepat layanan', 'Rekam balik untuk konten'], correct: 2 },
      { q: 'Gratifikasi dari vendor pengadaan wajib...', options: ['Diterima asal tidak difoto', 'Dibagi rata satu divisi', 'Ditolak dan dilaporkan ke unit pengendali gratifikasi', 'Dimasukkan ke kas arisan'], correct: 2 },
    ],
  },
};

/** Exact payslip breakdown — netMonthly ALWAYS equals monthlyGross - bpjs - monthlyPph21 */
export function calcPayslip(monthlyGross: number) {
  const gross = Math.max(0, Math.round(monthlyGross));
  const bpjs = Math.round(gross * 0.04);
  const annualTaxable = Math.max(0, gross * 12 - 54_000_000);
  const monthlyPph21 = Math.round((annualTaxable * (annualTaxable > 60_000_000 ? 0.12 : 0.05)) / 12);
  const netMonthly = gross - bpjs - monthlyPph21;
  return { monthlyGross: gross, bpjs, monthlyPph21, netMonthly };
}

export function formatRp(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2).replace('.', ',')} T`;
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  return `${sign}Rp ${abs}`;
}

export function formatCompactNum(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace('.', ',')} rb`;
  return `${Math.round(v)}`;
}
