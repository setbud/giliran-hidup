import { ALL_EVENTS_BY_ID, CALLBACK_EVENTS, EVENTS } from '../src/engine/data/events';
import { CAREERS, calcPayslip, getOfferedMonthlySalary } from '../src/engine/data/world';
import { assertLedgerIntegrity } from '../src/engine/ledger';
import { hydrateSavedState } from '../src/engine/migration';
import {
  advanceYear,
  createCharacter,
  performActivity,
  resolveEventChoice,
  signJobContract,
  startJobApplication,
  submitJobInterview,
} from '../src/engine/simulation';
import { CharacterState } from '../src/engine/types';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

console.log('=== GILIRAN HIDUP — ACCEPTANCE TEST SUITE (TESTS 1-8) ===\n');

/* ---------- PRE-CHECK: Callback count & qualitative hints ---------- */
assert(CALLBACK_EVENTS.length >= 30, `Expected >= 30 callbacks, got ${CALLBACK_EVENTS.length}`);
const exactNumRegex = /[+-]\s*Rp|[+-]\d+|\bRp\s?\d/i;
const badHints: string[] = [];
for (const ev of [...EVENTS, ...CALLBACK_EVENTS]) {
  for (const ch of ev.choices) {
    if (exactNumRegex.test(ch.hint)) {
      badHints.push(`${ev.id}.${ch.id}: "${ch.hint}"`);
    }
  }
}
assert(badHints.length === 0, `Found non-qualitative hints with exact numbers: ${badHints.join('; ')}`);
console.log(`[PASS] Pre-check: ${EVENTS.length} main events + ${CALLBACK_EVENTS.length} delayed callbacks, ALL hints strictly qualitative.\n`);

/* ---------- TEST 1 & TEST 4: 3 Full Lives (0 -> Death) + Ledger Rp 0 Every Year ---------- */
const seeds = ['TEST-BOT-LIFE-1', 'TEST-BOT-LIFE-2', 'TEST-BOT-LIFE-3'];
let totalLedgerYearsChecked = 0;

