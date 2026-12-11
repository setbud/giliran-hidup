import {
  BLACK_MARKET_ITEMS,
  CAREERS,
  CITIES,
  FAMILY_STRUCTURES,
  FAMILY_TIERS,
  FEMALE_FIRST,
  INITIAL_SOCIALS,
  INVESTMENTS,
  LAST_NAMES,
  LIFESTYLE_TIERS,
  MAJORS,
  MALE_FIRST,
  MARKET_NEWS_POOL,
  PET_CATALOG,
  PROPERTIES,
  RIBBONS,
  VEHICLES,
  calcPayslip,
  formatCompactNum,
  formatRp,
  getOfferedMonthlySalary,
} from './data/world';
import { pickAmbientFlavor, pickEventsForYear } from './eventEngine';
import { applyCash, assertLedgerIntegrity, computeAnnualLivingBreakdown, startNewYearLedger } from './ledger';
import { CURRENT_SCHEMA_VERSION } from './migration';
import { PortraitConfig, defaultPortrait, randomPortrait } from './portrait';
import { RngHolder, hashSeed, makeRandFn, makeRandomSeedKey, rngFloat, rngInt, rngPick, rngUid } from './rng';
import {
  CharacterState,
  EventChoice,
  EventOutcome,
  FamilyStructure,
  FamilyTier,
  Gender,
  LifestyleTier,
  LogCategory,
  LogEntry,
  Npc,
  NpcRole,
  PendingTrial,
  Ribbon,
  SocialChannel,
  Stats,
} from './types';

export function isSchoolDependent(state: CharacterState): boolean {
  return state.age < 18;
}

export function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function randomFullName(gender: Gender, forcedLast?: string, holder?: RngHolder): string {
  if (holder) {
    const first = gender === 'M' ? rngPick(holder, MALE_FIRST) : rngPick(holder, FEMALE_FIRST);
    const last = forcedLast ?? rngPick(holder, LAST_NAMES);
    return `${first} ${last}`;
  }
  const fPool = gender === 'M' ? MALE_FIRST : FEMALE_FIRST;
  const first = fPool[Math.floor(Math.random() * fPool.length)];
  const last = forcedLast ?? LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  return `${first} ${last}`;
}

export function getCityDef(cityId: string) {
  return CITIES.find((c) => c.id === cityId) ?? CITIES[0];
}

export function getCareerMode(careerId: string | null): 'none' | 'ojol' | 'mandiri' | 'kantor' {
  if (!careerId) return 'none';
  if (careerId === 'ojol') return 'ojol';
  if (careerId === 'seller' || careerId === 'kreator' || careerId === 'founder' || careerId === 'ormas') return 'mandiri';
  return 'kantor';
}

export function totalFollowers(state: CharacterState): number {
  return state.socials.reduce((sum, ch) => sum + (ch.active ? ch.followers : 0), 0);
}

export function totalInvestmentValue(state: CharacterState): number {
  return Object.entries(state.investments).reduce((sum, [id, h]) => {
    const price = state.marketPrices[id] ?? 0;
    return sum + h.units * price;
  }, 0);
}

export function calculateNetWorth(state: CharacterState): number {
  const propVal = state.properties.reduce((sum, p) => sum + (p.currentValue - p.mortgageRemaining), 0);
  const invVal = totalInvestmentValue(state);
  const vehVal = state.vehicles.reduce((sum, vid) => {
    const def = VEHICLES.find((v) => v.id === vid);
    return sum + (def ? Math.round(def.price * 0.65) : 0);
  }, 0);
  const colVal = state.collectibles.reduce((sum, c) => sum + c.currentValue, 0);
  return Math.round(state.cash + propVal + invVal + vehVal + colVal + (state.pensionFundBalance ?? 0) - state.debt);
}

export function computeActionPointsMax(s: Pick<CharacterState, 'age' | 'stats'>): number {
  if (s.stats.sehat < 30 || s.stats.stres >= 80 || s.age >= 72) return 3;
  if (s.stats.sehat >= 85 && s.stats.stres <= 25 && s.age >= 18 && s.age < 60) return 5;
  return 4;
}

export function remainingActionPoints(state: CharacterState): number {
  return Math.max(0, (state.actionPointsMax ?? 4) - (state.actionPointsUsed ?? 0));
}

export function diminishingMultiplier(priorUses: number): number {
  if (priorUses <= 0) return 1;
  if (priorUses === 1) return 0.5;
  if (priorUses === 2) return 0.25;
  return 0;
}

const FREE_ANNUAL_STAT_CAP = 15;

/**
 * Applies stat change with:
 * - High-stat diminishing curve (>80 = 60%, >90 = 35%) for positive gains (P1-1)
 * - Free-activity annual stat cap (<= 15/yr per primary stat) (P0-2 & Test #2)
 * - Optional repeat diminishing multiplier (100% -> 50% -> 25%) (P0-2)
 */
export function applyStatChange(
  s: CharacterState,
  key: keyof Stats,
  rawDelta: number,
  opts?: { isFreeActivity?: boolean; diminishing?: number }
): number {
  if (rawDelta === 0) return 0;
  const cur = s.stats[key];
  let delta = rawDelta;

  if (delta > 0 && opts?.diminishing !== undefined) {
    delta = opts.diminishing === 0 ? 0 : Math.max(1, Math.round(delta * opts.diminishing));
  }

  // High-stat diminishing curve for positive primary stats (not stress!)
  if (delta > 0 && key !== 'stres') {
    if (cur >= 90) delta = Math.max(1, Math.round(delta * 0.35));
    else if (cur >= 80) delta = Math.max(1, Math.round(delta * 0.6));
  }

  // Enforce strict <= 15/year cap from free activities for primary 4 stats
  if (
    delta > 0 &&
    opts?.isFreeActivity &&
    (key === 'bahagia' || key === 'sehat' || key === 'pintar' || key === 'karisma')
  ) {
    const used = s.freeStatGainThisYear?.[key] ?? 0;
    const room = Math.max(0, FREE_ANNUAL_STAT_CAP - used);
    delta = Math.min(delta, room);
    if (delta > 0) {
      s.freeStatGainThisYear = {
        ...s.freeStatGainThisYear,
        [key]: used + delta,
      };
    }
  }

  const next = clamp(cur + delta);
  const actual = next - cur;
  s.stats[key] = next;
  return actual;
}

export function addLog(
  state: CharacterState,
  category: LogCategory,
  tag: string,
  text: string,
  deltas?: string[]
): LogEntry[] {
  const entry: LogEntry = {
    id: rngUid(state, 'log'),
    age: state.age,
    year: state.year,
    category,
    tag,
    text,
    deltas: deltas && deltas.length > 0 ? deltas : undefined,
  };
  return [entry, ...state.logs].slice(0, 140);
}

function recordTurningPoint(s: CharacterState, label: string): void {
  const existing = s.turningPoints ?? [];
  if (existing.some((tp) => tp.age === s.age && tp.label === label)) return;
  s.turningPoints = [...existing, { age: s.age, label }].slice(-18);
}

const NPC_NEEDS_POOL = [
  'Ingin diajak ngobrol santai',
  'Lagi butuh teman curhat',
  'Senang kalau diajak makan bareng',
  'Ingin mendengar kabar pencapaianmu',
  'Sedang capek, butuh semangat',
  'Menunggu ajakan jalan akhir pekan',
];

function makeNpc(
  holder: RngHolder,
  params: {
    name: string;
    role: NpcRole;
    roleLabel: string;
    age: number;
    relation: number;
    gender: Gender;
    forceSkin?: string;
  }
): Npc {
  const rand = makeRandFn(holder);
  return {
    id: rngUid(holder, 'npc'),
    name: params.name,
    role: params.role,
    roleLabel: params.roleLabel,
    age: params.age,
    relation: params.relation,
    trust: clamp(params.relation + rngInt(holder, -6, 6), 20, 95),
    respect: clamp(params.relation + rngInt(holder, -8, 6), 20, 95),
    gender: params.gender,
    alive: true,
    interactedThisYear: 0,
    yearsIgnored: 0,
    conflictFlag: false,
    birthdayMonth: rngInt(holder, 1, 12),
    need: rngPick(holder, NPC_NEEDS_POOL),
    memory: [],
    portrait: randomPortrait(params.gender, { age: params.age, role: params.role, forceSkin: params.forceSkin, rand }),
  };
}

function seedPriceHistory(holder: RngHolder) {
  const prices: Record<string, number> = {};
  const history: Record<string, number[]> = {};
  for (const inv of INVESTMENTS) {
    const arr: number[] = [];
    let p = Math.round(inv.basePrice * (0.78 + rngFloat(holder) * 0.25));
    for (let i = 0; i < 7; i++) {
      arr.push(p);
      const step = inv.drift * 0.5 + (rngFloat(holder) * 2 - 1) * inv.volatility * 0.45;
      p = Math.max(Math.round(inv.basePrice * 0.2), Math.round(p * (1 + step)));
    }
    arr.push(inv.basePrice);
    prices[inv.id] = inv.basePrice;
    history[inv.id] = arr;
  }
  return { prices, history };
}

export function createCharacter(opts?: {
  name?: string;
  gender?: Gender;
  portrait?: PortraitConfig;
  cityId?: string;
  familyTier?: FamilyTier;
  familyStructure?: FamilyStructure;
  startAge?: number;
  generation?: number;
  inheritedCash?: number;
  inheritedProperties?: CharacterState['properties'];
  seed?: string;
  isDailyMode?: boolean;
}): CharacterState {
  const isDailyMode = Boolean(opts?.isDailyMode);
  const seed = opts?.seed ?? makeRandomSeedKey();
  const holder: RngHolder = { rngState: hashSeed(seed) };
  const rand = makeRandFn(holder);

  const gender: Gender = opts?.gender ?? (rngFloat(holder) < 0.5 ? 'M' : 'F');
  const portrait: PortraitConfig =
    opts?.portrait ?? (isDailyMode ? randomPortrait(gender, { age: 20, rand }) : defaultPortrait(gender));
  const last = opts?.name?.split(' ').slice(1).join(' ') || rngPick(holder, LAST_NAMES);
  const name = opts?.name?.trim() || randomFullName(gender, last, holder);
  const indonesianCities = CITIES.filter((c) => !c.abroad);
  const cityDef = opts?.cityId
    ? getCityDef(opts.cityId)
    : isDailyMode
    ? rngPick(holder, indonesianCities)
    : CITIES[0];

  const structurePool: FamilyStructure[] = [
    'lengkap',
    'lengkap',
    'lengkap_saudara',
    'lengkap_saudara',
    'ibu_tunggal',
    'ayah_tunggal',
    'yatim_piatu',
  ];
  const familyStructure: FamilyStructure = opts?.familyStructure ?? rngPick(holder, structurePool);

  const tierPool: FamilyTier[] =
    familyStructure === 'yatim_piatu'
      ? ['miskin', 'warung']
      : ['miskin', 'miskin', 'warung', 'warung', 'pns', 'pns', 'ruko', 'oldmoney'];
  const familyTier: FamilyTier = opts?.familyTier ?? rngPick(holder, tierPool);

  const tier = FAMILY_TIERS[familyTier];
  const struct = FAMILY_STRUCTURES[familyStructure];
  const age = opts?.startAge ?? 0;
  const birthYear = 2026 - age;
  const year = 2026;

  const { prices: marketPrices, history: priceHistory } = seedPriceHistory(holder);
  const marketNews = MARKET_NEWS_POOL[0];

  const npcs: Npc[] = [];
  const dadAge = age + rngInt(holder, 26, 35);
  const momAge = age + rngInt(holder, 23, 31);

  if (familyStructure === 'yatim_piatu') {
    npcs.push(
      makeNpc(holder, {
        name: `Ibu ${rngPick(holder, FEMALE_FIRST)}`,
        role: 'pengasuh',
        roleLabel: 'Pengasuh Panti',
        age: age + rngInt(holder, 32, 44),
        relation: rngInt(holder, 72, 92),
        gender: 'F',
      })
    );
  } else {
    if (familyStructure !== 'ibu_tunggal') {
      npcs.push(
        makeNpc(holder, {
          name: `Pak ${rngPick(holder, MALE_FIRST)} ${last}`,
          role: 'ayah',
          roleLabel: 'Ayah',
          age: dadAge,
          relation: rngInt(holder, 64, 90),
          gender: 'M',
          forceSkin: portrait.skin,
        })
      );
    }
    if (familyStructure !== 'ayah_tunggal') {
      npcs.push(
        makeNpc(holder, {
          name: `Ibu ${rngPick(holder, FEMALE_FIRST)}`,
          role: 'ibu',
          roleLabel: 'Mama',
          age: momAge,
          relation: rngInt(holder, 74, 96),
          gender: 'F',
          forceSkin: portrait.skin,
        })
      );
    }
    if (familyStructure === 'lengkap_saudara') {
      const sibG: Gender = rngFloat(holder) < 0.5 ? 'M' : 'F';
      const sibAge = Math.max(0, age + rngInt(holder, 2, 5));
      npcs.push(
        makeNpc(holder, {
          name: randomFullName(sibG, last, holder),
          role: 'saudara',
          roleLabel: sibG === 'M' ? 'Kakak Laki-laki' : 'Kakak Perempuan',
          age: sibAge,
          relation: rngInt(holder, 58, 86),
          gender: sibG,
          forceSkin: portrait.skin,
        })
      );
    }
    const tanteAge = age + rngInt(holder, 25, 36);
    npcs.push(
      makeNpc(holder, {
        name: `Tante ${rngPick(holder, FEMALE_FIRST)}`,
        role: 'tante',
        roleLabel: 'Tante Kepo',
        age: tanteAge,
        relation: rngInt(holder, 28, 55),
        gender: 'F',
      })
    );
  }

  if (age >= 4) {
    const bGender: Gender = rngFloat(holder) < 0.5 ? 'M' : 'F';
    const bAge = Math.max(4, age + rngInt(holder, -1, 1));
    npcs.push(
      makeNpc(holder, {
        name: randomFullName(bGender, undefined, holder),
        role: 'bestie',
        roleLabel: familyStructure === 'yatim_piatu' ? 'Sahabat Panti' : 'Sahabat',
        age: bAge,
        relation: rngInt(holder, 66, 88),
        gender: bGender,
      })
    );
  }

  const startCash =
    opts?.inheritedCash !== undefined
      ? Math.round(opts.inheritedCash)
      : age < 18
      ? 0
      : familyStructure === 'yatim_piatu'
      ? 350_000
      : tier.adultStartCash;

  const educationStage = age < 6 ? 'balita' : age < 12 ? 'sd' : age < 15 ? 'smp' : age < 18 ? 'sma' : 'lulus';
  const careerTitle =
    age < 6
      ? 'Bayi & Balita'
      : age < 12
      ? 'Siswa SD'
      : age < 15
      ? 'Siswa SMP'
      : age < 18
      ? 'Siswa SMA'
      : 'Lulusan Baru';

  const birthNarrative =
    opts?.generation && opts.generation > 1
      ? `Generasi ke-${opts.generation} dimulai di ${cityDef.name}! Kamu mewarisi ${formatRp(opts.inheritedCash ?? 0)} dari orang tuamu.`
      : isDailyMode
      ? `[MODE HARIAN · ${seed}] Lahir di ${cityDef.name} (${tier.label} · ${struct.label}). Semua pemain hari ini memulai dari titik yang identik!`
      : age === 0
      ? familyStructure === 'yatim_piatu'
        ? `Kamu lahir di ${cityDef.name} dan dibesarkan di Panti Asuhan Harapan (${tier.label}). Biaya kesehatan & sekolahmu ditanggung panti hingga lulus SMA.`
        : `Kamu lahir di ${cityDef.name}! Takdir menempatkanmu di ${tier.label} dengan kondisi ${struct.label}. Semua biaya kesehatan & sekolah ditanggung keluarga hingga SMA.`
      : `Memulai babak dewasa di ${cityDef.name} (${tier.label} · ${struct.label}) dengan tabungan awal ${formatRp(startCash)}.`;

  const initStats: Stats = {
    bahagia: familyStructure === 'yatim_piatu' ? rngInt(holder, 56, 74) : rngInt(holder, 68, 86),
    sehat: rngInt(holder, 76, 92),
    pintar: rngInt(holder, 48, 74),
    karisma: rngInt(holder, 48, 76),
    stres: age < 12 ? rngInt(holder, 5, 14) : rngInt(holder, 14, 26),
    disiplin: rngInt(holder, 44, 68),
    viral: 0,
    karma: 60,
  };

  const initial: CharacterState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    seed,
    rngState: holder.rngState,
    isDailyMode,

    name,
    gender,
    portrait,
    cityId: cityDef.id,
    city: cityDef.name,
    familyTier,
    familyStructure,
    lifestyle: familyTier === 'oldmoney' ? 'nyaman' : age < 22 ? 'hemat' : 'standar',
    generation: opts?.generation ?? 1,
    birthYear,
    age,
    year,
    alive: true,
    deathCause: null,

    cash: startCash,
    debt: 0,
    stats: initStats,

    actionPointsMax: computeActionPointsMax({ age, stats: initStats }),
    actionPointsUsed: 0,
    freeStatGainThisYear: { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 },

    educationStage,
    major: null,
    degree: null,
    hasSimC: false,

    careerId: null,
    careerTitle,
    monthlySalary: 0,
    workYears: 0,
    totalCareerYears: 0,
    jobPerformance: 62,
    jobReputation: 65,
    unemployedYears: 0,
    hasSideHustle: false,
    isRetired: false,
    pensionMonthly: 0,
    pensionFundBalance: 0,

    prisonYearsLeft: 0,
    prisonTotalYears: 0,
    crimesCommitted: 0,
    scandalsSurvived: 0,
    peakNetWorth: startCash,
    peakViral: 0,

    npcs,
    pets: [],
    socials: INITIAL_SOCIALS.map((s) => ({ ...s, active: false, followers: 0 })),
    properties: opts?.inheritedProperties ?? [],
    vehicles: [],
    collectibles: [],

    investments: {},
    marketPrices,
    priceHistory,
    marketNews,
    insiderTip: null,

    flags: {},
    firedEvents: [],
    eventHistory: {},
    lastYearEventIds: [],
    lastAmbientText: '',
    pendingCallbacks: [],
    eventQueue: [],
    lastChoiceResult: null,
    actionsThisYear: {},

    ledgerHistory: [
      {
        age,
        year,
        openingCash: startCash,
        closingCash: startCash,
        netChange: 0,
        lines: [],
      },
    ],
    netWorthHistory: [{ age, netWorth: startCash }],
    turningPoints: [{ age, label: age === 0 ? `Lahir di ${cityDef.name}` : `Memulai babak di ${cityDef.name}` }],
    rewindOrigin: null,

    logs: [
      {
        id: rngUid(holder, 'log'),
        age,
        year,
        category: 'life',
        tag: isDailyMode ? 'MODE HARIAN' : age === 0 ? 'LAHIR' : 'BABAK BARU',
        text: birthNarrative,
      },
    ],
    pendingEvent: null,
    pendingTrial: null,
    pendingInterview: null,
    activeMiniGame: null,
    checkpoints: [],
    earnedRibbon: null,
  };

  initial.rngState = holder.rngState;
  initial.checkpoints = [makeCheckpoint(initial, 'Awal Perjalanan')];
  return initial;
}

export function makeCheckpoint(state: CharacterState, label: string) {
  const clone: CharacterState = { ...state, checkpoints: [], activeMiniGame: null, pendingInterview: null };
  return {
    id: rngUid(state, 'cp'),
    age: state.age,
    year: state.year,
    label,
    snapshot: JSON.stringify(clone),
  };
}

export function restoreCheckpoint(state: CharacterState, checkpointId: string): CharacterState {
  const cp = state.checkpoints.find((c) => c.id === checkpointId);
  if (!cp) return state;
  const restored = JSON.parse(cp.snapshot) as CharacterState;
  const oldNw = calculateNetWorth(state);
  const oldRibbon = state.earnedRibbon ?? evaluateRibbon(state);
  restored.checkpoints = state.checkpoints.filter((c) => c.age <= restored.age);
  restored.rewindOrigin = {
    checkpointAge: restored.age,
    oldFinalAge: state.age,
    oldNetWorth: oldNw,
    oldCareer: state.careerTitle,
    oldRibbonTitle: oldRibbon.title,
  };
  recordTurningPoint(restored, `Putar balik dari umur ${state.age} ke ${restored.age}`);
  restored.logs = addLog(
    restored,
    'viral',
    'PUTAR BALIK',
    `Kamu kembali ke umur ${restored.age} (${cp.label}) untuk mencoba cabang hidup baru! Cabang lama: umur ${state.age}, harta ${formatRp(oldNw)}.`
  );
  return restored;
}

