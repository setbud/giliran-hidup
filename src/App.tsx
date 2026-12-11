import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  FileSpreadsheet,
  Flame,
  HeartPulse,
  Lock,
  Menu,
  Plus,
  Smile,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CharacterCreator } from './components/CharacterCreator';
import { EventModal } from './components/EventModal';
import { GameIcon } from './components/GameIcons';
import { MiniGameModal, MiniGameOutcome } from './components/MiniGameModal';
import { DeathModal, InterviewModal, LedgerModal, MenuModal, TrialModal } from './components/Overlays';
import { PerakitPortrait } from './components/PerakitPortrait';
import { ActivitiesTab, AssetsTab, CareerTab, RelationsTab } from './components/Tabs';
import { playSfx } from './engine/audio';
import { INVESTMENTS, formatRp } from './engine/data/world';
import { hydrateSavedState } from './engine/migration';
import { getDailySeedKey } from './engine/rng';
import {
  ActivityId,
  NpcActionId,
  adoptPet,
  advanceYear,
  applyMiniGameOutcome,
  borrowPinjol,
  buyProperty,
  buyVehicle,
  calculateNetWorth,
  cancelJobInterview,
  computeLifeScorecard,
  continueAsHeir,
  contributePensionFund,
  createCharacter,
  emigrateTo,
  enrollCollege,
  interactNpc,
  performActivity,
  playWithPet,
  remainingActionPoints,
  renovateProperty,
  repayDebt,
  resignCareer,
  resolveEventChoice,
  restoreCheckpoint,
  retireCareer,
  sellCollectible,
  sellProperty,
  setLifestyle,
  signJobContract,
  socialAction,
  startJobApplication,
  submitJobInterview,
  tradeInvestment,
} from './engine/simulation';
import { CharacterState, EventChoice, LogEntry, MetaProgress } from './engine/types';

type TabId = 'timeline' | 'career' | 'assets' | 'relations' | 'activities';

const STORAGE_STATE = 'giliran_hidup_state_v5';
const STORAGE_META = 'giliran_hidup_meta_v2';

function loadSavedState(): CharacterState | null {
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CharacterState>;
      if (parsed && parsed.name && parsed.stats) {
        return hydrateSavedState(parsed);
      }
    }
  } catch {
    // ignore corrupted save
  }
  return null;
}

function loadMeta(): MetaProgress {
  try {
    const raw = localStorage.getItem(STORAGE_META);
    if (raw) return JSON.parse(raw) as MetaProgress;
  } catch {
    // ignore
  }
  return { collectedRibbons: [], livesPlayed: 0, bestNetWorth: 0, soundEnabled: true, dailyRuns: {} };
}

function barColorFor(val: number): string {
  if (val >= 60) return '#16A34A';
  if (val >= 30) return '#EAB308';
  return '#DC2626';
}