for (const seed of seeds) {
  let s = createCharacter({ seed, startAge: 0 });
  const seenOnce = new Set<string>();
  const lastSeenAge = new Map<string, number>();
  let prevYearIds = new Set<string>();
  const decades: Record<string, number> = {
    '0-9': 0,
    '10-19': 0,
    '20-29': 0,
    '30-39': 0,
    '40-49': 0,
    '50-59': 0,
    '60+': 0,
  };
  let eligible4to60Years = 0;
  let yearsWithEvent4to60 = 0;
  let totalChoiceEvents = 0;
  let callbacksFired = 0;

  while (s.alive && s.age < 105) {
    // Bot plays like a normal player: gets a job at 19 & occasionally jogs/sees doctor when health < 55 so we test ALL decades (0 -> 70+)!
    if (s.age === 19 && !s.careerId && s.stats.pintar >= 20) {
      const jobId = s.stats.pintar >= 35 ? 'admin' : 'barista';
      const app = startJobApplication(s, jobId);
      s = app.state;
      if (s.pendingInterview?.stage === 'interview') {
        s = submitJobInterview(s, 'data').state;
      }
      if (s.pendingInterview?.stage === 'contract') {
        s = signJobContract(s).state;
      }
    }
    if (s.age >= 18 && s.stats.sehat < 55) {
      s = performActivity(s, 'jogging_gratis').state;
      if (s.cash >= 250_000) s = performActivity(s, 'bpjs').state;
    }
    if (s.age >= 18 && s.stats.stres >= 60 && s.cash >= 1_500_000) {
      s = performActivity(s, 'healing').state;
    }

    s = advanceYear(s);
    assertLedgerIntegrity(s);

    // Check continuity between consecutive years
    if (s.ledgerHistory.length >= 2) {
      const cur = s.ledgerHistory[0];
      const prevL = s.ledgerHistory[1];
      assert(
        cur.openingCash === prevL.closingCash,
        `[${seed}] Cash discontinuity between age ${prevL.age} (${prevL.closingCash}) and age ${cur.age} (${cur.openingCash})`
      );
    }
    totalLedgerYearsChecked++;

    if (!s.alive) break;

    const thisYearEvents = [s.pendingEvent, ...(s.eventQueue ?? [])].filter(Boolean) as NonNullable<CharacterState['pendingEvent']>[];
    if (s.age >= 4 && s.age <= 60) {
      eligible4to60Years++;
      if (thisYearEvents.length > 0) yearsWithEvent4to60++;
    }

    const thisYearIds = new Set<string>();
    for (const ev of thisYearEvents) {
      totalChoiceEvents++;
      if (ev.isCallback) callbacksFired++;
      assert(
        s.age >= ev.minAge && s.age <= ev.maxAge,
        `[${seed}] Event ${ev.id} fired at age ${s.age}, outside [${ev.minAge}, ${ev.maxAge}]`
      );
      if (ev.onceOnly) {
        assert(!seenOnce.has(ev.id), `[${seed}] onceOnly event ${ev.id} repeated at age ${s.age}!`);
        seenOnce.add(ev.id);
      } else {
        const prevAge = lastSeenAge.get(ev.id);
        if (prevAge !== undefined) {
          const minCd = Math.max(5, ev.cooldown ?? 5);
          assert(
            s.age - prevAge >= minCd,
            `[${seed}] Repeatable event ${ev.id} fired at age ${s.age} after ${prevAge} (< cooldown ${minCd})`
          );
        }
      }
      assert(!prevYearIds.has(ev.id), `[${seed}] Event ${ev.id} repeated in consecutive year ${s.age}!`);
      lastSeenAge.set(ev.id, s.age);
      thisYearIds.add(ev.id);

      const decKey =
        s.age < 10 ? '0-9' : s.age < 20 ? '10-19' : s.age < 30 ? '20-29' : s.age < 40 ? '30-39' : s.age < 50 ? '40-49' : s.age < 60 ? '50-59' : '60+';
      decades[decKey]++;
    }
    prevYearIds = thisYearIds;

    // Resolve all events for this year deterministically (bot picks choice 0, skipping mini-games by clearing if opened)
    let guard = 0;
    while (s.pendingEvent && guard < 5) {
      guard++;
      // Prefer choice without startMiniGame so bot finishes full life cleanly
      const ch = s.pendingEvent.choices.find((c) => !c.effects?.startMiniGame) ?? s.pendingEvent.choices[0];
      s = resolveEventChoice(s, ch);
      if (s.activeMiniGame) s = { ...s, activeMiniGame: null };
      if (s.pendingTrial) s = { ...s, pendingTrial: null };
      assertLedgerIntegrity(s);
    }
  }

  // Final check of EVERY ledger entry across whole life
  for (const l of s.ledgerHistory) {
    const sum = l.lines.reduce((acc, x) => acc + x.amount, 0);
    assert(l.openingCash + sum === l.closingCash, `[${seed}] Ledger mismatch at age ${l.age}`);
  }

  const coveragePct = eligible4to60Years > 0 ? Math.round((yearsWithEvent4to60 / eligible4to60Years) * 100) : 0;
  assert(coveragePct >= 80, `[${seed}] Event density age 4-60 was ${coveragePct}%, required >= 80%`);
  console.log(
    `[PASS] Test 1 (${seed}): Death age=${s.age}, Total choices=${totalChoiceEvents}, Callbacks=${callbacksFired}, Density(4-60)=${coveragePct}%, Decades=${JSON.stringify(decades)}`
  );
}
console.log(`[PASS] Test 4: Verified ${totalLedgerYearsChecked} ledger-years with EXACT Rp 0 discrepancy.\n`);