export function evaluateRibbon(state: CharacterState): Ribbon {
  const nw = Math.max(state.peakNetWorth, calculateNetWorth(state));
  const invVal = totalInvestmentValue(state);
  const cityDef = getCityDef(state.cityId);
  if (nw >= 5_000_000_000) return RIBBONS.sultan_pik;
  if (invVal >= 1_000_000_000) return RIBBONS.bandar_ihsg;
  if (state.crimesCommitted >= 4 || state.flags.took_bribe) return RIBBONS.buronan_kpk;
  if (state.prisonTotalYears >= 3 || state.flags.escaped_prison) return RIBBONS.legenda_sel;
  if (state.properties.length >= 3) return RIBBONS.raja_kos;
  if (state.peakViral >= 80 || totalFollowers(state) >= 100_000) return RIBBONS.viral_nasional;
  if (cityDef.abroad) return RIBBONS.perantau_global;
  if (state.flags.judol_rungkad) return RIBBONS.korban_rungkad;
  if (state.debt >= 15_000_000) return RIBBONS.terjerat_pinjol;
  if (state.age >= 80) return RIBBONS.panjang_umur;
  if (state.stats.karma >= 80) return RIBBONS.anak_berbakti;
  if (state.totalCareerYears >= 15 && state.prisonTotalYears === 0) return RIBBONS.budak_korporat;
  return RIBBONS.hidup_santai;
}

/* ================= P2 SCORECARD & OBITUARY ================= */
export interface LifeScorecard {
  karier: number;
  finansial: number;
  relasi: number;
  kesehatan: number;
  kebahagiaan: number;
  total: number;
  obituaryHeadline: string;
  obituaryBody: string;
}

export function computeLifeScorecard(state: CharacterState): LifeScorecard {
  const nw = calculateNetWorth(state);
  const peak = Math.max(nw, state.peakNetWorth);
  const karier = clamp(
    Math.round(
      Math.min(45, state.totalCareerYears * 2.2) +
        (state.degree ? 15 : 0) +
        Math.min(25, (state.monthlySalary / 25_000_000) * 25) +
        (state.jobPerformance >= 70 ? 15 : 6)
    )
  );
  const finansial = clamp(
    peak <= 0
      ? 10
      : Math.round(Math.min(100, (Math.log10(Math.max(100_000, peak)) - 5) * 24))
  );
  const livingNpcs = state.npcs.filter((n) => n.alive);
  const avgRel =
    livingNpcs.length > 0
      ? livingNpcs.reduce((acc, n) => acc + n.relation, 0) / livingNpcs.length
      : 45;
  const hasFamily = state.npcs.some((n) => n.role === 'pasangan' || n.role === 'anak');
  const relasi = clamp(Math.round(avgRel * 0.78 + (hasFamily ? 18 : 0) + (state.stats.karma >= 70 ? 8 : 0)));
  const kesehatan = clamp(Math.round(state.stats.sehat * 0.45 + Math.min(55, (state.age / 85) * 55)));
  const kebahagiaan = clamp(Math.round(state.stats.bahagia * 0.7 + (100 - state.stats.stres) * 0.3));
  const total = Math.round((karier + finansial + relasi + kesehatan + kebahagiaan) / 5);

  const ribbon = state.earnedRibbon ?? evaluateRibbon(state);
  const kidsCount = state.npcs.filter((n) => n.role === 'anak').length;
  const spouse = state.npcs.find((n) => n.role === 'pasangan');
  const familyLine = spouse
    ? `Meninggalkan pasangan tercinta ${spouse.name}${kidsCount > 0 ? ` dan ${kidsCount} anak` : ''}.`
    : kidsCount > 0
    ? `Meninggalkan ${kidsCount} buah hati penerus keluarga.`
    : 'Menjalani babak akhir hidup dengan mandiri bersama kenangan orang-orang terdekat.';

  const obituaryHeadline = `BERITA DUKA: ${state.name.toUpperCase()} (${state.age} THN) BERPULANG DI ${state.city.toUpperCase()}`;
  const obituaryBody = `${state.name} mengembuskan napas terakhir pada tahun ${state.year} karena ${state.deathCause?.toLowerCase() ?? 'faktor usia'}. Dikenal sebagai "${ribbon.title}" dengan perjalanan karier ${state.careerTitle} (${state.totalCareerYears} tahun berkarya) dan puncak harta ${formatRp(peak)}. ${familyLine}`;

  return { karier, finansial, relasi, kesehatan, kebahagiaan, total, obituaryHeadline, obituaryBody };
}

/* ================= ADVANCE YEAR (P0-1, P0-2, P0-3, P1-1, P1-2, P1-3, P2) ================= */
export function advanceYear(prev: CharacterState): CharacterState {
  if (!prev.alive) return prev;
  const cityDef = getCityDef(prev.cityId);

  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    npcs: prev.npcs.map((n) => ({ ...n, memory: [...(n.memory ?? [])] })),
    pets: prev.pets.map((p) => ({ ...p })),
    socials: prev.socials.map((ch) => ({ ...ch, postsThisYear: 0 })),
    properties: prev.properties.map((p) => ({ ...p })),
    collectibles: prev.collectibles.map((c) => ({ ...c })),
    marketPrices: { ...prev.marketPrices },
    priceHistory: Object.fromEntries(Object.entries(prev.priceHistory).map(([k, v]) => [k, [...v]])),
    flags: { ...prev.flags },
    firedEvents: [...prev.firedEvents],
    eventHistory: { ...(prev.eventHistory ?? {}) },
    lastYearEventIds: [...(prev.lastYearEventIds ?? [])],
    pendingCallbacks: [...(prev.pendingCallbacks ?? [])],
    eventQueue: [],
    lastChoiceResult: null,
    actionsThisYear: {},
    freeStatGainThisYear: { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 },
    actionPointsUsed: 0,
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    netWorthHistory: [...(prev.netWorthHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
    pendingEvent: null,
    pendingInterview: null,
  };

  s.age += 1;
  s.year += 1;

  // P0-3: Open exact new-year cash ledger starting from prev.cash
  startNewYearLedger(s, prev.cash);

  // 1. Roll next macro economic news & update market prices + dividends
  const nextNews = rngPick(s, MARKET_NEWS_POOL);
  s.marketNews = nextNews;

  let totalDividends = 0;
  for (const inv of INVESTMENTS) {
    const cur = s.marketPrices[inv.id] ?? inv.basePrice;
    const macroBias = nextNews.bias[inv.sector] ?? 0;
    let pct = inv.drift + macroBias + (rngFloat(s) * 2 - 1) * inv.volatility * 0.72;
    if (prev.insiderTip && prev.insiderTip.invId === inv.id) {
      pct = prev.insiderTip.direction === 'up' ? 0.55 + rngFloat(s) * 0.35 : -0.45 - rngFloat(s) * 0.2;
    }
    const nextPrice = Math.max(Math.round(inv.basePrice * 0.12), Math.round(cur * (1 + pct)));
    s.marketPrices[inv.id] = nextPrice;
    const hist = s.priceHistory[inv.id] ?? [cur];
    hist.push(nextPrice);
    s.priceHistory[inv.id] = hist.slice(-10);

    const h = s.investments[inv.id];
    if (h && h.units > 0 && inv.dividendYield > 0) {
      totalDividends += Math.round(h.units * nextPrice * inv.dividendYield);
    }
  }
  s.insiderTip = null;
  if (totalDividends > 0) {
    applyCash(s, 'investasi', 'Dividen Saham & Kupon SBN', totalDividends);
    s.logs = addLog(s, 'money', 'DIVIDEN & KUPON', `Dividen saham & kupon SBN cair otomatis +${formatRp(totalDividends)} ke rekeningmu!`);
  }

  // 2. Education progression
  if (s.age === 6 && s.educationStage === 'balita') {
    s.educationStage = 'sd';
    s.careerTitle = 'Siswa SD';
    if (!s.npcs.some((n) => n.role === 'bestie')) {
      const bG: Gender = rngFloat(s) < 0.5 ? 'M' : 'F';
      s.npcs.push(
        makeNpc(s, {
          name: randomFullName(bG, undefined, s),
          role: 'bestie',
          roleLabel: 'Teman Sebangku',
          age: 6,
          relation: rngInt(s, 68, 86),
          gender: bG,
        })
      );
    }
    s.logs = addLog(s, 'life', 'SEKOLAH', 'Masuk kelas 1 SD! Seragam merah putih siap dipakai dan kamu dapat teman sebangku baru.');
  } else if (s.age === 12 && s.educationStage === 'sd') {
    s.educationStage = 'smp';
    s.careerTitle = 'Siswa SMP';
    s.logs = addLog(s, 'life', 'SEKOLAH', 'Lulus SD dan masuk SMP.');
  } else if (s.age === 15 && s.educationStage === 'smp') {
    s.educationStage = 'sma';
    s.careerTitle = 'Siswa SMA';
    s.logs = addLog(s, 'life', 'SEKOLAH', 'Masuk SMA! Fase penuh dinamika, organisasi, dan persiapan masa depan.');
  } else if (s.age === 18 && s.educationStage === 'sma') {
    s.educationStage = 'lulus';
    if (!s.careerId) s.careerTitle = 'Lulusan SMA';
    recordTurningPoint(s, 'Lulus SMA');
    s.logs = addLog(s, 'career', 'LULUS SMA', 'Lulus SMA! Bebas pilih kuliah, melamar kerja, atau membangun usaha.');
  } else if (s.educationStage === 'kuliah') {
    const majorDef = MAJORS.find((m) => m.id === s.major);
    const hasRichParents =
      (s.familyTier === 'ruko' || s.familyTier === 'oldmoney') &&
      s.npcs.some((n) => n.alive && (n.role === 'ayah' || n.role === 'ibu'));
    if (majorDef && !hasRichParents) {
      applyCash(s, 'biaya_hidup', `UKT Kuliah (${majorDef.name})`, -majorDef.tuition);
    }
    applyStatChange(s, 'pintar', 5);
    applyStatChange(s, 'stres', 4);
    const prevStudy = Object.keys(s.flags).filter((k) => k.startsWith('kuliah_yr_')).length;
    s.flags[`kuliah_yr_${prevStudy + 1}`] = true;
    if (prevStudy + 1 >= 3) {
      s.educationStage = 'lulus';
      s.degree = s.major;
      if (!s.careerId) s.careerTitle = `Sarjana ${majorDef?.name ?? ''}`;
      applyStatChange(s, 'bahagia', 10);
      recordTurningPoint(s, `Wisuda Sarjana ${majorDef?.name ?? ''}`);
      s.logs = addLog(s, 'career', 'WISUDA', `Sah menyandang gelar Sarjana ${majorDef?.name ?? ''}!`);
    }
  }

  // 3. Social media passive growth & monetization
  let socialAdIncome = 0;
  for (const ch of s.socials) {
    if (!ch.active) continue;
    const growth = Math.round(ch.followers * (0.03 + s.stats.viral * 0.0012));
    ch.followers += growth;
    if (ch.followers >= 50_000) ch.verified = true;
    if (ch.followers >= 25_000) {
      socialAdIncome += Math.round(ch.followers * 38);
    }
  }
  if (socialAdIncome > 0 && s.prisonYearsLeft === 0) {
    applyCash(s, 'tunjangan', `AdSense Medsos (${formatCompactNum(totalFollowers(s))} fol)`, socialAdIncome);
    s.logs = addLog(s, 'viral', 'ADSENSE MEDSOS', `Monetisasi medsos & podcast cair +${formatRp(socialAdIncome)}!`);
  }

  // 4. Prison vs Free Annual Economy (ALL via applyCash -> exact Rp 0 ledger!)
  if (s.prisonYearsLeft > 0) {
    s.prisonYearsLeft -= 1;
    s.prisonTotalYears += 1;
    applyStatChange(s, 'bahagia', -6);
    applyStatChange(s, 'sehat', -4);
    applyStatChange(s, 'stres', 6);
    if (s.prisonYearsLeft === 0) {
      s.careerTitle = 'Mantan Napi';
      recordTurningPoint(s, 'Bebas dari Lapas');
      s.logs = addLog(s, 'crime', 'BEBAS', 'Masa tahanan selesai! Kamu keluar gerbang lapas menghirup udara bebas.');
    } else {
      s.logs = addLog(s, 'crime', 'PENJARA', `Menjalani hidup di balik jeruji. Sisa masa tahanan: ${s.prisonYearsLeft} tahun.`);
    }
  } else {
    // 4a. Career Salary, Performance, Layoff & Auto-Retirement (P0-3, P1-3, P2)
    if (s.careerId && s.monthlySalary > 0) {
      const careerDef = CAREERS.find((c) => c.id === s.careerId);
      const mode = getCareerMode(s.careerId);
      const slip = calcPayslip(s.monthlySalary);

      // EXACT Ledger lines matching Lowongan = Kontrak = Slip!
      applyCash(s, 'gaji', `Gaji Pokok ${s.careerTitle} (12 × ${formatRp(slip.monthlyGross)})`, slip.monthlyGross * 12);
      if (mode === 'kantor') {
        applyCash(s, 'thr', `Tunjangan Hari Raya (THR 1× gaji)`, slip.monthlyGross);
      }
      if (slip.bpjs > 0) {
        applyCash(s, 'pajak_bpjs', 'Potongan BPJS (4%/bln × 12)', -(slip.bpjs * 12));
      }
      if (slip.monthlyPph21 > 0) {
        applyCash(s, 'pajak_bpjs', 'Pajak PPh 21 Tahunan', -(slip.monthlyPph21 * 12));
      }

      s.workYears += 1;
      s.totalCareerYears += 1;
      s.unemployedYears = 0;

      // Stress load from career (balanced annual load)
      const stressLoad = Math.max(2, Math.round((careerDef?.stressLoad ?? 6) * 0.5));
      applyStatChange(s, 'stres', stressLoad);

      // P1-3: Performance calculation from Pintar, Disiplin, Stres, Sehat
      const perfDrift =
        Math.round((s.stats.pintar - 50) * 0.12) +
        Math.round((s.stats.disiplin - 50) * 0.16) -
        Math.round(Math.max(0, s.stats.stres - 55) * 0.22) -
        (s.stats.sehat < 35 ? 8 : 0);
      s.jobPerformance = clamp(s.jobPerformance + perfDrift, 5, 100);

      // Merit raise if performance strong; risk of SP/PHK if very low (kantor)
      if (s.jobPerformance >= 82 && mode === 'kantor') {
        const nextSal = Math.round((s.monthlySalary * 1.04) / 100_000) * 100_000;
        if (nextSal > s.monthlySalary) {
          s.monthlySalary = nextSal;
          s.jobReputation = clamp(s.jobReputation + 4);
          s.logs = addLog(s, 'career', 'EVALUASI TAHUNAN', `Kinerjamu sangat baik (${s.jobPerformance}%)! Gaji pokok disesuaikan menjadi ${formatRp(s.monthlySalary)}/bln.`);
        }
      } else if (s.jobPerformance <= 28 && mode === 'kantor') {
        const phkRoll = rngFloat(s);
        if (phkRoll < 0.45) {
          const severance = Math.round(s.monthlySalary * Math.min(6, Math.max(1, s.workYears)));
          applyCash(s, 'tunjangan', `Pesangon PHK (${s.careerTitle})`, severance);
          const oldTitle = s.careerTitle;
          s.careerId = null;
          s.monthlySalary = 0;
          s.workYears = 0;
          s.careerTitle = 'Mencari Kerja';
          s.jobReputation = clamp(s.jobReputation - 14);
          applyStatChange(s, 'bahagia', -14);
          applyStatChange(s, 'stres', 14);
          recordTurningPoint(s, `Terkena PHK dari ${oldTitle}`);
          s.logs = addLog(s, 'drama', 'PHK', `Performa anjlok (${s.jobPerformance}%) membuatmu terkena PHK dari ${oldTitle}. Pesangon cair +${formatRp(severance)}.`);
        } else {
          s.logs = addLog(s, 'drama', 'SURAT PERINGATAN', `Kinerja kantormu merosot (${s.jobPerformance}%). Manajemen melayangkan peringatan agar segera memperbaiki disiplin & kelola stres!`);
        }
      }

      // Mandatory retirement at 60 for corporate/public roles (P2 Pension)
      if (s.careerId && s.age >= 60 && mode === 'kantor') {
        const hadStatePension = Boolean(careerDef?.hasStatePension);
        const pensionAmt = hadStatePension
          ? Math.round((s.monthlySalary * Math.min(0.65, 0.25 + s.workYears * 0.025)) / 100_000) * 100_000
          : 0;
        const oldTitle = s.careerTitle;
        s.isRetired = true;
        s.pensionMonthly = Math.max(s.pensionMonthly, pensionAmt);
        s.careerId = null;
        s.monthlySalary = 0;
        s.careerTitle = hadStatePension ? `Pensiunan ${oldTitle}` : 'Pensiunan Mandiri';
        recordTurningPoint(s, `Purna tugas di usia ${s.age}`);
        s.logs = addLog(
          s,
          'career',
          'PENSIUN',
          hadStatePension
            ? `Resmi memasuki masa pensiun dari ${oldTitle}! Dana pensiun negara aktif sebesar ${formatRp(s.pensionMonthly)}/bln.`
            : `Resmi memasuki masa purna tugas dari ${oldTitle}. Jalur non-ASN tidak mendapat pensiun negara — kini hidup ditopang tabungan, aset, & DPLK.`
        );
      }
    } else if (s.age >= 22 && s.educationStage !== 'kuliah' && !s.isRetired && s.age < 60) {
      s.unemployedYears += 1;
    }

    // 4b. P2 Pension payouts (State Pension + Voluntary DPLK Annuity)
    if (s.isRetired || s.age >= 60) {
      if (s.pensionMonthly > 0) {
        applyCash(s, 'pensiun', `Dana Pensiun Negara (12 × ${formatRp(s.pensionMonthly)})`, s.pensionMonthly * 12);
      }
      if (s.pensionFundBalance > 0) {
        const growth = Math.round(s.pensionFundBalance * 0.06);
        s.pensionFundBalance += growth;
        const payout = Math.round(s.pensionFundBalance * 0.09);
        if (payout > 0) {
          s.pensionFundBalance = Math.max(0, s.pensionFundBalance - payout);
          applyCash(s, 'pensiun', 'Pencairan Dana Pensiun Mandiri (DPLK)', payout);
        }
      }
    } else if (s.pensionFundBalance > 0) {
      // Compounding voluntary DPLK before retirement
      s.pensionFundBalance = Math.round(s.pensionFundBalance * 1.07);
    }

    // 4c. Side Hustle (with real market variance & stress!)
    if (s.hasSideHustle) {
      const slowYear = rngFloat(s) < 0.25;
      const hustlePay = slowYear ? 2_000_000 : 6_000_000;
      applyCash(s, 'tunjangan', slowYear ? 'Usaha Sampingan (Pasar Sepi)' : 'Usaha Sampingan Tahunan', hustlePay);
      applyStatChange(s, 'stres', 3);
    }

    // 4d. Real Estate Rent, Upkeep, KPR Mortgage & Appreciation
    let totalRent = 0;
    let totalPropUpkeep = 0;
    let totalMortgage = 0;
    for (const p of s.properties) {
      p.currentValue = Math.round(p.currentValue * (1 + (rngFloat(s) * 0.09 - 0.01)));
      p.condition = clamp(p.condition - rngInt(s, 3, 7), 10, 100);
      if (p.rentedOut) {
        totalRent += Math.round(p.annualRent * (0.6 + p.condition / 250));
      }
      totalPropUpkeep += p.annualUpkeep;
      if (p.mortgageRemaining > 0) {
        const paid = Math.min(p.mortgageRemaining, p.annualMortgagePayment);
        p.mortgageRemaining -= paid;
        totalMortgage += paid;
      }
    }
    if (totalRent > 0) applyCash(s, 'properti', `Pendapatan Sewa Properti (${s.properties.length} unit)`, totalRent);
    if (totalPropUpkeep > 0) applyCash(s, 'properti', 'Biaya Perawatan Properti', -totalPropUpkeep);
    if (totalMortgage > 0) applyCash(s, 'cicilan', 'Cicilan KPR Tahunan', -totalMortgage);

    // 4e. Collectibles appreciation
    for (const col of s.collectibles) {
      col.currentValue = Math.round(col.currentValue * (col.authentic ? 1.12 : 0.92));
    }

    // 4f. Vehicles & Pets Upkeep
    const vehUpkeep = s.vehicles.reduce((sum, vid) => sum + (VEHICLES.find((v) => v.id === vid)?.annualCost ?? 0), 0);
    const petUpkeep = s.pets.reduce((sum, p) => sum + p.annualCost, 0);
    if (vehUpkeep > 0) applyCash(s, 'biaya_hidup', `Perawatan & Pajak Kendaraan (${s.vehicles.length})`, -vehUpkeep);
    if (petUpkeep > 0) applyCash(s, 'biaya_hidup', `Pakan & Perawatan Hewan (${s.pets.length})`, -petUpkeep);

    // 4g. Itemized Living Costs (P0-3 — transparent components, zero mystery!)
    const living = computeAnnualLivingBreakdown(s);
    const lifeTier = LIFESTYLE_TIERS[s.lifestyle ?? 'standar'];
    if (living.food > 0) {
      applyCash(s, 'biaya_hidup', `Makan & Kebutuhan Harian (${cityDef.name})`, -living.food);
    }
    if (living.housing > 0) {
      applyCash(s, 'biaya_hidup', living.housingReason, -living.housing);
    }
    if (living.family > 0) {
      applyCash(s, 'biaya_hidup', `Biaya Tanggungan Keluarga (${living.dependentCount} orang)`, -living.family);
    }
    if (living.lifestyleExtra > 0) {
      applyCash(s, 'biaya_hidup', `Gaya Hidup (${lifeTier.label.split(' ')[0]})`, -living.lifestyleExtra);
    }
    if (s.age >= 18) {
      if (lifeTier.happyBonus !== 0) applyStatChange(s, 'bahagia', lifeTier.happyBonus);
      if (lifeTier.stressDelta !== 0) applyStatChange(s, 'stres', lifeTier.stressDelta);
    }

    // 4h. Debt interest & stress
    if (s.debt > 0) {
      const interest = Math.round(s.debt * 0.35);
      s.debt += interest;
      applyStatChange(s, 'bahagia', -5);
      applyStatChange(s, 'stres', 9);
      s.logs = addLog(s, 'drama', 'PINJOL', `Bunga pinjol membengkak +${formatRp(interest)}! Total utang ${formatRp(s.debt)}.`);
    }
  }

  // 5. Pets aging
  s.pets = s.pets.filter((pet) => {
    pet.age += 1;
    pet.health = clamp(pet.health - rngInt(s, 2, 6));
    if (pet.age > 15 || pet.health <= 0) {
      applyStatChange(s, 'bahagia', -10);
      s.logs = addLog(s, 'life', 'PELIHARAAN', `${pet.name} (${pet.species}) berpulang di usia ${pet.age} tahun.`);
      return false;
    }
    return true;
  });

  // 6. P1-1 Annual Stat Drift & Cross-Stat Pressure (challenging & realistic without killing 27-year-olds!)
  s.stats.viral = clamp(s.stats.viral - (s.stats.viral > 20 ? 3 : 0));
  const conflictCount = s.npcs.filter((n) => n.alive && n.conflictFlag).length;

  if (s.age >= 18) {
    // Base stress drift (conflicts capped, unemployment, negative cash, natural equilibrium)
    let stressDelta = Math.min(6, conflictCount * 2);
    if (!s.careerId && s.educationStage !== 'kuliah' && !s.isRetired && s.age < 60) stressDelta += 3;
    if (s.cash < 0) stressDelta += 4;
    if (s.isRetired && s.cash > 20_000_000 && s.debt === 0) stressDelta -= 5;
    if (stressDelta === 0 && s.stats.stres > 35) stressDelta -= 2;
    if (stressDelta !== 0) applyStatChange(s, 'stres', stressDelta);

    // Health natural drift (gentle in 20s-30s, accelerates after 40 & 60)
    const healthDrift = s.age >= 60 ? -rngInt(s, 4, 6) : s.age >= 40 ? -rngInt(s, 2, 4) : -2;
    applyStatChange(s, 'sehat', healthDrift);

    // Happiness drift toward equilibrium without care
    const happyDrift = s.stats.bahagia > 50 ? -3 : s.stats.bahagia > 30 ? -1 : 0;
    if (happyDrift !== 0) applyStatChange(s, 'bahagia', happyDrift);

    // Charisma & Intelligence mild decay if very high without maintenance
    if (s.stats.karisma > 65) applyStatChange(s, 'karisma', -2);
    if (s.stats.pintar > 75 && s.educationStage !== 'kuliah') applyStatChange(s, 'pintar', -1);

    // Cross-stat pressure: high stress erodes health & happiness!
    if (s.stats.stres >= 75) {
      applyStatChange(s, 'sehat', -3);
      applyStatChange(s, 'bahagia', -4);
      s.logs = addLog(s, 'drama', 'STRES TINGGI', `Tekanan stres (${s.stats.stres}%) mulai menggerogoti kesehatan & ketenanganmu!`);
    } else if (s.stats.stres >= 60) {
      applyStatChange(s, 'sehat', -1);
      applyStatChange(s, 'bahagia', -2);
    }

    // Condition-weighted unprompted adverse event (illness / clinic visit)
    const illnessProb =
      0.02 +
      (s.stats.sehat < 35 ? 0.1 : 0) +
      (s.stats.stres >= 80 ? 0.07 : 0) +
      (s.age >= 55 ? 0.04 : 0);
    if (rngFloat(s) < illnessProb && s.prisonYearsLeft === 0) {
      const medCost = 650_000;
      applyCash(s, 'kejadian', 'Biaya Obat & Klinik Mendadak', -medCost);
      applyStatChange(s, 'sehat', -3);
      applyStatChange(s, 'bahagia', -3);
      s.logs = addLog(s, 'life', 'SAKIT MENDADAK', `Kondisi tubuh sempat drop dan butuh perawatan klinik (-${formatRp(medCost)}, Sehat -3).`);
    }
  } else {
    // Mild youth drift so kids don't stay frozen at 100 either
    if (s.stats.bahagia > 75) applyStatChange(s, 'bahagia', -2);
    if (s.stats.sehat > 85) applyStatChange(s, 'sehat', -2);
    if (s.stats.stres > 15) applyStatChange(s, 'stres', -3);
  }

  // 7. P1-2 NPC Aging, Neglect Decay & Proactive Outreach!
  const remainingNpcs: Npc[] = [];
  for (const npc of s.npcs) {
    if (!npc.alive) {
      remainingNpcs.push(npc);
      continue;
    }
    const prevNpc = prev.npcs.find((p) => p.id === npc.id);
    const interacted = prevNpc?.interactedThisYear ?? 0;

    npc.age += 1;
    npc.interactedThisYear = 0;
    npc.need = rngPick(s, NPC_NEEDS_POOL);

    // Neglect decay when not contacted during the year (from age 6+)
    if (interacted === 0 && s.age >= 6) {
      npc.yearsIgnored = (npc.yearsIgnored ?? 0) + 1;
      const isRomantic = npc.role === 'pdkt' || npc.role === 'pacar' || npc.role === 'tunangan' || npc.role === 'pasangan';
      const decay = isRomantic ? 8 : npc.role === 'bestie' || npc.role === 'ayah' || npc.role === 'ibu' ? 6 : 4;
      npc.relation = clamp(npc.relation - decay);
      npc.trust = clamp(npc.trust - 3);

      // Proactive NPC reaction when ignored!
      if (npc.yearsIgnored === 2) {
        npc.memory = [`Umur ${s.age}: Merasa jarang dihubungi`, ...npc.memory].slice(0, 6);
        s.logs = addLog(s, 'drama', 'PESAN RELASI', `${npc.name} (${npc.roleLabel}) mengirim pesan: "Sibuk banget ya? Udah lama nggak ada kabar."`);
      } else if (npc.yearsIgnored >= 3 && (npc.yearsIgnored === 3 || npc.yearsIgnored === 5)) {
        npc.conflictFlag = true;
        npc.memory = [`Umur ${s.age}: Kecewa berat karena ${npc.yearsIgnored} tahun diabaikan`, ...npc.memory].slice(0, 6);
        applyStatChange(s, 'bahagia', -4);
        applyStatChange(s, 'stres', 4);
        if ((npc.role === 'pdkt' || npc.role === 'pacar') && npc.relation < 35) {
          s.logs = addLog(s, 'drama', 'DIPUTUSKAN', `${npc.name} lelah diabaikan ${npc.yearsIgnored} tahun berturut-turut dan memutuskan hubungan denganmu!`);
          continue; // leaves NPC list
        }
        s.logs = addLog(
          s,
          'drama',
          'RELASI RENGGANG',
          `${npc.name} (${npc.roleLabel}) marah karena sudah ${npc.yearsIgnored} tahun diabaikan! Kedekatan merosot ke ${npc.relation}%.`
        );
      }
    } else {
      npc.yearsIgnored = 0;
      // Close healthy NPCs occasionally reach out warmly
      if (npc.relation >= 80 && !npc.conflictFlag && rngFloat(s) < 0.08 && s.age >= 15) {
        applyStatChange(s, 'bahagia', 3);
        s.logs = addLog(s, 'life', 'SAPAAAN HANGAT', `${npc.name} (${npc.roleLabel}) mengirim pesan hangat menanyakan kabarmu hari ini.`);
      }
    }

    // Elderly passing + inheritance via applyCash
    if (npc.age > 78 && rngFloat(s) < (npc.age - 75) * 0.05) {
      npc.alive = false;
      applyStatChange(s, 'bahagia', -15);
      applyStatChange(s, 'stres', 8);
      s.logs = addLog(s, 'life', 'DUKA', `${npc.name} (${npc.roleLabel}) berpulang dengan tenang di usia ${npc.age} tahun.`);
      if (npc.role === 'ayah' || npc.role === 'ibu') {
        const inherit = FAMILY_TIERS[s.familyTier].inheritMult;
        applyCash(s, 'kejadian', `Warisan Keluarga (${npc.roleLabel})`, inherit);
        recordTurningPoint(s, `Menerima warisan ${formatRp(inherit)}`);
        s.logs = addLog(s, 'money', 'WARISAN', `Kamu menerima warisan keluarga sebesar +${formatRp(inherit)}.`);
      }
    }
    remainingNpcs.push(npc);
  }
  s.npcs = remainingNpcs;

  // 8. Recalculate dynamic action budget for the new year
  s.actionPointsMax = computeActionPointsMax(s);

  // 9. Track peak net worth & netWorthHistory
  const nw = calculateNetWorth(s);
  if (nw > s.peakNetWorth) s.peakNetWorth = nw;
  if (s.stats.viral > s.peakViral) s.peakViral = s.stats.viral;
  s.netWorthHistory.push({ age: s.age, netWorth: nw });

  // Assert Rp 0 ledger invariant!
  assertLedgerIntegrity(s);

  // 10. Mortality check
  const ageDeathChance =
    s.age >= 98
      ? 1
      : s.age > 65
      ? (s.age - 65) * 0.015 + (100 - s.stats.sehat) * 0.0045
      : s.age > 45 && s.stats.sehat < 18
      ? 0.08
      : 0;
  if (s.stats.sehat <= 0 || (ageDeathChance > 0 && rngFloat(s) < ageDeathChance)) {
    s.alive = false;
    s.deathCause =
      s.stats.sehat <= 0
        ? 'Kesehatan anjlok hingga titik kritis'
        : s.stats.stres >= 90
        ? 'Kelelahan berat dan komplikasi jantung di usia lanjut'
        : 'Berpulang dengan tenang di usia lanjut';
    s.earnedRibbon = evaluateRibbon(s);
    recordTurningPoint(s, `Berpulang di usia ${s.age}`);
    s.logs = addLog(s, 'life', 'AKHIR HAYAT', `${s.name} tutup usia pada umur ${s.age} tahun. Gelar: ${s.earnedRibbon.title}.`);
    return s;
  }

  // 11. 5-year Rewind Checkpoint
  if (s.age % 5 === 0) {
    s.checkpoints = [...s.checkpoints, makeCheckpoint(s, `Persimpangan Umur ${s.age}`)].slice(-6);
  }

  // 12. P0-1 Pick 0-3 choice events for the year!
  const yearlyEvents = pickEventsForYear(s);
  if (yearlyEvents.length > 0) {
    s.pendingEvent = yearlyEvents[0];
    s.eventQueue = yearlyEvents.slice(1);
  } else if (s.prisonYearsLeft === 0) {
    s.logs = addLog(s, 'life', `UMUR ${s.age}`, pickAmbientFlavor(s));
  }

  return s;
}

/* ================= P0-1 RESOLVE EVENT CHOICE (WITH ROLLS, DELTAS & CALLBACKS) ================= */
export function resolveEventChoice(prev: CharacterState, choice: EventChoice): CharacterState {
  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    flags: { ...prev.flags },
    npcs: prev.npcs.map((n) => ({ ...n, memory: [...(n.memory ?? [])] })),
    pendingCallbacks: [...(prev.pendingCallbacks ?? [])],
    eventQueue: [...(prev.eventQueue ?? [])],
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
    pendingEvent: null,
  };

  let outcome: EventOutcome;
  let succeeded: boolean | undefined;

  if (choice.roll) {
    const r = choice.roll;
    const statVal = r.stat ? s.stats[r.stat] : 50;
    const weight = r.statWeight ?? 0.005;
    const finalChance = Math.max(0.08, Math.min(0.94, r.baseChance + (statVal - 50) * weight));
    succeeded = rngFloat(s) < finalChance;
    outcome = succeeded ? r.success : r.fail;
  } else {
    outcome = choice.effects ?? { logText: 'Keputusan diambil.' };
  }

  const coveredByParents = isSchoolDependent(prev);
  let logMsg = outcome.logText;
  const deltas: string[] = [];

  if (outcome.cash) {
    if (outcome.cash < 0 && coveredByParents && prev.pendingEvent?.category === 'life') {
      logMsg += ' (Biaya ditanggung penuh oleh orang tua/wali!)';
      deltas.push('Ditanggung Ortu');
    } else {
      applyCash(s, 'kejadian', prev.pendingEvent?.title ?? 'Keputusan Kejadian', outcome.cash);
      deltas.push(`${outcome.cash > 0 ? '+' : ''}${formatRp(outcome.cash)}`);
    }
  }
  if (outcome.debt) {
    s.debt = Math.max(0, s.debt + outcome.debt);
    deltas.push(`Utang ${outcome.debt > 0 ? '+' : ''}${formatRp(outcome.debt)}`);
  }

  const statPairs: Array<[keyof Stats, string, number | undefined]> = [
    ['bahagia', 'Bahagia', outcome.bahagia],
    ['sehat', 'Sehat', outcome.sehat],
    ['pintar', 'Pintar', outcome.pintar],
    ['karisma', 'Karisma', outcome.karisma],
    ['stres', 'Stres', outcome.stres],
    ['disiplin', 'Disiplin', outcome.disiplin],
    ['viral', 'Viral', outcome.viral],
    ['karma', 'Karma', outcome.karma],
  ];
  for (const [k, label, raw] of statPairs) {
    if (raw) {
      const actual = applyStatChange(s, k, raw);
      if (actual !== 0) deltas.push(`${label} ${actual > 0 ? '+' : ''}${actual}`);
    }
  }

  if (outcome.salaryBoostPct && s.monthlySalary > 0) {
    const nextSal = Math.round((s.monthlySalary * (1 + outcome.salaryBoostPct)) / 100_000) * 100_000;
    s.monthlySalary = nextSal;
    deltas.push(`Gaji +${Math.round(outcome.salaryBoostPct * 100)}%`);
  }
  if (outcome.performanceDelta && s.careerId) {
    s.jobPerformance = clamp(s.jobPerformance + outcome.performanceDelta);
    deltas.push(`Performa ${outcome.performanceDelta > 0 ? '+' : ''}${outcome.performanceDelta}`);
  }
  if (outcome.loseJob && s.careerId) {
    s.careerId = null;
    s.monthlySalary = 0;
    s.workYears = 0;
    s.careerTitle = 'Mencari Kerja';
    deltas.push('Keluar Kerja');
  }
  if (outcome.npcRoleDelta) {
    const target =
      outcome.npcRoleDelta.role === 'any_close'
        ? s.npcs.find((n) => n.alive)
        : s.npcs.find((n) => n.alive && n.role === outcome.npcRoleDelta?.role) ?? s.npcs.find((n) => n.alive);
    if (target) {
      if (outcome.npcRoleDelta.relation) target.relation = clamp(target.relation + outcome.npcRoleDelta.relation);
      if (outcome.npcRoleDelta.trust) target.trust = clamp(target.trust + outcome.npcRoleDelta.trust);
      if (outcome.npcRoleDelta.respect) target.respect = clamp(target.respect + outcome.npcRoleDelta.respect);
      if (outcome.npcRoleDelta.conflict) target.conflictFlag = true;
      target.memory = [`Umur ${s.age}: ${prev.pendingEvent?.title ?? 'Kejadian bersama'}`, ...target.memory].slice(0, 6);
    }
  }
  if (outcome.flag) s.flags[outcome.flag] = true;
  if (outcome.clearFlag) delete s.flags[outcome.clearFlag];
  if (outcome.unlockSimC) {
    s.hasSimC = true;
    deltas.push('SIM C Aktif');
  }
  if (outcome.scheduleCallback) {
    s.pendingCallbacks.push({
      id: rngUid(s, 'cb'),
      callbackId: outcome.scheduleCallback.callbackId,
      triggerAge: s.age + outcome.scheduleCallback.delayYears,
      sourceEventId: prev.pendingEvent?.id ?? 'unknown',
      note: outcome.scheduleCallback.note,
    });
  }
  if (outcome.prisonYears) {
    s.pendingTrial = {
      charge: prev.pendingEvent?.title ?? 'Tindak Pidana',
      proposedYears: outcome.prisonYears,
      detail: outcome.logText,
    };
  }
  if (outcome.startMiniGame) s.activeMiniGame = outcome.startMiniGame;

  // Store exact post-choice feedback (P0-1: deltas shown AFTER choosing)
  s.lastChoiceResult = {
    eventTitle: prev.pendingEvent?.title ?? 'Keputusan',
    choiceLabel: choice.label,
    succeeded,
    summary: logMsg,
    deltas,
  };

  s.logs = addLog(s, prev.pendingEvent?.category ?? 'life', prev.pendingEvent?.tag ?? 'KEPUTUSAN', logMsg, deltas);

  // Pop next queued event if any (when no mini-game or trial immediately blocks it)
  if (!s.activeMiniGame && !s.pendingTrial && s.eventQueue.length > 0) {
    s.pendingEvent = s.eventQueue[0];
    s.eventQueue = s.eventQueue.slice(1);
  }

  if (s.stats.viral > s.peakViral) s.peakViral = s.stats.viral;
  const nw = calculateNetWorth(s);
  if (nw > s.peakNetWorth) s.peakNetWorth = nw;
  assertLedgerIntegrity(s);
  return s;
}

