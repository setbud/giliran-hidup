import { INVESTMENTS } from './data/world';
import { defaultPortrait, randomPortrait } from './portrait';
import { hashSeed, makeRandFn } from './rng';
import { CharacterState, Npc } from './types';

export const CURRENT_SCHEMA_VERSION = 6;

const DEFAULT_NPC_NEEDS = [
  'Ingin diajak ngobrol santai',
  'Lagi butuh teman curhat',
  'Senang kalau diajak makan bareng',
  'Butuh dukungan semangat',
  'Ingin dengar kabar terbarumu',
];

function migrateNpc(raw: Partial<Npc>, rand: () => number): Npc {
  const gender = raw.gender ?? 'M';
  const age = raw.age ?? 25;
  const role = raw.role ?? 'bestie';
  const relation = raw.relation ?? 60;
  return {
    id: raw.id ?? `npc_mig_${Math.floor(rand() * 999999)}`,
    name: raw.name ?? 'Kenalan',
    role,
    roleLabel: raw.roleLabel ?? 'Kenalan',
    age,
    relation,
    trust: raw.trust ?? Math.max(20, Math.min(95, relation)),
    respect: raw.respect ?? Math.max(25, Math.min(95, Math.round(relation * 0.9))),
    gender,
    alive: raw.alive ?? true,
    interactedThisYear: raw.interactedThisYear ?? 0,
    yearsIgnored: raw.yearsIgnored ?? 0,
    conflictFlag: raw.conflictFlag ?? false,
    birthdayMonth: raw.birthdayMonth ?? (Math.floor(rand() * 12) + 1),
    need: raw.need ?? DEFAULT_NPC_NEEDS[Math.floor(rand() * DEFAULT_NPC_NEEDS.length)],
    memory: Array.isArray(raw.memory) ? raw.memory : [],
    portrait: raw.portrait ?? randomPortrait(gender, { age, role, rand }),
  };
}

/**
 * Seamlessly migrates any legacy save (v5 or earlier) into schema v6 without resetting progress!
 * Required by Acceptance Test #8.
 */
