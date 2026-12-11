import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Gavel,
  History,
  RotateCcw,
  Scale,
  UserPlus,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { FAMILY_STRUCTURES, FAMILY_TIERS, RIBBONS, formatRp } from '../engine/data/world';
import {
  InterviewTactic,
  TrialPlea,
  calculateNetWorth,
  computeLifeScorecard,
  resolveTrial,
} from '../engine/simulation';
import { CharacterState, MetaProgress } from '../engine/types';
import { PerakitPortrait } from './PerakitPortrait';

/* ================= COURTROOM TRIAL MODAL (BEFORE PRISON!) ================= */
export const TrialModal: React.FC<{
  state: CharacterState;
  onComplete: (nextState: CharacterState, acquitted: boolean, summary: string) => void;
}> = ({ state, onComplete }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [verdict, setVerdict] = useState<{
    nextState: CharacterState;
    acquitted: boolean;
    title: string;
    detail: string;
  } | null>(null);

  const trial = state.pendingTrial;

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (trial && !dlg.open) {
      setVerdict(null);
      dlg.showModal();
    } else if (!trial && dlg.open) {
      dlg.close();
    }
  }, [trial]);

  if (!trial) return null;

  const choosePlea = (plea: TrialPlea) => {
    const res = resolveTrial(state, plea);
    setVerdict({
      nextState: res.state,
      acquitted: res.acquitted,
      title: res.verdictTitle,
      detail: res.verdictDetail,
    });
  };

  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => e.preventDefault()}>
      <div className="game-dialog-card">
        <div className="game-dialog-bar crimson">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Scale size={16} />
            <span>PENGADILAN NEGERI · SIDANG PIDANA</span>
          </span>
        </div>

        <div className="game-dialog-body">
          <div className="trial-defendant-row">
            <div className="trial-portrait-frame">
              <PerakitPortrait
                config={state.portrait}
                age={state.age}
                mood={verdict ? (verdict.acquitted ? 'hype' : 'stressed') : 'stressed'}
                size={68}
                bg="#FAF3E3"
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#991B1B', textTransform: 'uppercase' }}>
                Terdakwa · {state.name}
              </div>
              <h1 id={titleId} className="modal-heading" style={{ fontSize: 17, margin: '2px 0' }}>
                {trial.charge}
              </h1>
              <div className="tabular" style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                Tuntutan Jaksa: {trial.proposedYears} Tahun Penjara
              </div>
            </div>
          </div>

          {!verdict ? (
            <>
              <p className="modal-body" style={{ margin: '10px 0 12px' }}>
                {trial.detail} Pilih strategi pembelaanmu sebelum Hakim mengetuk palu!
              </p>
              <div className="choice-stack">
                <button type="button" className="choice-btn" onClick={() => choosePlea('lbh')}>
                  <span className="choice-label">Pengacara Bantuan Hukum / LBH (Gratis)</span>
                  <span className="choice-hint">Peluang bebas tipis · risiko vonis penuh</span>
                </button>
                <button
                  type="button"
                  className="choice-btn"
                  disabled={state.cash < 15_000_000}
                  onClick={() => choosePlea('swasta')}
                >
                  <span className="choice-label">Sewa Pengacara Swasta (Rp 15 jt)</span>
                  <span className="choice-hint">
                    {state.cash < 15_000_000 ? 'Saldo tidak cukup' : 'Peluang bebas menengah · keringanan jika kalah'}
                  </span>
                </button>
                <button
                  type="button"
                  className="choice-btn primary"
                  disabled={state.cash < 75_000_000}
                  onClick={() => choosePlea('top')}
                >
                  <span className="choice-label">Pengacara Top Ibu Kota (Rp 75 jt)</span>
                  <span className="choice-hint">
                    {state.cash < 75_000_000 ? 'Saldo tidak cukup' : 'Peluang bebas sangat tinggi · ahli patahkan dakwaan'}
                  </span>
                </button>
                <button type="button" className="choice-btn danger" onClick={() => choosePlea('ngaku')}>
                  <span className="choice-label">Mengaku Bersalah &amp; Minta Keringanan (Gratis)</span>
                  <span className="choice-hint">Masuk sel, tapi masa hukuman dipotong separuh</span>
                </button>
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', paddingTop: 6 }}>
              <div className={`verdict-stamp ${verdict.acquitted ? 'free' : 'guilty'}`}>
                <Gavel size={19} />
                <span>{verdict.title}</span>
              </div>
              <p className="modal-body" style={{ margin: '10px 0 14px', textAlign: 'left' }}>
                {verdict.detail}
              </p>
              <button
                type="button"
                className={verdict.acquitted ? 'btn-primary' : 'btn-danger'}
                onClick={() => onComplete(verdict.nextState, verdict.acquitted, verdict.title)}
              >
                {verdict.acquitted ? 'Keluar Ruang Sidang (Bebas!)' : 'Masuk Lembaga Pemasyarakatan'}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};

/* ================= P1-3 JOB INTERVIEW & CONTRACT MODAL ================= */
export const InterviewModal: React.FC<{
  state: CharacterState;
  onSubmitTactic: (tactic: InterviewTactic) => void;
  onSignContract: () => void;
  onCancel: () => void;
}> = ({ state, onSubmitTactic, onSignContract, onCancel }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const iv = state.pendingInterview;

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (iv && !dlg.open) dlg.showModal();
    else if (!iv && dlg.open) dlg.close();
  }, [iv]);

  if (!iv) return null;

  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="game-dialog-card">
        <div className={`game-dialog-bar ${iv.stage === 'rejected' ? 'crimson' : iv.stage === 'contract' ? 'emerald' : 'navy'}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Briefcase size={15} />
            <span>
              {iv.stage === 'interview'
                ? 'INTERVIEW & PSIKOTES'
                : iv.stage === 'contract'
                ? 'SURAT KONTRAK KERJA'
                : 'HASIL LAMARAN'}
            </span>
          </span>
          <button type="button" className="dialog-close-x" onClick={onCancel} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <div className="game-dialog-body">
          <h1 id={titleId} className="modal-heading" style={{ fontSize: 17 }}>
            {iv.title} · {iv.cityName}
          </h1>

          {iv.stage === 'interview' && (
            <>
              <p className="modal-body" style={{ marginBottom: 10 }}>
                Gaji pokok ditawarkan: <strong className="tabular">{formatRp(iv.offeredMonthlyGross)}/bln</strong>. Pilih pendekatan terbaikmu menghadapi panel pewawancara:
              </p>
              <div className="choice-stack">
                <button type="button" className="choice-btn primary" onClick={() => onSubmitTactic('data')}>
                  <span className="choice-label">Tunjukkan Analisis Data &amp; Studi Kasus</span>
                  <span className="choice-hint">Mengandalkan kecerdasan (Pintar {state.stats.pintar}%)</span>
                </button>
                <button type="button" className="choice-btn" onClick={() => onSubmitTactic('chemistry')}>
                  <span className="choice-label">Bangun Chemistry &amp; Komunikasi Meyakinkan</span>
                  <span className="choice-hint">Mengandalkan daya tarik sosial (Karisma {state.stats.karisma}%)</span>
                </button>
                <button type="button" className="choice-btn" onClick={() => onSubmitTactic('disiplin')}>
                  <span className="choice-label">Tekankan Disiplin, Etos Kerja &amp; Komitmen</span>
                  <span className="choice-hint">Mengandalkan ketekunan (Disiplin {state.stats.disiplin}%)</span>
                </button>
              </div>
            </>
          )}

          {iv.stage === 'contract' && (
            <>
              {iv.feedback && (
                <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', padding: '8px 10px', borderRadius: 8, background: '#DCFCE7', color: '#14532D', fontSize: 12, fontWeight: 700, marginBottom: 10 }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{iv.feedback}</span>
                </div>
              )}
              <div className="ledger-table">
                <div className="ledger-row">
                  <span>Gaji Pokok Kontrak / bln</span>
                  <strong className="tabular">{formatRp(iv.offeredMonthlyGross)}</strong>
                </div>
                <div className="ledger-row">
                  <span>Potongan BPJS (4%)</span>
                  <span className="tabular loss">-{formatRp(iv.bpjs)}</span>
                </div>
                <div className="ledger-row">
                  <span>Estimasi PPh 21 / bln</span>
                  <span className="tabular loss">-{formatRp(iv.pph21)}</span>
                </div>
                <div className="ledger-row total">
                  <span>Gaji Bersih Diterima / bln</span>
                  <strong className="tabular gain">{formatRp(iv.netMonthly)}</strong>
                </div>
                <div className="ledger-row">
                  <span>THR Tahunan</span>
                  <span style={{ fontWeight: 700 }}>{iv.hasThr ? 'Ya (1× Gaji Pokok)' : 'Tidak (Usaha/Jalanan)'}</span>
                </div>
                <div className="ledger-row">
                  <span>Dana Pensiun Negara</span>
                  <span style={{ fontWeight: 700, color: iv.hasStatePension ? '#15803D' : '#B45309' }}>
                    {iv.hasStatePension ? 'Termasuk (ASN / Pejabat)' : 'Tidak — Siapkan DPLK/Aset'}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={onSignContract}>
                  Tandatangani Kontrak
                </button>
                <button type="button" className="btn-secondary" style={{ width: 'auto', paddingInline: 14 }} onClick={onCancel}>
                  Batal
                </button>
              </div>
            </>
          )}

          {iv.stage === 'rejected' && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 8, background: '#FEE2E2', color: '#991B1B', fontSize: 12.5, fontWeight: 700, marginBottom: 12 }}>
                <XCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{iv.feedback}</span>
              </div>
              <button type="button" className="btn-secondary" onClick={onCancel}>
                Tutup &amp; Coba Lagi Nanti
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
};

/* ================= P0-3 TRANSPARENT CASH LEDGER MODAL ================= */
export const LedgerModal: React.FC<{
  open: boolean;
  state: CharacterState;
  onClose: () => void;
}> = ({ open, state, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open) {
      setSelectedIdx(0);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  if (!open) return null;

  const history = state.ledgerHistory ?? [];
  const summary = history[Math.min(selectedIdx, Math.max(0, history.length - 1))];
  const sumLines = summary ? summary.lines.reduce((acc, l) => acc + l.amount, 0) : 0;
  const diff = summary ? summary.openingCash + sumLines - summary.closingCash : 0;

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <div className="game-dialog-card">
        <div className="game-dialog-bar emerald">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FileSpreadsheet size={15} />
            <span>LAPORAN ARUS KAS TRANSPARAN</span>
          </span>
          <button type="button" className="dialog-close-x" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <div className="game-dialog-body">
          <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 8, marginBottom: 8 }}>
            {history.slice(0, 12).map((h, i) => (
              <button
                key={`${h.age}_${h.year}_${i}`}
                type="button"
                className={`chip-btn tabular ${selectedIdx === i ? 'active-chip' : ''}`}
                style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5, whiteSpace: 'nowrap' }}
                onClick={() => setSelectedIdx(i)}
              >
                Umur {h.age} ({h.year})
              </button>
            ))}
          </div>

          {summary ? (
            <>
              <h1 id={titleId} className="modal-heading" style={{ fontSize: 16, marginBottom: 8 }}>
                Ringkasan Umur {summary.age} ({summary.year})
              </h1>

              <div className="ledger-table">
                <div className="ledger-row">
                  <span>Saldo Awal Tahun</span>
                  <strong className="tabular">{formatRp(summary.openingCash)}</strong>
                </div>

                {summary.lines.length === 0 ? (
                  <div className="ledger-row" style={{ color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                    <span>Belum ada transaksi kas di umur ini.</span>
                    <span className="tabular">Rp 0</span>
                  </div>
                ) : (
                  summary.lines.map((line) => (
                    <div key={line.id} className="ledger-row">
                      <span style={{ paddingRight: 8 }}>{line.label}</span>
                      <span className={`tabular ${line.amount >= 0 ? 'gain' : 'loss'}`} style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                        {line.amount >= 0 ? '+' : ''}
                        {formatRp(line.amount)}
                      </span>
                    </div>
                  ))
                )}

                <div className="ledger-row total">
                  <span>Total Perubahan Kas</span>
                  <strong className={`tabular ${summary.netChange >= 0 ? 'gain' : 'loss'}`}>
                    {summary.netChange >= 0 ? '+' : ''}
                    {formatRp(summary.netChange)}
                  </strong>
                </div>
                <div className="ledger-row total">
                  <span>Saldo Akhir</span>
                  <strong className="tabular">{formatRp(summary.closingCash)}</strong>
                </div>
              </div>

              <div style={{ marginTop: 8, fontSize: 11, color: diff === 0 ? '#15803D' : '#C62828', fontWeight: 800, textAlign: 'right' }} className="tabular">
                Verifikasi Pembukuan: Selisih {formatRp(diff)} ✓
              </div>
            </>
          ) : (
            <p className="modal-body">Belum ada catatan arus kas.</p>
          )}
        </div>
      </div>
    </dialog>
  );
};

/* ================= MENU / REWIND / RIBBONS MODAL ================= */
export const MenuModal: React.FC<{
  open: boolean;
  state: CharacterState;
  meta: MetaProgress;
  onClose: () => void;
  onToggleSound: () => void;
  onRestore: (cpId: string) => void;
  onOpenNewLife: () => void;
}> = ({ open, state, meta, onClose, onToggleSound, onRestore, onOpenNewLife }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  if (!open) return null;

  const allRibbons = Object.values(RIBBONS);
  const tierInfo = FAMILY_TIERS[state.familyTier];
  const structInfo = FAMILY_STRUCTURES[state.familyStructure ?? 'lengkap'];

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <div className="game-dialog-card">
        <div className="game-dialog-bar navy">
          <span>PROFIL, CHECKPOINT &amp; GELAR</span>
          <button type="button" className="dialog-close-x" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <div className="game-dialog-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 12 }}>
            <div className="trial-portrait-frame">
              <PerakitPortrait config={state.portrait} age={state.age} inPrison={state.prisonYearsLeft > 0} size={58} bg="#FAF3E3" />
            </div>
            <div>
              <h1 id={titleId} style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>
                {state.name} (Gen #{state.generation})
              </h1>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>{tierInfo?.label}</div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                {structInfo?.label} · Karma <strong className="tabular">{state.stats.karma}%</strong> · Disiplin <strong className="tabular">{state.stats.disiplin}%</strong>
              </div>
              <div style={{ fontSize: 10.5, color: state.isDailyMode ? '#15803D' : 'var(--ink-muted)', fontWeight: 800, marginTop: 2 }}>
                {state.isDailyMode ? `MODE HARIAN · ${state.seed}` : `Seed: ${state.seed}`}
              </div>
            </div>
          </div>

          {state.rewindOrigin && (
            <div style={{ padding: '8px 10px', borderRadius: 8, background: '#FEF3C7', border: '1px solid #D97706', fontSize: 11.5, color: '#78350F', marginBottom: 10 }}>
              <strong>Cabang Rewind Aktif (dari umur {state.rewindOrigin.checkpointAge}):</strong> Cabang lama selesai di umur {state.rewindOrigin.oldFinalAge} ({state.rewindOrigin.oldCareer} · {formatRp(state.rewindOrigin.oldNetWorth)}).
            </div>
          )}

          <h2 className="group-heading" style={{ marginTop: 4 }}>
            <History size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Putar Balik Waktu (Checkpoint 5 Tahun)
          </h2>
          <div className="native-list" style={{ marginBottom: 14, borderRadius: 10 }}>
            {state.checkpoints.map((cp) => (
              <button
                key={cp.id}
                type="button"
                className="native-row"
                onClick={() => {
                  onRestore(cp.id);
                  onClose();
                }}
              >
                <div>
                  <div className="action-name">{cp.label}</div>
                  <div className="action-desc tabular">Umur {cp.age} · Tahun {cp.year}</div>
                </div>
                <span className="price-badge"><RotateCcw size={13} /></span>
              </button>
            ))}
          </div>

          <h2 className="group-heading">
            <Award size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Koleksi Gelar Hidup ({meta.collectedRibbons.length}/{allRibbons.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
            {allRibbons.map((r) => {
              const unlocked = meta.collectedRibbons.includes(r.id);
              return (
                <div
                  key={r.id}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    border: '1px solid var(--border-game)',
                    background: unlocked ? 'var(--emerald-soft)' : '#F8FAFC',
                    opacity: unlocked ? 1 : 0.65,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 800, color: unlocked ? 'var(--emerald-ink)' : 'var(--ink-muted)' }}>
                    {unlocked ? r.title : '???'}
                  </div>
                  <div style={{ fontSize: 10.8, color: 'var(--ink-muted)', marginTop: 2 }}>{r.subtitle}</div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={onToggleSound}>
              {meta.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {meta.soundEnabled ? 'Efek Suara: Aktif' : 'Efek Suara: Mati'}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onClose();
                onOpenNewLife();
              }}
            >
              <UserPlus size={16} /> Buat Karakter Baru (Perakit Tokoh)
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};

/* ================= P2 ENHANCED DEATH RECAP, WEALTH CHART, REWIND COMPARE & SHARE CARD ================= */
export const DeathModal: React.FC<{
  state: CharacterState;
  onContinueHeir: () => void;
  onNewLife: () => void;
}> = ({ state, onContinueHeir, onNewLife }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (!state.alive && !dlg.open) dlg.showModal();
    else if (state.alive && dlg.open) dlg.close();
  }, [state.alive]);

  if (state.alive) return null;

  const nw = calculateNetWorth(state);
  const ribbon = state.earnedRibbon;
  const score = computeLifeScorecard(state);
  const hasChild = state.npcs.some((n) => n.alive && n.role === 'anak');

  // Wealth chart SVG coords
  const hist = state.netWorthHistory?.length >= 2 ? state.netWorthHistory : [{ age: 0, netWorth: 0 }, { age: state.age, netWorth: nw }];
  const maxW = Math.max(1_000_000, ...hist.map((h) => h.netWorth));
  const minW = Math.min(0, ...hist.map((h) => h.netWorth));
  const spanW = Math.max(1, maxW - minW);
  const chartPts = hist
    .map((h, i) => {
      const x = 8 + (i / Math.max(1, hist.length - 1)) * 284;
      const y = 72 - ((h.netWorth - minW) / spanW) * 60;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const shareText = [
    `GILIRAN HIDUP — REKAP KEHIDUPAN`,
    `${state.name} (${state.age} thn · ${state.city})${state.isDailyMode ? ` [${state.seed}]` : ''}`,
    `Gelar: ${ribbon?.title ?? 'Warga +62'} | Skor Total: ${score.total}/100`,
    `Karier: ${score.karier} | Finansial: ${score.finansial} | Relasi: ${score.relasi} | Sehat: ${score.kesehatan} | Bahagia: ${score.kebahagiaan}`,
    `Harta Akhir: ${formatRp(nw)} (Puncak: ${formatRp(state.peakNetWorth)})`,
    `Titik Balik: ${(state.turningPoints ?? []).slice(-3).map((t) => `Umur ${t.age}: ${t.label}`).join(' · ')}`,
  ].join('\n');

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback ignore
    }
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, 720, 540);
    ctx.fillStyle = '#B82828';
    ctx.fillRect(0, 0, 720, 74);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('GILIRAN HIDUP · BERITA DUKA & REKAP', 28, 46);

    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(`${state.name} (${state.age} Tahun)`, 28, 122);
    ctx.font = '600 17px sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(`${state.city} · Gelar: ${ribbon?.title ?? '-'} · ${state.isDailyMode ? state.seed : `Gen #${state.generation}`}`, 28, 152);

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(28, 174, 664, 72);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 174, 664, 72);
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`SKOR HIDUP TOTAL: ${score.total}/100   |   HARTA AKHIR: ${formatRp(nw)}`, 44, 206);
    ctx.font = '600 15px sans-serif';
    ctx.fillText(`Karier ${score.karier} · Finansial ${score.finansial} · Relasi ${score.relasi} · Sehat ${score.kesehatan} · Bahagia ${score.kebahagiaan}`, 44, 232);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('TITIK BALIK TERBESAR:', 28, 286);
    ctx.font = '500 15px sans-serif';
    (state.turningPoints ?? []).slice(-6).forEach((tp, idx) => {
      ctx.fillText(`• Umur ${tp.age}: ${tp.label}`, 34, 316 + idx * 28);
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('Dibuat dari Giliran Hidup Sandbox Indonesia', 28, 514);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `rekap-${state.name.toLowerCase().replace(/\s+/g, '-')}-${state.age}thn.png`;
    a.click();
  };

  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => e.preventDefault()}>
      <div className="game-dialog-card">
        <div className="game-dialog-bar crimson">
          <span>BERITA DUKA · GEN #{state.generation}</span>
          <span className="tabular" style={{ fontSize: 11 }}>Skor {score.total}/100</span>
        </div>
        <div className="game-dialog-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 10 }}>
            <div className="trial-portrait-frame">
              <PerakitPortrait config={state.portrait} age={state.age} mood="neutral" size={64} bg="#F1F5F9" />
            </div>
            <div>
              <h1 id={titleId} className="modal-heading" style={{ fontSize: 16, marginBottom: 2 }}>
                {score.obituaryHeadline}
              </h1>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                {ribbon?.title ?? 'Warga +62'} · {state.isDailyMode ? state.seed : `Tahun ${state.year}`}
              </div>
            </div>
          </div>

          <p className="modal-body" style={{ fontSize: 12.5, marginBottom: 10 }}>{score.obituaryBody}</p>

          {/* 5-Aspect Life Scorecard */}
          <div className="score-grid">
            {[
              { lbl: 'Karier', val: score.karier },
              { lbl: 'Finansial', val: score.finansial },
              { lbl: 'Relasi', val: score.relasi },
              { lbl: 'Kesehatan', val: score.kesehatan },
              { lbl: 'Bahagia', val: score.kebahagiaan },
            ].map((sc) => (
              <div key={sc.lbl} className="score-pill">
                <span>{sc.lbl}</span>
                <strong className="tabular">{sc.val}</strong>
              </div>
            ))}
          </div>

          {/* Wealth Chart SVG */}
          <div style={{ background: '#F8FAFC', border: '1.5px solid var(--border-game)', borderRadius: 10, padding: '8px 10px', marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: 'var(--ink-secondary)', marginBottom: 4 }}>
              <span>GRAFIK KEKAYAAN (0 → {state.age} THN)</span>
              <span className="tabular">Puncak: {formatRp(state.peakNetWorth)}</span>
            </div>
            <svg viewBox="0 0 300 80" width="100%" height="70" aria-label="Grafik kekayaan sepanjang hidup">
              <polyline fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={chartPts} />
            </svg>
          </div>

          {/* Rewind Branch Comparison (if player used 5-year rewind!) */}
          {state.rewindOrigin && (
            <div style={{ background: '#FEF3C7', border: '1.5px solid #D97706', borderRadius: 9, padding: '8px 10px', marginBottom: 10, fontSize: 11.5 }}>
              <div style={{ fontWeight: 900, color: '#92400E', marginBottom: 4 }}>
                PERBANDINGAN CABANG REWIND (UMUR {state.rewindOrigin.checkpointAge})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#78350F' }}>Cabang Lama</div>
                  <div className="tabular">Umur {state.rewindOrigin.oldFinalAge} · {formatRp(state.rewindOrigin.oldNetWorth)}</div>
                  <div style={{ fontSize: 10.5 }}>{state.rewindOrigin.oldCareer}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#15803D' }}>Cabang Baru</div>
                  <div className="tabular">Umur {state.age} · {formatRp(nw)}</div>
                  <div style={{ fontSize: 10.5 }}>{state.careerTitle}</div>
                </div>
              </div>
            </div>
          )}

          {/* Turning Points */}
          {(state.turningPoints?.length ?? 0) > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--ink-secondary)', marginBottom: 4 }}>
                TITIK BALIK TERBESAR
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--ink)' }}>
                {(state.turningPoints ?? []).slice(-5).map((tp, i) => (
                  <div key={i}>
                    <strong className="tabular">Umur {tp.age}:</strong> {tp.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Share Card Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginBottom: 10 }}>
            <button type="button" className="btn-secondary" style={{ minHeight: 38, fontSize: 12 }} onClick={handleCopyText}>
              <Copy size={14} /> {copied ? 'Tersalin!' : 'Salin Teks'}
            </button>
            <button type="button" className="btn-secondary" style={{ minHeight: 38, fontSize: 12 }} onClick={handleDownloadCard}>
              <Download size={14} /> Kartu PNG
            </button>
          </div>

          <div className="choice-stack">
            <button type="button" className="btn-primary" onClick={onContinueHeir}>
              {hasChild ? 'Lanjut sebagai Anak (Warisi Harta & Aset)' : 'Lanjut Generasi Berikutnya (Ahli Waris)'}
            </button>
            <button type="button" className="btn-secondary" onClick={onNewLife}>
              Buat Karakter Baru dari Nol
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