/* ================= COURTROOM TRIAL BEFORE PRISON ================= */
export type TrialPlea = 'lbh' | 'swasta' | 'top' | 'ngaku';

export function resolveTrial(
  prev: CharacterState,
  plea: TrialPlea
): {
  state: CharacterState;
  acquitted: boolean;
  finalYears: number;
  fee: number;
  verdictTitle: string;
  verdictDetail: string;
} {
  const trial = prev.pendingTrial;
  if (!trial) {
    return { state: prev, acquitted: true, finalYears: 0, fee: 0, verdictTitle: 'Sidang Ditutup', verdictDetail: '' };
  }

  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
    pendingTrial: null,
  };

  const feeMap: Record<TrialPlea, number> = { lbh: 0, swasta: 15_000_000, top: 75_000_000, ngaku: 0 };
  const fee = feeMap[plea];
  if (fee > 0) applyCash(s, 'kejadian', `Biaya Pengacara (${plea.toUpperCase()})`, -fee);

  if (plea === 'ngaku') {
    const reduced = Math.max(1, Math.ceil(trial.proposedYears * 0.5));
    s.prisonYearsLeft += reduced;
    s.careerId = null;
    s.monthlySalary = 0;
    s.careerTitle = 'Tahanan Lapas';
    applyStatChange(s, 'karma', 5);
    applyStatChange(s, 'bahagia', -10);
    applyStatChange(s, 'stres', 12);
    recordTurningPoint(s, `Divonis ${reduced} thn penjara`);
    const verdictDetail = `Hakim mengapresiasi sikap kooperatifmu. Tuntutan ${trial.proposedYears} tahun dipangkas menjadi ${reduced} tahun penjara.`;
    s.logs = addLog(s, 'crime', 'VONIS SIDANG', `Sidang ${trial.charge}: Mengaku bersalah — divonis ${reduced} tahun penjara.`);
    return { state: s, acquitted: false, finalYears: reduced, fee: 0, verdictTitle: `DIVONIS ${reduced} TAHUN`, verdictDetail };
  }

  const smartBonus = (s.stats.pintar - 50) * 0.0025;
  const charismaBonus = (s.stats.karisma - 50) * 0.002;
  const baseWin = plea === 'top' ? 0.8 : plea === 'swasta' ? 0.48 : 0.2;
  const winChance = Math.max(0.1, Math.min(0.92, baseWin + smartBonus + charismaBonus));
  const acquitted = rngFloat(s) < winChance;

  if (acquitted) {
    applyStatChange(s, 'bahagia', 14);
    applyStatChange(s, 'viral', 10);
    applyStatChange(s, 'stres', -10);
    const lawyerName = plea === 'top' ? 'Pengacara Top Ibu Kota' : plea === 'swasta' ? 'Pengacara Swasta' : 'Pengacara LBH';
    const verdictDetail = `KETUK PALU! ${lawyerName} berhasil mematahkan dakwaan Jaksa untuk ${trial.charge}. Kamu dinyatakan BEBAS MURNI!`;
    s.logs = addLog(s, 'money', 'BEBAS SIDANG', `${verdictDetail}${fee > 0 ? ` (-${formatRp(fee)})` : ''}`);
    return { state: s, acquitted: true, finalYears: 0, fee, verdictTitle: 'BEBAS MURNI!', verdictDetail };
  }

  const finalYears =
    plea === 'top'
      ? Math.max(1, trial.proposedYears - 2)
      : plea === 'swasta'
      ? Math.max(1, trial.proposedYears - 1)
      : trial.proposedYears;
  s.prisonYearsLeft += finalYears;
  s.careerId = null;
  s.monthlySalary = 0;
  s.careerTitle = 'Tahanan Lapas';
  applyStatChange(s, 'bahagia', -16);
  applyStatChange(s, 'stres', 18);
  recordTurningPoint(s, `Masuk Lapas ${finalYears} tahun`);
  const verdictDetail = `Majelis Hakim menyatakan kamu BERSALAH atas ${trial.charge} dan menjatuhkan vonis ${finalYears} tahun penjara.`;
  s.logs = addLog(s, 'crime', 'VONIS PENJARA', `${verdictDetail}${fee > 0 ? ` (Biaya pengacara -${formatRp(fee)})` : ''}`);
  return { state: s, acquitted: false, finalYears, fee, verdictTitle: `BERSALAH · ${finalYears} TAHUN`, verdictDetail };
}