function renderBitlifeText(text: string): React.ReactNode {
  const regex = /([+-]?Rp\s?[\d.,]+(?:\s?(?:rb|jt|M|T|ribu|juta|miliar))?|[+-]\d+(?:,\d+)?%)/gi;
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^\+Rp|^\+\d+%/.test(part)) {
      return (
        <span key={idx} className="log-num gain tabular">
          {part}
        </span>
      );
    }
    if (/^-Rp|^-\d+%/.test(part)) {
      return (
        <span key={idx} className="log-num loss tabular">
          {part}
        </span>
      );
    }
    if (/^Rp\s/i.test(part)) {
      return (
        <span key={idx} className="log-num neutral tabular">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function App() {
  const [state, setState] = useState<CharacterState | null>(loadSavedState);
  const [creatingChar, setCreatingChar] = useState<boolean>(() => loadSavedState() === null);
  const [meta, setMeta] = useState<MetaProgress>(loadMeta);
  const [tab, setTab] = useState<TabId>('timeline');
  const [eventOpen, setEventOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statDeltas, setStatDeltas] = useState<
    Partial<Record<'bahagia' | 'sehat' | 'pintar' | 'karisma', number>>
  >({});
  const prevStatsRef = useRef(state?.stats ?? null);
  const toastTimerRef = useRef<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_META, JSON.stringify(meta));
    } catch {
      // ignore
    }
  }, [meta]);

  useEffect(() => {
    if (!state) return;
    const prev = prevStatsRef.current;
    if (!prev) {
      prevStatsRef.current = state.stats;
      return;
    }
    const diff: Partial<Record<'bahagia' | 'sehat' | 'pintar' | 'karisma', number>> = {};
    (['bahagia', 'sehat', 'pintar', 'karisma'] as const).forEach((k) => {
      const d = state.stats[k] - prev[k];
      if (d !== 0) diff[k] = d;
    });
    prevStatsRef.current = state.stats;
    if (Object.keys(diff).length > 0) {
      setStatDeltas(diff);
      const t = window.setTimeout(() => setStatDeltas({}), 1500);
      return () => window.clearTimeout(t);
    }
  }, [state]);

  useEffect(() => {
    if (state && !state.alive && state.earnedRibbon) {
      const rid = state.earnedRibbon.id;
      const nw = calculateNetWorth(state);
      const score = computeLifeScorecard(state);
      setMeta((m) => {
        const nextDaily = { ...(m.dailyRuns ?? {}) };
        if (state.isDailyMode) {
          const prevRec = nextDaily[state.seed];
          if (!prevRec || score.total > prevRec.totalScore) {
            nextDaily[state.seed] = {
              dateKey: state.seed,
              name: state.name,
              age: state.age,
              netWorth: nw,
              totalScore: score.total,
              ribbonTitle: state.earnedRibbon?.title ?? 'Warga +62',
            };
          }
        }
        return {
          ...m,
          bestNetWorth: Math.max(m.bestNetWorth, nw),
          collectedRibbons: m.collectedRibbons.includes(rid) ? m.collectedRibbons : [...m.collectedRibbons, rid],
          dailyRuns: nextDaily,
        };
      });
    }
  }, [state]);

  const groupedLogs = useMemo(() => {
    if (!state) return [];
    const groups: Array<{ age: number; year: number; items: LogEntry[] }> = [];
    for (const entry of state.logs) {
      const last = groups[groups.length - 1];
      if (last && last.age === entry.age && last.year === entry.year) {
        last.items.push(entry);
      } else {
        groups.push({ age: entry.age, year: entry.year, items: [entry] });
      }
    }
    return groups;
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  if (creatingChar || !state) {
    return (
      <div className="app-stage">
        <div className="phone-shell">
          <CharacterCreator
            canCancel={state !== null && state.alive}
            onCancel={() => setCreatingChar(false)}
            onStart={(opts) => {
              playSfx('win', meta.soundEnabled);
              const fresh = createCharacter({
                name: opts.name,
                gender: opts.gender,
                portrait: opts.portrait,
                cityId: opts.cityId,
                startAge: opts.startAge,
              });
              prevStatsRef.current = fresh.stats;
              setState(fresh);
              setCreatingChar(false);
              setTab('timeline');
              setMeta((m) => ({ ...m, livesPlayed: m.livesPlayed + 1 }));
              showToast(`Selamat datang ke dunia, ${fresh.name}!`);
            }}
            onStartDaily={() => {
              playSfx('win', meta.soundEnabled);
              const dailySeed = getDailySeedKey();
              const fresh = createCharacter({
                seed: dailySeed,
                isDailyMode: true,
                startAge: 0,
              });
              prevStatsRef.current = fresh.stats;
              setState(fresh);
              setCreatingChar(false);
              setTab('timeline');
              setMeta((m) => ({ ...m, livesPlayed: m.livesPlayed + 1 }));
              showToast(`Mode Harian dimulai! Seed: ${dailySeed}`);
            }}
          />
        </div>
      </div>
    );
  }

  const handleAgeUp = () => {
    if (!state.alive || state.pendingTrial || state.pendingInterview) return;
    if (state.pendingEvent) {
      playSfx('drama', meta.soundEnabled);
      setEventOpen(true);
      return;
    }
    playSfx('age', meta.soundEnabled);
    const next = advanceYear(state);
    setState(next);
    setTab('timeline');
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (next.pendingEvent) {
      window.setTimeout(() => {
        playSfx('drama', meta.soundEnabled);
        setEventOpen(true);
      }, 200);
    }
  };

  const handleChooseEvent = (choice: EventChoice) => {
    setEventOpen(false);
    const next = resolveEventChoice(state, choice);
    const res = next.lastChoiceResult;
    playSfx(
      res?.deltas.some((d) => d.startsWith('+Rp')) ? 'coin' : choice.tone === 'danger' ? 'drama' : 'tap',
      meta.soundEnabled
    );
    setState(next);
    setTab('timeline');
    if (res && res.deltas.length > 0) {
      showToast(`${res.succeeded === false ? 'Gagal · ' : ''}${res.deltas.join(' · ')}`);
    }
    // If another event is queued for this year (adult multi-event), prompt gently after short pause
    if (next.pendingEvent && !next.activeMiniGame && !next.pendingTrial) {
      window.setTimeout(() => setEventOpen(true), 420);
    }
  };

  const handleActivity = (id: ActivityId) => {
    const res = performActivity(state, id);
    playSfx(res.sfx, meta.soundEnabled);
    setState(res.state);
    showToast(res.toast);
  };

  const handleNpcAction = (npcId: string, act: NpcActionId) => {
    const res = interactNpc(state, npcId, act);
    playSfx(res.sfx, meta.soundEnabled);
    setState(res.state);
    showToast(res.toast);
  };

  const handleLaunchLiveTrade = (invId: string, mode: 'spot' | 'futures' = 'futures') => {
    if (state.cash < 1_000_000) {
      playSfx('fail', meta.soundEnabled);
      showToast('Butuh saldo minimal Rp 1,0 jt untuk margin Trading Futures!');
      return;
    }
    if (remainingActionPoints(state) <= 0) {
      playSfx('fail', meta.soundEnabled);
      showToast(`Energi aksi tahun ini habis (${state.actionPointsUsed}/${state.actionPointsMax})!`);
      return;
    }
    const inv = INVESTMENTS.find((i) => i.id === invId) ?? INVESTMENTS[8];
    const startPrice = state.marketPrices[inv.id] ?? inv.basePrice;
    const capital = Math.max(1_000_000, Math.min(20_000_000, Math.round(state.cash * 0.25)));
    playSfx('tap', meta.soundEnabled);
    setState((s) =>
      s
        ? {
            ...s,
            actionPointsUsed: s.actionPointsUsed + 1,
            activeMiniGame: {
              type: 'trading',
              ticker: inv.ticker,
              name: inv.name,
              startPrice,
              capital,
              mode,
            },
          }
        : s
    );
  };

  const handleMiniGameFinish = (o: MiniGameOutcome) => {
    playSfx(o.won ? 'win' : 'fail', meta.soundEnabled);
    setState((prev) => (prev ? applyMiniGameOutcome(prev, o) : prev));
    showToast(o.summary);
    setTab('timeline');
  };

  const bitlifeStats: Array<{
    key: 'bahagia' | 'sehat' | 'pintar' | 'karisma';
    label: string;
    value: number;
    icon: React.ReactNode;
  }> = [
    { key: 'bahagia', label: 'Bahagia', value: state.stats.bahagia, icon: <Smile size={14} color="#15803D" /> },
    { key: 'sehat', label: 'Sehat', value: state.stats.sehat, icon: <HeartPulse size={14} color="#C62828" /> },
    { key: 'pintar', label: 'Pintar', value: state.stats.pintar, icon: <BookOpen size={14} color="#1D4ED8" /> },
    { key: 'karisma', label: 'Karisma', value: state.stats.karisma, icon: <Sparkles size={14} color="#B45309" /> },
  ];

  const headerMood: 'happy' | 'neutral' | 'stressed' =
    state.stats.stres >= 70 || state.stats.bahagia < 35
      ? 'stressed'
      : state.stats.bahagia >= 65
      ? 'happy'
      : 'neutral';

  const apLeft = remainingActionPoints(state);
  const apMax = state.actionPointsMax ?? 4;
  const currentLedger = state.ledgerHistory?.[0];

  return (
    <div className="app-stage">
      <div className="phone-shell">
        {/* Authentic Solid BitLife Top Chrome with Perakit Tokoh Portrait */}
        <header className="bitlife-header">
          <div className="header-left-group">
            <button
              type="button"
              className="icon-btn-header"
              onClick={() => {
                playSfx('tap', meta.soundEnabled);
                setMenuOpen(true);
              }}
              aria-label="Buka menu profil, checkpoint, dan gelar"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              className="canopy-identity"
              onClick={() => {
                playSfx('tap', meta.soundEnabled);
                setTab('timeline');
              }}
              style={{ background: 'transparent', border: 'none', padding: 0, textAlign: 'left' }}
              aria-label="Kembali ke Jurnal Hidup"
            >
              <div className="avatar-ring">
                <PerakitPortrait
                  config={state.portrait}
                  age={state.age}
                  inPrison={state.prisonYearsLeft > 0}
                  mood={headerMood}
                  size={44}
                  bg="#FAF3E3"
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <h1 className="canopy-name">{state.name}</h1>
                <p className="canopy-meta">
                  {state.careerTitle} · {state.city}
                </p>
              </div>
            </button>
          </div>

          <div className="header-right-stack">
            <button
              type="button"
              className={`cash-pill tabular ${state.cash < 0 ? 'negative' : ''}`}
              onClick={() => {
                playSfx('tap', meta.soundEnabled);
                setLedgerOpen(true);
              }}
              aria-label="Buka laporan arus kas tahunan"
              title="Ketuk untuk buka laporan arus kas"
            >
              {formatRp(state.cash)}
            </button>
            <div className="header-sub-pills">
              <span className="tabular header-age-chip">Umur {state.age}</span>
              {state.stats.viral > 0 && (
                <button
                  type="button"
                  className="header-viral-chip tabular"
                  onClick={() => {
                    playSfx('tap', meta.soundEnabled);
                    setTab('activities');
                  }}
                >
                  <Flame size={10} /> {state.stats.viral}%
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Compact P0-2 Action Budget + P1-1 Stress + P0-3 Cash Ledger Strip */}
        <div className="ap-status-bar">
          <div className="ap-pips-group" title="Sisa aksi bermakna tahun ini">
            <Zap size={13} color="#B45309" />
            <span className="ap-lbl">Aksi</span>
            <div className="ap-pips" aria-label={`Sisa ${apLeft} dari ${apMax} aksi tahun ini`}>
              {Array.from({ length: apMax }).map((_, i) => (
                <span key={i} className={`ap-pip ${i < apLeft ? 'filled' : 'used'}`} />
              ))}
            </div>
            <strong className="tabular" style={{ fontSize: 11, color: apLeft === 0 ? '#C62828' : '#1E293B' }}>
              {apLeft}/{apMax}
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              className="tabular"
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: state.stats.stres >= 70 ? '#C62828' : state.stats.stres >= 45 ? '#B45309' : '#475569',
              }}
            >
              Stres {state.stats.stres}%
            </span>
            <button
              type="button"
              className="ap-ledger-btn tabular"
              onClick={() => {
                playSfx('tap', meta.soundEnabled);
                setLedgerOpen(true);
              }}
            >
              <FileSpreadsheet size={12} />
              <span>
                {currentLedger && currentLedger.netChange !== 0
                  ? `${currentLedger.netChange > 0 ? '+' : ''}${formatRp(currentLedger.netChange)}`
                  : 'Arus Kas'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Toast */}
        {toast && (
          <div className="toast-pill" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        {/* Main Viewport */}
        <main className={`main-scroller ${tab === 'timeline' ? 'journal-paper' : ''}`} ref={scrollerRef}>
          {tab === 'timeline' && (
            <>
              {state.prisonYearsLeft > 0 && (
                <div className="prison-strip">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <Lock size={17} color="#FDBA74" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800 }}>DALAM TAHANAN LAPAS</div>
                      <div style={{ fontSize: 11.5, color: '#CBD5E1' }}>Sisa {state.prisonYearsLeft} tahun lagi</div>
                    </div>
                  </div>
                  <button type="button" className="strip-action-btn" onClick={() => setTab('activities')}>
                    Aksi Sel
                  </button>
                </div>
              )}

              {state.pendingEvent && (
                <button
                  type="button"
                  className="event-alert-strip"
                  onClick={() => {
                    playSfx('drama', meta.soundEnabled);
                    setEventOpen(true);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0, textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {state.pendingEvent.title}
                      </div>
                      <div style={{ fontSize: 11, opacity: 0.92 }}>Ketuk untuk ambil keputusan</div>
                    </div>
                  </div>
                  <span className="event-alert-go">
                    Jawab <ChevronRight size={14} />
                  </span>
                </button>
              )}

              <div className="bitlife-journal">
                {groupedLogs.map((group) => (
                  <section key={`${group.age}_${group.year}`} className="bl-year-block">
                    <div className="bl-year-bar">
                      <span className="bl-year-age">Umur {group.age} Tahun</span>
                      <span className="tabular bl-year-num">{group.year}</span>
                    </div>
                    <ul className="bl-log-list">
                      {group.items.map((entry) => (
                        <li key={entry.id} className={`bl-log-row cat-${entry.category}`}>
                          <span className={`bl-dot cat-${entry.category}`} aria-hidden="true" />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p className="bl-log-copy">
                              <strong className={`bl-prefix cat-${entry.category}`}>{entry.tag}:</strong>{' '}
                              {renderBitlifeText(entry.text)}
                            </p>
                            {entry.deltas && entry.deltas.length > 0 && (
                              <div className="bl-delta-row tabular">
                                {entry.deltas.map((d, di) => {
                                  const isNeg = d.includes('-') && !d.startsWith('Stres -');
                                  const isBadStress = d.startsWith('Stres +');
                                  return (
                                    <span key={di} className={`bl-delta-chip ${isNeg || isBadStress ? 'neg' : 'pos'}`}>
                                      {d}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          )}

          {tab === 'career' && (
            <CareerTab
              state={state}
              onApplyCareer={(id) => {
                const res = startJobApplication(state, id);
                playSfx(res.ok ? 'tap' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onEnrollCollege={(id) => {
                const res = enrollCollege(state, id);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onAskRaise={() => {
                if (remainingActionPoints(state) <= 0) {
                  playSfx('fail', meta.soundEnabled);
                  showToast(`Energi aksi tahun ini habis (${state.actionPointsUsed}/${state.actionPointsMax})!`);
                  return;
                }
                playSfx('tap', meta.soundEnabled);
                setState((s) =>
                  s
                    ? {
                        ...s,
                        actionPointsUsed: s.actionPointsUsed + 1,
                        activeMiniGame: {
                          type: 'negotiate',
                          mode: 'raise',
                          stake: 20,
                          title: 'Minta Naik Gaji',
                          subtitle: 'Jaga kotak hijau memeluk Target ACC sampai 100%!',
                        },
                      }
                    : s
                );
              }}
              onResign={() => {
                playSfx('tap', meta.soundEnabled);
                const res = resignCareer(state);
                setState(res.state);
                showToast(res.toast);
              }}
              onRetire={() => {
                const res = retireCareer(state);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onContributePension={(amount) => {
                const res = contributePensionFund(state, amount);
                playSfx(res.ok ? 'coin' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onTriggerExam={(examId) => {
                playSfx('tap', meta.soundEnabled);
                setState((s) => (s ? { ...s, activeMiniGame: { type: 'exam', examId } } : s));
              }}
              onAction={handleActivity}
            />
          )}

          {tab === 'assets' && (
            <AssetsTab
              state={state}
              onBuyProperty={(defId, useKpr) => {
                const res = buyProperty(state, defId, useKpr);
                playSfx(res.ok ? 'coin' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onRenovateProperty={(propId) => {
                const res = renovateProperty(state, propId);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onSellProperty={(propId) => {
                const res = sellProperty(state, propId);
                playSfx('coin', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onSellCollectible={(colId) => {
                const res = sellCollectible(state, colId);
                playSfx('coin', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onBuyVehicle={(vehId) => {
                const res = buyVehicle(state, vehId);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onTradeInv={(invId, act, units) => {
                const res = tradeInvestment(state, invId, act, units);
                playSfx(res.ok ? 'coin' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onLaunchLiveTrade={handleLaunchLiveTrade}
              onMarketIntel={(act) => handleActivity(act)}
              onBorrowPinjol={(amt) => {
                const res = borrowPinjol(state, amt);
                playSfx('drama', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onRepayDebt={() => {
                const res = repayDebt(state);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onOpenLedger={() => {
                playSfx('tap', meta.soundEnabled);
                setLedgerOpen(true);
              }}
              onSetLifestyle={(tier) => {
                const res = setLifestyle(state, tier);
                playSfx('tap', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onContributePension={(amount) => {
                const res = contributePensionFund(state, amount);
                playSfx(res.ok ? 'coin' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
            />
          )}

          {tab === 'relations' && (
            <RelationsTab
              state={state}
              onInteract={handleNpcAction}
              onFindPartner={() => handleActivity('temusapa')}
            />
          )}

          {tab === 'activities' && (
            <ActivitiesTab
              state={state}
              onAction={handleActivity}
              onSocialAction={(channelId, act) => {
                const res = socialAction(state, channelId, act);
                playSfx(res.sfx, meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onAdoptPet={(idx) => {
                const res = adoptPet(state, idx);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onPlayPet={(petId) => {
                const res = playWithPet(state, petId);
                playSfx('win', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
              onEmigrate={(cityId) => {
                const res = emigrateTo(state, cityId);
                playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
                setState(res.state);
                showToast(res.toast);
              }}
            />
          )}
        </main>

        {/* TACTILE BITLIFE BOTTOM DOCK WITH CUSTOM ILLUSTRATED ICONS */}
        <nav className="bitlife-dock" aria-label="Navigasi Utama">
          <button
            type="button"
            className={`nav-btn ${tab === 'career' ? 'active' : ''}`}
            onClick={() => {
              playSfx('tap', meta.soundEnabled);
              setTab(tab === 'career' ? 'timeline' : 'career');
            }}
          >
            <GameIcon name="career" size={26} />
            <span>Karier</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${tab === 'assets' ? 'active' : ''}`}
            onClick={() => {
              playSfx('tap', meta.soundEnabled);
              setTab(tab === 'assets' ? 'timeline' : 'assets');
            }}
          >
            <GameIcon name="assets" size={26} />
            <span>Aset</span>
          </button>

          <div className="age-slot">
            <button
              type="button"
              className="age-btn"
              onClick={handleAgeUp}
              aria-label={state.pendingEvent ? 'Buka kejadian menunggu' : 'Lanjut 1 tahun'}
            >
              {state.pendingEvent && <span className="age-drama-dot" aria-hidden="true" />}
              <Plus size={24} strokeWidth={3.4} />
              <span className="age-btn-lbl">UMUR</span>
            </button>
          </div>

          <button
            type="button"
            className={`nav-btn ${tab === 'relations' ? 'active' : ''}`}
            onClick={() => {
              playSfx('tap', meta.soundEnabled);
              setTab(tab === 'relations' ? 'timeline' : 'relations');
            }}
          >
            <GameIcon name="relations" size={26} />
            <span>Relasi</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${tab === 'activities' ? 'active' : ''}`}
            onClick={() => {
              playSfx('tap', meta.soundEnabled);
              setTab(tab === 'activities' ? 'timeline' : 'activities');
            }}
          >
            <GameIcon name="activities" size={26} />
            <span>Aktivitas</span>
          </button>
        </nav>

        {/* CHUNKY BITLIFE 4 HORIZONTAL STAT BARS */}
        <section className="bitlife-stats" aria-label="Statistik Karakter">
          {bitlifeStats.map((st) => {
            const delta = statDeltas[st.key];
            const fill = barColorFor(st.value);
            return (
              <div key={st.key} className="bitlife-stat-row">
                <div className="bitlife-stat-label">
                  {st.icon}
                  <span>{st.label}</span>
                </div>
                <div className="chunky-bar-track">
                  <div className="chunky-bar-fill" style={{ width: `${st.value}%`, background: fill }} />
                </div>
                <div className="bitlife-stat-val tabular">
                  {st.value}%
                  {delta !== undefined && (
                    <span className={`stat-delta ${delta > 0 ? 'up' : 'down'}`}>
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Native Game Dialog Modals */}
        <EventModal
          event={eventOpen ? state.pendingEvent : null}
          queueRemaining={state.eventQueue?.length ?? 0}
          onChoose={handleChooseEvent}
        />
        <InterviewModal
          state={state}
          onSubmitTactic={(tactic) => {
            const res = submitJobInterview(state, tactic);
            playSfx(res.passed ? 'win' : 'fail', meta.soundEnabled);
            setState(res.state);
          }}
          onSignContract={() => {
            const res = signJobContract(state);
            playSfx(res.ok ? 'win' : 'fail', meta.soundEnabled);
            setState(res.state);
            showToast(res.toast);
          }}
          onCancel={() => {
            playSfx('tap', meta.soundEnabled);
            setState((s) => (s ? cancelJobInterview(s) : s));
          }}
        />
        <LedgerModal open={ledgerOpen} state={state} onClose={() => setLedgerOpen(false)} />
        <TrialModal
          state={state}
          onComplete={(nextState, acquitted, verdictTitle) => {
            playSfx(acquitted ? 'win' : 'drama', meta.soundEnabled);
            setState(nextState);
            setTab('timeline');
            showToast(verdictTitle);
          }}
        />
        <MiniGameModal miniGame={state.activeMiniGame} character={state} onFinish={handleMiniGameFinish} />
        <MenuModal
          open={menuOpen}
          state={state}
          meta={meta}
          onClose={() => setMenuOpen(false)}
          onToggleSound={() => setMeta((m) => ({ ...m, soundEnabled: !m.soundEnabled }))}
          onRestore={(cpId) => {
            playSfx('age', meta.soundEnabled);
            setState((s) => (s ? restoreCheckpoint(s, cpId) : s));
            setTab('timeline');
            showToast('Berhasil putar balik waktu!');
          }}
          onOpenNewLife={() => setCreatingChar(true)}
        />
        <DeathModal
          state={state}
          onContinueHeir={() => {
            playSfx('win', meta.soundEnabled);
            setState((s) => (s ? continueAsHeir(s) : s));
            setMeta((m) => ({ ...m, livesPlayed: m.livesPlayed + 1 }));
            setTab('timeline');
            showToast('Generasi baru dimulai!');
          }}
          onNewLife={() => setCreatingChar(true)}
        />
      </div>
    </div>
  );
}
