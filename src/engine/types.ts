import { PortraitConfig } from './portrait';

export type Gender = 'M' | 'F';
export type FamilyTier = 'miskin' | 'warung' | 'pns' | 'ruko' | 'oldmoney';
export type FamilyStructure = 'lengkap' | 'lengkap_saudara' | 'ibu_tunggal' | 'ayah_tunggal' | 'yatim_piatu';
export type LogCategory = 'career' | 'viral' | 'drama' | 'money' | 'life' | 'crime';
export type AssetClass = 'saham' | 'usa' | 'kripto' | 'obligasi' | 'komoditas';
export type LifestyleTier = 'hemat' | 'standar' | 'nyaman' | 'mewah';

export type LifeStage =
  | 'balita'
  | 'pra_sd'
  | 'sd'
  | 'smp'
  | 'sma'
  | 'kuliah'
  | 'kerja_awal'
  | 'karier_mapan'
  | 'paruh_baya'
  | 'pensiun'
  | 'penjara'
  | 'callback';

export interface Stats {
  bahagia: number;
  sehat: number;
  pintar: number;
  karisma: number;
  stres: number;     // P1-1: 0..100 (tinggi = menggerus Sehat & Bahagia)
  disiplin: number;  // P1-3: 0..100 (memengaruhi performa kerja & studi)
  viral: number;
  karma: number;
}

export interface CityDef {
  id: string;
  name: string;
  country: string;
  abroad: boolean;
  salaryMult: number;
  costMult: number;
  moveCost: number;
  desc: string;
}

export type NpcRole =
  | 'ayah'
  | 'ibu'
  | 'saudara'
  | 'pengasuh'
  | 'pdkt'
  | 'pacar'
  | 'tunangan'
  | 'pasangan'
  | 'anak'
  | 'bos'
  | 'bestie'
  | 'tante'
  | 'musuh';

export interface Npc {
  id: string;
  name: string;
  role: NpcRole;
  roleLabel: string;
  age: number;
  relation: number;      // Kedekatan 0..100
  trust: number;         // Kepercayaan 0..100
  respect: number;       // Respek 0..100
  gender: Gender;
  alive: boolean;
  interactedThisYear: number;
  yearsIgnored: number;
  conflictFlag: boolean;
  birthdayMonth: number; // 1..12
  need: string;
  memory: string[];
  portrait?: PortraitConfig;
}

export interface Pet {
  id: string;
  name: string;
  species: string;
  age: number;
  health: number;
  happiness: number;
  annualCost: number;
}

export interface SocialChannel {
  id: 'toktok' | 'gramid' | 'cuit' | 'tubeid' | 'podcast';
  name: string;
  active: boolean;
  followers: number;
  postsThisYear: number;
  verified: boolean;
}

export interface CareerDef {
  id: string;
  title: string;
  category: 'entry' | 'korporat' | 'kreatif' | 'profesional' | 'publik' | 'jalanan';
  monthlyGross: number;
  minAge: number;
  minSmart: number;
  minViral?: number;
  requiresDegree?: string[];
  allowsCorruption?: boolean;
  hasStatePension?: boolean;
  stressLoad: number; // annual base stress
  desc: string;
}

export interface PropertyDef {
  id: string;
  name: string;
  price: number;
  annualRent: number;
  annualUpkeep: number;
  desc: string;
}

export interface OwnedProperty {
  id: string;
  defId: string;
  name: string;
  boughtAt: number;
  currentValue: number;
  annualRent: number;
  annualUpkeep: number;
  rentedOut: boolean;
  condition: number;
  mortgageRemaining: number;
  annualMortgagePayment: number;
  tenantName: string | null;
}

export interface VehicleDef {
  id: string;
  name: string;
  price: number;
  prestige: number;
  annualCost: number;
  desc: string;
}

export interface InvestmentDef {
  id: string;
  name: string;
  ticker: string;
  assetClass: AssetClass;
  sector: 'bank' | 'telko' | 'tech' | 'energi' | 'us_index' | 'us_tech' | 'kripto_utama' | 'kripto_micin' | 'sbn' | 'emas';
  basePrice: number;
  volatility: number;
  drift: number;
  dividendYield: number;
  desc: string;
}

export interface MarketNews {
  id: string;
  headline: string;
  detail: string;
  bias: Partial<Record<InvestmentDef['sector'], number>>;
  tone: 'bull' | 'bear' | 'mixed';
}

export interface InvestmentHolding {
  units: number;
  avgCost: number;
}