/* ================= P0-2 ACTIVITIES WITH ACTION BUDGET, DIMINISHING RETURNS & TRADE-OFFS ================= */
export type ActivityId =
  | 'balita_main'
  | 'balita_posyandu'
  | 'balita_taman'
  | 'school_belajar'
  | 'school_ekskul'
  | 'school_ketua'
  | 'school_bolos'
  | 'college_ipk'
  | 'college_bem'
  | 'college_parttime'
  | 'college_ta'
  | 'college_dropout'
  | 'work_hard'
  | 'work_overtime'
  | 'work_kissup'
  | 'work_promote'
  | 'work_slack'
  | 'ojol_tupo'
  | 'ojol_hujan'
  | 'ojol_basecamp'
  | 'biz_promo'
  | 'biz_scale'
  | 'jogging_gratis'
  | 'workout_rumah'
  | 'perpustakaan'
  | 'gym'
  | 'kursus'
  | 'healing'
  | 'bpjs'
  | 'estetika'
  | 'live_jualan'
  | 'kontroversi'
  | 'endorse'
  | 'temusapa'
  | 'side_hustle'
  | 'maling_rumah'
  | 'calo_tiket'
  | 'arisan_bodong'
  | 'korupsi_proyek'
  | 'blackjack'
  | 'judol_slots'
  | 'judol_crash'
  | 'judol_dice'
  | 'lotre'
  | 'lelang_gelap'
  | 'insider_tip'
  | 'analis_legal'
  | 'ujian_sim'
  | 'ujian_cpns'
  | 'prison_kerja'
  | 'prison_suap'
  | 'prison_kabur';