export function hydrateSavedState(rawState: Partial<CharacterState>): CharacterState {
  const seed = rawState.seed ?? `MIGRATED-${rawState.name ?? 'PLAYER'}-${rawState.birthYear ?? 2000}`;
  const rngState = typeof rawState.rngState === 'number' && Number.isFinite(rawState.rngState)
    ? rawState.rngState
    : hashSeed(seed);
  const holder = { rngState };
  const rand = makeRandFn(holder);

  const gender = rawState.gender ?? 'M';
  const age = rawState.age ?? 0;
  const year = rawState.year ?? 2026;
  const cash = Math.round(rawState.cash ?? 0);

  const stats = {
    bahagia: rawState.stats?.bahagia ?? 70,
    sehat: rawState.stats?.sehat ?? 80,
    pintar: rawState.stats?.pintar ?? 55,
    karisma: rawState.stats?.karisma ?? 55,
    stres: rawState.stats?.stres ?? 18,
    disiplin: rawState.stats?.disiplin ?? 52,
    viral: rawState.stats?.viral ?? 0,
    karma: rawState.stats?.karma ?? 60,
  };

  const marketPrices = { ...(rawState.marketPrices ?? {}) };
  const priceHistory: Record<string, number[]> = { ...(rawState.priceHistory ?? {}) };
  for (const inv of INVESTMENTS) {
    if (marketPrices[inv.id] === undefined) {
      const arr: number[] = [];
      let p = Math.round(inv.basePrice * 0.88);
      for (let i = 0; i < 7; i++) {
        arr.push(p);
        p = Math.max(
          Math.round(inv.basePrice * 0.25),
          Math.round(p * (1 + inv.drift * 0.45 + (rand() * 2 - 1) * inv.volatility * 0.35))
        );
      }
      arr.push(inv.basePrice);
      marketPrices[inv.id] = inv.basePrice;
      priceHistory[inv.id] = arr;
    }
  }

  const firedEvents = Array.isArray(rawState.firedEvents) ? [...rawState.firedEvents] : [];
  const eventHistory: Record<string, number> = rawState.eventHistory
    ? { ...rawState.eventHistory }
    : Object.fromEntries(firedEvents.map((id) => [id, Math.max(0, age - 1)]));

  const ledgerHistory =
    Array.isArray(rawState.ledgerHistory) && rawState.ledgerHistory.length > 0
      ? rawState.ledgerHistory
      : [
          {
            age,
            year,
            openingCash: cash,
            closingCash: cash,
            netChange: 0,
            lines: [],
          },
        ];

  const migratedNpcs = (rawState.npcs ?? []).map((n) => migrateNpc(n, rand));

  const migrated: CharacterState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    seed,
    rngState: holder.rngState,
    isDailyMode: rawState.isDailyMode ?? false,

    name: rawState.name ?? 'Raka Pratama',
    gender,
    portrait: rawState.portrait ?? defaultPortrait(gender),
    cityId: rawState.cityId ?? 'jkt',
    city: rawState.city ?? 'Jakarta',
    familyTier: rawState.familyTier ?? 'pns',
    familyStructure: rawState.familyStructure ?? 'lengkap',
    lifestyle: rawState.lifestyle ?? (age < 22 ? 'hemat' : 'standar'),
    generation: rawState.generation ?? 1,
    birthYear: rawState.birthYear ?? year - age,
    age,
    year,
    alive: rawState.alive ?? true,
    deathCause: rawState.deathCause ?? null,

    cash,
    debt: Math.round(rawState.debt ?? 0),
    stats,

    actionPointsMax: rawState.actionPointsMax ?? 4,
    actionPointsUsed: rawState.actionPointsUsed ?? 0,
    freeStatGainThisYear: rawState.freeStatGainThisYear ?? { bahagia: 0, sehat: 0, pintar: 0, karisma: 0 },

    educationStage: rawState.educationStage ?? (age < 6 ? 'balita' : age < 12 ? 'sd' : age < 15 ? 'smp' : age < 18 ? 'sma' : 'lulus'),
    major: rawState.major ?? null,
    degree: rawState.degree ?? null,
    hasSimC: rawState.hasSimC ?? false,

    careerId: rawState.careerId ?? null,
    careerTitle: rawState.careerTitle ?? 'Lulusan Baru',
    monthlySalary: Math.round(rawState.monthlySalary ?? 0),
    workYears: rawState.workYears ?? 0,
    totalCareerYears: rawState.totalCareerYears ?? rawState.workYears ?? 0,
    jobPerformance: rawState.jobPerformance ?? 62,
    jobReputation: rawState.jobReputation ?? 65,
    unemployedYears: rawState.unemployedYears ?? 0,
    hasSideHustle: rawState.hasSideHustle ?? false,
    isRetired: rawState.isRetired ?? false,
    pensionMonthly: Math.round(rawState.pensionMonthly ?? 0),
    pensionFundBalance: Math.round(rawState.pensionFundBalance ?? 0),

    prisonYearsLeft: rawState.prisonYearsLeft ?? 0,
    prisonTotalYears: rawState.prisonTotalYears ?? 0,
    crimesCommitted: rawState.crimesCommitted ?? 0,
    scandalsSurvived: rawState.scandalsSurvived ?? 0,
    peakNetWorth: rawState.peakNetWorth ?? cash,
    peakViral: rawState.peakViral ?? stats.viral,

    npcs: migratedNpcs,
    pets: rawState.pets ?? [],
    socials: rawState.socials ?? [],
    properties: rawState.properties ?? [],
    vehicles: rawState.vehicles ?? [],
    collectibles: rawState.collectibles ?? [],

    investments: rawState.investments ?? {},
    marketPrices,
    priceHistory,
    marketNews: rawState.marketNews ?? {
      id: 'stabil_sideways',
      headline: 'Ekonomi RI & AS Tumbuh Stabil Sesuai Target',
      detail: 'Pasar bergerak sehat.',
      bias: {},
      tone: 'mixed',
    },
    insiderTip: rawState.insiderTip ?? null,

    flags: { ...(rawState.flags ?? {}) },
    firedEvents,
    eventHistory,
    lastYearEventIds: rawState.lastYearEventIds ?? [],
    lastAmbientText: rawState.lastAmbientText ?? '',
    pendingCallbacks: rawState.pendingCallbacks ?? [],
    eventQueue: rawState.eventQueue ?? [],
    lastChoiceResult: rawState.lastChoiceResult ?? null,
    actionsThisYear: { ...(rawState.actionsThisYear ?? {}) },

    ledgerHistory,
    netWorthHistory:
      Array.isArray(rawState.netWorthHistory) && rawState.netWorthHistory.length > 0
        ? rawState.netWorthHistory
        : [{ age, netWorth: cash }],
    turningPoints: Array.isArray(rawState.turningPoints) ? rawState.turningPoints : [],
    rewindOrigin: rawState.rewindOrigin ?? null,

    logs: Array.isArray(rawState.logs) ? rawState.logs : [],
    pendingEvent: rawState.pendingEvent ?? null,
    pendingTrial: rawState.pendingTrial ?? null,
    pendingInterview: rawState.pendingInterview ?? null,
    activeMiniGame: rawState.activeMiniGame ?? null,
    checkpoints: Array.isArray(rawState.checkpoints) ? rawState.checkpoints : [],
    earnedRibbon: rawState.earnedRibbon ?? null,
  };

  return migrated;
}