export interface CollectibleItem {
  id: string;
  name: string;
  boughtAt: number;
  currentValue: number;
  authentic: boolean;
}

export interface LogEntry {
  id: string;
  age: number;
  year: number;
  category: LogCategory;
  tag: string;
  text: string;
  deltas?: string[]; // P0-1: exact stat/cash delta chips shown AFTER choosing
}

/* ================= P0-1 EVENT ENGINE TYPES ================= */
export interface EventOutcome {
  cash?: number;
  bahagia?: number;
  sehat?: number;
  pintar?: number;
  viral?: number;
  karisma?: number;
  stres?: number;
  disiplin?: number;
  karma?: number;
  debt?: number;
  prisonYears?: number;
  flag?: string;
  clearFlag?: string;
  unlockSimC?: boolean;
  salaryBoostPct?: number;
  performanceDelta?: number;
  loseJob?: boolean;
  npcRoleDelta?: { role: NpcRole | 'any_close'; relation?: number; trust?: number; respect?: number; conflict?: boolean };
  scheduleCallback?: { callbackId: string; delayYears: number; note: string };
  startMiniGame?: MiniGameKind;
  logText: string;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string; // MUST BE QUALITATIVE ONLY (no exact +/- numbers!)
  tone?: 'default' | 'primary' | 'danger';
  effects?: EventOutcome; // Deterministic outcome
  roll?: {
    baseChance: number; // 0..1
    stat?: keyof Stats;
    statWeight?: number; // per point offset from 50, e.g. 0.005
    success: EventOutcome;
    fail: EventOutcome;
  };
}

export interface EventCondition {
  requireWorking?: boolean;
  requireUnemployed?: boolean;
  careerModes?: Array<'ojol' | 'mandiri' | 'kantor'>;
  careerIds?: string[];
  requireViralMin?: number;
  requirePrison?: boolean;
  requirePartner?: boolean;
  requireSingle?: boolean;
  requireMarried?: boolean;
  requireChild?: boolean;
  requireProperty?: boolean;
  requireDebt?: boolean;
  requireCollege?: boolean;
  requireSchool?: boolean;
  requireCityIds?: string[];
  requireAbroad?: boolean;
  minStat?: Partial<Record<keyof Stats, number>>;
  maxStat?: Partial<Record<keyof Stats, number>>;
  requireFlag?: string;
  forbidFlag?: string;
}

export interface GameEvent {
  id: string;
  tag: string;
  category: LogCategory;
  stage: LifeStage;
  title: string;
  body: string;
  minAge: number;
  maxAge: number;
  weight?: number;
  cooldown?: number; // min 5 for repeatable
  onceOnly?: boolean;
  isCallback?: boolean;
  when?: EventCondition;
  choices: EventChoice[];
}

export interface ScheduledCallback {
  id: string;
  callbackId: string;
  triggerAge: number;
  sourceEventId: string;
  note: string;
}

export interface LastChoiceResult {
  eventTitle: string;
  choiceLabel: string;
  succeeded?: boolean;
  summary: string;
  deltas: string[];
}

/* ================= P0-3 LEDGER TYPES ================= */
export type LedgerCategory =
  | 'gaji'
  | 'thr'
  | 'tunjangan'
  | 'pajak_bpjs'
  | 'biaya_hidup'
  | 'properti'
  | 'cicilan'
  | 'investasi'
  | 'pensiun'
  | 'kejadian'
  | 'aktivitas'
  | 'relasi';

export interface LedgerLine {
  id: string;
  category: LedgerCategory;
  label: string;
  amount: number;
  detail?: string;
}

export interface AnnualCashflowSummary {
  age: number;
  year: number;
  openingCash: number;
  closingCash: number;
  netChange: number;
  lines: LedgerLine[];
}

/* ================= P1-3 INTERVIEW & CONTRACT ================= */
export interface PendingInterview {
  careerId: string;
  title: string;
  cityName: string;
  offeredMonthlyGross: number;
  bpjs: number;
  pph21: number;
  netMonthly: number;
  hasThr: boolean;
  hasStatePension: boolean;
  stage: 'interview' | 'contract' | 'rejected';
  feedback?: string;
  scorePct?: number;
}