export function performActivity(
  prev: CharacterState,
  actId: ActivityId
): { state: CharacterState; toast: string; sfx: 'coin' | 'drama' | 'win' | 'fail' | 'tap' } {
  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    npcs: prev.npcs.map((n) => ({ ...n, memory: [...(n.memory ?? [])] })),
    socials: prev.socials.map((ch) => ({ ...ch })),
    collectibles: prev.collectibles.map((c) => ({ ...c })),
    actionsThisYear: { ...prev.actionsThisYear },
    freeStatGainThisYear: { ...(prev.freeStatGainThisYear ?? { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 }) },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    flags: { ...prev.flags },
  };

  // Global P0-2 Action Budget enforcement (except free exit / exam / escape)
  const freeBudgetExempt = new Set<ActivityId>(['college_dropout', 'prison_kabur', 'ujian_sim', 'ujian_cpns']);
  if (!freeBudgetExempt.has(actId) && remainingActionPoints(s) <= 0) {
    return {
      state: prev,
      toast: `Energi aksi tahun ini habis (${s.actionPointsUsed}/${s.actionPointsMax}) — klik +1 UMUR untuk lanjut!`,
      sfx: 'fail',
    };
  }

  // P1-1 Low health restriction on strenuous activities
  const strenuous = new Set<ActivityId>(['work_overtime', 'work_hard', 'ojol_tupo', 'ojol_hujan', 'biz_promo', 'gym', 'side_hustle', 'college_parttime']);
  if (strenuous.has(actId) && s.stats.sehat < 25) {
    return {
      state: prev,
      toast: 'Kondisi kesehatan terlalu lemah (<25%) untuk aktivitas berat! Berobat atau istirahat dulu.',
      sfx: 'fail',
    };
  }

  const oncePerYear = new Set<ActivityId>([
    'live_jualan',
    'endorse',
    'kontroversi',
    'maling_rumah',
    'calo_tiket',
    'arisan_bodong',
    'korupsi_proyek',
    'work_promote',
    'biz_scale',
    'college_parttime',
  ]);
  const used = s.actionsThisYear[actId] ?? 0;
  if (oncePerYear.has(actId) && used >= 1) {
    return { state: prev, toast: 'Aktivitas ini hanya bisa dilakukan 1× per tahun!', sfx: 'tap' };
  }
  const dim = diminishingMultiplier(used);
  if (dim === 0 && !freeBudgetExempt.has(actId) && !['blackjack', 'judol_slots', 'judol_crash', 'judol_dice'].includes(actId)) {
    return { state: prev, toast: 'Efek aktivitas ini sudah jenuh tahun ini — coba variasi aktivitas lain!', sfx: 'tap' };
  }

  const consumeBudget = () => {
    if (!freeBudgetExempt.has(actId)) {
      s.actionPointsUsed += 1;
    }
    s.actionsThisYear[actId] = used + 1;
  };

  const costScale = used === 0 ? 1 : used === 1 ? 1.35 : 1.75;
  const coveredByParents = isSchoolDependent(s);

  switch (actId) {
    case 'balita_main': {
      consumeBudget();
      const dp = applyStatChange(s, 'pintar', 5, { isFreeActivity: true, diminishing: dim });
      const db = applyStatChange(s, 'bahagia', 4, { isFreeActivity: true, diminishing: dim });
      s.logs = addLog(s, 'life', 'TUMBUH KEMBANG', `Bermain balok warna & puzzle kayu di rumah.`, [`Pintar +${dp}`, `Bahagia +${db}`]);
      return { state: s, toast: `Pintar +${dp} · Bahagia +${db}`, sfx: 'win' };
    }

    case 'balita_posyandu': {
      consumeBudget();
      const ds = applyStatChange(s, 'sehat', 7, { isFreeActivity: true, diminishing: dim });
      s.logs = addLog(s, 'life', 'POSYANDU', `Imunisasi & cek tumbuh kembang di Posyandu (ditanggung keluarga).`, [`Sehat +${ds}`]);
      return { state: s, toast: `Sehat +${ds} (Ditanggung Ortu)`, sfx: 'win' };
    }

    case 'balita_taman': {
      consumeBudget();
      const db = applyStatChange(s, 'bahagia', 7, { isFreeActivity: true, diminishing: dim });
      const ds = applyStatChange(s, 'sehat', 3, { isFreeActivity: true, diminishing: dim });
      s.logs = addLog(s, 'life', 'MAIN TAMAN', `Diajak jalan sore & main ayunan di taman komplek.`, [`Bahagia +${db}`, `Sehat +${ds}`]);
      return { state: s, toast: `Bahagia +${db} · Sehat +${ds}`, sfx: 'win' };
    }

    /* === INTERACTIVE SCHOOL (SD / SMP / SMA) === */
    case 'school_belajar': {
      consumeBudget();
      const dp = applyStatChange(s, 'pintar', 6, { isFreeActivity: true, diminishing: dim });
      const dd = applyStatChange(s, 'disiplin', 4, { diminishing: dim });
      applyStatChange(s, 'bahagia', -3);
      applyStatChange(s, 'stres', 4);
      s.logs = addLog(s, 'career', 'BELAJAR', `Fokus mengerjakan PR & latihan soal kelas.`, [`Pintar +${dp}`, `Disiplin +${dd}`, 'Stres +4', 'Bahagia -3']);
      return { state: s, toast: `Pintar +${dp} · Stres +4 · Bahagia -3`, sfx: 'win' };
    }

    case 'school_ekskul': {
      consumeBudget();
      const ds = applyStatChange(s, 'sehat', 4, { isFreeActivity: true, diminishing: dim });
      const dk = applyStatChange(s, 'karisma', 5, { isFreeActivity: true, diminishing: dim });
      const db = applyStatChange(s, 'bahagia', 4, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -3);
      s.logs = addLog(s, 'life', 'EKSKUL', `Aktif di ekstrakurikuler sekolah bareng teman-teman.`, [`Karisma +${dk}`, `Sehat +${ds}`, `Bahagia +${db}`]);
      return { state: s, toast: `Karisma +${dk} · Sehat +${ds} · Stres -3`, sfx: 'win' };
    }

    case 'school_ketua': {
      consumeBudget();
      const dk = applyStatChange(s, 'karisma', 5, { isFreeActivity: true, diminishing: dim });
      const dp = applyStatChange(s, 'pintar', 3, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'disiplin', 4, { diminishing: dim });
      applyStatChange(s, 'stres', 3);
      s.logs = addLog(s, 'career', 'OSIS / KETUA KELAS', `Mengatur kegiatan kelas bersama guru.`, [`Karisma +${dk}`, `Pintar +${dp}`, 'Stres +3']);
      return { state: s, toast: `Karisma +${dk} · Pintar +${dp} · Stres +3`, sfx: 'win' };
    }

    case 'school_bolos': {
      consumeBudget();
      const caught = rngFloat(s) < 0.42;
      if (caught) {
        applyStatChange(s, 'bahagia', -6);
        applyStatChange(s, 'karma', -8);
        applyStatChange(s, 'disiplin', -6);
        applyStatChange(s, 'stres', 6);
        s.logs = addLog(s, 'drama', 'KETAHUAN BK', 'Ketangkap guru BK pas bolos di warung belakang sekolah! Langsung surat panggilan.');
        return { state: s, toast: 'Ketahuan Guru BK! Disiplin -6 · Stres +6', sfx: 'drama' };
      }
      const db = applyStatChange(s, 'bahagia', 7, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -5);
      applyStatChange(s, 'disiplin', -4);
      s.logs = addLog(s, 'drama', 'BOLOS', `Berhasil cabut jam terakhir & santai di warung.`, [`Bahagia +${db}`, 'Disiplin -4']);
      return { state: s, toast: `Lolos bolos! Bahagia +${db} · Disiplin -4`, sfx: 'tap' };
    }

    /* === INTERACTIVE COLLEGE (KULIAH) === */
    case 'college_ipk': {
      consumeBudget();
      const dp = applyStatChange(s, 'pintar', 7, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'disiplin', 4, { diminishing: dim });
      applyStatChange(s, 'bahagia', -4);
      applyStatChange(s, 'stres', 6);
      s.flags.cumlaude_track = true;
      s.logs = addLog(s, 'career', 'KEJAR IPK', `Begadang di perpustakaan kampus menyusun tugas & praktikum.`, [`Pintar +${dp}`, 'Stres +6', 'Bahagia -4']);
      return { state: s, toast: `Pintar +${dp} · Stres +6`, sfx: 'win' };
    }

    case 'college_bem': {
      consumeBudget();
      const dk = applyStatChange(s, 'karisma', 6, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'viral', 4);
      applyStatChange(s, 'stres', 3);
      s.logs = addLog(s, 'life', 'BEM KAMPUS', `Aktif jadi panitia organisasi BEM kampus.`, [`Karisma +${dk}`, 'Viral +4', 'Stres +3']);
      return { state: s, toast: `Karisma +${dk} · Viral +4`, sfx: 'win' };
    }

    case 'college_parttime': {
      consumeBudget();
      const pay = rngInt(s, 12, 22) * 100_000;
      applyCash(s, 'aktivitas', 'Kerja Part-Time Mahasiswa', pay);
      applyStatChange(s, 'sehat', -5);
      applyStatChange(s, 'bahagia', -3);
      applyStatChange(s, 'stres', 7);
      s.logs = addLog(s, 'money', 'PART-TIME KAMPUS', `Ambil kerja part-time di sela jadwal kuliah.`, [`+${formatRp(pay)}`, 'Sehat -5', 'Stres +7']);
      return { state: s, toast: `Part-time +${formatRp(pay)} · Stres +7`, sfx: 'coin' };
    }

    case 'college_ta': {
      consumeBudget();
      const caught = rngFloat(s) < 0.35;
      if (caught) {
        applyStatChange(s, 'pintar', -4);
        applyStatChange(s, 'disiplin', -5);
        applyStatChange(s, 'stres', 7);
        s.logs = addLog(s, 'drama', 'KETAHUAN DOSEN', 'Ketahuan titip absen oleh dosen! Nilai mata kuliah terancam.');
        return { state: s, toast: 'Ketahuan dosen! Pintar -4 · Stres +7', sfx: 'fail' };
      }
      const db = applyStatChange(s, 'bahagia', 6, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -6);
      applyStatChange(s, 'disiplin', -3);
      s.logs = addLog(s, 'life', 'NONGKRONG', `Titip absen aman — ngopi santai di warkop depan kampus.`, [`Bahagia +${db}`, 'Stres -6']);
      return { state: s, toast: `Santai di warkop! Bahagia +${db} · Stres -6`, sfx: 'tap' };
    }

    case 'college_dropout':
      s.educationStage = 'lulus';
      s.major = null;
      if (!s.careerId) s.careerTitle = 'Eks Mahasiswa';
      applyStatChange(s, 'stres', -6);
      recordTurningPoint(s, 'Berhenti kuliah (Drop Out)');
      s.logs = addLog(s, 'drama', 'DROP OUT', 'Kamu memutuskan berhenti kuliah dan memilih fokus meniti jalan hidup sendiri.');
      return { state: s, toast: 'Keluar dari kuliah.', sfx: 'drama' };

    /* === INTERACTIVE WORKPLACE === */
    case 'work_hard': {
      if (!s.careerId) return { state: prev, toast: 'Kamu belum punya pekerjaan.', sfx: 'tap' };
      consumeBudget();
      const perfGain = Math.max(4, Math.round(12 * dim));
      s.jobPerformance = clamp(s.jobPerformance + perfGain);
      applyStatChange(s, 'disiplin', 3, { diminishing: dim });
      applyStatChange(s, 'sehat', -5);
      applyStatChange(s, 'bahagia', -3);
      applyStatChange(s, 'stres', 7);
      s.flags.hard_worker = true;
      for (const n of s.npcs) {
        if (n.role === 'bos' && n.alive) {
          n.relation = clamp(n.relation + Math.round(8 * dim));
          n.respect = clamp(n.respect + Math.round(7 * dim));
        }
      }
      s.logs = addLog(s, 'career', 'KERJA KERAS', `Tuntaskan target KPI lebih cepat dari tenggat!`, [`Performa +${perfGain}`, 'Sehat -5', 'Stres +7']);
      return { state: s, toast: `Performa +${perfGain}% · Stres +7 · Sehat -5`, sfx: 'win' };
    }

    case 'work_overtime': {
      if (!s.careerId || s.monthlySalary <= 0) return { state: prev, toast: 'Kamu belum bekerja.', sfx: 'tap' };
      consumeBudget();
      const otPay = Math.max(400_000, Math.round(s.monthlySalary * 0.2 * dim));
      applyCash(s, 'tunjangan', `Uang Lembur (${s.careerTitle})`, otPay);
      s.jobPerformance = clamp(s.jobPerformance + Math.round(6 * dim));
      applyStatChange(s, 'sehat', -7);
      applyStatChange(s, 'bahagia', -5);
      applyStatChange(s, 'stres', 9);
      s.logs = addLog(s, 'money', 'LEMBUR KANTOR', `Ambil proyek lembur akhir pekan.`, [`+${formatRp(otPay)}`, 'Sehat -7', 'Stres +9']);
      return { state: s, toast: `Lembur +${formatRp(otPay)} · Sehat -7 · Stres +9`, sfx: 'coin' };
    }

    case 'work_kissup': {
      if (!s.careerId) return { state: prev, toast: 'Kamu belum bekerja.', sfx: 'tap' };
      const cost = Math.round(150_000 * costScale);
      if (s.cash < cost) return { state: prev, toast: `Butuh ${formatRp(cost)} untuk traktir kopi Bos.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Traktir Kopi Atasan', -cost);
      applyStatChange(s, 'karisma', 3, { diminishing: dim });
      for (const n of s.npcs) {
        if (n.role === 'bos' && n.alive) {
          n.relation = clamp(n.relation + Math.round(14 * dim));
          n.trust = clamp(n.trust + Math.round(8 * dim));
          n.interactedThisYear += 1;
        }
      }
      s.logs = addLog(s, 'career', 'DEKATI BOS', `Traktir kopi & diskusi proyek bareng Bos.`, [`-${formatRp(cost)}`, 'Relasi Bos+']);
      return { state: s, toast: `Relasi Bos naik · -${formatRp(cost)}`, sfx: 'win' };
    }

    case 'work_promote': {
      if (!s.careerId || s.monthlySalary <= 0) return { state: prev, toast: 'Kamu belum bekerja.', sfx: 'tap' };
      consumeBudget();
      const bos = s.npcs.find((n) => n.role === 'bos' && n.alive);
      const bosRel = bos?.relation ?? 50;
      const chance =
        0.12 +
        (s.jobPerformance / 100) * 0.35 +
        (bosRel / 100) * 0.25 +
        (s.workYears >= 2 ? 0.14 : 0);
      if (rngFloat(s) < chance) {
        s.monthlySalary = Math.round((s.monthlySalary * 1.2) / 100_000) * 100_000;
        s.flags.hard_worker = false;
        s.jobReputation = clamp(s.jobReputation + 8);
        if (!s.careerTitle.startsWith('Senior ') && !s.careerTitle.startsWith('Kepala ')) {
          s.careerTitle = `Senior ${s.careerTitle}`;
        } else if (s.careerTitle.startsWith('Senior ')) {
          s.careerTitle = s.careerTitle.replace('Senior ', 'Kepala ');
        }
        applyStatChange(s, 'bahagia', 12);
        recordTurningPoint(s, `Promosi jadi ${s.careerTitle}`);
        s.logs = addLog(s, 'career', 'PROMOSI JABATAN', `RESMI NAIK JABATAN jadi ${s.careerTitle}! Gaji pokok kini ${formatRp(s.monthlySalary)}/bln.`);
        return { state: s, toast: `PROMOSI! Jadi ${s.careerTitle} (+20% gaji)`, sfx: 'win' };
      }
      applyStatChange(s, 'bahagia', -5);
      applyStatChange(s, 'stres', 4);
      s.logs = addLog(s, 'drama', 'PROMOSI DITUNDA', `HRD menilai performa (${s.jobPerformance}%) & masa kerja belum cukup untuk promosi tahun ini.`);
      return { state: s, toast: 'Promosi ditunda — naikkan performa & relasi Bos!', sfx: 'fail' };
    }

    case 'work_slack': {
      if (!s.careerId) return { state: prev, toast: 'Kamu belum bekerja.', sfx: 'tap' };
      consumeBudget();
      const caught = rngFloat(s) < 0.36;
      if (caught) {
        s.jobPerformance = clamp(s.jobPerformance - 16);
        for (const n of s.npcs) {
          if (n.role === 'bos' && n.alive) n.relation = clamp(n.relation - 16);
        }
        applyStatChange(s, 'bahagia', -6);
        applyStatChange(s, 'stres', 8);
        s.logs = addLog(s, 'drama', 'KENA SP1', 'Ketahuan santai di jam kerja! Performa & relasi Bos anjlok.');
        return { state: s, toast: 'Ketahuan gabut! Performa -16 · Bos -16', sfx: 'drama' };
      }
      applyStatChange(s, 'bahagia', 6, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -8);
      s.jobPerformance = clamp(s.jobPerformance - 4);
      s.logs = addLog(s, 'life', 'GABUT KANTOR', 'Berhasil curi waktu istirahat di jam kerja (Stres -8, Performa -4).');
      return { state: s, toast: 'Stres -8 · Performa -4', sfx: 'tap' };
    }

    /* === OJOL === */
    case 'ojol_tupo': {
      if (s.careerId !== 'ojol') return { state: prev, toast: 'Khusus Driver Ojol.', sfx: 'tap' };
      consumeBudget();
      const bonus = Math.round(rngInt(s, 35, 65) * 10_000 * dim);
      applyCash(s, 'tunjangan', 'Bonus Tupo Driver Ojol', bonus);
      applyStatChange(s, 'sehat', -6);
      applyStatChange(s, 'stres', 6);
      s.logs = addLog(s, 'money', 'TUPO OJOL', `Narik dari subuh sampai malam mengejar poin Tupo.`, [`+${formatRp(bonus)}`, 'Sehat -6', 'Stres +6']);
      return { state: s, toast: `Tupo +${formatRp(bonus)} · Sehat -6`, sfx: 'coin' };
    }

    case 'ojol_hujan': {
      if (s.careerId !== 'ojol') return { state: prev, toast: 'Khusus Driver Ojol.', sfx: 'tap' };
      consumeBudget();
      const bonus = Math.round(rngInt(s, 50, 95) * 10_000 * dim);
      applyCash(s, 'tunjangan', 'Tarif Surge Hujan Ojol', bonus);
      const sick = rngFloat(s) < 0.38;
      applyStatChange(s, 'sehat', sick ? -12 : -6);
      applyStatChange(s, 'stres', 6);
      s.logs = addLog(
        s,
        'money',
        'TARIF HUJAN',
        sick ? `Terjang hujan demi tarif surge, tapi pulang-pulang meriang.` : `Orderan jam hujan sukses besar!`,
        [`+${formatRp(bonus)}`, sick ? 'Sehat -12' : 'Sehat -6']
      );
      return { state: s, toast: sick ? `+${formatRp(bonus)} · Masuk angin (-12 Sehat)!` : `Tarif hujan +${formatRp(bonus)}`, sfx: 'coin' };
    }

    case 'ojol_basecamp': {
      consumeBudget();
      const db = applyStatChange(s, 'bahagia', 7, { isFreeActivity: true, diminishing: dim });
      const dk = applyStatChange(s, 'karisma', 3, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -9);
      s.logs = addLog(s, 'life', 'BASECAMP OJOL', `Ngopi & istirahat bareng sesama driver di basecamp.`, [`Bahagia +${db}`, `Stres -9`, `Karisma +${dk}`]);
      return { state: s, toast: `Bahagia +${db} · Stres -9`, sfx: 'win' };
    }

    /* === SELF-EMPLOYED / MANDIRI === */
    case 'biz_promo': {
      if (getCareerMode(s.careerId) !== 'mandiri') return { state: prev, toast: 'Khusus usaha mandiri.', sfx: 'tap' };
      const adBudget = Math.round(Math.max(500_000, s.monthlySalary * 0.12));
      if (s.cash < adBudget) return { state: prev, toast: `Kampanye promo butuh modal iklan ${formatRp(adBudget)}.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Biaya Iklan Flash Sale', -adBudget);
      const hit = rngFloat(s) < 0.68 + s.stats.karisma / 400;
      applyStatChange(s, 'sehat', -5);
      applyStatChange(s, 'stres', 7);
      if (hit) {
        const rev = Math.round(adBudget * (2.1 + rngFloat(s) * 1.1) * dim);
        applyCash(s, 'tunjangan', 'Omzet Flash Sale Usaha', rev);
        applyStatChange(s, 'viral', 4);
        s.logs = addLog(s, 'money', 'FLASH SALE SUKSES', `Modal iklan -${formatRp(adBudget)} menghasilkan omzet +${formatRp(rev)}!`);
        return { state: s, toast: `Bersih +${formatRp(rev - adBudget)} · Stres +7`, sfx: 'coin' };
      }
      applyStatChange(s, 'bahagia', -4);
      s.logs = addLog(s, 'drama', 'IKLAN BONCOS', `Kampanye iklan -${formatRp(adBudget)} sepi klik karena algoritma berubah.`);
      return { state: s, toast: `Promo sepi (-${formatRp(adBudget)})`, sfx: 'fail' };
    }

    case 'biz_scale': {
      if (getCareerMode(s.careerId) !== 'mandiri' || s.monthlySalary <= 0) return { state: prev, toast: 'Khusus usaha mandiri.', sfx: 'tap' };
      const modal = Math.round(s.monthlySalary * 0.85);
      if (s.cash < modal) return { state: prev, toast: `Ekspansi butuh modal ${formatRp(modal)}.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Modal Ekspansi Usaha', -modal);
      applyStatChange(s, 'stres', 8);
      const ok = rngFloat(s) < 0.56 + s.stats.pintar / 380;
      if (ok) {
        s.monthlySalary = Math.round((s.monthlySalary * 1.18) / 100_000) * 100_000;
        applyStatChange(s, 'bahagia', 8);
        s.logs = addLog(s, 'money', 'EKSPANSI USAHA', `Ekspansi modal -${formatRp(modal)} sukses! Omzet bulanan naik jadi ${formatRp(s.monthlySalary)}/bln.`);
        return { state: s, toast: `Ekspansi sukses! Omzet +18%/bln`, sfx: 'win' };
      }
      applyStatChange(s, 'bahagia', -6);
      s.logs = addLog(s, 'drama', 'BONCOS EKSPANSI', `Modal ekspansi -${formatRp(modal)} belum balik modal karena pasar sedang lesu.`);
      return { state: s, toast: `Ekspansi gagal (-${formatRp(modal)})`, sfx: 'fail' };
    }

    /* === FREE & PAID SELF-IMPROVEMENT (WITH P0-2 DIMINISHING + CAP + TRADE-OFFS!) === */
    case 'jogging_gratis': {
      if (s.age < 5) return { state: prev, toast: 'Masih terlalu kecil untuk jogging sendiri!', sfx: 'fail' };
      consumeBudget();
      const ds = applyStatChange(s, 'sehat', 5, { isFreeActivity: true, diminishing: dim });
      const db = applyStatChange(s, 'bahagia', 3, { isFreeActivity: true, diminishing: dim });
      const dk = applyStatChange(s, 'karisma', 2, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'stres', -6);
      s.logs = addLog(s, 'life', 'JOGGING GRATIS', `Lari sore keliling taman kota.`, [`Sehat +${ds}`, `Bahagia +${db}`, `Karisma +${dk}`, 'Stres -6']);
      return { state: s, toast: `Sehat +${ds} · Stres -6 (Efek ${Math.round(dim * 100)}%)`, sfx: 'win' };
    }

    case 'workout_rumah': {
      if (s.age < 6) return { state: prev, toast: 'Tunggu umur 6+ untuk olahraga rutin.', sfx: 'fail' };
      consumeBudget();
      const ds = applyStatChange(s, 'sehat', 5, { isFreeActivity: true, diminishing: dim });
      const dk = applyStatChange(s, 'karisma', 4, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'disiplin', 2, { diminishing: dim });
      applyStatChange(s, 'stres', -4);
      s.logs = addLog(s, 'life', 'WORKOUT RUMAH', `Push-up & calisthenics mandiri di kamar.`, [`Sehat +${ds}`, `Karisma +${dk}`, 'Stres -4']);
      return { state: s, toast: `Sehat +${ds} · Karisma +${dk} (Efek ${Math.round(dim * 100)}%)`, sfx: 'win' };
    }

    case 'perpustakaan': {
      if (s.age < 5) return { state: prev, toast: 'Belum bisa baca buku sendiri!', sfx: 'fail' };
      consumeBudget();
      const dp = applyStatChange(s, 'pintar', 5, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'disiplin', 2, { diminishing: dim });
      applyStatChange(s, 'bahagia', -2);
      applyStatChange(s, 'stres', 4);
      s.logs = addLog(s, 'career', 'PERPUSTAKAAN', `Membaca buku di perpustakaan daerah.`, [`Pintar +${dp}`, 'Stres +4', 'Bahagia -2']);
      return { state: s, toast: `Pintar +${dp} · Stres +4 (Efek ${Math.round(dim * 100)}%)`, sfx: 'win' };
    }

    case 'gym': {
      if (s.age < 14) return { state: prev, toast: 'Gym berbayar dibuka mulai umur 14 tahun.', sfx: 'fail' };
      const cost = coveredByParents ? 0 : Math.round(350_000 * costScale);
      if (cost > 0 && s.cash < cost) return { state: prev, toast: `Saldo kurang ${formatRp(cost)}.`, sfx: 'fail' };
      consumeBudget();
      if (cost > 0) applyCash(s, 'aktivitas', 'Membership Gym', -cost);
      const ds = applyStatChange(s, 'sehat', 8, { isFreeActivity: coveredByParents, diminishing: dim });
      const dk = applyStatChange(s, 'karisma', 5, { isFreeActivity: coveredByParents, diminishing: dim });
      applyStatChange(s, 'stres', -7);
      s.logs = addLog(s, 'life', 'GYM', coveredByParents ? 'Latihan di gym (ditanggung ortu).' : `Latihan angkat beban di gym (-${formatRp(cost)}).`, [`Sehat +${ds}`, `Karisma +${dk}`, 'Stres -7']);
      return { state: s, toast: `Sehat +${ds} · Karisma +${dk} · Stres -7`, sfx: 'win' };
    }

    case 'kursus': {
      const cost = coveredByParents ? 0 : Math.round(950_000 * costScale);
      if (cost > 0 && s.cash < cost) return { state: prev, toast: `Butuh ${formatRp(cost)}.`, sfx: 'fail' };
      consumeBudget();
      if (cost > 0) applyCash(s, 'aktivitas', 'Bootcamp & Sertifikasi', -cost);
      const dp = applyStatChange(s, 'pintar', 8, { isFreeActivity: coveredByParents, diminishing: dim });
      applyStatChange(s, 'disiplin', 3, { diminishing: dim });
      applyStatChange(s, 'bahagia', -3);
      applyStatChange(s, 'stres', 6);
      s.logs = addLog(s, 'career', coveredByParents ? 'BIMBEL' : 'BOOTCAMP', coveredByParents ? 'Ikut bimbel sepulang sekolah (ditanggung ortu).' : `Selesai bootcamp skill baru (-${formatRp(cost)}).`, [`Pintar +${dp}`, 'Stres +6']);
      return { state: s, toast: `Pintar +${dp} · Stres +6`, sfx: 'win' };
    }

    case 'healing': {
      const cost = coveredByParents ? 0 : Math.round(1_400_000 * costScale);
      if (cost > 0 && s.cash < cost) return { state: prev, toast: `Saldo kurang ${formatRp(cost)}.`, sfx: 'fail' };
      consumeBudget();
      if (cost > 0) applyCash(s, 'aktivitas', 'Staycation & Healing', -cost);
      const db = applyStatChange(s, 'bahagia', 13, { isFreeActivity: coveredByParents, diminishing: dim });
      const ds = applyStatChange(s, 'sehat', 3, { isFreeActivity: coveredByParents, diminishing: dim });
      applyStatChange(s, 'stres', -18);
      s.logs = addLog(s, 'life', 'HEALING', coveredByParents ? 'Jalan-jalan bersama keluarga (ditanggung ortu).' : `Staycation akhir pekan (-${formatRp(cost)}) meredakan penat.`, [`Bahagia +${db}`, 'Stres -18', `Sehat +${ds}`]);
      return { state: s, toast: `Bahagia +${db} · Stres -18`, sfx: 'win' };
    }

    case 'bpjs': {
      const cost = coveredByParents ? 0 : Math.round(200_000 * costScale);
      if (cost > 0 && s.cash < cost) return { state: prev, toast: `Saldo kurang ${formatRp(cost)}.`, sfx: 'fail' };
      consumeBudget();
      if (cost > 0) applyCash(s, 'aktivitas', 'Periksa Dokter & BPJS', -cost);
      const ds = applyStatChange(s, 'sehat', 11, { isFreeActivity: coveredByParents, diminishing: dim });
      applyStatChange(s, 'stres', -4);
      s.logs = addLog(s, 'life', 'DOKTER & RS', coveredByParents ? 'Periksa dokter & vitamin (ditanggung ortu).' : `Check-up rutin BPJS (-${formatRp(cost)}).`, [`Sehat +${ds}`]);
      return { state: s, toast: `Sehat +${ds}`, sfx: 'win' };
    }

    case 'estetika': {
      const cost = Math.round(8_000_000 * costScale);
      if (s.cash < cost) return { state: prev, toast: `Butuh ${formatRp(cost)} untuk perawatan klinik estetika.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Perawatan Klinik Estetika', -cost);
      const botched = rngFloat(s) < 0.16;
      if (botched) {
        applyStatChange(s, 'karisma', -12);
        applyStatChange(s, 'bahagia', -10);
        applyStatChange(s, 'stres', 10);
        applyStatChange(s, 'viral', 12);
        s.logs = addLog(s, 'drama', 'GAGAL ESTETIKA', 'Perawatan klinik abal-abal bikin wajah bengkak 2 minggu!');
        return { state: s, toast: 'Klinik gagal! Karisma -12 · Stres +10', sfx: 'drama' };
      }
      const dk = applyStatChange(s, 'karisma', 14, { diminishing: dim });
      applyStatChange(s, 'bahagia', 8, { diminishing: dim });
      s.logs = addLog(s, 'life', 'GLOW UP', `Perawatan klinik sukses (-${formatRp(cost)})!`, [`Karisma +${dk}`]);
      return { state: s, toast: `Glow up sukses! Karisma +${dk}`, sfx: 'win' };
    }

    case 'live_jualan': {
      consumeBudget();
      const fol = totalFollowers(s);
      const scaledBase = Math.round(250_000 + s.stats.viral * 18_000 + fol * 14);
      s.activeMiniGame = {
        type: 'liveRush',
        rewardBase: scaledBase,
        topic: 'Live Interaktif Balas Netizen',
      };
      return { state: s, toast: 'Studio Live dimulai!', sfx: 'tap' };
    }

    case 'kontroversi': {
      consumeBudget();
      const sued = rngFloat(s) < 0.4;
      applyStatChange(s, 'viral', 16);
      applyStatChange(s, 'karma', -12);
      applyStatChange(s, 'stres', 10);
      s.scandalsSurvived += 1;
      for (const ch of s.socials) if (ch.active) ch.followers += rngInt(s, 800, 3800);
      if (s.stats.viral > s.peakViral) s.peakViral = s.stats.viral;
      if (sued) {
        applyCash(s, 'kejadian', 'Denda Damai Somasi Medsos', -6_000_000);
        s.logs = addLog(s, 'drama', 'SOMASI', 'Senggolan pedasmu trending #1, tapi langsung kena somasi -Rp 6,0 jt!');
        return { state: s, toast: 'Viral +16 · Kena Somasi -Rp 6 jt!', sfx: 'drama' };
      }
      applyCash(s, 'tunjangan', 'Honor Tampil Gimmick Viral', 1_200_000);
      s.logs = addLog(s, 'viral', 'GIMMICK VIRAL', 'Drama sengajamu meledak! Undangan tampil cair +Rp 1,2 jt.');
      return { state: s, toast: 'Viral +16 · +Rp 1,2 jt!', sfx: 'coin' };
    }

    case 'endorse': {
      const fol = totalFollowers(s);
      if (s.stats.viral < 35 && fol < 10_000) {
        return { state: prev, toast: 'Butuh Viral 35% atau 10 rb followers untuk dapat endorse.', sfx: 'fail' };
      }
      consumeBudget();
      const pay = Math.round(650_000 + s.stats.viral * 45_000 + fol * 18);
      applyCash(s, 'tunjangan', 'Kontrak Endorse Brand', pay);
      applyStatChange(s, 'bahagia', 3);
      s.logs = addLog(s, 'money', 'ENDORSE', `Kerja sama brand cair +${formatRp(pay)}!`);
      return { state: s, toast: `Endorse cair +${formatRp(pay)}`, sfx: 'coin' };
    }

    case 'temusapa': {
      const existing = s.npcs.find(
        (n) => n.alive && (n.role === 'pdkt' || n.role === 'pacar' || n.role === 'tunangan' || n.role === 'pasangan')
      );
      if (existing) return { state: prev, toast: `Kamu sudah dekat dengan ${existing.name} (${existing.roleLabel}).`, sfx: 'tap' };
      if (s.cash < 200_000) return { state: prev, toast: 'Butuh Rp 200 rb untuk kencan kopi pertama.', sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'relasi', 'Kencan Kopi TemuSapa', -200_000);
      if (rngFloat(s) < 0.7 + (s.stats.karisma - 50) * 0.004) {
        const g: Gender = s.gender === 'M' ? 'F' : 'M';
        const pAge = Math.max(18, s.age + rngInt(s, -3, 3));
        const partner = makeNpc(s, {
          name: randomFullName(g, undefined, s),
          role: 'pdkt',
          roleLabel: 'Gebetan (PDKT)',
          age: pAge,
          relation: rngInt(s, 50, 66),
          gender: g,
        });
        partner.memory = [`Umur ${s.age}: Kenalan pertama di TemuSapa`];
        s.npcs.unshift(partner);
        applyStatChange(s, 'bahagia', 8);
        applyStatChange(s, 'stres', -4);
        s.logs = addLog(s, 'drama', 'TEMUSAPA', `Cocok di TemuSapa! Kamu mulai PDKT dengan ${partner.name}. Bangun kedekatan & kepercayaan sebelum menembak!`);
        return { state: s, toast: `Mulai PDKT dengan ${partner.name}!`, sfx: 'win' };
      }
      applyStatChange(s, 'bahagia', -4);
      s.logs = addLog(s, 'drama', 'DI-GHOSTING', 'Sudah bayar kopi Rp 200 ribu, besoknya chat cuma centang satu.');
      return { state: s, toast: 'Kena ghosting di TemuSapa...', sfx: 'fail' };
    }

    case 'side_hustle': {
      if (s.hasSideHustle) {
        const modal = 300_000;
        if (s.cash < modal) return { state: prev, toast: `Modal proyek sampingan butuh ${formatRp(modal)}.`, sfx: 'fail' };
        consumeBudget();
        applyCash(s, 'aktivitas', 'Modal Proyek Sampingan', -modal);
        applyStatChange(s, 'sehat', -6);
        applyStatChange(s, 'stres', 8);
        if (rngFloat(s) < 0.72 + (s.stats.pintar - 50) * 0.004) {
          const rev = Math.round(1_250_000 * dim);
          applyCash(s, 'tunjangan', 'Bayaran Proyek Sampingan', rev);
          s.logs = addLog(s, 'money', 'SIDE HUSTLE', `Proyek sampingan tuntas (+${formatRp(rev - modal)} bersih, Stres +8).`);
          return { state: s, toast: `Bersih +${formatRp(rev - modal)} · Stres +8`, sfx: 'coin' };
        }
        applyStatChange(s, 'bahagia', -5);
        s.logs = addLog(s, 'drama', 'PROYEK BATAL', `Klien proyek sampingan membatalkan pesanan! Rugi modal -${formatRp(modal)}.`);
        return { state: s, toast: `Klien batal! Rugi -${formatRp(modal)}`, sfx: 'fail' };
      }
      const startModal = 1_500_000;
      if (s.cash < startModal) return { state: prev, toast: `Merintis usaha sampingan butuh modal alat ${formatRp(startModal)}.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Modal Awal Usaha Sampingan', -startModal);
      s.hasSideHustle = true;
      s.logs = addLog(s, 'money', 'SIDE HUSTLE', `Resmi buka jasa freelance sampingan (modal -${formatRp(startModal)}).`);
      return { state: s, toast: `Side hustle aktif (-${formatRp(startModal)})!`, sfx: 'win' };
    }

    case 'maling_rumah':
      consumeBudget();
      s.activeMiniGame = { type: 'tactical', mode: 'burglary', rewardLoot: rngInt(s, 4, 12) * 1_000_000 };
      return { state: s, toast: 'Menyusup ke rumah mewah...', sfx: 'tap' };

    case 'calo_tiket': {
      consumeBudget();
      s.crimesCommitted += 1;
      applyStatChange(s, 'karma', -12);
      applyStatChange(s, 'stres', 6);
      if (rngFloat(s) < 0.4) {
        s.pendingTrial = {
          charge: 'Praktik Calo Tiket Ilegal',
          proposedYears: 1,
          detail: 'Petugas keamanan menangkap tangan aksi jual ulang tiket ilegalmu!',
        };
        s.logs = addLog(s, 'crime', 'DITANGKAP', 'Aksi calo tiket konsermu diciduk petugas! Menunggu sidang.');
        return { state: s, toast: 'Tertangkap polisi! Siap-siap sidang!', sfx: 'drama' };
      }
      const gain = rngInt(s, 15, 40) * 100_000;
      applyCash(s, 'kejadian', 'Cuan Calo Tiket', gain);
      s.logs = addLog(s, 'crime', 'CALO TIKET', `Jual ulang tiket konser! Cuan gelap +${formatRp(gain)}.`);
      return { state: s, toast: `Cuan gelap +${formatRp(gain)}`, sfx: 'coin' };
    }

    case 'arisan_bodong': {
      consumeBudget();
      s.crimesCommitted += 1;
      applyStatChange(s, 'karma', -22);
      applyStatChange(s, 'stres', 12);
      if (rngFloat(s) < 0.52) {
        applyStatChange(s, 'viral', 25);
        s.pendingTrial = {
          charge: 'Penipuan Skema Arisan Bodong',
          proposedYears: 4,
          detail: 'Para korban menggeruduk rumahmu bersama polisi. Jaksa menuntut 4 tahun penjara!',
        };
        s.logs = addLog(s, 'crime', 'DIGREBEK', 'Korban arisan bodong menggeruduk rumahmu bareng polisi!');
        return { state: s, toast: 'Digrebek! Kamu diseret ke Pengadilan!', sfx: 'drama' };
      }
      const gain = rngInt(s, 10, 24) * 1_000_000;
      applyCash(s, 'kejadian', 'Hasil Skema Arisan Bodong', gain);
      s.logs = addLog(s, 'crime', 'ARISAN BODONG', `Skema arisan bodong menghasilkan +${formatRp(gain)}.`);
      return { state: s, toast: `Cuan ekstrem +${formatRp(gain)}`, sfx: 'coin' };
    }

    case 'korupsi_proyek': {
      const currentCareer = CAREERS.find((c) => c.id === s.careerId);
      if (!currentCareer?.allowsCorruption) {
        return { state: prev, toast: 'Harus punya jabatan kantor/publik/proyek dulu!', sfx: 'fail' };
      }
      consumeBudget();
      s.crimesCommitted += 1;
      applyStatChange(s, 'karma', -28);
      applyStatChange(s, 'stres', 15);
      s.flags.took_bribe = true;
      if (rngFloat(s) < 0.48) {
        applyStatChange(s, 'viral', 40);
        s.pendingTrial = {
          charge: 'Korupsi & Suap Proyek (Tipikor)',
          proposedYears: 5,
          detail: 'Kena OTT KPK dengan koper uang tunai! Jaksa menuntut 5 tahun penjara.',
        };
        s.logs = addLog(s, 'crime', 'OTT KPK', 'Kena OTT KPK dengan koper uang! Langsung diseret ke Pengadilan Tipikor.');
        return { state: s, toast: 'OTT KPK! Menghadapi Sidang Tipikor!', sfx: 'drama' };
      }
      const gain = rngInt(s, 25, 75) * 1_000_000;
      applyCash(s, 'kejadian', 'Dana Gelap Mark-Up Proyek', gain);
      s.logs = addLog(s, 'crime', 'MARK-UP PROYEK', `Dana proyek di-mark-up! +${formatRp(gain)} mengalir diam-diam.`);
      return { state: s, toast: `Dana gelap +${formatRp(gain)} · Hati-hati OTT!`, sfx: 'coin' };
    }

    case 'blackjack':
      if (s.cash < 500_000) return { state: prev, toast: 'Butuh minimal Rp 500 rb untuk masuk meja Blackjack.', sfx: 'fail' };
      consumeBudget();
      s.activeMiniGame = { type: 'blackjack', maxBet: Math.min(50_000_000, s.cash) };
      return { state: s, toast: 'Meja Blackjack 21 dibuka!', sfx: 'tap' };

    case 'judol_slots':
      if (s.cash < 100_000) return { state: prev, toast: 'Minimal depo Rp 100 rb buat putar Slot.', sfx: 'fail' };
      consumeBudget();
      s.activeMiniGame = { type: 'slots', maxBet: Math.min(25_000_000, s.cash) };
      return { state: s, toast: 'Membuka mesin Slot Gacor 777 (Simulasi)...', sfx: 'tap' };

    case 'judol_crash':
      if (s.cash < 100_000) return { state: prev, toast: 'Minimal taruhan Rp 100 rb di Roket Crash.', sfx: 'fail' };
      consumeBudget();
      s.activeMiniGame = { type: 'crash', maxBet: Math.min(25_000_000, s.cash) };
      return { state: s, toast: 'Roket Spaceman siap meluncur...', sfx: 'tap' };

    case 'judol_dice':
      if (s.cash < 100_000) return { state: prev, toast: 'Minimal pasang Rp 100 rb di Dadu Koprok.', sfx: 'fail' };
      consumeBudget();
      s.activeMiniGame = { type: 'dice', maxBet: Math.min(25_000_000, s.cash) };
      return { state: s, toast: 'Meja Dadu Koprok Online dibuka!', sfx: 'tap' };

    case 'lotre': {
      if (s.cash < 500_000) return { state: prev, toast: 'Tiket undian Rp 500 rb.', sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'aktivitas', 'Tiket Undian', -500_000);
      const r = rngFloat(s);
      if (r < 0.03) {
        const prize = 250_000_000;
        applyCash(s, 'kejadian', 'JACKPOT Undian', prize);
        applyStatChange(s, 'bahagia', 35);
        s.logs = addLog(s, 'money', 'JACKPOT!', `Nomor undianmu tembus JACKPOT ${formatRp(prize)}!`);
        return { state: s, toast: `JACKPOT ${formatRp(prize)}!!`, sfx: 'win' };
      }
      if (r < 0.2) {
        applyCash(s, 'kejadian', 'Hadiah Hiburan Undian', 3_000_000);
        s.logs = addLog(s, 'money', 'UNDIAN', 'Menang hadiah hiburan Rp 3 juta dari undian!');
        return { state: s, toast: 'Menang hiburan +Rp 3 jt!', sfx: 'coin' };
      }
      s.logs = addLog(s, 'drama', 'ZONK', 'Beli tiket undian Rp 500 rb, hasilnya zonk total.');
      return { state: s, toast: 'Zonk! (-Rp 500 rb)', sfx: 'fail' };
    }

    case 'lelang_gelap': {
      const item = rngPick(s, BLACK_MARKET_ITEMS);
      if (s.cash < item.basePrice) return { state: prev, toast: `Lelang ${item.name} butuh ${formatRp(item.basePrice)}.`, sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'investasi', `Lelang ${item.name}`, -item.basePrice);
      const authentic = rngFloat(s) < 0.6;
      const realVal = authentic ? Math.round(item.basePrice * item.realMult) : Math.round(item.basePrice * 0.2);
      s.collectibles.push({ id: rngUid(s, 'col'), name: item.name, boughtAt: item.basePrice, currentValue: realVal, authentic });
      s.logs = addLog(
        s,
        authentic ? 'money' : 'drama',
        'LELANG PASAR GELAP',
        authentic
          ? `Kamu menangkan ${item.name} (${formatRp(item.basePrice)}) — kurator memastikan ASLI, nilainya langsung ${formatRp(realVal)}!`
          : `Kamu beli ${item.name} (${formatRp(item.basePrice)}), ternyata barang KW! Nilainya cuma ${formatRp(realVal)}.`
      );
      return { state: s, toast: authentic ? `ASLI! Nilai ${formatRp(realVal)}` : 'Ternyata barang KW...', sfx: authentic ? 'win' : 'fail' };
    }

    case 'analis_legal': {
      if (s.cash < 2_500_000) return { state: prev, toast: 'Sewa Analis Keuangan butuh Rp 2,5 jt.', sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'investasi', 'Biaya Riset Analis Legal', -2_500_000);
      const target = rngPick(s, INVESTMENTS);
      const dir = rngFloat(s) < 0.68 ? 'up' : 'down';
      s.insiderTip = { invId: target.id, direction: dir, label: `Riset Analis: ${target.ticker} diprediksi ${dir === 'up' ? 'MEROKET' : 'ANJLOK'} tahun depan` };
      s.logs = addLog(s, 'money', 'RISET ANALIS', s.insiderTip.label + '.');
      return { state: s, toast: s.insiderTip.label, sfx: 'win' };
    }

    case 'insider_tip': {
      if (s.cash < 5_000_000) return { state: prev, toast: 'Info Orang Dalam butuh Rp 5 jt.', sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'investasi', 'Beli Info Orang Dalam', -5_000_000);
      applyStatChange(s, 'karma', -12);
      s.crimesCommitted += 1;
      if (rngFloat(s) < 0.22) {
        applyCash(s, 'kejadian', 'Denda OJK Insider Trading', -15_000_000);
        s.logs = addLog(s, 'crime', 'DENDA OJK', 'Transaksi info orang dalammu terendus OJK! Denda -Rp 15 juta.');
        return { state: s, toast: 'Terendus OJK! Denda -Rp 15 jt', sfx: 'drama' };
      }
      const target = rngPick(s, INVESTMENTS.filter((i) => i.volatility >= 0.25));
      s.insiderTip = { invId: target.id, direction: 'up', label: `INFO ORDAL (A1): ${target.ticker} bakal PUMP +60% tahun depan!` };
      s.logs = addLog(s, 'crime', 'INSIDER TRADING', s.insiderTip.label);
      return { state: s, toast: s.insiderTip.label, sfx: 'coin' };
    }

    case 'ujian_sim':
      s.activeMiniGame = { type: 'exam', examId: 'simC' };
      return { state: s, toast: 'Memulai Ujian Teori SIM C...', sfx: 'tap' };

    case 'ujian_cpns':
      s.activeMiniGame = { type: 'exam', examId: 'cpns' };
      return { state: s, toast: 'Memulai Tes SKD CPNS...', sfx: 'tap' };

    case 'prison_kerja': {
      consumeBudget();
      applyStatChange(s, 'sehat', 5, { isFreeActivity: true, diminishing: dim });
      applyStatChange(s, 'karma', 6);
      applyStatChange(s, 'stres', -6);
      s.logs = addLog(s, 'crime', 'REMISI', 'Rajin ikut pembinaan lapas. Rekam jejak perilaku membaik.');
      return { state: s, toast: 'Karma +6 · Sehat +5 · Stres -6', sfx: 'win' };
    }

    case 'prison_suap':
      if (s.cash < 30_000_000) return { state: prev, toast: 'Butuh Rp 30 juta untuk lobi remisi kilat.', sfx: 'fail' };
      consumeBudget();
      applyCash(s, 'kejadian', 'Lobi Jalur Khusus Lapas', -30_000_000);
      applyStatChange(s, 'karma', -15);
      if (rngFloat(s) < 0.65) {
        s.prisonYearsLeft = Math.max(0, s.prisonYearsLeft - 2);
        if (s.prisonYearsLeft === 0) s.careerTitle = 'Bebas Bersyarat';
        s.logs = addLog(s, 'crime', 'LOBI KILAT', 'Lewat jalur khusus Rp 30 juta, masa tahanan terpangkas 2 tahun!');
        return { state: s, toast: 'Hukuman berkurang 2 tahun!', sfx: 'win' };
      }
      s.prisonYearsLeft += 1;
      s.logs = addLog(s, 'crime', 'SUAP GAGAL', 'Ketahuan inspektorat! Hukuman ditambah +1 tahun.');
      return { state: s, toast: 'Ketahuan! Hukuman +1 tahun.', sfx: 'drama' };

    case 'prison_kabur':
      s.activeMiniGame = { type: 'tactical', mode: 'escape' };
      return { state: s, toast: 'Menyusun rute pelarian...', sfx: 'tap' };
  }
}

/* ================= SOCIAL MEDIA ACTIONS ================= */
export function socialAction(
  prev: CharacterState,
  channelId: SocialChannel['id'],
  act: 'open' | 'post' | 'buy_followers' | 'troll_celeb'
): { state: CharacterState; toast: string; sfx: 'coin' | 'drama' | 'win' | 'fail' | 'tap' } {
  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    socials: prev.socials.map((c) => ({ ...c })),
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  const ch = s.socials.find((c) => c.id === channelId);
  if (!ch) return { state: prev, toast: 'Platform tidak ditemukan.', sfx: 'tap' };

  if (act === 'open') {
    ch.active = true;
    ch.followers = rngInt(s, 120, 480);
    s.logs = addLog(s, 'viral', ch.name.toUpperCase(), `Resmi bikin akun di ${ch.name}!`);
    return { state: s, toast: `Akun ${ch.name} aktif!`, sfx: 'win' };
  }

  if (remainingActionPoints(s) <= 0) {
    return { state: prev, toast: `Energi aksi tahun ini habis (${s.actionPointsUsed}/${s.actionPointsMax})!`, sfx: 'fail' };
  }

  if (act === 'post') {
    if (ch.postsThisYear >= 2) return { state: prev, toast: 'Maksimal 2 konten/tahun per platform.', sfx: 'tap' };
    s.actionPointsUsed += 1;
    ch.postsThisYear += 1;
    const viralHit = rngFloat(s) < 0.3 + s.stats.karisma / 280;
    const gain = viralHit ? rngInt(s, 3000, 16000) : rngInt(s, 250, 1400);
    ch.followers += gain;
    const dv = viralHit ? rngInt(s, 7, 14) : rngInt(s, 2, 4);
    applyStatChange(s, 'viral', dv);
    applyStatChange(s, 'stres', 2);
    if (s.stats.viral > s.peakViral) s.peakViral = s.stats.viral;
    if (ch.followers >= 50_000) ch.verified = true;
    s.logs = addLog(
      s,
      'viral',
      viralHit ? 'FYP MELEDAK' : 'POSTING',
      viralHit
        ? `Kontenmu di ${ch.name} viral! +${formatCompactNum(gain)} followers baru.`
        : `Unggah konten rutin di ${ch.name} (+${formatCompactNum(gain)} followers).`
    );
    return { state: s, toast: viralHit ? `VIRAL! +${formatCompactNum(gain)} followers` : `+${formatCompactNum(gain)} followers`, sfx: viralHit ? 'win' : 'tap' };
  }

  if (act === 'buy_followers') {
    if (s.cash < 2_000_000) return { state: prev, toast: 'Butuh Rp 2 juta untuk suntik followers.', sfx: 'fail' };
    s.actionPointsUsed += 1;
    applyCash(s, 'aktivitas', `Beli Followers ${ch.name}`, -2_000_000);
    ch.followers += 10_000;
    applyStatChange(s, 'karma', -5);
    s.logs = addLog(s, 'viral', 'SUNTIK FOLLOWERS', `Beli 10 rb followers di ${ch.name} (-Rp 2 jt).`);
    return { state: s, toast: '+10 rb followers (bot)', sfx: 'coin' };
  }

  s.actionPointsUsed += 1;
  const noticed = rngFloat(s) < 0.52;
  applyStatChange(s, 'karma', -6);
  applyStatChange(s, 'stres', 5);
  if (noticed) {
    const gain = rngInt(s, 4500, 20000);
    ch.followers += gain;
    applyStatChange(s, 'viral', 14);
    s.logs = addLog(s, 'drama', 'SENGGOL ARTIS', `Komentar pedasmu di ${ch.name} dibalas langsung artis terkenal! +${formatCompactNum(gain)} followers.`);
    return { state: s, toast: `Dibalasin artis! +${formatCompactNum(gain)} followers!`, sfx: 'drama' };
  }
  s.logs = addLog(s, 'drama', 'DICUEKIN', `Coba senggol artis di ${ch.name}, tapi komentar tenggelam.`);
  return { state: s, toast: 'Komentarmu dicuekin artis...', sfx: 'tap' };
}

/* ================= PETS & EMIGRATION ================= */
export function adoptPet(prev: CharacterState, speciesIndex: number): { state: CharacterState; toast: string; ok: boolean } {
  const cat = PET_CATALOG[speciesIndex];
  if (!cat) return { state: prev, toast: 'Hewan tidak ditemukan.', ok: false };
  if (prev.cash < cat.price) return { state: prev, toast: `Saldo kurang — butuh ${formatRp(cat.price)}.`, ok: false };
  const s: CharacterState = {
    ...prev,
    pets: [...prev.pets],
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  const petNames = ['Mochi', 'Oyen', 'Boba', 'Kopi', 'Chiko', 'Milo', 'Tofu', 'Bruno'];
  const name = rngPick(s, petNames);
  applyCash(s, 'aktivitas', `Adopsi ${cat.species} (${name})`, -cat.price);
  s.pets.push({ id: rngUid(s, 'pet'), name, species: cat.species, age: 1, health: 92, happiness: 95, annualCost: cat.annualCost });
  applyStatChange(s, 'bahagia', 10);
  applyStatChange(s, 'stres', -6);
  s.logs = addLog(s, 'life', 'ADOPSI HEWAN', `Kamu mengadopsi ${cat.species} dan menamainya ${name}!`);
  return { state: s, toast: `${name} (${cat.species}) resmi diadopsi!`, ok: true };
}

export function playWithPet(prev: CharacterState, petId: string): { state: CharacterState; toast: string } {
  if (remainingActionPoints(prev) <= 0) return { state: prev, toast: 'Energi aksi tahun ini habis!' };
  const s: CharacterState = {
    ...prev,
    pets: prev.pets.map((p) => ({ ...p })),
    stats: { ...prev.stats },
    freeStatGainThisYear: { ...(prev.freeStatGainThisYear ?? { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 }) },
  };
  const p = s.pets.find((x) => x.id === petId);
  if (!p) return { state: prev, toast: 'Hewan tidak ditemukan.' };
  s.actionPointsUsed += 1;
  p.happiness = clamp(p.happiness + 12);
  p.health = clamp(p.health + 5);
  const db = applyStatChange(s, 'bahagia', 6, { isFreeActivity: true });
  applyStatChange(s, 'stres', -7);
  return { state: s, toast: `Main bareng ${p.name}! Bahagia +${db} · Stres -7` };
}

export function emigrateTo(prev: CharacterState, cityId: string): { state: CharacterState; toast: string; ok: boolean } {
  const target = CITIES.find((c) => c.id === cityId);
  if (!target) return { state: prev, toast: 'Kota tidak ditemukan.', ok: false };
  if (target.id === prev.cityId) return { state: prev, toast: `Kamu sudah tinggal di ${target.name}.`, ok: false };
  if (prev.prisonYearsLeft > 0) return { state: prev, toast: 'Tidak bisa pindah saat di penjara!', ok: false };
  if (prev.cash < target.moveCost) return { state: prev, toast: `Biaya pindah & visa ke ${target.name} butuh ${formatRp(target.moveCost)}.`, ok: false };
  if (target.abroad && prev.stats.pintar < 55) return { state: prev, toast: `Visa kerja ke ${target.name} butuh Pintar minimal 55%.`, ok: false };

  const oldCity = getCityDef(prev.cityId);
  const ratio = target.salaryMult / oldCity.salaryMult;
  const s: CharacterState = {
    ...prev,
    cityId: target.id,
    city: target.name,
    monthlySalary: prev.monthlySalary > 0 ? Math.round((prev.monthlySalary * ratio) / 100_000) * 100_000 : 0,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  applyCash(s, 'kejadian', `Biaya Pindah ke ${target.name}`, -target.moveCost);
  applyStatChange(s, 'bahagia', 8);
  recordTurningPoint(s, `Pindah ke ${target.name}`);
  s.logs = addLog(s, 'life', target.abroad ? 'VISA LUAR NEGERI' : 'PINDAH KOTA', `Resmi pindah ke ${target.name}, ${target.country}! Gaji & biaya hidup ikut menyesuaikan.`);
  return { state: s, toast: `Selamat datang di ${target.name}!`, ok: true };
}

/* ================= P1-2 RICH NPC INTERACTIONS WITH MEMORY, TRUST, RESPECT & ROMANCE STAGES ================= */
export type NpcActionId =
  | 'ngobrol'
  | 'curhat'
  | 'ajak_jalan'
  | 'minta_bantuan'
  | 'kirim_duit'
  | 'ribut'
  | 'minta_maaf'
  | 'tembak'
  | 'tunangan'
  | 'lamar'
  | 'punya_anak'
  | 'cerai'
  | 'putus'
  | 'somasi';

export function interactNpc(
  prev: CharacterState,
  npcId: string,
  action: NpcActionId
): { state: CharacterState; toast: string; sfx: 'coin' | 'drama' | 'win' | 'fail' | 'tap' } {
  const idx = prev.npcs.findIndex((n) => n.id === npcId);
  if (idx < 0) return { state: prev, toast: 'Relasi tidak ditemukan.', sfx: 'tap' };
  const target = prev.npcs[idx];
  if (!target.alive) return { state: prev, toast: `${target.name} sudah berpulang.`, sfx: 'tap' };
  if (remainingActionPoints(prev) <= 0) {
    return { state: prev, toast: `Energi aksi tahun ini habis (${prev.actionPointsUsed}/${prev.actionPointsMax})!`, sfx: 'fail' };
  }
  if (target.interactedThisYear >= 3) return { state: prev, toast: `${target.name} sedang sibuk — lanjut tahun depan.`, sfx: 'tap' };

  const s: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    npcs: prev.npcs.map((n) => ({ ...n, memory: [...(n.memory ?? [])] })),
    freeStatGainThisYear: { ...(prev.freeStatGainThisYear ?? { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 }) },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  const npc = s.npcs[idx];
  const pushMem = (txt: string) => {
    npc.memory = [`Umur ${s.age}: ${txt}`, ...npc.memory].slice(0, 6);
  };
  const markInteracted = () => {
    npc.interactedThisYear += 1;
    npc.yearsIgnored = 0;
    s.actionPointsUsed += 1;
  };

  switch (action) {
    case 'ngobrol': {
      markInteracted();
      if (npc.conflictFlag) {
        npc.relation = clamp(npc.relation + 2);
        pushMem('Obrolan masih canggung karena konflik belum selesai');
        s.logs = addLog(s, 'drama', 'MASIH DINGIN', `${npc.name} menjawab seperlunya — konflik kemarin masih mengganjal. Coba Minta Maaf dulu!`);
        return { state: s, toast: `${npc.name} masih kesal — coba Minta Maaf!`, sfx: 'tap' };
      }
      const gain = rngInt(s, 6, 11);
      npc.relation = clamp(npc.relation + gain);
      npc.trust = clamp(npc.trust + 3);
      applyStatChange(s, 'bahagia', 3, { isFreeActivity: true });
      applyStatChange(s, 'stres', -4);
      pushMem('Ngobrol hangat berdua');
      s.logs = addLog(s, 'life', 'RELASI', `Ngobrol hangat bareng ${npc.name} (Kedekatan ${npc.relation}%, Kepercayaan ${npc.trust}%).`);
      return { state: s, toast: `Kedekatan +${gain} · Stres -4`, sfx: 'win' };
    }

    case 'curhat': {
      markInteracted();
      const ok = !npc.conflictFlag && (npc.trust >= 45 || rngFloat(s) < 0.45);
      if (ok) {
        npc.trust = clamp(npc.trust + 9);
        npc.relation = clamp(npc.relation + 6);
        applyStatChange(s, 'stres', -11);
        applyStatChange(s, 'bahagia', 5, { isFreeActivity: true });
        pushMem('Saling curhat isi hati');
        s.logs = addLog(s, 'life', 'CURHAT', `Curhat panjang dengan ${npc.name}. Ia mendengarkan dengan tulus (Kepercayaan ${npc.trust}%, Stres -11).`);
        return { state: s, toast: `Lega banget! Kepercayaan +9 · Stres -11`, sfx: 'win' };
      }
      npc.respect = clamp(npc.respect - 4);
      applyStatChange(s, 'stres', 3);
      pushMem('Curhat terasa kurang nyambung');
      s.logs = addLog(s, 'drama', 'CANGGUNG', `${npc.name} kurang nyaman mendengar curhatanmu karena kepercayaan (${npc.trust}%) belum cukup kuat.`);
      return { state: s, toast: 'Kurang nyambung — bangun kepercayaan dulu!', sfx: 'fail' };
    }

    case 'ajak_jalan': {
      const cost = isSchoolDependent(s) ? 0 : 250_000;
      if (cost > 0 && s.cash < cost) return { state: prev, toast: `Ajak jalan butuh ${formatRp(cost)}.`, sfx: 'fail' };
      markInteracted();
      if (cost > 0) applyCash(s, 'relasi', `Ajak Jalan ${npc.name}`, -cost);
      if (npc.conflictFlag && rngFloat(s) < 0.5) {
        s.logs = addLog(s, 'drama', 'DITOLAK', `${npc.name} menolak ajakan jalan karena masalah kemarin belum selesai.`);
        return { state: s, toast: `${npc.name} menolak karena masih konflik!`, sfx: 'fail' };
      }
      npc.relation = clamp(npc.relation + 12);
      npc.trust = clamp(npc.trust + 6);
      npc.respect = clamp(npc.respect + 4);
      applyStatChange(s, 'bahagia', 8);
      applyStatChange(s, 'stres', -9);
      pushMem('Jalan & makan bareng penuh tawa');
      s.logs = addLog(s, 'life', 'QUALITY TIME', `Menghabiskan waktu seru jalan bareng ${npc.name}${cost > 0 ? ` (-${formatRp(cost)})` : ''}.`);
      return { state: s, toast: `Kedekatan +12 · Bahagia +8 · Stres -9`, sfx: 'win' };
    }

    case 'minta_bantuan': {
      if (s.age < 7) return { state: prev, toast: 'Masih balita, belum bisa minta bantuan dana.', sfx: 'tap' };
      markInteracted();
      const chance = (npc.relation * 0.45 + npc.trust * 0.55) / 100 - (npc.conflictFlag ? 0.45 : 0);
      if (rngFloat(s) < chance && npc.relation >= 45) {
        const gift =
          s.age < 18
            ? Math.max(25_000, Math.round(FAMILY_TIERS[s.familyTier].schoolAllowance * 0.5))
            : npc.role === 'ayah' || npc.role === 'ibu' || npc.role === 'pengasuh'
            ? Math.max(200_000, FAMILY_TIERS[s.familyTier].schoolAllowance * 2)
            : 1_000_000;
        applyCash(s, 'relasi', `Bantuan dari ${npc.name}`, gift);
        npc.respect = clamp(npc.respect - 6);
        npc.relation = clamp(npc.relation - 4);
        pushMem(`Membantumu sebesar ${formatRp(gift)}`);
        s.logs = addLog(s, 'money', 'MINTA BANTUAN', `${npc.name} bersedia membantumu +${formatRp(gift)}.`);
        return { state: s, toast: `Dibantu +${formatRp(gift)} oleh ${npc.name}!`, sfx: 'coin' };
      }
      npc.relation = clamp(npc.relation - 8);
      npc.respect = clamp(npc.respect - 6);
      pushMem('Menolak permintaan bantuanmu');
      s.logs = addLog(s, 'drama', 'DITOLAK', `${npc.name} menolak permintaan bantuanmu dan menasihatimu agar lebih mandiri.`);
      return { state: s, toast: `${npc.name} menolak! Relasi -8`, sfx: 'fail' };
    }

    case 'kirim_duit': {
      const cost = s.age < 18 ? 100_000 : 1_000_000;
      if (s.cash < cost) return { state: prev, toast: `Saldo kurang dari ${formatRp(cost)}.`, sfx: 'fail' };
      markInteracted();
      applyCash(s, 'relasi', `Hadiah / Kirim Uang ke ${npc.name}`, -cost);
      npc.relation = clamp(npc.relation + 16);
      npc.trust = clamp(npc.trust + 10);
      npc.respect = clamp(npc.respect + 8);
      applyStatChange(s, 'karma', 6);
      applyStatChange(s, 'bahagia', 5);
      pushMem(`Menerima hadiah/kiriman ${formatRp(cost)}`);
      s.logs = addLog(s, 'money', 'BERBAGI', `Memberi hadiah / transfer ${formatRp(cost)} ke ${npc.name}. Ia sangat terharu!`);
      return { state: s, toast: `Relasi +16 · Kepercayaan +10`, sfx: 'win' };
    }

    case 'ribut': {
      markInteracted();
      npc.relation = clamp(npc.relation - 24);
      npc.trust = clamp(npc.trust - 18);
      npc.respect = clamp(npc.respect - 15);
      npc.conflictFlag = true;
      applyStatChange(s, 'sehat', -4);
      applyStatChange(s, 'stres', 12);
      applyStatChange(s, 'karma', -6);
      pushMem('Bertengkar hebat denganmu');
      s.logs = addLog(s, 'drama', 'BERANTEM', `Terjadi pertengkaran sengit dengan ${npc.name}! Hubungan kini retak (konflik aktif).`);
      return { state: s, toast: `Berantem dengan ${npc.name}! Konflik aktif`, sfx: 'drama' };
    }

    case 'minta_maaf': {
      markInteracted();
      const chance = 0.42 + (s.stats.karisma / 220) + (npc.trust / 250);
      if (rngFloat(s) < chance) {
        npc.conflictFlag = false;
        npc.relation = clamp(npc.relation + 14);
        npc.trust = clamp(npc.trust + 10);
        applyStatChange(s, 'stres', -8);
        applyStatChange(s, 'karma', 5);
        pushMem('Menerima permintaan maafmu dengan tulus');
        s.logs = addLog(s, 'life', 'BERDAMAI', `${npc.name} memaafkanmu! Konflik mereda dan hubungan kembali mencair.`);
        return { state: s, toast: `Berdamai dengan ${npc.name}!`, sfx: 'win' };
      }
      npc.relation = clamp(npc.relation + 3);
      applyStatChange(s, 'stres', 3);
      pushMem('Belum siap memaafkan sepenuhnya');
      s.logs = addLog(s, 'drama', 'BELUM LULU', `${npc.name} masih butuh waktu untuk benar-benar memaafkanmu.`);
      return { state: s, toast: `${npc.name} belum sepenuhnya luluh — coba lagi nanti.`, sfx: 'tap' };
    }

    /* === P1-2 ROMANCE PROGRESSION: PDKT -> PACAR -> TUNANGAN -> PASANGAN -> ANAK / CERAI === */
    case 'tembak': {
      if (npc.role !== 'pdkt') return { state: prev, toast: 'Hanya untuk tahap PDKT.', sfx: 'tap' };
      markInteracted();
      const chance = npc.relation >= 60 && npc.trust >= 52 && !npc.conflictFlag ? 0.78 + (s.stats.karisma - 50) * 0.004 : 0.25;
      if (rngFloat(s) < chance) {
        npc.role = 'pacar';
        npc.roleLabel = 'Pacar';
        npc.relation = clamp(npc.relation + 12);
        npc.trust = clamp(npc.trust + 10);
        applyStatChange(s, 'bahagia', 14);
        pushMem('Resmi jadian sebagai pacar');
        s.logs = addLog(s, 'life', 'JADIAN', `${npc.name} menerima perasaanmu! Kalian resmi berpacaran.`);
        return { state: s, toast: `Diterima! Resmi pacaran dengan ${npc.name}!`, sfx: 'win' };
      }
      npc.relation = clamp(npc.relation - 10);
      applyStatChange(s, 'bahagia', -8);
      pushMem('Menolak ajakan pacaran (terlalu cepat)');
      s.logs = addLog(s, 'drama', 'DITOLAK', `${npc.name} merasa masih terlalu cepat untuk pacaran (butuh Kedekatan 60%+ & Kepercayaan 52%+).`);
      return { state: s, toast: 'Belum diterima — naikkan kedekatan & kepercayaan dulu!', sfx: 'fail' };
    }

    case 'tunangan': {
      if (npc.role !== 'pacar') return { state: prev, toast: 'Harus berpacaran dulu.', sfx: 'tap' };
      const ringCost = 3_500_000;
      if (s.cash < ringCost) return { state: prev, toast: `Cincin lamaran & pertemuan keluarga butuh ${formatRp(ringCost)}.`, sfx: 'fail' };
      markInteracted();
      applyCash(s, 'relasi', `Cincin & Acara Tunangan (${npc.name})`, -ringCost);
      if (npc.relation >= 70 && npc.trust >= 65 && !npc.conflictFlag && rngFloat(s) < 0.85) {
        npc.role = 'tunangan';
        npc.roleLabel = 'Tunangan';
        npc.relation = clamp(npc.relation + 12);
        npc.trust = clamp(npc.trust + 12);
        applyStatChange(s, 'bahagia', 15);
        pushMem('Resmi bertunangan');
        recordTurningPoint(s, `Bertunangan dengan ${npc.name}`);
        s.logs = addLog(s, 'life', 'TUNANGAN', `Lamaran diterima! Kamu resmi bertunangan dengan ${npc.name} (-${formatRp(ringCost)}).`);
        return { state: s, toast: `Resmi bertunangan dengan ${npc.name}!`, sfx: 'win' };
      }
      npc.relation = clamp(npc.relation - 10);
      applyStatChange(s, 'bahagia', -10);
      s.logs = addLog(s, 'drama', 'BELUM SIAP', `${npc.name} bilang belum siap bertunangan saat ini (butuh Kedekatan 70%+, Kepercayaan 65%+).`);
      return { state: s, toast: 'Lamaran ditunda — perkuat hubungan dulu!', sfx: 'fail' };
    }

    case 'lamar': {
      if (npc.role !== 'tunangan' && npc.role !== 'pacar') return { state: prev, toast: 'Butuh tahap Tunangan terlebih dahulu.', sfx: 'tap' };
      const weddingCost = 12_000_000;
      if (s.cash < weddingCost) return { state: prev, toast: `Biaya akad & syukuran nikah minimal ${formatRp(weddingCost)}.`, sfx: 'fail' };
      markInteracted();
      if (npc.relation < 75 || npc.trust < 68 || npc.conflictFlag) {
        npc.relation = clamp(npc.relation - 8);
        applyStatChange(s, 'bahagia', -8);
        s.logs = addLog(s, 'drama', 'NIKAH TERTUNDA', `${npc.name} ingin menyelesaikan keraguan sebelum menikah (butuh Kedekatan 75%+, Kepercayaan 68%+, bebas konflik).`);
        return { state: s, toast: 'Belum siap nikah — jaga Kedekatan 75%+ & Kepercayaan 68%+!', sfx: 'fail' };
      }
      applyCash(s, 'relasi', `Biaya Akad & Resepsi Nikah (${npc.name})`, -weddingCost);
      const giftMoney = 8_500_000;
      applyCash(s, 'relasi', 'Amplop Tamu Pernikahan', giftMoney);
      npc.role = 'pasangan';
      npc.roleLabel = 'Suami/Istri';
      npc.relation = clamp(npc.relation + 15);
      npc.trust = clamp(npc.trust + 12);
      applyStatChange(s, 'bahagia', 18);
      applyStatChange(s, 'stres', -6);
      pushMem('Menikah sah bersamamu');
      recordTurningPoint(s, `Menikah dengan ${npc.name}`);
      s.logs = addLog(s, 'life', 'MENIKAH', `SAH!! Kamu resmi menikah dengan ${npc.name}! Biaya acara -${formatRp(weddingCost)}, amplop tamu +${formatRp(giftMoney)}.`);
      return { state: s, toast: `Sah menikah dengan ${npc.name}!`, sfx: 'win' };
    }

    case 'punya_anak': {
      if (npc.role !== 'pasangan') return { state: prev, toast: 'Hanya tersedia setelah menikah.', sfx: 'tap' };
      if (npc.relation < 60 || npc.conflictFlag) return { state: prev, toast: 'Hubungan sedang kurang harmonis untuk program anak.', sfx: 'fail' };
      const birthCost = 6_000_000;
      if (s.cash < birthCost) return { state: prev, toast: `Biaya persalinan butuh ${formatRp(birthCost)}.`, sfx: 'fail' };
      markInteracted();
      applyCash(s, 'relasi', 'Biaya Persalinan Anak', -birthCost);
      const childGender: Gender = rngFloat(s) < 0.5 ? 'M' : 'F';
      const last = s.name.split(' ').slice(1).join(' ') || 'Pratama';
      const child = makeNpc(s, {
        name: randomFullName(childGender, last, s),
        role: 'anak',
        roleLabel: 'Anak',
        age: 0,
        relation: 92,
        gender: childGender,
        forceSkin: s.portrait.skin,
      });
      child.memory = [`Umur 0: Lahir ke dunia dengan sehat`];
      s.npcs.unshift(child);
      applyStatChange(s, 'bahagia', 16);
      applyStatChange(s, 'stres', 6);
      pushMem(`Menyambut kelahiran ${child.name}`);
      recordTurningPoint(s, `Kelahiran anak: ${child.name}`);
      s.logs = addLog(s, 'life', 'KELAHIRAN', `Selamat! Buah hatimu, ${child.name}, lahir sehat (-${formatRp(birthCost)}).`);
      return { state: s, toast: `${child.name} lahir sehat!`, sfx: 'win' };
    }

    case 'cerai': {
      if (npc.role !== 'pasangan') return { state: prev, toast: 'Gunakan Putusin untuk hubungan belum menikah.', sfx: 'tap' };
      markInteracted();
      const settlement = Math.max(0, Math.round(Math.max(0, s.cash) * 0.35));
      if (settlement > 0) {
        applyCash(s, 'relasi', `Pembagian Harta Gono-Gini (${npc.name})`, -settlement);
      }
      const kids = s.npcs.filter((n) => n.alive && n.role === 'anak');
      for (const k of kids) {
        k.relation = clamp(k.relation - 14);
        k.memory = [`Umur ${k.age}: Sedih orang tua bercerai`, ...k.memory].slice(0, 6);
      }
      s.npcs.splice(idx, 1);
      applyStatChange(s, 'bahagia', -18);
      applyStatChange(s, 'stres', 18);
      recordTurningPoint(s, `Bercerai dengan ${npc.name}`);
      s.logs = addLog(
        s,
        'drama',
        'PERCERAIAN',
        `Pernikahan dengan ${npc.name} berakhir di pengadilan agama. Pembagian harta -${formatRp(settlement)}${kids.length > 0 ? '; perasaan anak ikut terguncang.' : '.'}`
      );
      return { state: s, toast: `Resmi bercerai (Harta -${formatRp(settlement)})`, sfx: 'drama' };
    }

    case 'putus': {
      markInteracted();
      s.npcs.splice(idx, 1);
      applyStatChange(s, 'bahagia', -8);
      applyStatChange(s, 'stres', 6);
      s.logs = addLog(s, 'drama', 'PUTUS', `Hubungan dengan ${npc.name} resmi berakhir.`);
      return { state: s, toast: `Berpisah dengan ${npc.name}.`, sfx: 'drama' };
    }

    case 'somasi': {
      if (s.cash < 2_500_000) return { state: prev, toast: 'Butuh Rp 2,5 juta untuk biaya pengacara.', sfx: 'fail' };
      markInteracted();
      applyCash(s, 'relasi', `Biaya Pengacara Somasi ${npc.name}`, -2_500_000);
      npc.relation = 0;
      npc.trust = 0;
      npc.conflictFlag = true;
      if (rngFloat(s) < 0.42 + s.stats.pintar / 450) {
        applyCash(s, 'kejadian', `Ganti Rugi Somasi ${npc.name}`, 5_500_000);
        applyStatChange(s, 'viral', 10);
        s.logs = addLog(s, 'drama', 'MENANG SOMASI', `Gugatanmu terhadap ${npc.name} menang! Ganti rugi +Rp 5,5 jt.`);
        return { state: s, toast: 'Menang gugatan +Rp 5,5 jt!', sfx: 'coin' };
      }
      s.logs = addLog(s, 'drama', 'SOMASI KANDAS', `Gugatan terhadap ${npc.name} ditolak.`);
      return { state: s, toast: 'Gugatan kandas (-Rp 2,5 jt).', sfx: 'fail' };
    }
  }
}

/* ================= P1-3 CAREER PIPELINE: LOWONGAN -> INTERVIEW -> KONTRAK -> PERFORMANCE -> PENSIUN ================= */
export type InterviewTactic = 'data' | 'chemistry' | 'disiplin';

export function startJobApplication(
  prev: CharacterState,
  careerId: string
): { state: CharacterState; toast: string; ok: boolean } {
  const def = CAREERS.find((c) => c.id === careerId);
  if (!def) return { state: prev, toast: 'Karier tidak ditemukan.', ok: false };
  if (prev.prisonYearsLeft > 0) return { state: prev, toast: 'Tidak bisa melamar saat di penjara.', ok: false };
  if (prev.age < def.minAge) return { state: prev, toast: `Minimal umur ${def.minAge} tahun.`, ok: false };
  if (prev.stats.pintar < def.minSmart) return { state: prev, toast: `Butuh Pintar minimal ${def.minSmart}%.`, ok: false };
  if (def.minViral && prev.stats.viral < def.minViral) return { state: prev, toast: `Butuh Viral minimal ${def.minViral}%.`, ok: false };
  if (def.requiresDegree && (!prev.degree || !def.requiresDegree.includes(prev.degree))) {
    return { state: prev, toast: `Butuh ijazah S1 (${def.requiresDegree.join(' / ')}).`, ok: false };
  }
  if (def.id === 'pns' && !prev.flags.passed_cpns) {
    return { state: { ...prev, activeMiniGame: { type: 'exam', examId: 'cpns' } }, toast: 'Lolos Tes SKD CPNS dulu!', ok: true };
  }
  if (remainingActionPoints(prev) <= 0) {
    return { state: prev, toast: `Energi aksi tahun ini habis (${prev.actionPointsUsed}/${prev.actionPointsMax})!`, ok: false };
  }

  const cityDef = getCityDef(prev.cityId);
  const offeredMonthlyGross = getOfferedMonthlySalary(def, prev.cityId);
  const slip = calcPayslip(offeredMonthlyGross);
  const mode = getCareerMode(def.id);

  // Streamlined contract directly for ojol/mandiri; corporate/entry/publik go through Interview & Psikotes!
  const startStage = mode === 'kantor' ? 'interview' : 'contract';

  const s: CharacterState = {
    ...prev,
    actionPointsUsed: prev.actionPointsUsed + 1,
    pendingInterview: {
      careerId: def.id,
      title: def.title,
      cityName: cityDef.name,
      offeredMonthlyGross,
      bpjs: slip.bpjs,
      pph21: slip.monthlyPph21,
      netMonthly: slip.netMonthly,
      hasThr: mode === 'kantor',
      hasStatePension: Boolean(def.hasStatePension),
      stage: startStage,
    },
  };
  return {
    state: s,
    toast: startStage === 'interview' ? `Masuk ruang interview ${def.title}...` : `Tinjau estimasi kontrak ${def.title}...`,
    ok: true,
  };
}

export function submitJobInterview(
  prev: CharacterState,
  tactic: InterviewTactic
): { state: CharacterState; passed: boolean } {
  const iv = prev.pendingInterview;
  if (!iv || iv.stage !== 'interview') return { state: prev, passed: false };
  const def = CAREERS.find((c) => c.id === iv.careerId);
  const s: CharacterState = { ...prev, stats: { ...prev.stats } };

  const statBonus =
    tactic === 'data'
      ? (s.stats.pintar - 45) * 0.006
      : tactic === 'chemistry'
      ? (s.stats.karisma - 45) * 0.006
      : (s.stats.disiplin - 45) * 0.006;

  const repBonus = (s.jobReputation - 50) * 0.003;
  const healthPenalty = s.stats.sehat < 35 ? -0.18 : 0;
  const gapPenalty = s.unemployedYears >= 3 ? -0.08 : 0;
  const prisonPenalty = s.prisonTotalYears > 0 ? -0.14 : 0;
  const smartReqDiff = def ? (s.stats.pintar - def.minSmart) * 0.004 : 0;

  const passChance = Math.max(
    0.18,
    Math.min(0.95, 0.56 + statBonus + repBonus + smartReqDiff + healthPenalty + gapPenalty + prisonPenalty)
  );
  const roll = rngFloat(s);
  const passed = roll < passChance;
  const scorePct = clamp(Math.round(passChance * 100), 15, 98);

  if (passed) {
    s.pendingInterview = {
      ...iv,
      stage: 'contract',
      scorePct,
      feedback: `Selamat! Kamu lolos psikotes & wawancara (peluang lolos ${scorePct}%). Silakan tinjau angka gaji kontrak resmi sebelum menandatangani.`,
    };
    return { state: s, passed: true };
  }

  applyStatChange(s, 'bahagia', -4);
  applyStatChange(s, 'stres', 4);
  s.pendingInterview = {
    ...iv,
    stage: 'rejected',
    scorePct,
    feedback: `HRD belum meloloskan lamaranmu kali ini (peluang ${scorePct}%). Tingkatkan Pintar, Karisma, Disiplin, atau Kesehatan lalu coba lagi!`,
  };
  s.logs = addLog(s, 'career', 'LAMARAN DITOLAK', `Gagal di tahap wawancara ${iv.title} di ${iv.cityName}.`);
  return { state: s, passed: false };
}

export function signJobContract(prev: CharacterState): { state: CharacterState; toast: string; ok: boolean } {
  const iv = prev.pendingInterview;
  if (!iv || iv.stage !== 'contract') return { state: prev, toast: 'Tidak ada kontrak aktif.', ok: false };
  const def = CAREERS.find((c) => c.id === iv.careerId);
  if (!def) return { state: prev, toast: 'Profesi tidak ditemukan.', ok: false };

  const s: CharacterState = {
    ...prev,
    careerId: def.id,
    careerTitle: def.title,
    monthlySalary: iv.offeredMonthlyGross, // EXACT MATCH with Lowongan & Kontrak!
    workYears: 0,
    jobPerformance: 65,
    unemployedYears: 0,
    isRetired: false,
    pendingInterview: null,
    stats: { ...prev.stats },
    npcs: prev.npcs.map((n) => ({ ...n, memory: [...(n.memory ?? [])] })),
    turningPoints: [...(prev.turningPoints ?? [])],
  };

  applyStatChange(s, 'bahagia', 6);

  if (getCareerMode(def.id) === 'kantor' && !s.npcs.some((n) => n.role === 'bos' && n.alive)) {
    const bosAge = rngInt(s, 36, 52);
    s.npcs.push(
      makeNpc(s, {
        name: `Pak ${rngPick(s, MALE_FIRST)}`,
        role: 'bos',
        roleLabel: 'Bos Kantor',
        age: bosAge,
        relation: rngInt(s, 46, 65),
        gender: 'M',
      })
    );
  }
  recordTurningPoint(s, `Mulai karier: ${def.title}`);
  s.logs = addLog(
    s,
    'career',
    'KONTRAK KERJA',
    `Menandatangani kontrak ${def.title} di ${iv.cityName} dengan gaji pokok ${formatRp(iv.offeredMonthlyGross)}/bln (bersih ${formatRp(iv.netMonthly)}/bln).`
  );
  return { state: s, toast: `Resmi jadi ${def.title} (${formatRp(iv.offeredMonthlyGross)}/bln)!`, ok: true };
}

export function cancelJobInterview(prev: CharacterState): CharacterState {
  return { ...prev, pendingInterview: null };
}

/** Direct helper (used for backwards-compat & tests when signing right after passing) */
export function applyCareer(prev: CharacterState, careerId: string): { state: CharacterState; toast: string; ok: boolean } {
  const start = startJobApplication(prev, careerId);
  if (!start.ok || !start.state.pendingInterview) return start;
  if (start.state.pendingInterview.stage === 'contract') {
    return signJobContract(start.state);
  }
  return start;
}

export function resignCareer(prev: CharacterState): { state: CharacterState; toast: string } {
  if (!prev.careerId) return { state: prev, toast: 'Kamu sedang tidak bekerja.' };
  const oldTitle = prev.careerTitle;
  const hopperPenalty = prev.workYears < 1 ? 8 : 0;
  const s: CharacterState = {
    ...prev,
    careerId: null,
    monthlySalary: 0,
    workYears: 0,
    careerTitle: 'Mencari Kerja',
    jobReputation: clamp(prev.jobReputation - hopperPenalty),
    stats: { ...prev.stats },
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  applyStatChange(s, 'stres', -8);
  recordTurningPoint(s, `Resign dari ${oldTitle}`);
  s.logs = addLog(
    s,
    'career',
    'RESIGN',
    `Mengundurkan diri dari ${oldTitle} tanpa pesangon.${hopperPenalty > 0 ? ' (Masa kerja <1 thn sedikit menurunkan reputasi CV).' : ''}`
  );
  return { state: s, toast: `Resmi keluar dari ${oldTitle}.` };
}

export function retireCareer(prev: CharacterState): { state: CharacterState; toast: string; ok: boolean } {
  if (prev.age < 55) return { state: prev, toast: 'Pensiun resmi dapat diambil mulai usia 55 tahun.', ok: false };
  const def = CAREERS.find((c) => c.id === prev.careerId);
  const hadStatePension = Boolean(def?.hasStatePension);
  const pensionAmt =
    hadStatePension && prev.monthlySalary > 0
      ? Math.round((prev.monthlySalary * Math.min(0.65, 0.22 + prev.workYears * 0.025)) / 100_000) * 100_000
      : 0;
  const oldTitle = prev.careerTitle;
  const s: CharacterState = {
    ...prev,
    isRetired: true,
    careerId: null,
    monthlySalary: 0,
    pensionMonthly: Math.max(prev.pensionMonthly, pensionAmt),
    careerTitle: hadStatePension ? `Pensiunan ${oldTitle}` : 'Pensiunan Mandiri',
    stats: { ...prev.stats },
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  applyStatChange(s, 'bahagia', 10);
  applyStatChange(s, 'stres', -15);
  recordTurningPoint(s, `Pensiun di usia ${s.age}`);
  s.logs = addLog(
    s,
    'career',
    'PENSIUN',
    hadStatePension
      ? `Resmi pensiun dari ${oldTitle} dengan dana pensiun negara ${formatRp(s.pensionMonthly)}/bln.`
      : `Resmi pensiun dari ${oldTitle}. Tanpa pensiun negara — hari tua ditopang tabungan, aset & saldo DPLK (${formatRp(s.pensionFundBalance)}).`
  );
  return { state: s, toast: 'Selamat menikmati masa pensiun!', ok: true };
}

export function contributePensionFund(prev: CharacterState, amount: number): { state: CharacterState; toast: string; ok: boolean } {
  if (prev.age < 18) return { state: prev, toast: 'Dana Pensiun Mandiri (DPLK) dibuka mulai umur 18 tahun.', ok: false };
  if (prev.cash < amount) return { state: prev, toast: `Saldo kurang — butuh ${formatRp(amount)}.`, ok: false };
  const s: CharacterState = {
    ...prev,
    pensionFundBalance: (prev.pensionFundBalance ?? 0) + amount,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'pensiun', 'Setoran Dana Pensiun Mandiri (DPLK)', -amount);
  applyStatChange(s, 'disiplin', 2);
  s.logs = addLog(s, 'money', 'DANA PENSIUN', `Menyetor ${formatRp(amount)} ke Dana Pensiun Mandiri (Total DPLK: ${formatRp(s.pensionFundBalance)}).`);
  return { state: s, toast: `Setor DPLK +${formatRp(amount)}!`, ok: true };
}

export function setLifestyle(prev: CharacterState, tier: LifestyleTier): { state: CharacterState; toast: string } {
  const s: CharacterState = { ...prev, lifestyle: tier };
  s.logs = addLog(s, 'money', 'GAYA HIDUP', `Mengubah standar gaya hidup menjadi ${LIFESTYLE_TIERS[tier].label}.`);
  return { state: s, toast: `Gaya hidup diubah: ${LIFESTYLE_TIERS[tier].label}` };
}

export function enrollCollege(prev: CharacterState, majorId: string): { state: CharacterState; toast: string; ok: boolean } {
  const m = MAJORS.find((x) => x.id === majorId);
  if (!m) return { state: prev, toast: 'Jurusan tidak ditemukan.', ok: false };
  if (prev.educationStage === 'kuliah') return { state: prev, toast: 'Kamu sedang kuliah.', ok: false };
  const hasRichParents =
    (prev.familyTier === 'ruko' || prev.familyTier === 'oldmoney') &&
    prev.npcs.some((n) => n.alive && (n.role === 'ayah' || n.role === 'ibu'));
  const cost = hasRichParents ? 0 : m.tuition;
  const s: CharacterState = {
    ...prev,
    educationStage: 'kuliah',
    major: m.id,
    careerTitle: prev.careerId ? prev.careerTitle : `Mahasiswa ${m.name}`,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  if (cost > 0) applyCash(s, 'biaya_hidup', `UKT Masuk Kuliah (${m.name})`, -cost);
  applyStatChange(s, 'pintar', 6);
  applyStatChange(s, 'bahagia', 4);
  recordTurningPoint(s, `Masuk kuliah ${m.name}`);
  s.logs = addLog(
    s,
    'career',
    'KULIAH',
    hasRichParents ? `Masuk kuliah ${m.name} — UKT ditanggung penuh orang tua!` : `Masuk kuliah ${m.name} (UKT -${formatRp(m.tuition)}/thn).`
  );
  return { state: s, toast: hasRichParents ? `Kuliah ${m.name} (UKT ditanggung Ortu!)` : `Masuk kuliah ${m.name}!`, ok: true };
}

export function buyProperty(prev: CharacterState, defId: string, useKpr = false): { state: CharacterState; toast: string; ok: boolean } {
  const def = PROPERTIES.find((p) => p.id === defId);
  if (!def) return { state: prev, toast: 'Properti tidak ditemukan.', ok: false };
  const dp = useKpr ? Math.round(def.price * 0.2) : def.price;
  if (prev.cash < dp) return { state: prev, toast: `Saldo kurang — butuh ${useKpr ? 'DP 20%' : 'tunai'} ${formatRp(dp)}.`, ok: false };

  const mortgage = useKpr ? Math.round((def.price - dp) * 1.25) : 0;
  const s: CharacterState = {
    ...prev,
    properties: [...prev.properties],
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    turningPoints: [...(prev.turningPoints ?? [])],
  };
  applyCash(s, 'properti', `${useKpr ? 'DP KPR' : 'Beli Tunai'} ${def.name}`, -dp);
  s.properties.push({
    id: rngUid(s, 'prop'),
    defId: def.id,
    name: def.name,
    boughtAt: def.price,
    currentValue: def.price,
    annualRent: def.annualRent,
    annualUpkeep: def.annualUpkeep,
    rentedOut: true,
    condition: 95,
    mortgageRemaining: mortgage,
    annualMortgagePayment: useKpr ? Math.round(mortgage / 10) : 0,
    tenantName: randomFullName(rngFloat(s) < 0.5 ? 'M' : 'F', undefined, s),
  });
  applyStatChange(s, 'bahagia', 10);
  if (s.properties.length === 1) recordTurningPoint(s, `Membeli properti pertama: ${def.name}`);
  s.logs = addLog(
    s,
    'money',
    useKpr ? 'KPR PROPERTI' : 'ASET TUNAI',
    `Membeli ${def.name} ${useKpr ? `via KPR (DP ${formatRp(dp)})` : `tunai ${formatRp(dp)}`}!`
  );
  return { state: s, toast: `${def.name} resmi milikmu!`, ok: true };
}

export function renovateProperty(prev: CharacterState, propId: string): { state: CharacterState; toast: string; ok: boolean } {
  if (remainingActionPoints(prev) <= 0) return { state: prev, toast: 'Energi aksi tahun ini habis!', ok: false };
  const s: CharacterState = {
    ...prev,
    properties: prev.properties.map((p) => ({ ...p })),
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  const p = s.properties.find((x) => x.id === propId);
  if (!p) return { state: prev, toast: 'Properti tidak ditemukan.', ok: false };
  const cost = Math.round(p.currentValue * 0.12);
  if (s.cash < cost) return { state: prev, toast: `Biaya renovasi butuh ${formatRp(cost)}.`, ok: false };
  s.actionPointsUsed += 1;
  applyCash(s, 'properti', `Renovasi ${p.name}`, -cost);
  p.condition = 100;
  p.currentValue = Math.round(p.currentValue * 1.22);
  p.annualRent = Math.round(p.annualRent * 1.18);
  s.logs = addLog(s, 'money', 'RENOVASI', `Renovasi ${p.name} (-${formatRp(cost)})! Harga sewa & nilai properti naik.`);
  return { state: s, toast: `Renovasi sukses! Sewa naik jadi ${formatRp(p.annualRent)}/thn`, ok: true };
}

export function sellProperty(prev: CharacterState, propId: string): { state: CharacterState; toast: string } {
  const p = prev.properties.find((x) => x.id === propId);
  if (!p) return { state: prev, toast: 'Properti tidak ditemukan.' };
  const netProceeds = Math.max(0, p.currentValue - p.mortgageRemaining);
  const s: CharacterState = {
    ...prev,
    properties: prev.properties.filter((x) => x.id !== propId),
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'properti', `Jual ${p.name} (bersih)`, netProceeds);
  s.logs = addLog(s, 'money', 'JUAL PROPERTI', `Menjual ${p.name} — dana bersih masuk ${formatRp(netProceeds)}.`);
  return { state: s, toast: `Terjual! Bersih +${formatRp(netProceeds)}` };
}

export function sellCollectible(prev: CharacterState, colId: string): { state: CharacterState; toast: string } {
  const c = prev.collectibles.find((x) => x.id === colId);
  if (!c) return { state: prev, toast: 'Barang tidak ditemukan.' };
  const s: CharacterState = {
    ...prev,
    collectibles: prev.collectibles.filter((x) => x.id !== colId),
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'investasi', `Jual Koleksi ${c.name}`, c.currentValue);
  s.logs = addLog(s, 'money', 'JUAL KOLEKSI', `Menjual ${c.name} seharga ${formatRp(c.currentValue)}.`);
  return { state: s, toast: `Terjual ${formatRp(c.currentValue)}!` };
}

export function buyVehicle(prev: CharacterState, vehId: string): { state: CharacterState; toast: string; ok: boolean } {
  const def = VEHICLES.find((v) => v.id === vehId);
  if (!def) return { state: prev, toast: 'Kendaraan tidak ditemukan.', ok: false };
  if (prev.vehicles.includes(vehId)) return { state: prev, toast: 'Sudah ada di garasi.', ok: false };
  if (prev.cash < def.price) return { state: prev, toast: `Saldo kurang — butuh ${formatRp(def.price)}.`, ok: false };
  const s: CharacterState = {
    ...prev,
    vehicles: [...prev.vehicles, vehId],
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'aktivitas', `Beli ${def.name}`, -def.price);
  applyStatChange(s, 'bahagia', 8);
  applyStatChange(s, 'karisma', Math.round(def.prestige / 3));
  applyStatChange(s, 'viral', Math.round(def.prestige / 5));
  s.logs = addLog(s, 'money', 'GAYA HIDUP', `Beli ${def.name} tunai ${formatRp(def.price)}!`);
  return { state: s, toast: `${def.name} masuk garasi!`, ok: true };
}

export function tradeInvestment(
  prev: CharacterState,
  invId: string,
  action: 'buy' | 'sell',
  units: number
): { state: CharacterState; toast: string; ok: boolean } {
  const def = INVESTMENTS.find((i) => i.id === invId);
  if (!def || units <= 0) return { state: prev, toast: 'Order tidak valid.', ok: false };
  const price = prev.marketPrices[invId] ?? def.basePrice;
  const cur = prev.investments[invId] ?? { units: 0, avgCost: 0 };

  if (action === 'buy') {
    const cost = price * units;
    if (prev.cash < cost) return { state: prev, toast: `Saldo kurang — butuh ${formatRp(cost)}.`, ok: false };
    const nextUnits = cur.units + units;
    const nextAvg = Math.round((cur.avgCost * cur.units + cost) / nextUnits);
    const s: CharacterState = {
      ...prev,
      investments: { ...prev.investments, [invId]: { units: nextUnits, avgCost: nextAvg } },
      ledgerHistory: [...(prev.ledgerHistory ?? [])],
    };
    applyCash(s, 'investasi', `Beli ${units} ${def.ticker}`, -cost);
    return { state: s, toast: `Beli ${units} ${def.ticker} (${formatRp(cost)})`, ok: true };
  }

  const sellUnits = Math.min(cur.units, units);
  if (sellUnits <= 0) return { state: prev, toast: `Belum punya unit ${def.ticker}.`, ok: false };
  const proceeds = price * sellUnits;
  const pnl = proceeds - cur.avgCost * sellUnits;
  const s: CharacterState = {
    ...prev,
    investments: { ...prev.investments, [invId]: { ...cur, units: cur.units - sellUnits } },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'investasi', `Jual ${sellUnits} ${def.ticker}`, proceeds);
  s.logs = addLog(
    s,
    pnl >= 0 ? 'money' : 'drama',
    'REALISASI TRADING',
    `Jual ${sellUnits} ${def.ticker} (${formatRp(proceeds)}) · ${pnl >= 0 ? 'Profit' : 'Rugi'} ${formatRp(Math.abs(pnl))}.`
  );
  return { state: s, toast: `Jual ${sellUnits} ${def.ticker} (${pnl >= 0 ? '+' : '-'}${formatRp(Math.abs(pnl))})`, ok: true };
}

export function borrowPinjol(prev: CharacterState, amount: number): { state: CharacterState; toast: string } {
  const s: CharacterState = {
    ...prev,
    debt: prev.debt + amount,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'cicilan', 'Pencairan Pinjol', amount);
  applyStatChange(s, 'bahagia', -3);
  applyStatChange(s, 'stres', 8);
  s.logs = addLog(s, 'drama', 'PINJOL CAIR', `Pinjol ${formatRp(amount)} cair. Hati-hati bunga 35%/tahun!`);
  return { state: s, toast: `Pinjol cair +${formatRp(amount)}` };
}

export function repayDebt(prev: CharacterState): { state: CharacterState; toast: string; ok: boolean } {
  if (prev.debt <= 0) return { state: prev, toast: 'Kamu bebas utang!', ok: false };
  const pay = Math.min(prev.cash, prev.debt);
  if (pay <= 0) return { state: prev, toast: 'Saldo belum cukup.', ok: false };
  const s: CharacterState = {
    ...prev,
    debt: prev.debt - pay,
    stats: { ...prev.stats },
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
  };
  applyCash(s, 'cicilan', 'Pelunasan Utang Pinjol', -pay);
  applyStatChange(s, 'bahagia', 8);
  applyStatChange(s, 'stres', -10);
  s.logs = addLog(s, 'money', 'BAYAR UTANG', `Membayar utang ${formatRp(pay)}. Sisa utang: ${formatRp(s.debt)}.`);
  return { state: s, toast: s.debt === 0 ? 'Utang lunas total!' : `Terbayar ${formatRp(pay)}`, ok: true };
}

/* ================= CENTRALIZED MINI-GAME OUTCOME (ALL CASH VIA LEDGER!) ================= */
export interface MiniGameResultPayload {
  won: boolean;
  summary: string;
  logTag?: string;
  logCategory?: LogCategory;
  cashDelta?: number;
  viralDelta?: number;
  followersDelta?: number;
  pintarDelta?: number;
  bahagiaDelta?: number;
  karmaDelta?: number;
  salaryBoostPct?: number;
  unlockSimC?: boolean;
  passCpns?: boolean;
  escapedPrison?: boolean;
  addPrisonYears?: number;
  triggerTrial?: PendingTrial;
  flag?: string;
}

export function applyMiniGameOutcome(prev: CharacterState, o: MiniGameResultPayload): CharacterState {
  const next: CharacterState = {
    ...prev,
    stats: { ...prev.stats },
    flags: { ...prev.flags },
    socials: prev.socials.map((c) => ({ ...c })),
    ledgerHistory: [...(prev.ledgerHistory ?? [])],
    activeMiniGame: null,
  };
  if (o.cashDelta) {
    applyCash(next, 'aktivitas', o.logTag ?? 'Hasil Mini-Game', o.cashDelta);
  }
  if (o.viralDelta) {
    applyStatChange(next, 'viral', o.viralDelta);
    if (next.stats.viral > next.peakViral) next.peakViral = next.stats.viral;
  }
  if (o.followersDelta && o.followersDelta > 0) {
    const activeSocials = next.socials.filter((c) => c.active);
    if (activeSocials.length === 0 && next.socials[0]) {
      next.socials[0].active = true;
      next.socials[0].followers += o.followersDelta;
    } else {
      const share = Math.round(o.followersDelta / activeSocials.length);
      for (const ch of activeSocials) {
        ch.followers += share;
        if (ch.followers >= 50_000) ch.verified = true;
      }
    }
  }
  if (o.pintarDelta) applyStatChange(next, 'pintar', o.pintarDelta);
  if (o.bahagiaDelta) applyStatChange(next, 'bahagia', o.bahagiaDelta);
  if (o.karmaDelta) applyStatChange(next, 'karma', o.karmaDelta);
  if (o.salaryBoostPct && next.monthlySalary > 0) {
    next.monthlySalary = Math.round((next.monthlySalary * (1 + o.salaryBoostPct)) / 100_000) * 100_000;
  }
  if (o.unlockSimC) next.hasSimC = true;
  if (o.passCpns) next.flags.passed_cpns = true;
  if (o.flag) next.flags[o.flag] = true;
  if (o.escapedPrison) {
    next.prisonYearsLeft = 0;
    next.flags.escaped_prison = true;
    next.careerTitle = 'Buronan Bebas';
  }
  if (o.triggerTrial) {
    next.pendingTrial = o.triggerTrial;
  } else if (o.addPrisonYears) {
    next.prisonYearsLeft += o.addPrisonYears;
    next.careerId = null;
    next.monthlySalary = 0;
    next.careerTitle = 'Tahanan Lapas';
  }
  next.logs = addLog(next, o.logCategory ?? (o.won ? 'money' : 'drama'), o.logTag ?? (o.won ? 'HASIL AKSI' : 'GAGAL'), o.summary);
  assertLedgerIntegrity(next);
  return next;
}

export function continueAsHeir(prev: CharacterState): CharacterState {
  const children = prev.npcs.filter((n) => n.alive && n.role === 'anak');
  const heir = children[0];
  const totalCash = Math.max(0, prev.cash + totalInvestmentValue(prev) - prev.debt);
  const last = prev.name.split(' ').slice(1).join(' ') || 'Pratama';

  const heirGender: Gender = heir ? heir.gender : rngFloat(prev) < 0.5 ? 'M' : 'F';
  return createCharacter({
    name: heir ? heir.name : randomFullName(heirGender, last),
    gender: heirGender,
    portrait: heir?.portrait ?? randomPortrait(heirGender, { age: heir ? heir.age : 18, forceSkin: prev.portrait.skin }),
    cityId: prev.cityId,
    familyTier: totalCash > 500_000_000 ? 'oldmoney' : totalCash > 50_000_000 ? 'ruko' : prev.familyTier,
    familyStructure: 'lengkap',
    startAge: heir ? Math.max(18, Math.min(35, heir.age)) : 18,
    generation: prev.generation + 1,
    inheritedCash: totalCash,
    inheritedProperties: prev.properties,
  });
}
