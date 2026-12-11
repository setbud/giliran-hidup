import { CITIES, LIFESTYLE_TIERS } from './data/world';
import { rngUid } from './rng';
import { AnnualCashflowSummary, CharacterState, LedgerCategory, LedgerLine } from './types';

/**
 * P0-3 Transparent Cash Ledger Engine.
 * INVARIANT: Every single Rupiah added/removed from CharacterState.cash MUST go through applyCash().
 * For every AnnualCashflowSummary entry: openingCash + sum(lines.amount) === closingCash (exact Rp 0 delta).
 */

export function ensureCurrentYearLedger(s: CharacterState): AnnualCashflowSummary {
  if (!s.ledgerHistory) {
    s.ledgerHistory = [];
  }
  const head = s.ledgerHistory[0];
  if (!head || head.age !== s.age || head.year !== s.year) {
    const fresh: AnnualCashflowSummary = {
      age: s.age,
      year: s.year,
      openingCash: s.cash,
      closingCash: s.cash,
      netChange: 0,
      lines: [],
    };
    s.ledgerHistory = [fresh, ...s.ledgerHistory].slice(0, 120);
    return fresh;
  }
  return head;
}

export function startNewYearLedger(s: CharacterState, openingCash: number): AnnualCashflowSummary {
  const fresh: AnnualCashflowSummary = {
    age: s.age,
    year: s.year,
    openingCash: Math.round(openingCash),
    closingCash: Math.round(openingCash),
    netChange: 0,
    lines: [],
  };
  s.ledgerHistory = [fresh, ...(s.ledgerHistory ?? [])].slice(0, 120);
  return fresh;
}

export function applyCash(
  s: CharacterState,
  category: LedgerCategory,
  label: string,
  amount: number,
  detail?: string
): number {
  const rounded = Math.round(amount);
  if (rounded === 0) return 0;

  // Clone head ledger immutably if needed
  const current = ensureCurrentYearLedger(s);
  const line: LedgerLine = {
    id: rngUid(s, 'ldg'),
    category,
    label,
    amount: rounded,
    detail,
  };
  s.cash = Math.round(s.cash + rounded);
  const updatedHead: AnnualCashflowSummary = {
    ...current,
    lines: [...current.lines, line],
    closingCash: s.cash,
    netChange: s.cash - current.openingCash,
  };
  s.ledgerHistory = [updatedHead, ...s.ledgerHistory.slice(1)];
  assertLedgerIntegrity(s);
  return rounded;
}

export function assertLedgerIntegrity(s: CharacterState): void {
  const head = s.ledgerHistory?.[0];
  if (!head) return;
  const sum = head.lines.reduce((acc, l) => acc + l.amount, 0);
  const expected = head.openingCash + sum;
  if (expected !== head.closingCash || head.closingCash !== s.cash) {
    const msg = `[LEDGER ASSERT FAIL] age=${s.age} year=${s.year} opening=${head.openingCash} sum=${sum} expected=${expected} closing=${head.closingCash} cash=${s.cash}`;
    if (typeof console !== 'undefined') console.error(msg);
    throw new Error(msg);
  }
}

export interface LivingCostBreakdown {
  food: number;
  housing: number;
  family: number;
  lifestyleExtra: number;
  total: number;
  housingReason: string;
  dependentCount: number;
}

export function computeAnnualLivingBreakdown(s: CharacterState): LivingCostBreakdown {
  // Children/students < 18: 100% covered by parents/orphanage
  if (s.age < 18 || s.prisonYearsLeft > 0) {
    return { food: 0, housing: 0, family: 0, lifestyleExtra: 0, total: 0, housingReason: 'Ditanggung keluarga/panti', dependentCount: 0 };
  }

  const city = CITIES.find((c) => c.id === s.cityId) ?? CITIES[0];
  const tier = LIFESTYLE_TIERS[s.lifestyle ?? 'standar'];

  const hasLivingParent = s.npcs.some((n) => n.alive && (n.role === 'ayah' || n.role === 'ibu'));
  const ownsUnrentedHome = s.properties.some((p) => !p.rentedOut);
  const isUnemployedStudent = !s.careerId && s.educationStage === 'kuliah';
  const livingWithParentsYoung = hasLivingParent && s.age <= 22 && !s.careerId;

  const foodMult = isUnemployedStudent ? 0.55 : 1;
  const food = Math.round(tier.foodAnnual * city.costMult * foodMult);

  let housing = Math.round(tier.housingAnnual * city.costMult);
  let housingReason = `Sewa tempat tinggal (${city.name})`;
  if (ownsUnrentedHome) {
    housing = 0;
    housingReason = 'Tinggal di properti sendiri';
  } else if (livingWithParentsYoung) {
    housing = 0;
    housingReason = 'Masih ikut rumah orang tua';
  } else if (isUnemployedStudent) {
    housing = Math.round(housing * 0.5);
    housingReason = `Kos mahasiswa (${city.name})`;
  }

  const hasSpouse = s.npcs.some((n) => n.alive && n.role === 'pasangan');
  const youngKids = s.npcs.filter((n) => n.alive && n.role === 'anak' && n.age < 18).length;
  const dependentCount = (hasSpouse ? 1 : 0) + youngKids;
  const family =
    Math.round(((hasSpouse ? 6_000_000 : 0) + youngKids * 9_000_000) * city.costMult);

  const lifestyleExtra = isUnemployedStudent
    ? Math.round(tier.extraAnnual * 0.35 * city.costMult)
    : Math.round(tier.extraAnnual * city.costMult);

  return {
    food,
    housing,
    family,
    lifestyleExtra,
    total: food + housing + family + lifestyleExtra,
    housingReason,
    dependentCount,
  };
}