export type MiniGameKind =
  | { type: 'negotiate'; mode: 'raise' | 'bribe' | 'endorse'; stake: number; title: string; subtitle: string }
  | { type: 'tactical'; mode: 'escape' | 'burglary'; rewardLoot?: number }
  | { type: 'liveRush'; rewardBase: number; topic?: string }
  | { type: 'trading'; ticker: string; name: string; startPrice: number; capital: number; mode?: 'spot' | 'futures' }
  | { type: 'blackjack'; maxBet: number }
  | { type: 'slots'; maxBet: number }
  | { type: 'crash'; maxBet: number }
  | { type: 'dice'; maxBet: number }
  | { type: 'exam'; examId: 'simC' | 'utbk' | 'cpns' };

export interface Checkpoint {
  id: string;
  age: number;
  year: number;
  label: string;
  snapshot: string;
}

export interface RewindComparison {
  checkpointAge: number;
  oldFinalAge: number;
  oldNetWorth: number;
  oldCareer: string;
  oldRibbonTitle: string;
}

export interface Ribbon {
  id: string;
  title: string;
  subtitle: string;
  rarity: 'biasa' | 'langka' | 'legendaris';
}

export interface PendingTrial {
  charge: string;
  proposedYears: number;
  detail: string;
}

export interface CharacterState {
  schemaVersion?: number;
  seed: string;
  rngState: number;
  isDailyMode: boolean;

  name: string;
  gender: Gender;
  portrait: PortraitConfig;
  cityId: string;
  city: string;
  familyTier: FamilyTier;
  familyStructure: FamilyStructure;
  lifestyle: LifestyleTier;
  generation: number;
  birthYear: number;
  age: number;
  year: number;
  alive: boolean;
  deathCause: string | null;

  cash: number;
  debt: number;
  stats: Stats;

  /* P0-2 Action Budget */
  actionPointsMax: number;
  actionPointsUsed: number;
  freeStatGainThisYear: Record<'bahagia' | 'sehat' | 'pintar' | 'karisma', number>;

  educationStage: 'balita' | 'sd' | 'smp' | 'sma' | 'kuliah' | 'lulus';
  major: string | null;
  degree: string | null;
  hasSimC: boolean;

  /* P1-3 Career & P2 Pension */
  careerId: string | null;
  careerTitle: string;
  monthlySalary: number;
  workYears: number;
  totalCareerYears: number;
  jobPerformance: number;  // 0..100
  jobReputation: number;   // 0..100
  unemployedYears: number;
  hasSideHustle: boolean;
  isRetired: boolean;
  pensionMonthly: number;       // State pension (PNS/Politisi)
  pensionFundBalance: number;   // Voluntary DPLK fund paid by player

  prisonYearsLeft: number;
  prisonTotalYears: number;
  crimesCommitted: number;
  scandalsSurvived: number;
  peakNetWorth: number;
  peakViral: number;

  npcs: Npc[];
  pets: Pet[];
  socials: SocialChannel[];
  properties: OwnedProperty[];
  vehicles: string[];
  collectibles: CollectibleItem[];

  investments: Record<string, InvestmentHolding>;
  marketPrices: Record<string, number>;
  priceHistory: Record<string, number[]>;
  marketNews: MarketNews;
  insiderTip: { invId: string; direction: 'up' | 'down'; label: string } | null;

  flags: Record<string, boolean>;
  firedEvents: string[];
  eventHistory: Record<string, number>;
  lastYearEventIds: string[];
  lastAmbientText: string;
  pendingCallbacks: ScheduledCallback[];
  eventQueue: GameEvent[];
  lastChoiceResult: LastChoiceResult | null;
  actionsThisYear: Record<string, number>;

  /* P0-3 Transparent Cash Ledger */
  ledgerHistory: AnnualCashflowSummary[];

  /* P2 Recap & History */
  netWorthHistory: Array<{ age: number; netWorth: number }>;
  turningPoints: Array<{ age: number; label: string }>;
  rewindOrigin: RewindComparison | null;

  logs: LogEntry[];
  pendingEvent: GameEvent | null;
  pendingTrial: PendingTrial | null;
  pendingInterview: PendingInterview | null;
  activeMiniGame: MiniGameKind | null;
  checkpoints: Checkpoint[];
  earnedRibbon: Ribbon | null;
}

export interface DailyRunRecord {
  dateKey: string;
  name: string;
  age: number;
  netWorth: number;
  totalScore: number;
  ribbonTitle: string;
}

export interface MetaProgress {
  collectedRibbons: string[];
  livesPlayed: number;
  bestNetWorth: number;
  soundEnabled: boolean;
  dailyRuns?: Record<string, DailyRunRecord>;
}