/* ---------- TEST 2: Repeat same free activity 5x in 1 year ---------- */
{
  let s = createCharacter({ seed: 'TEST-BUDGET-2', startAge: 18 });
  const startPintar = s.stats.pintar;
  const gains: number[] = [];
  let blockedCount = 0;
  for (let i = 0; i < 5; i++) {
    const before = s.stats.pintar;
    const res = performActivity(s, 'perpustakaan');
    s = res.state;
    const diff = s.stats.pintar - before;
    if (diff === 0) blockedCount++;
    gains.push(diff);
  }
  const totalGain = s.stats.pintar - startPintar;
  assert(blockedCount >= 1, `Expected at least 1 repeat blocked by budget/saturation, gains=${JSON.stringify(gains)}`);
  assert(totalGain <= 15, `Free stat gain ${totalGain} exceeded 15/yr cap!`);
  assert(gains[1] <= gains[0], `Expected diminishing returns on repeat, got ${JSON.stringify(gains)}`);

  // Also test mixing different free smart/health activities in one year (cannot exceed +15)
  let s2 = createCharacter({ seed: 'TEST-BUDGET-2B', startAge: 18 });
  s2.stats.sehat = 50;
  s2.actionPointsMax = 5;
  const startSehat = s2.stats.sehat;
  for (let i = 0; i < 3; i++) s2 = performActivity(s2, 'jogging_gratis').state;
  for (let i = 0; i < 3; i++) s2 = performActivity(s2, 'workout_rumah').state;
  const totalSehatGain = s2.stats.sehat - startSehat;
  assert(totalSehatGain <= 15, `Mixed free health gain ${totalSehatGain} exceeded 15/yr!`);
  console.log(`[PASS] Test 2: 5x Perpustakaan gains=${JSON.stringify(gains)} (total +${totalGain} <= 15), blocked=${blockedCount}; mixed free sehat gain=+${totalSehatGain} <= 15.\n`);
}

/* ---------- TEST 3: Single Source of Truth Salary (Lowongan === Kontrak === Slip === Ledger) ---------- */
{
  const cities = ['jkt', 'bdg', 'jog', 'sby'];
  let checked = 0;
  for (const cityId of cities) {
    for (const def of CAREERS) {
      let s = createCharacter({ seed: `TEST-SAL-${cityId}-${def.id}`, cityId, startAge: 28 });
      s.stats.pintar = 95;
      s.stats.karisma = 95;
      s.stats.disiplin = 95;
      s.stats.viral = 80;
      s.degree = def.requiresDegree?.[0] ?? 'teknik';
      s.flags.passed_cpns = true;

      const listingSalary = getOfferedMonthlySalary(def, cityId);
      const app = startJobApplication(s, def.id);
      assert(app.ok && app.state.pendingInterview !== null, `Failed to start application for ${def.id} in ${cityId}`);
      s = app.state;
      assert(
        s.pendingInterview!.offeredMonthlyGross === listingSalary,
        `Listing (${listingSalary}) !== Interview offer (${s.pendingInterview!.offeredMonthlyGross}) for ${def.id}`
      );

      if (s.pendingInterview!.stage === 'interview') {
        // Retry interview deterministically if unlucky so we verify contract signing for ALL careers
        let attempts = 0;
        while (s.pendingInterview?.stage === 'interview' && attempts < 10) {
          attempts++;
          const iv = submitJobInterview(s, 'data');
          s = iv.state;
          if (s.pendingInterview?.stage === 'rejected') {
            s.actionPointsUsed = 0;
            s = startJobApplication(s, def.id).state;
          }
        }
      }
      assert(s.pendingInterview?.stage === 'contract', `Did not reach contract for ${def.id}`);
      const contractSalary = s.pendingInterview!.offeredMonthlyGross;
      const signed = signJobContract(s);
      assert(signed.ok, `Contract sign failed for ${def.id}`);
      s = signed.state;

      const slip = calcPayslip(s.monthlySalary);
      assert(listingSalary === contractSalary && contractSalary === s.monthlySalary && s.monthlySalary === slip.monthlyGross,
        `Salary mismatch for ${def.id}: listing=${listingSalary}, contract=${contractSalary}, state=${s.monthlySalary}, slip=${slip.monthlyGross}`);

      // Advance 1 year and verify Ledger gaji line === listingSalary * 12
      const next = advanceYear(s);
      const gajiLine = next.ledgerHistory[0].lines.find((l) => l.category === 'gaji');
      assert(gajiLine !== undefined, `Missing gaji ledger line for ${def.id}`);
      assert(
        gajiLine!.amount === listingSalary * 12,
        `Ledger gaji (${gajiLine!.amount}) !== listingSalary*12 (${listingSalary * 12}) for ${def.id}`
      );
      assertLedgerIntegrity(next);
      checked++;
    }
  }
  console.log(`[PASS] Test 3: Verified ${checked} career×city combinations: Lowongan === Kontrak === Slip === Ledger/12.\n`);
}

/* ---------- TEST 5: 10 Adult Years Without Care -> Sehat & Bahagia Drop Below 100 ---------- */
{
  let s = createCharacter({ seed: 'TEST-DRIFT-5', startAge: 20 });
  s.stats.sehat = 100;
  s.stats.bahagia = 100;
  s.stats.stres = 20;
  for (let y = 0; y < 10; y++) {
    s = advanceYear(s);
    // Clear events without taking stat-boosting options
    s = { ...s, pendingEvent: null, eventQueue: [] };
  }
  assert(s.stats.sehat < 90, `Expected Sehat to drop meaningfully from 100 after 10 yrs, got ${s.stats.sehat}`);
  assert(s.stats.bahagia < 90, `Expected Bahagia to drop meaningfully from 100 after 10 yrs, got ${s.stats.bahagia}`);
  console.log(`[PASS] Test 5: After 10 unmaintained adult years from 100/100 -> Sehat=${s.stats.sehat}%, Bahagia=${s.stats.bahagia}%, Stres=${s.stats.stres}%.\n`);
}

/* ---------- TEST 6: Ignore Close NPC for 5 Years -> Relation Drops & Reaction Fires ---------- */
{
  let s = createCharacter({ seed: 'TEST-NEGLECT-6', startAge: 18, familyStructure: 'lengkap' });
  const mom = s.npcs.find((n) => n.alive && n.role === 'ibu')!;
  const startRel = mom.relation;
  for (let y = 0; y < 5; y++) {
    s = advanceYear(s);
    s = { ...s, pendingEvent: null, eventQueue: [] };
  }
  const momAfter = s.npcs.find((n) => n.id === mom.id)!;
  const reactionLogged = s.logs.some((l) => l.text.includes(mom.name) && (l.tag === 'PESAN RELASI' || l.tag === 'RELASI RENGGANG'));
  assert(momAfter.relation < startRel, `Expected mom relation to drop from ${startRel}, got ${momAfter.relation}`);
  assert(momAfter.yearsIgnored >= 5, `Expected yearsIgnored >= 5, got ${momAfter.yearsIgnored}`);
  assert(momAfter.conflictFlag === true, `Expected conflictFlag=true after 5 ignored years`);
  assert(reactionLogged, `Expected proactive NPC reaction log for ${mom.name}`);
  console.log(`[PASS] Test 6: Ignored ${mom.name} 5 yrs -> relation ${startRel}% -> ${momAfter.relation}%, conflictFlag=${momAfter.conflictFlag}, reactionLogged=${reactionLogged}.\n`);
}

/* ---------- TEST 7: Same Daily Seed in Two Runs -> Identical Initial Life & First Events ---------- */
{
  const dailySeed = 'HARIAN-2026-12-11';
  let a = createCharacter({ seed: dailySeed, isDailyMode: true, startAge: 0 });
  let b = createCharacter({ seed: dailySeed, isDailyMode: true, startAge: 0 });

  assert(a.name === b.name, `Daily name mismatch: ${a.name} vs ${b.name}`);
  assert(a.gender === b.gender, `Daily gender mismatch`);
  assert(a.cityId === b.cityId, `Daily city mismatch`);
  assert(a.familyTier === b.familyTier && a.familyStructure === b.familyStructure, `Daily family mismatch`);
  assert(JSON.stringify(a.portrait) === JSON.stringify(b.portrait), `Daily portrait mismatch`);
  assert(JSON.stringify(a.stats) === JSON.stringify(b.stats), `Daily stats mismatch`);

  const eventsA: string[] = [];
  const eventsB: string[] = [];
  for (let y = 0; y < 15; y++) {
    a = advanceYear(a);
    b = advanceYear(b);
    while (a.pendingEvent) {
      eventsA.push(`${a.age}:${a.pendingEvent.id}`);
      a = resolveEventChoice(a, a.pendingEvent.choices[0]);
      if (a.activeMiniGame) a = { ...a, activeMiniGame: null };
    }
    while (b.pendingEvent) {
      eventsB.push(`${b.age}:${b.pendingEvent.id}`);
      b = resolveEventChoice(b, b.pendingEvent.choices[0]);
      if (b.activeMiniGame) b = { ...b, activeMiniGame: null };
    }
  }
  assert(eventsA.length >= 10, `Expected >=10 events in first 15 yrs, got ${eventsA.length}`);
  assert(JSON.stringify(eventsA) === JSON.stringify(eventsB), `Daily event sequence diverged!\nA=${eventsA}\nB=${eventsB}`);
  assert(a.cash === b.cash && JSON.stringify(a.stats) === JSON.stringify(b.stats), `Daily state diverged after 15 yrs`);
  console.log(`[PASS] Test 7: Daily seed "${dailySeed}" 100% deterministic (${a.name}, ${a.city}, ${eventsA.length} identical events: ${eventsA.slice(0, 6).join(', ')}...).\n`);
}

/* ---------- TEST 8: Legacy Save Migration (v5 -> v6 without reset) ---------- */
{
  const legacyV5Save = {
    name: 'Bima Legacy',
    gender: 'M' as const,
    cityId: 'bdg',
    city: 'Bandung',
    familyTier: 'warung' as const,
    generation: 2,
    birthYear: 2002,
    age: 24,
    year: 2026,
    alive: true,
    deathCause: null,
    cash: 12_500_000,
    debt: 0,
    stats: { bahagia: 75, sehat: 82, pintar: 64, karisma: 58, viral: 12, karma: 66 },
    educationStage: 'lulus' as const,
    major: null,
    degree: null,
    hasSimC: true,
    careerId: 'barista',
    careerTitle: 'Barista Kopi Kekinian',
    monthlySalary: 4_700_000,
    workYears: 3,
    hasSideHustle: false,
    prisonYearsLeft: 0,
    prisonTotalYears: 0,
    crimesCommitted: 0,
    scandalsSurvived: 0,
    peakNetWorth: 12_500_000,
    peakViral: 12,
    npcs: [
      { id: 'old_mom', name: 'Ibu Sari', role: 'ibu' as const, roleLabel: 'Mama', age: 52, relation: 84, gender: 'F' as const, alive: true, interactedThisYear: 0 },
    ],
    pets: [],
    socials: [{ id: 'toktok' as const, name: 'TokTok', active: true, followers: 1200, postsThisYear: 0, verified: false }],
    properties: [],
    vehicles: [],
    collectibles: [],
    investments: {},
    marketPrices: { bbca: 1_020_000 },
    priceHistory: { bbca: [1_000_000, 1_020_000] },
    flags: { sim_done: true },
    firedEvents: ['sd_angpao', 'sma_sim_c'],
    actionsThisYear: {},
    logs: [{ id: 'l1', age: 24, year: 2026, category: 'life' as const, tag: 'LAMA', text: 'Save lama dari versi v5.' }],
    pendingEvent: null,
    activeMiniGame: null,
    checkpoints: [],
    earnedRibbon: null,
  };

  let migrated = hydrateSavedState(legacyV5Save as unknown as Partial<CharacterState>);
  assert(migrated.name === 'Bima Legacy' && migrated.age === 24 && migrated.cash === 12_500_000, 'Legacy progress was reset!');
  assert(migrated.stats.stres >= 0 && migrated.stats.disiplin >= 0, 'Missing new stats after migration');
  assert(migrated.npcs[0].trust > 0 && migrated.npcs[0].portrait !== undefined, 'Legacy NPC not migrated cleanly');
  assert(migrated.eventHistory['sd_angpao'] !== undefined, 'Legacy firedEvents not preserved into eventHistory');

  for (let i = 0; i < 5; i++) {
    migrated = advanceYear(migrated);
    assertLedgerIntegrity(migrated);
    if (migrated.pendingEvent) {
      migrated = resolveEventChoice(migrated, migrated.pendingEvent.choices[0]);
      if (migrated.activeMiniGame) migrated = { ...migrated, activeMiniGame: null };
    }
  }
  console.log(`[PASS] Test 8: Legacy v5 save migrated cleanly (age 24 -> ${migrated.age}, cash=${migrated.cash}, 0 ledger errors).\n`);
}

console.log('=== ALL 8 ACCEPTANCE TESTS PASSED 100%! ===');
