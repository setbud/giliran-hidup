import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CandlestickChart,
  ChevronRight,
  Eye,
  Hammer,
  LineChart,
  Newspaper,
  TrendingDown,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import {
  CAREERS,
  CITIES,
  FAMILY_STRUCTURES,
  FAMILY_TIERS,
  INVESTMENTS,
  LIFESTYLE_TIERS,
  MAJORS,
  PET_CATALOG,
  PROPERTIES,
  VEHICLES,
  calcPayslip,
  formatCompactNum,
  formatRp,
  getOfferedMonthlySalary,
} from '../engine/data/world';
import { defaultPortrait } from '../engine/portrait';
import {
  ActivityId,
  NpcActionId,
  calculateNetWorth,
  getCareerMode,
  getCityDef,
  isSchoolDependent,
  totalFollowers,
  totalInvestmentValue,
} from '../engine/simulation';
import { AssetClass, CharacterState, LifestyleTier, SocialChannel } from '../engine/types';
import { GameIcon, GameIconName } from './GameIcons';
import { PerakitPortrait } from './PerakitPortrait';

/* ================= INLINE SVG SPARKLINE ================= */
const SparklineSvg: React.FC<{ data: number[]; positive: boolean }> = ({ data, positive }) => {
  const pts = data.length >= 2 ? data : [100, 100];
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const range = Math.max(1, max - min);
  const w = 74;
  const h = 26;
  const coords = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / range) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const stroke = positive ? '#15803D' : '#C62828';
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <polyline fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={coords} />
    </svg>
  );
};

/* ================= KARIER, SEKOLAH & KULIAH TAB (DRILL-DOWN HUB) ================= */
type CareerSection = 'root' | 'education' | 'job' | 'jobs_board' | 'certs';

export const CareerTab: React.FC<{
  state: CharacterState;
  onApplyCareer: (id: string) => void;
  onEnrollCollege: (id: string) => void;
  onAskRaise: () => void;
  onResign: () => void;
  onRetire: () => void;
  onContributePension: (amount: number) => void;
  onTriggerExam: (examId: 'simC' | 'cpns') => void;
  onAction: (id: ActivityId) => void;
}> = ({ state, onApplyCareer, onEnrollCollege, onAskRaise, onResign, onRetire, onContributePension, onTriggerExam, onAction }) => {
  const [section, setSection] = useState<CareerSection>('root');
  const slip = state.careerId && state.monthlySalary > 0 ? calcPayslip(state.monthlySalary) : null;
  const careerMode = getCareerMode(state.careerId);
  const cityDef = getCityDef(state.cityId);
  const hasRichParents =
    (state.familyTier === 'ruko' || state.familyTier === 'oldmoney') &&
    state.npcs.some((n) => n.alive && (n.role === 'ayah' || n.role === 'ibu'));
  const inSchool = state.educationStage === 'sd' || state.educationStage === 'smp' || state.educationStage === 'sma';
  const inCollege = state.educationStage === 'kuliah';
  const majorName = MAJORS.find((m) => m.id === (state.degree ?? state.major))?.name ?? 'S1';
  const needsCert = state.age >= 17 && (!state.hasSimC || (state.age >= 21 && !state.flags.passed_cpns));

  const careerIcon = (cat: string, id: string): GameIconName => {
    if (id === 'ormas') return 'crime';
    if (id === 'dokter') return 'health';
    if (id === 'pengacara' || id === 'politisi') return 'court';
    if (id === 'kreator') return 'live';
    if (id === 'bankir') return 'stocks';
    if (id === 'ojol') return 'car';
    if (cat === 'kreatif') return 'hustle';
    return 'career';
  };

  const activeCareerDef = CAREERS.find((c) => c.id === state.careerId);

  if (state.prisonYearsLeft > 0) {
    return (
      <div className="native-tab">
        <div className="native-banner-head dark">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="prison" size={34} />
            <div>
              <h2 className="native-tab-title" style={{ color: '#FFFFFF' }}>Karier Dibekukan</h2>
              <p className="native-tab-sub" style={{ color: '#CBD5E1' }}>
                Sisa masa tahanan {state.prisonYearsLeft} tahun lagi.
              </p>
            </div>
          </div>
        </div>
        <div className="native-info-strip">
          Selesaikan masa tahanan atau coba kabur lewat mini-game di tab Aktivitas.
        </div>
      </div>
    );
  }

  /* ---- ROOT HUB MENU ---- */
  if (section === 'root') {
    const eduDesc =
      state.age < 6
        ? 'Masih balita — masuk SD mulai umur 6 tahun.'
        : inSchool
        ? `Sedang menempuh ${state.educationStage.toUpperCase()} — belajar, ekskul, OSIS, atau bolos.`
        : inCollege
        ? `Mahasiswa ${majorName} — kejar IPK, aktif BEM, part-time, atau DO.`
        : state.degree
        ? `Sudah lulus Sarjana (${majorName}).`
        : 'Lulus SMA — pilih jurusan untuk daftar kuliah S1 (3 tahun).';

    const eduBadge =
      state.age < 6
        ? 'Umur 6+'
        : inSchool
        ? state.educationStage.toUpperCase()
        : inCollege
        ? 'Kuliah'
        : state.degree
        ? 'S1'
        : 'Daftar';

    const jobModeHint =
      careerMode === 'ojol'
        ? 'Kejar tupo, jam hujan & basecamp'
        : careerMode === 'mandiri'
        ? 'Promo omzet & ekspansi usaha'
        : 'KPI, lembur, bos, promosi & nego gaji';

    return (
      <div className="native-tab">
        <div className="native-banner-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="career" size={34} />
            <div>
              <h2 className="native-tab-title">Karier</h2>
              <p className="native-tab-sub">
                {state.careerTitle} · {cityDef.name} ({cityDef.salaryMult.toFixed(2)}x gaji)
              </p>
            </div>
          </div>
          {state.hasSimC && <span className="status-tag ok">SIM C</span>}
        </div>

        <div className="native-section-bar">MENU KARIER &amp; PENDIDIKAN</div>
        <div className="native-list">
          {/* 1. Pendidikan */}
          <button
            type="button"
            className="native-row"
            disabled={state.age < 6}
            onClick={() => setSection('education')}
          >
            <div className="action-left">
              <GameIcon name="study" size={34} />
              <div style={{ minWidth: 0 }}>
                <div className="action-name">Pendidikan</div>
                <div className="action-desc">{eduDesc}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
              <span className={`row-badge ${inSchool || inCollege || state.degree ? 'gain' : ''}`}>
                {eduBadge}
              </span>
              {state.age >= 6 && <ChevronRight size={17} color="var(--ink-muted)" />}
            </div>
          </button>

          {/* 2. Pekerjaan Saat Ini (jika sudah bekerja) */}
          {slip && (
            <button type="button" className="native-row" onClick={() => setSection('job')}>
              <div className="action-left">
                <GameIcon
                  name={activeCareerDef ? careerIcon(activeCareerDef.category, activeCareerDef.id) : 'career'}
                  size={34}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="action-name">Pekerjaan: {state.careerTitle}</div>
                  <div className="action-desc">
                    {formatRp(slip.netMonthly)}/bln bersih · {jobModeHint}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <span className="row-badge gain">Aktif</span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </button>
          )}

          {/* 3. Lowongan Kerja (umur 17+) */}
          {state.age >= 17 && (
            <button type="button" className="native-row" onClick={() => setSection('jobs_board')}>
              <div className="action-left">
                <GameIcon name="hustle" size={34} />
                <div style={{ minWidth: 0 }}>
                  <div className="action-name">Lowongan Kerja</div>
                  <div className="action-desc">
                    {slip
                      ? `Cari pekerjaan baru atau pindah karier di ${cityDef.name}.`
                      : `Belum bekerja — pilih dari ${CAREERS.length} profesi di ${cityDef.name}!`}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <span className="row-badge">{CAREERS.length} Profesi</span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </button>
          )}

          {/* 4. Sertifikasi & Tes Resmi */}
          {needsCert && (
            <button type="button" className="native-row" onClick={() => setSection('certs')}>
              <div className="action-left">
                <GameIcon name="court" size={34} />
                <div style={{ minWidth: 0 }}>
                  <div className="action-name">Sertifikasi &amp; Tes Resmi</div>
                  <div className="action-desc">
                    {!state.hasSimC && state.age >= 21 && !state.flags.passed_cpns
                      ? 'Ujian Teori SIM C & Tes SKD CPNS.'
                      : !state.hasSimC
                      ? 'Ujian Teori SIM C untuk aman razia & karier jalanan.'
                      : 'Ikut Tes SKD CPNS untuk membuka formasi ASN / PNS.'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <span className="row-badge">Ujian</span>
                <ChevronRight size={17} color="var(--ink-muted)" />
              </div>
            </button>
          )}
        </div>

        {state.age < 17 && (
          <div className="native-info-strip">
            {state.age < 6
              ? 'Kamu masih balita! Fokus tumbuh kembang sampai masuk SD umur 6 tahun.'
              : 'Lowongan kerja, ujian SIM C, dan kuliah terbuka mulai umur 17–18 tahun. Selama sekolah, biaya hidup & kesehatan ditanggung orang tua/wali.'}
          </div>
        )}
      </div>
    );
  }

  /* ---- SUB-MENU HEADER ---- */
  const subTitleMap: Record<Exclude<CareerSection, 'root'>, string> = {
    education: 'Pendidikan',
    job: `Pekerjaan · ${state.careerTitle}`,
    jobs_board: `Lowongan (${cityDef.name})`,
    certs: 'Sertifikasi & Tes Resmi',
  };

  return (
    <div className="native-tab">
      <div className="native-subhead">
        <button type="button" className="native-back-btn" onClick={() => setSection('root')}>
          <ArrowLeft size={16} /> Kembali
        </button>
        <h2 className="native-sub-title">{subTitleMap[section]}</h2>
      </div>

      {/* ===== 1. SUB-MENU PENDIDIKAN ===== */}
      {section === 'education' && (
        <>
          {inSchool && (
            <>
              <div className="native-info-strip">
                Sedang menempuh bangku <strong>{state.educationStage.toUpperCase()}</strong>. Biaya sekolah &amp; kesehatan ditanggung orang tua/wali hingga lulus SMA.
              </div>
              <div className="native-section-bar">KEGIATAN SEKOLAH ({state.educationStage.toUpperCase()})</div>
              <div className="native-list">
                <button type="button" className="native-row" onClick={() => onAction('school_belajar')}>
                  <div className="action-left">
                    <GameIcon name="study" size={34} />
                    <div>
                      <div className="action-name">Belajar Giat &amp; Kerjakan PR</div>
                      <div className="action-desc">Pintar +6, tingkatkan peringkat rapor di kelas (Bahagia -2).</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Gratis</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('school_ekskul')}>
                  <div className="action-left">
                    <GameIcon name="sport" size={34} />
                    <div>
                      <div className="action-name">Ikut Ekskul (Basket / Band / Pramuka)</div>
                      <div className="action-desc">Karisma +5, Sehat +4, Bahagia +5 bareng teman sekolah.</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Gratis</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('school_ketua')}>
                  <div className="action-left">
                    <GameIcon name="megaphone" size={34} />
                    <div>
                      <div className="action-name">Jadi Ketua Kelas / Pengurus OSIS</div>
                      <div className="action-desc">Karisma +5, Pintar +3, Karma +6 — disukai guru!</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Gratis</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('school_bolos')}>
                  <div className="action-left">
                    <GameIcon name="crime" size={34} />
                    <div>
                      <div className="action-name">Bolos Jam Pelajaran ke Warung</div>
                      <div className="action-desc">Bahagia +8, tapi 42% risiko diciduk Guru BK!</div>
                    </div>
                  </div>
                  <span className="row-badge risk">Nakal</span>
                </button>
              </div>
            </>
          )}

          {inCollege && (
            <>
              <div className="native-info-strip">
                Sedang kuliah jurusan <strong>{majorName}</strong>. Kejar IPK tinggi, aktif BEM, atau kerja part-time!
              </div>
              <div className="native-section-bar">KEHIDUPAN KAMPUS (MAHASISWA)</div>
              <div className="native-list">
                <button type="button" className="native-row" onClick={() => onAction('college_ipk')}>
                  <div className="action-left">
                    <GameIcon name="study" size={34} />
                    <div>
                      <div className="action-name">Kejar IPK Cumlaude &amp; Perpus</div>
                      <div className="action-desc">Pintar +7, modal kuat lamar kerja bergengsi (Bahagia -3).</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Gratis</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('college_bem')}>
                  <div className="action-left">
                    <GameIcon name="megaphone" size={34} />
                    <div>
                      <div className="action-name">Aktif BEM &amp; Panitia Kampus</div>
                      <div className="action-desc">Karisma +7, Viral +5, bangun jejaring teman se-kampus!</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Gratis</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('college_parttime')}>
                  <div className="action-left">
                    <GameIcon name="hustle" size={34} />
                    <div>
                      <div className="action-name">Kerja Part-Time Kafe / Asdos</div>
                      <div className="action-desc">Tambahan uang saku mahasiswa +Rp 1,2–2,2 jt (1×/thn, Sehat -5).</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Cuan</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('college_ta')}>
                  <div className="action-left">
                    <GameIcon name="activities" size={34} />
                    <div>
                      <div className="action-name">Titip Absen &amp; Nongkrong Warkop</div>
                      <div className="action-desc">Bahagia +7, tapi 35% risiko ketahuan dosen killer!</div>
                    </div>
                  </div>
                  <span className="row-badge risk">Risiko</span>
                </button>
                <button type="button" className="native-row" onClick={() => onAction('college_dropout')}>
                  <div className="action-left">
                    <GameIcon name="crime" size={34} />
                    <div>
                      <div className="action-name">Drop Out (Berhenti Kuliah)</div>
                      <div className="action-desc">Keluar dari kampus untuk langsung fokus kerja / merintis usaha.</div>
                    </div>
                  </div>
                  <span className="row-badge risk">Keluar</span>
                </button>
              </div>
            </>
          )}

          {state.age >= 18 && !state.degree && !inCollege && (
            <>
              <div className="native-section-bar">
                DAFTAR KULIAH S1 (3 TAHUN) {hasRichParents ? '· UKT DITANGGUNG ORTU!' : ''}
              </div>
              <div className="native-list">
                {MAJORS.map((m) => (
                  <button key={m.id} type="button" className="native-row" onClick={() => onEnrollCollege(m.id)}>
                    <div className="action-left">
                      <GameIcon name="study" size={34} />
                      <div>
                        <div className="action-name">{m.name}</div>
                        <div className="action-desc">{m.desc}</div>
                      </div>
                    </div>
                    <span className={`row-badge tabular ${hasRichParents ? 'gain' : ''}`}>
                      {hasRichParents ? 'Gratis (Ortu)' : `${formatRp(m.tuition)}/thn`}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {state.degree && !inCollege && (
            <div className="native-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <GameIcon name="study" size={38} />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--ink)' }}>
                    Lulus Sarjana ({majorName})
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    Ijazah S1 aktif — kamu bisa melamar profesi bergengsi di menu Lowongan Kerja.
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== 2. SUB-MENU PEKERJAAN SAAT INI ===== */}
      {section === 'job' && (
        slip ? (
          <>
            <div className="native-box">
              <div className="payslip-grid">
                <div>
                  <div className="meta-lbl">{careerMode === 'kantor' ? 'Gaji Kotor / bln' : 'Omzet Kotor / bln'}</div>
                  <div className="tabular meta-val">{formatRp(slip.monthlyGross)}</div>
                </div>
                <div>
                  <div className="meta-lbl">{careerMode === 'kantor' ? 'Gaji Bersih / bln' : 'Bersih / bln'}</div>
                  <div className="tabular meta-val gain">{formatRp(slip.netMonthly)}</div>
                </div>
                <div>
                  <div className="meta-lbl">BPJS (4%)</div>
                  <div className="tabular meta-val loss">-{formatRp(slip.bpjs)}</div>
                </div>
                <div>
                  <div className="meta-lbl">PPh 21 / bln</div>
                  <div className="tabular meta-val loss">-{formatRp(slip.monthlyPph21)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-game)', fontSize: 11.5 }}>
                <span>
                  Performa: <strong className="tabular" style={{ color: state.jobPerformance >= 65 ? '#15803D' : state.jobPerformance < 35 ? '#C62828' : '#B45309' }}>{state.jobPerformance}%</strong> · Masa Kerja: <strong className="tabular">{state.workYears} thn</strong>
                </span>
                <span style={{ fontWeight: 700, color: activeCareerDef?.hasStatePension ? '#15803D' : 'var(--ink-muted)' }}>
                  {activeCareerDef?.hasStatePension ? 'Pensiun Negara ✓' : 'Non-Pensiun'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {careerMode === 'kantor' ? (
                  <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={onAskRaise}>
                    <TrendingUp size={15} /> Rapat Nego Gaji
                  </button>
                ) : careerMode === 'ojol' ? (
                  <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={() => onAction('ojol_tupo')}>
                    <TrendingUp size={15} /> Narik Kejar Tupo
                  </button>
                ) : (
                  <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={() => onAction('biz_promo')}>
                    <TrendingUp size={15} /> Gas Kejar Omzet
                  </button>
                )}
                {state.age >= 55 && (
                  <button
                    type="button"
                    className="btn-amber"
                    style={{ width: 'auto', paddingInline: 12 }}
                    onClick={() => {
                      onRetire();
                      setSection('root');
                    }}
                  >
                    Pensiun
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: 'auto', paddingInline: 14 }}
                  onClick={() => {
                    onResign();
                    setSection('root');
                  }}
                >
                  {careerMode === 'kantor' ? 'Resign' : 'Berhenti'}
                </button>
              </div>
              {state.age >= 22 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 9, padding: '7px 9px', borderRadius: 8, background: '#FAF6EF', border: '1px solid var(--border-game)', fontSize: 11.5 }}>
                  <div>
                    <strong>Dana Pensiun Mandiri (DPLK):</strong>{' '}
                    <span className="tabular">{formatRp(state.pensionFundBalance ?? 0)}</span>
                  </div>
                  <button type="button" className="chip-btn active-chip" style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }} onClick={() => onContributePension(5_000_000)}>
                    +Setor 5 jt
                  </button>
                </div>
              )}
            </div>

            {careerMode === 'kantor' && (
              <>
                <div className="native-section-bar">AKSI DI KANTOR (INTERAKTIF)</div>
                <div className="native-list">
                  <button type="button" className="native-row" onClick={() => onAction('work_hard')}>
                    <div className="action-left">
                      <GameIcon name="career" size={34} />
                      <div>
                        <div className="action-name">Kerja Keras &amp; Kejar KPI</div>
                        <div className="action-desc">Pintar +2, Relasi Bos +8, buka peluang promosi (Sehat -4).</div>
                      </div>
                    </div>
                    <span className="row-badge gain">KPI+</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('work_overtime')}>
                    <div className="action-left">
                      <GameIcon name="assets" size={34} />
                      <div>
                        <div className="action-name">Ambil Lembur Akhir Pekan</div>
                        <div className="action-desc">Cuan lembur ekstra (+22% gaji bulanan), Sehat -6, Bahagia -5.</div>
                      </div>
                    </div>
                    <span className="row-badge gain">Cuan</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('work_kissup')}>
                    <div className="action-left">
                      <GameIcon name="relations" size={34} />
                      <div>
                        <div className="action-name">Traktir Kopi &amp; Dekati Bos</div>
                        <div className="action-desc">Relasi Bos +15, Karisma +3 — perbesar kotak hijau saat nego gaji!</div>
                      </div>
                    </div>
                    <span className="row-badge tabular">Rp 150 rb</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('work_promote')}>
                    <div className="action-left">
                      <GameIcon name="stocks" size={34} />
                      <div>
                        <div className="action-name">Ajukan Promosi Jabatan</div>
                        <div className="action-desc">Naik level (Senior / Kepala) + gaji langsung melonjak +20%!</div>
                      </div>
                    </div>
                    <span className="row-badge gain">1×/thn</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('work_slack')}>
                    <div className="action-left">
                      <GameIcon name="crime" size={34} />
                      <div>
                        <div className="action-name">Gabut / Santai di Jam Kerja</div>
                        <div className="action-desc">Bahagia +7, Sehat +3 — tapi 34% risiko kena SP1 dari Bos!</div>
                      </div>
                    </div>
                    <span className="row-badge risk">Risiko</span>
                  </button>
                </div>
              </>
            )}

            {careerMode === 'ojol' && (
              <>
                <div className="native-section-bar">AKSI DRIVER OJOL DI JALANAN</div>
                <div className="native-list">
                  <button type="button" className="native-row" onClick={() => onAction('ojol_tupo')}>
                    <div className="action-left">
                      <GameIcon name="car" size={34} />
                      <div>
                        <div className="action-name">Narik Subuh–Malam (Kejar Tupo)</div>
                        <div className="action-desc">Kejar target poin harian +Rp 350–650 rb (Sehat -5).</div>
                      </div>
                    </div>
                    <span className="row-badge gain">Bonus</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('ojol_hujan')}>
                    <div className="action-left">
                      <GameIcon name="assets" size={34} />
                      <div>
                        <div className="action-name">Nge-Bid Jam Hujan &amp; Macet</div>
                        <div className="action-desc">Tarif surge melonjak +Rp 500–950 rb, 35% risiko masuk angin!</div>
                      </div>
                    </div>
                    <span className="row-badge gain">2x Tarif</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('ojol_basecamp')}>
                    <div className="action-left">
                      <GameIcon name="relations" size={34} />
                      <div>
                        <div className="action-name">Ngopi &amp; Nongkrong di Basecamp</div>
                        <div className="action-desc">Istirahat bareng sesama driver (Bahagia +7, Karisma +3).</div>
                      </div>
                    </div>
                    <span className="row-badge gain">Gratis</span>
                  </button>
                </div>
              </>
            )}

            {careerMode === 'mandiri' && (
              <>
                <div className="native-section-bar">KELOLA USAHA / KARIER MANDIRI</div>
                <div className="native-list">
                  <button type="button" className="native-row" onClick={() => onAction('biz_promo')}>
                    <div className="action-left">
                      <GameIcon name="megaphone" size={34} />
                      <div>
                        <div className="action-name">Promo Flash Sale &amp; Kejar Order</div>
                        <div className="action-desc">Dorong omzet instan (+25% pendapatan bulanan, Viral +4, Sehat -5).</div>
                      </div>
                    </div>
                    <span className="row-badge gain">Cuan</span>
                  </button>
                  <button type="button" className="native-row" onClick={() => onAction('biz_scale')}>
                    <div className="action-left">
                      <GameIcon name="stocks" size={34} />
                      <div>
                        <div className="action-name">Ekspansi &amp; Tambah Skala Usaha</div>
                        <div className="action-desc">Putar modal untuk naikkan omzet bulanan permanen +18%!</div>
                      </div>
                    </div>
                    <span className="row-badge tabular">{formatRp(Math.round(state.monthlySalary * 0.8))}</span>
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="native-box">
            <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--ink-muted)' }}>
              Kamu saat ini belum memiliki pekerjaan aktif.
            </p>
            <button type="button" className="btn-primary" onClick={() => setSection('jobs_board')}>
              Buka Lowongan Kerja
            </button>
          </div>
        )
      )}

      {/* ===== 3. SUB-MENU LOWONGAN KERJA ===== */}
      {section === 'jobs_board' && (
        <>
          <div className="native-section-bar">LOWONGAN KARIER ({cityDef.name.toUpperCase()})</div>
          <div className="native-list">
            {CAREERS.map((job) => {
              const active = state.careerId === job.id;
              const scaledSalary = getOfferedMonthlySalary(job, state.cityId);
              const lockedReason =
                state.age < job.minAge
                  ? `Min ${job.minAge} thn`
                  : state.stats.pintar < job.minSmart
                  ? `Pintar ${job.minSmart}%`
                  : job.minViral && state.stats.viral < job.minViral
                  ? `Viral ${job.minViral}%`
                  : job.requiresDegree && (!state.degree || !job.requiresDegree.includes(state.degree))
                  ? `S1 ${job.requiresDegree[0]}`
                  : null;
              return (
                <button
                  key={job.id}
                  type="button"
                  className="native-row"
                  disabled={active}
                  onClick={() => onApplyCareer(job.id)}
                >
                  <div className="action-left">
                    <GameIcon name={careerIcon(job.category, job.id)} size={34} />
                    <div>
                      <div className="action-name">
                        {job.title} {active ? '(Aktif)' : ''}
                      </div>
                      <div className="action-desc">{job.desc}</div>
                    </div>
                  </div>
                  <span className={`row-badge tabular ${lockedReason ? '' : 'gain'}`}>
                    {lockedReason ?? `${formatRp(scaledSalary)}/bln`}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ===== 4. SUB-MENU SERTIFIKASI ===== */}
      {section === 'certs' && (
        <>
          <div className="native-section-bar">SERTIFIKASI &amp; TES RESMI</div>
          <div className="native-list">
            {!state.hasSimC ? (
              <button type="button" className="native-row" onClick={() => onTriggerExam('simC')}>
                <div className="action-left">
                  <GameIcon name="car" size={34} />
                  <div>
                    <div className="action-name">Ujian Teori SIM C</div>
                    <div className="action-desc">4 soal kilat — aman razia &amp; dukung karier jalanan.</div>
                  </div>
                </div>
                <span className="row-badge">Ujian</span>
              </button>
            ) : (
              <div className="native-row" style={{ cursor: 'default' }}>
                <div className="action-left">
                  <GameIcon name="car" size={34} />
                  <div>
                    <div className="action-name">SIM C Aktif</div>
                    <div className="action-desc">Sudah lulus ujian teori mengemudi.</div>
                  </div>
                </div>
                <span className="row-badge gain">Lulus</span>
              </div>
            )}
            {state.age >= 21 && (
              !state.flags.passed_cpns ? (
                <button type="button" className="native-row" onClick={() => onTriggerExam('cpns')}>
                  <div className="action-left">
                    <GameIcon name="study" size={34} />
                    <div>
                      <div className="action-name">Ikut Tes SKD CPNS</div>
                      <div className="action-desc">Syarat wajib untuk membuka formasi ASN / PNS.</div>
                    </div>
                  </div>
                  <span className="row-badge">Ujian</span>
                </button>
              ) : (
                <div className="native-row" style={{ cursor: 'default' }}>
                  <div className="action-left">
                    <GameIcon name="study" size={34} />
                    <div>
                      <div className="action-name">Lulus SKD CPNS</div>
                      <div className="action-desc">Formasi ASN / PNS sudah terbuka di Lowongan Kerja.</div>
                    </div>
                  </div>
                  <span className="row-badge gain">Lulus</span>
                </div>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
};

/* ================= BITLIFE DRILL-DOWN AKTIVITAS TAB ================= */
type ActivitySection = 'root' | 'social' | 'crime' | 'casino' | 'body' | 'pets' | 'emigrate' | 'love';

export const ActivitiesTab: React.FC<{
  state: CharacterState;
  onAction: (id: ActivityId) => void;
  onSocialAction: (channelId: SocialChannel['id'], act: 'open' | 'post' | 'buy_followers' | 'troll_celeb') => void;
  onAdoptPet: (idx: number) => void;
  onPlayPet: (petId: string) => void;
  onEmigrate: (cityId: string) => void;
}> = ({ state, onAction, onSocialAction, onAdoptPet, onPlayPet, onEmigrate }) => {
  const [section, setSection] = useState<ActivitySection>('root');
  const followers = totalFollowers(state);
  const coveredByParents = isSchoolDependent(state);

  if (state.prisonYearsLeft > 0) {
    return (
      <div className="native-tab">
        <div className="native-banner-head dark">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="prison" size={34} />
            <div>
              <h2 className="native-tab-title" style={{ color: '#FFFFFF' }}>Aktivitas di Lapas</h2>
              <p className="native-tab-sub" style={{ color: '#CBD5E1' }}>Sisa masa tahanan: {state.prisonYearsLeft} tahun lagi.</p>
            </div>
          </div>
        </div>
        <div className="native-list">
          <button type="button" className="native-row" onClick={() => onAction('prison_kerja')}>
            <div className="action-left">
              <GameIcon name="gym" size={34} />
              <div>
                <div className="action-name">Kerja Bakti &amp; Olahraga Blok</div>
                <div className="action-desc">Jaga kesehatan fisik dan kumpulkan poin remisi.</div>
              </div>
            </div>
            <span className="row-badge gain">Gratis</span>
          </button>
          <button type="button" className="native-row" onClick={() => onAction('prison_suap')}>
            <div className="action-left">
              <GameIcon name="assets" size={34} />
              <div>
                <div className="action-name">Lobi "Jalur Khusus" Remisi</div>
                <div className="action-desc">Pangkas 2 tahun masa tahanan (65% sukses, risiko tambah hukuman).</div>
              </div>
            </div>
            <span className="row-badge risk tabular">Rp 30 jt</span>
          </button>
          <button type="button" className="native-row" onClick={() => onAction('prison_kabur')}>
            <div className="action-left">
              <GameIcon name="prison" size={34} />
              <div>
                <div className="action-name">Kabur dari Penjara (Puzzle 6×6)</div>
                <div className="action-desc">Pancing sipir nyangkut di tembok &amp; capai pintu keluar!</div>
              </div>
            </div>
            <span className="row-badge risk">Mainkan</span>
          </button>
        </div>
      </div>
    );
  }

  if (state.age < 5) {
    return (
      <div className="native-tab">
        <div className="native-banner-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="toddler" size={34} />
            <div>
              <h2 className="native-tab-title">Dunia Balita (Umur {state.age})</h2>
              <p className="native-tab-sub">Semua perawatan &amp; bermain ditanggung orang tua/panti.</p>
            </div>
          </div>
        </div>
        <div className="native-section-bar">AKTIVITAS TUMBUH KEMBANG (GRATIS)</div>
        <div className="native-list">
          <button type="button" className="native-row" onClick={() => onAction('balita_main')}>
            <div className="action-left">
              <GameIcon name="toddler" size={34} />
              <div>
                <div className="action-name">Main Balok &amp; Puzzle Warna</div>
                <div className="action-desc">Melatih kecerdasan sejak dini (Pintar +5, Bahagia +4).</div>
              </div>
            </div>
            <span className="row-badge gain">Gratis</span>
          </button>
          <button type="button" className="native-row" onClick={() => onAction('balita_posyandu')}>
            <div className="action-left">
              <GameIcon name="health" size={34} />
              <div>
                <div className="action-name">Imunisasi &amp; Posyandu</div>
                <div className="action-desc">Cek kesehatan balita rutin (Sehat +8).</div>
              </div>
            </div>
            <span className="row-badge gain">Ditanggung Ortu</span>
          </button>
          <button type="button" className="native-row" onClick={() => onAction('balita_taman')}>
            <div className="action-left">
              <GameIcon name="sport" size={34} />
              <div>
                <div className="action-name">Jalan Sore &amp; Main di Taman</div>
                <div className="action-desc">Bermain ayunan &amp; cari udara segar (Bahagia +8, Sehat +3).</div>
              </div>
            </div>
            <span className="row-badge gain">Gratis</span>
          </button>
        </div>
        <div className="native-info-strip" style={{ marginTop: 8 }}>
          Olahraga lari &amp; perpustakaan terbuka mulai umur 5+, Medsos umur 14+, Bursa &amp; Kasino saat remaja/dewasa.
        </div>
      </div>
    );
  }

  if (section === 'root') {
    const categories: Array<{
      id: ActivitySection;
      title: string;
      desc: string;
      badge?: string;
      badgeTone?: 'gain' | 'risk';
      iconName: GameIconName;
      minAge?: number;
    }> = [
      {
        id: 'body',
        title: 'Olahraga, Kesehatan & Belajar',
        desc: coveredByParents
          ? 'Jogging gratis, Workout rumah, Perpustakaan, Dokter & Bimbel (Ditanggung Ortu!).'
          : 'Jogging gratis, Workout rumah, Gym, Perpustakaan, BPJS, Healing & Estetika.',
        badge: 'Gratis+',
        badgeTone: 'gain',
        iconName: 'health',
      },
      {
        id: 'social',
        title: 'Live Netizen & Media Sosial',
        desc: `5 platform (${formatCompactNum(followers)} followers), Studio Live Balas Netizen & Endorse.`,
        badge: 'LIVE',
        badgeTone: 'risk',
        iconName: 'live',
        minAge: 14,
      },
      {
        id: 'casino',
        title: 'Kasino, Judol & Pasar Gelap',
        desc: 'Slot 777, Roket Crash, Dadu Koprok, Blackjack 21, Lotre & Lelang.',
        badge: '777',
        badgeTone: 'risk',
        iconName: 'slots',
        minAge: 18,
      },
      {
        id: 'crime',
        title: 'Kriminal & Jalur Gelap',
        desc: 'Bobol Rumah, Calo Tiket, Arisan Bodong, Mark-Up — ketangkap langsung Sidang!',
        badge: 'Risiko',
        badgeTone: 'risk',
        iconName: 'crime',
        minAge: 18,
      },
      {
        id: 'pets',
        title: 'Peliharaan',
        desc: state.pets.length > 0 ? `${state.pets.length} hewan aktif di rumah.` : 'Adopsi Kucing Oyen, British Shorthair, Shiba Inu, Murai Batu.',
        iconName: 'pet',
        minAge: 12,
      },
      {
        id: 'emigrate',
        title: 'Pindah Kota & Emigrasi',
        desc: `Saat ini di ${state.city}. Pindah ke Bali, Singapura, Tokyo, atau Melbourne!`,
        iconName: 'globe',
        minAge: 18,
      },
      {
        id: 'love',
        title: 'Cinta & Side Hustle',
        desc: 'Cari pasangan di TemuSapa atau buka freelance sampingan.',
        iconName: 'love',
        minAge: 18,
      },
    ];

    return (
      <div className="native-tab">
        <div className="native-banner-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="activities" size={34} />
            <div>
              <h2 className="native-tab-title">Aktivitas</h2>
              <p className="native-tab-sub">
                {coveredByParents
                  ? `Usia sekolah (${state.age} thn) — biaya dokter & les ditanggung orang tua.`
                  : 'Pilih kategori aktivitas kehidupanmu.'}
              </p>
            </div>
          </div>
        </div>

        {state.age >= 14 && (
          <button type="button" className="featured-live-strip" onClick={() => onAction('live_jualan')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <GameIcon name="live" size={34} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#FFFFFF' }}>
                  Mulai Live Balas Netizen (1×/thn)
                </div>
                <div style={{ fontSize: 11.5, color: '#E2E8F0' }}>
                  Balas fans, roasting haters, blokir bot judol — makin viral makin cuan!
                </div>
              </div>
            </div>
            <ChevronRight size={18} color="#FFFFFF" />
          </button>
        )}

        <div className="native-list">
          {categories
            .filter((c) => !c.minAge || state.age >= c.minAge)
            .map((cat) => (
              <button key={cat.id} type="button" className="native-row" onClick={() => setSection(cat.id)}>
                <div className="action-left">
                  <GameIcon name={cat.iconName} size={34} />
                  <div style={{ minWidth: 0 }}>
                    <div className="action-name">{cat.title}</div>
                    <div className="action-desc">{cat.desc}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                  {cat.badge && <span className={`row-badge ${cat.badgeTone ?? ''}`}>{cat.badge}</span>}
                  <ChevronRight size={17} color="var(--ink-muted)" />
                </div>
              </button>
            ))}
        </div>
      </div>
    );
  }

  const subTitleMap: Record<Exclude<ActivitySection, 'root'>, string> = {
    social: 'Live Netizen & Media Sosial',
    crime: 'Kriminal & Jalur Gelap',
    casino: 'Kasino, Judol & Pasar Gelap',
    body: 'Olahraga, Kesehatan & Belajar',
    pets: 'Peliharaan',
    emigrate: 'Pindah Kota & Luar Negeri',
    love: 'Cinta & Side Hustle',
  };

  return (
    <div className="native-tab">
      <div className="native-subhead">
        <button type="button" className="native-back-btn" onClick={() => setSection('root')}>
          <ArrowLeft size={15} /> Aktivitas
        </button>
        <h2 className="native-sub-title">{subTitleMap[section]}</h2>
      </div>

      {section === 'body' && (
        <>
          <div className="native-section-bar">OLAHRAGA &amp; BELAJAR GRATIS (RP 0)</div>
          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('jogging_gratis')}>
              <div className="action-left">
                <GameIcon name="sport" size={34} />
                <div>
                  <div className="action-name">Jogging &amp; Lari Sore di Taman</div>
                  <div className="action-desc">Sehat +5, Bahagia +3, Karisma +2 — 100% gratis!</div>
                </div>
              </div>
              <span className="row-badge gain">Gratis</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('workout_rumah')}>
              <div className="action-left">
                <GameIcon name="gym" size={34} />
                <div>
                  <div className="action-name">Push-Up &amp; Workout di Rumah</div>
                  <div className="action-desc">Calisthenics mandiri tanpa alat (Sehat +5, Karisma +4).</div>
                </div>
              </div>
              <span className="row-badge gain">Gratis</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('perpustakaan')}>
              <div className="action-left">
                <GameIcon name="study" size={34} />
                <div>
                  <div className="action-name">Baca Buku di Perpustakaan</div>
                  <div className="action-desc">Belajar mandiri tanpa bayar bimbel (Pintar +5).</div>
                </div>
              </div>
              <span className="row-badge gain">Gratis</span>
            </button>
          </div>

          <div className="native-section-bar">
            KESEHATAN, KURSUS &amp; GAYA HIDUP {coveredByParents ? '· DITANGGUNG ORTU!' : ''}
          </div>
          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('bpjs')}>
              <div className="action-left">
                <GameIcon name="health" size={34} />
                <div>
                  <div className="action-name">{coveredByParents ? 'Periksa Dokter / Rumah Sakit' : 'Checkup Kesehatan BPJS'}</div>
                  <div className="action-desc">Pulihkan kesehatan +10.</div>
                </div>
              </div>
              <span className={`row-badge tabular ${coveredByParents ? 'gain' : ''}`}>
                {coveredByParents ? 'Ditanggung Ortu' : 'Rp 150 rb'}
              </span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('kursus')}>
              <div className="action-left">
                <GameIcon name="study" size={34} />
                <div>
                  <div className="action-name">{coveredByParents ? 'Les Bimbel Sekolah' : 'Bootcamp & Sertifikasi'}</div>
                  <div className="action-desc">Pintar +7 — bantu tembus karier gaji tinggi.</div>
                </div>
              </div>
              <span className={`row-badge tabular ${coveredByParents ? 'gain' : ''}`}>
                {coveredByParents ? 'Ditanggung Ortu' : 'Rp 800 rb'}
              </span>
            </button>
            {state.age >= 14 && (
              <button type="button" className="native-row" onClick={() => onAction('gym')}>
                <div className="action-left">
                  <GameIcon name="gym" size={34} />
                  <div>
                    <div className="action-name">Membership Gym &amp; Beban</div>
                    <div className="action-desc">Boost maksimal: Sehat +8, Bahagia +4, Karisma +5.</div>
                  </div>
                </div>
                <span className={`row-badge tabular ${coveredByParents ? 'gain' : ''}`}>
                  {coveredByParents ? 'Ditanggung Ortu' : 'Rp 250 rb'}
                </span>
              </button>
            )}
            <button type="button" className="native-row" onClick={() => onAction('healing')}>
              <div className="action-left">
                <GameIcon name="globe" size={34} />
                <div>
                  <div className="action-name">{coveredByParents ? 'Liburan Akhir Pekan Keluarga' : 'Healing & Staycation'}</div>
                  <div className="action-desc">Bahagia +13, Sehat +3.</div>
                </div>
              </div>
              <span className={`row-badge tabular ${coveredByParents ? 'gain' : ''}`}>
                {coveredByParents ? 'Ditanggung Ortu' : 'Rp 1,2 jt'}
              </span>
            </button>
            {state.age >= 18 && (
              <button type="button" className="native-row" onClick={() => onAction('estetika')}>
                <div className="action-left">
                  <GameIcon name="beauty" size={34} />
                  <div>
                    <div className="action-name">Klinik Estetika &amp; Glow Up</div>
                    <div className="action-desc">Karisma +14 (16% risiko gagal estetika &amp; langsung viral!).</div>
                  </div>
                </div>
                <span className="row-badge tabular">Rp 8 jt</span>
              </button>
            )}
          </div>
        </>
      )}

      {section === 'social' && (
        <>
          <button type="button" className="featured-live-strip" onClick={() => onAction('live_jualan')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <GameIcon name="live" size={34} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#FFFFFF' }}>Buka Studio Live Balas Netizen</div>
                <div style={{ fontSize: 11.5, color: '#E2E8F0' }}>1×/tahun · Cuan ikut skala followers &amp; Viral!</div>
              </div>
            </div>
            <span className="row-badge gain">MAIN</span>
          </button>

          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('endorse')}>
              <div className="action-left">
                <GameIcon name="megaphone" size={34} />
                <div>
                  <div className="action-name">Terima Endorsement Brand</div>
                  <div className="action-desc">Syarat Viral 35% atau 10 rb followers.</div>
                </div>
              </div>
              <span className="row-badge gain">Cuan</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('kontroversi')}>
              <div className="action-left">
                <GameIcon name="crime" size={34} />
                <div>
                  <div className="action-name">Bikin Kontroversi Sengaja</div>
                  <div className="action-desc">Viral +16, tapi 38% risiko somasi Rp 6 jt!</div>
                </div>
              </div>
              <span className="row-badge risk">Chaos</span>
            </button>
          </div>

          <div className="native-section-bar">KANAL MEDSOS ({formatCompactNum(followers)} FOLLOWERS)</div>
          <div className="native-list">
            {state.socials.map((ch) => (
              <div key={ch.id} className="native-block-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div className="action-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {ch.name}
                      {ch.verified && <BadgeCheck size={15} color="#1D4ED8" />}
                    </div>
                    <div className="action-desc tabular">
                      {ch.active
                        ? `${formatCompactNum(ch.followers)} followers · ${ch.postsThisYear}/3 post`
                        : 'Belum diaktifkan'}
                    </div>
                  </div>
                  {!ch.active && (
                    <button type="button" className="chip-btn active-chip" onClick={() => onSocialAction(ch.id, 'open')}>
                      Buat Akun
                    </button>
                  )}
                </div>
                {ch.active && (
                  <div className="npc-actions" style={{ marginTop: 7 }}>
                    <button type="button" className="chip-btn" onClick={() => onSocialAction(ch.id, 'post')}>Posting</button>
                    <button type="button" className="chip-btn" onClick={() => onSocialAction(ch.id, 'buy_followers')}>Suntik 10rb (Rp 2 jt)</button>
                    <button type="button" className="chip-btn danger" onClick={() => onSocialAction(ch.id, 'troll_celeb')}>Senggol Artis</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {section === 'crime' && (
        <>
          <div className="native-section-bar danger">JALUR GELAP (1×/THN · KETANGKAP = SIDANG!)</div>
          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('maling_rumah')}>
              <div className="action-left">
                <GameIcon name="gem" size={34} />
                <div>
                  <div className="action-name">Bobol Rumah Mewah (Puzzle 6×6)</div>
                  <div className="action-desc">Gasak brankas Rp 4–12 jt sambil hindari satpam!</div>
                </div>
              </div>
              <span className="row-badge risk">Mainkan</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('calo_tiket')}>
              <div className="action-left">
                <GameIcon name="crime" size={34} />
                <div>
                  <div className="action-name">Jadi Calo Tiket Konser / SIM</div>
                  <div className="action-desc">Cuan Rp 1,5–4 jt · 40% risiko diciduk &amp; sidang!</div>
                </div>
              </div>
              <span className="row-badge risk">Risiko</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('arisan_bodong')}>
              <div className="action-left">
                <GameIcon name="crime" size={34} />
                <div>
                  <div className="action-name">Buka Skema Arisan Bodong</div>
                  <div className="action-desc">Cuan Rp 10–24 jt · 52% risiko digrebek (Tuntutan 4 thn).</div>
                </div>
              </div>
              <span className="row-badge risk">Tinggi</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('korupsi_proyek')}>
              <div className="action-left">
                <GameIcon name="court" size={34} />
                <div>
                  <div className="action-name">Mark-Up &amp; Suap Proyek</div>
                  <div className="action-desc">Khusus pekerja kantor/publik · Cuan Rp 25–75 jt, 48% OTT KPK!</div>
                </div>
              </div>
              <span className="row-badge risk">Ekstrem</span>
            </button>
          </div>
        </>
      )}

      {section === 'casino' && (
        <>
          <div className="native-section-bar danger">JUDI ONLINE (SIMULASI — AWAS RUNGKAD!)</div>
          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('judol_slots')}>
              <div className="action-left">
                <GameIcon name="slots" size={34} />
                <div>
                  <div className="action-name">Slot Gacor 777 (Visual 3-Reel)</div>
                  <div className="action-desc">Mahkota 15x, Berlian 8x, 777 6x — bandar selalu unggul jangka panjang!</div>
                </div>
              </div>
              <span className="row-badge risk">Mainkan</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('judol_crash')}>
              <div className="action-left">
                <GameIcon name="rocket" size={34} />
                <div>
                  <div className="action-name">Roket Spaceman / Crash (Live)</div>
                  <div className="action-desc">Tarik Cuan sebelum roket tiba-tiba meledak!</div>
                </div>
              </div>
              <span className="row-badge risk">Mainkan</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('judol_dice')}>
              <div className="action-left">
                <GameIcon name="dice" size={34} />
                <div>
                  <div className="action-name">Dadu Koprok / Sic Bo (3 Dadu)</div>
                  <div className="action-desc">Pasang Besar/Kecil/Genap/Ganjil (2x) atau Triple (12x)!</div>
                </div>
              </div>
              <span className="row-badge risk">Mainkan</span>
            </button>
          </div>

          <div className="native-section-bar">KASINO VIP, LOTRE &amp; LELANG GELAP</div>
          <div className="native-list">
            <button type="button" className="native-row" onClick={() => onAction('blackjack')}>
              <div className="action-left">
                <GameIcon name="cards" size={34} />
                <div>
                  <div className="action-name">Meja Blackjack 21 (Kartu Visual)</div>
                  <div className="action-desc">Hit, Stand, atau Double Down lawan dealer.</div>
                </div>
              </div>
              <span className="row-badge gain">Mainkan</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('lotre')}>
              <div className="action-left">
                <GameIcon name="lottery" size={34} />
                <div>
                  <div className="action-name">Undian Jackpot Nasional</div>
                  <div className="action-desc">Hadiah utama Rp 250 juta untuk yang beruntung!</div>
                </div>
              </div>
              <span className="row-badge tabular">Rp 500 rb</span>
            </button>
            <button type="button" className="native-row" onClick={() => onAction('lelang_gelap')}>
              <div className="action-left">
                <GameIcon name="gem" size={34} />
                <div>
                  <div className="action-name">Lelang Pasar Gelap</div>
                  <div className="action-desc">Buru barang antik langka — kalau ASLI nilainya 2x lipat!</div>
                </div>
              </div>
              <span className="row-badge risk">Lelang</span>
            </button>
          </div>
        </>
      )}

      {section === 'pets' && (
        <>
          {state.pets.length > 0 && (
            <>
              <div className="native-section-bar">PELIHARAANMU ({state.pets.length})</div>
              <div className="native-list">
                {state.pets.map((p) => (
                  <div key={p.id} className="native-row">
                    <div className="action-left">
                      <GameIcon name="pet" size={34} />
                      <div>
                        <div className="action-name">{p.name} ({p.species})</div>
                        <div className="action-desc tabular">Umur {p.age} thn · Sehat {p.health}% · Bahagia {p.happiness}%</div>
                      </div>
                    </div>
                    <button type="button" className="chip-btn" onClick={() => onPlayPet(p.id)}>Ajak Main</button>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="native-section-bar">ADOPSI HEWAN BARU</div>
          <div className="native-list">
            {PET_CATALOG.map((cat, idx) => (
              <button key={cat.species} type="button" className="native-row" onClick={() => onAdoptPet(idx)}>
                <div className="action-left">
                  <GameIcon name="pet" size={34} />
                  <div>
                    <div className="action-name">{cat.species}</div>
                    <div className="action-desc">{cat.desc}</div>
                  </div>
                </div>
                <span className="row-badge tabular">{formatRp(cat.price)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {section === 'emigrate' && (
        <div className="native-list">
          {CITIES.map((c) => {
            const here = c.id === state.cityId;
            return (
              <button key={c.id} type="button" className="native-row" disabled={here} onClick={() => onEmigrate(c.id)}>
                <div className="action-left">
                  <GameIcon name="globe" size={34} />
                  <div>
                    <div className="action-name">
                      {c.name}, {c.country} {here ? '(Domisili)' : ''}
                    </div>
                    <div className="action-desc">
                      Gaji {c.salaryMult}x · Biaya {c.costMult}x {c.abroad ? '· Min Pintar 55%' : ''}
                    </div>
                  </div>
                </div>
                <span className={`row-badge tabular ${here ? 'gain' : ''}`}>{here ? 'Aktif' : formatRp(c.moveCost)}</span>
              </button>
            );
          })}
        </div>
      )}

      {section === 'love' && (
        <div className="native-list">
          <button type="button" className="native-row" onClick={() => onAction('temusapa')}>
            <div className="action-left">
              <GameIcon name="love" size={34} />
              <div>
                <div className="action-name">Kencan Kilat (TemuSapa)</div>
                <div className="action-desc">Cari pasangan baru — siap-siap jadian atau di-ghosting.</div>
              </div>
            </div>
            <span className="row-badge tabular">Rp 200 rb</span>
          </button>
          <button type="button" className="native-row" onClick={() => onAction('side_hustle')}>
            <div className="action-left">
              <GameIcon name="hustle" size={34} />
              <div>
                <div className="action-name">{state.hasSideHustle ? 'Lembur Side Hustle' : 'Buka Side Hustle Freelance'}</div>
                <div className="action-desc">
                  {state.hasSideHustle ? 'Proyek kilat +Rp 850 rb (Sehat -6, Bahagia -3).' : 'Passive +Rp 6,0 jt/tahun tambahan di luar gaji utama.'}
                </div>
              </div>
            </div>
            <span className="row-badge gain">Cuan</span>
          </button>
        </div>
      )}
    </div>
  );
};

/* ================= RELASI NPC TAB ================= */
export const RelationsTab: React.FC<{
  state: CharacterState;
  onInteract: (npcId: string, action: NpcActionId) => void;
  onFindPartner: () => void;
}> = ({ state, onInteract, onFindPartner }) => {
  const living = state.npcs.filter((n) => n.alive);
  const hasPartner = living.some(
    (n) => n.role === 'pdkt' || n.role === 'pacar' || n.role === 'tunangan' || n.role === 'pasangan'
  );

  return (
    <div className="native-tab">
      <div className="native-banner-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <GameIcon name="relations" size={34} />
          <div>
            <h2 className="native-tab-title">Relasi &amp; Keluarga</h2>
            <p className="native-tab-sub">{FAMILY_STRUCTURES[state.familyStructure ?? 'lengkap']?.label}</p>
          </div>
        </div>
        {state.age >= 18 && !hasPartner && state.prisonYearsLeft === 0 && (
          <button type="button" className="chip-btn active-chip" onClick={onFindPartner} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <UserPlus size={14} /> Cari Pacar
          </button>
        )}
      </div>

      <div className="native-list">
        {living.map((npc) => {
          const barColor = npc.relation < 35 ? '#C62828' : npc.relation < 65 ? '#D97706' : '#16A34A';
          const npcPortrait = npc.portrait ?? defaultPortrait(npc.gender);
          return (
            <div key={npc.id} className="native-block-row">
              <div className="npc-top">
                <div className="npc-id">
                  <div className="npc-portrait-frame">
                    <PerakitPortrait
                      config={npcPortrait}
                      age={npc.age}
                      mood={npc.conflictFlag ? 'stressed' : npc.relation >= 65 ? 'happy' : npc.relation < 35 ? 'stressed' : 'neutral'}
                      size={48}
                      bg="#FAF3E3"
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="action-name" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span>{npc.name}</span>
                      {npc.conflictFlag && <span className="row-badge risk" style={{ fontSize: 9.5, padding: '1px 5px' }}>KONFLIK</span>}
                    </div>
                    <div className="action-desc">
                      {npc.roleLabel} · {npc.age} thn · Ultah Bln {npc.birthdayMonth ?? 1}
                    </div>
                  </div>
                </div>
                <span className="tabular" style={{ fontSize: 13, fontWeight: 800, color: barColor }}>
                  {npc.relation}%
                </span>
              </div>

              <div className="chunky-bar-track" style={{ margin: '6px 0 5px' }}>
                <div className="chunky-bar-fill" style={{ width: `${npc.relation}%`, background: barColor }} />
              </div>

              {/* P1-2 Trust, Respect, Need & Memory */}
              <div className="npc-meta-pills tabular">
                <span>Percaya: <strong>{npc.trust ?? npc.relation}%</strong></span>
                <span>Respek: <strong>{npc.respect ?? npc.relation}%</strong></span>
                {(npc.yearsIgnored ?? 0) > 0 && (
                  <span style={{ color: '#C62828' }}>Diabaikan {npc.yearsIgnored} thn</span>
                )}
              </div>
              {npc.need && (
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginBottom: 4 }}>
                  Kebutuhan: <em>{npc.need}</em>
                </div>
              )}
              {(npc.memory?.length ?? 0) > 0 && (
                <div className="npc-memory-line">
                  Memori: {npc.memory[0]}
                </div>
              )}

              <div className="npc-actions">
                <button type="button" className="chip-btn" onClick={() => onInteract(npc.id, 'ngobrol')}>
                  {state.age < 5 ? 'Bercanda' : 'Ngobrol'}
                </button>
                {state.age >= 8 && (
                  <button type="button" className="chip-btn" onClick={() => onInteract(npc.id, 'curhat')}>
                    Curhat
                  </button>
                )}
                {state.age >= 6 && (
                  <button type="button" className="chip-btn" onClick={() => onInteract(npc.id, 'ajak_jalan')}>
                    Ajak Jalan
                  </button>
                )}
                {state.age >= 7 && npc.role !== 'anak' && (
                  <button type="button" className="chip-btn" onClick={() => onInteract(npc.id, 'minta_bantuan')}>
                    Minta Bantuan
                  </button>
                )}
                {state.age >= 12 && (
                  <button type="button" className="chip-btn" onClick={() => onInteract(npc.id, 'kirim_duit')}>
                    {state.age < 18 ? 'Hadiah 100rb' : 'Hadiah 1jt'}
                  </button>
                )}
                {(npc.conflictFlag || npc.relation < 55) && (
                  <button type="button" className="chip-btn active-chip" onClick={() => onInteract(npc.id, 'minta_maaf')}>
                    Minta Maaf
                  </button>
                )}
                {npc.role === 'pdkt' && state.age >= 18 && (
                  <button type="button" className="chip-btn active-chip" onClick={() => onInteract(npc.id, 'tembak')}>
                    Tembak Pacaran
                  </button>
                )}
                {npc.role === 'pacar' && state.age >= 19 && (
                  <button type="button" className="chip-btn active-chip" onClick={() => onInteract(npc.id, 'tunangan')}>
                    Tunangan
                  </button>
                )}
                {npc.role === 'tunangan' && state.age >= 19 && (
                  <button type="button" className="chip-btn active-chip" onClick={() => onInteract(npc.id, 'lamar')}>
                    Menikah
                  </button>
                )}
                {npc.role === 'pasangan' && (
                  <button type="button" className="chip-btn active-chip" onClick={() => onInteract(npc.id, 'punya_anak')}>
                    Punya Anak
                  </button>
                )}
                {state.age >= 10 && (
                  <button type="button" className="chip-btn danger" onClick={() => onInteract(npc.id, 'ribut')}>
                    Berantem
                  </button>
                )}
                {(npc.role === 'pdkt' || npc.role === 'pacar' || npc.role === 'tunangan') && (
                  <button type="button" className="chip-btn danger" onClick={() => onInteract(npc.id, 'putus')}>
                    Putusin
                  </button>
                )}
                {npc.role === 'pasangan' && (
                  <button type="button" className="chip-btn danger" onClick={() => onInteract(npc.id, 'cerai')}>
                    Cerai
                  </button>
                )}
                {state.age >= 20 && npc.role !== 'anak' && (
                  <button type="button" className="chip-btn danger" onClick={() => onInteract(npc.id, 'somasi')}>
                    Somasi
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ================= ASET, INDEX USA & PROPERTY HUB ================= */
type AssetSubTab = 'market' | 'property' | 'garage';

export const AssetsTab: React.FC<{
  state: CharacterState;
  onBuyProperty: (defId: string, useKpr: boolean) => void;
  onRenovateProperty: (propId: string) => void;
  onSellProperty: (propId: string) => void;
  onSellCollectible: (colId: string) => void;
  onBuyVehicle: (vehId: string) => void;
  onTradeInv: (invId: string, act: 'buy' | 'sell', units: number) => void;
  onLaunchLiveTrade: (invId: string, mode?: 'spot' | 'futures') => void;
  onMarketIntel: (act: 'analis_legal' | 'insider_tip') => void;
  onBorrowPinjol: (amt: number) => void;
  onRepayDebt: () => void;
  onOpenLedger: () => void;
  onSetLifestyle: (tier: LifestyleTier) => void;
  onContributePension: (amount: number) => void;
}> = ({
  state,
  onBuyProperty,
  onRenovateProperty,
  onSellProperty,
  onSellCollectible,
  onBuyVehicle,
  onTradeInv,
  onLaunchLiveTrade,
  onMarketIntel,
  onBorrowPinjol,
  onRepayDebt,
  onOpenLedger,
  onSetLifestyle,
  onContributePension,
}) => {
  const [subTab, setSubTab] = useState<AssetSubTab>('market');
  const [assetFilter, setAssetFilter] = useState<'all' | AssetClass>('all');
  const [expandedInv, setExpandedInv] = useState<string | null>('bbca');
  const [orderQty, setOrderQty] = useState<number>(1);

  if (state.age < 15) {
    const tier = FAMILY_TIERS[state.familyTier];
    const struct = FAMILY_STRUCTURES[state.familyStructure ?? 'lengkap'];
    return (
      <div className="native-tab">
        <div className="native-banner-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name="assets" size={34} />
            <div>
              <h2 className="native-tab-title">Celengan &amp; Ekonomi Keluarga</h2>
              <p className="native-tab-sub">Umur {state.age} tahun — belum cukup umur buka rekening investasi.</p>
            </div>
          </div>
        </div>

        <div className="native-box">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <div className="meta-lbl">Isi Celengan</div>
              <div className="tabular meta-val gain">{formatRp(state.cash)}</div>
            </div>
            <div>
              <div className="meta-lbl">Penghasilan Tahunan</div>
              <div className="tabular meta-val">Rp 0 (Masih Sekolah)</div>
            </div>
          </div>
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-game)' }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink)' }}>{tier.label}</div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
              {struct.label} · {tier.desc}
            </div>
          </div>
        </div>

        <div className="native-info-strip">
          Pasar Saham RI, Index USA (S&amp;P 500, Nasdaq), &amp; Kripto terbuka mulai umur <strong>15 tahun</strong>. Properti, KPR &amp; Kendaraan terbuka umur <strong>18 tahun</strong>.
        </div>
      </div>
    );
  }

  const netWorth = calculateNetWorth(state);
  const portfolioVal = totalInvestmentValue(state);
  const passiveRent = state.properties.reduce(
    (sum, p) => sum + (p.rentedOut ? p.annualRent : 0) - p.annualUpkeep - (p.mortgageRemaining > 0 ? p.annualMortgagePayment : 0),
    0
  );
  const filteredInv = INVESTMENTS.filter((i) => assetFilter === 'all' || i.assetClass === assetFilter);

  return (
    <div className="native-tab">
      <div className="native-banner-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <GameIcon name="assets" size={34} />
          <div>
            <h2 className="native-tab-title">Aset, Bursa &amp; Properti</h2>
            <p className="native-tab-sub">Saham RI, Index USA, Kripto, KPR &amp; Garasi.</p>
          </div>
        </div>
      </div>

      <div className="native-box" style={{ borderBottom: '1px solid var(--border-game)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div>
            <div className="meta-lbl">Kekayaan Bersih</div>
            <div className={`tabular meta-val ${netWorth < 0 ? 'loss' : ''}`}>{formatRp(netWorth)}</div>
          </div>
          <div>
            <div className="meta-lbl">Portofolio</div>
            <div className="tabular meta-val" style={{ color: '#1D4ED8' }}>{formatRp(portfolioVal)}</div>
          </div>
          <div>
            <div className="meta-lbl">Kas Sewa/thn</div>
            <div className={`tabular meta-val ${passiveRent >= 0 ? 'gain' : 'loss'}`}>
              {passiveRent >= 0 ? '+' : ''}
              {formatRp(passiveRent)}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 9, paddingTop: 9, borderTop: '1px solid var(--border-game)', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="chip-btn active-chip" onClick={onOpenLedger}>
            Laporan Arus Kas
          </button>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {(['hemat', 'standar', 'nyaman', 'mewah'] as LifestyleTier[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`chip-btn ${state.lifestyle === t ? 'active-chip' : ''}`}
                style={{ minHeight: 26, padding: '2px 7px', fontSize: 10.5, textTransform: 'capitalize' }}
                onClick={() => onSetLifestyle(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        {state.age >= 18 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, padding: '6px 9px', borderRadius: 8, background: '#FAF6EF', border: '1px solid var(--border-game)', fontSize: 11.5 }}>
            <div>
              <strong>DPLK Pensiun:</strong> <span className="tabular">{formatRp(state.pensionFundBalance ?? 0)}</span>
            </div>
            <button type="button" className="chip-btn" style={{ minHeight: 25, padding: '2px 8px', fontSize: 10.5 }} onClick={() => onContributePension(5_000_000)}>
              +Setor 5 jt
            </button>
          </div>
        )}
        {state.debt > 0 && (
          <div className="debt-strip">
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#991B1B' }}>Utang Pinjol (Bunga 35%/thn)</div>
              <div className="tabular" style={{ fontSize: 13.5, fontWeight: 900, color: '#C62828' }}>{formatRp(state.debt)}</div>
            </div>
            <button type="button" className="btn-danger" style={{ width: 'auto', minHeight: 34, padding: '6px 12px', fontSize: 12 }} onClick={onRepayDebt}>
              Bayar
            </button>
          </div>
        )}
      </div>

      <div className="game-tabs-bar" role="tablist">
        {(
          [
            { id: 'market', label: 'Bursa & USA' },
            { id: 'property', label: 'Properti & KPR' },
            { id: 'garage', label: 'Garasi & Pinjol' },
          ] as Array<{ id: AssetSubTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            className={`game-tab-item ${subTab === t.id ? 'active' : ''}`}
            onClick={() => setSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'market' && (
        <div>
          <div className={`macro-strip ${state.marketNews.tone}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800 }}>
                <Newspaper size={13} /> BERITA MAKRO {state.year}
              </span>
              <span className="tabular" style={{ fontSize: 10.5, fontWeight: 900 }}>
                {state.marketNews.tone === 'bull' ? 'BULLISH' : state.marketNews.tone === 'bear' ? 'BEARISH' : 'CAMPURAN'}
              </span>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>{state.marketNews.headline}</div>
            <div style={{ fontSize: 12, color: '#334155', marginTop: 1 }}>{state.marketNews.detail}</div>
          </div>

          {state.insiderTip && (
            <div className="insider-tip-banner" style={{ borderRadius: 0, margin: 0 }}>
              <Eye size={15} />
              <span>{state.insiderTip.label}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: '10px 12px 6px', background: '#FFFFFF' }}>
            <button type="button" className="mini-tool-btn primary" onClick={() => onLaunchLiveTrade(expandedInv ?? 'btc', 'futures')}>
              <CandlestickChart size={15} />
              <span>Trading Futures</span>
              <small>Long/Short 20x</small>
            </button>
            <button type="button" className="mini-tool-btn" onClick={() => onMarketIntel('analis_legal')}>
              <LineChart size={15} />
              <span>Analis Legal</span>
              <small>Rp 2,5 jt</small>
            </button>
            <button type="button" className="mini-tool-btn shady" onClick={() => onMarketIntel('insider_tip')}>
              <Eye size={15} />
              <span>Info Ordal</span>
              <small>Rp 5 jt · A1</small>
            </button>
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', padding: '6px 12px 10px', background: '#FFFFFF', borderBottom: '1px solid var(--border-game)' }}>
            {(
              [
                { id: 'all', label: `Semua (${INVESTMENTS.length})` },
                { id: 'saham', label: 'Saham RI' },
                { id: 'usa', label: 'Index USA' },
                { id: 'kripto', label: 'Kripto' },
                { id: 'obligasi', label: 'SBN' },
                { id: 'komoditas', label: 'Emas' },
              ] as Array<{ id: 'all' | AssetClass; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip-btn ${assetFilter === f.id ? 'active-chip' : ''}`}
                style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                onClick={() => setAssetFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="native-list">
            {filteredInv.map((inv) => {
              const price = state.marketPrices[inv.id] ?? inv.basePrice;
              const hist = state.priceHistory[inv.id] ?? [inv.basePrice, price];
              const prevPrice = hist.length >= 2 ? hist[hist.length - 2] : inv.basePrice;
              const yoyPct = ((price - prevPrice) / Math.max(1, prevPrice)) * 100;
              const holding = state.investments[inv.id] ?? { units: 0, avgCost: 0 };
              const unrealized = holding.units > 0 ? (price - holding.avgCost) * holding.units : 0;
              const isOpen = expandedInv === inv.id;
              const maxBuy = Math.max(0, Math.floor(state.cash / Math.max(1, price)));

              return (
                <div key={inv.id} className={`asset-row-wrap ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="native-row"
                    style={{ borderBottom: 'none' }}
                    onClick={() => {
                      setExpandedInv(isOpen ? null : inv.id);
                      setOrderQty(1);
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`ticker-pill ${inv.assetClass}`}>{inv.ticker}</span>
                        <span className="action-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {inv.name}
                        </span>
                      </div>
                      <div className="action-desc" style={{ marginTop: 2 }}>
                        {inv.dividendYield > 0 ? `Yield ${(inv.dividendYield * 100).toFixed(1)}%/thn · ` : ''}
                        {holding.units > 0 ? (
                          <strong style={{ color: unrealized >= 0 ? '#15803D' : '#C62828' }}>
                            Punya {holding.units}u ({unrealized >= 0 ? '+' : '-'}
                            {formatRp(Math.abs(unrealized))})
                          </strong>
                        ) : (
                          inv.desc
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <SparklineSvg data={hist} positive={yoyPct >= 0} />
                      <div style={{ textAlign: 'right', minWidth: 72 }}>
                        <div className="tabular" style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)' }}>
                          {formatRp(price)}
                        </div>
                        <div className="tabular" style={{ fontSize: 11, fontWeight: 800, color: yoyPct >= 0 ? '#15803D' : '#C62828' }}>
                          {yoyPct >= 0 ? '+' : ''}
                          {yoyPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="order-ticket">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>
                          Order: <strong className="tabular">{orderQty} unit</strong>
                        </span>
                        <span className="tabular" style={{ fontSize: 12, fontWeight: 800 }}>
                          Total: {formatRp(orderQty * price)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={Math.max(10, maxBuy, holding.units)}
                        value={orderQty}
                        onChange={(e) => setOrderQty(Number(e.target.value))}
                        style={{ width: '100%', marginBottom: 8 }}
                      />
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 9 }}>
                        {[
                          { label: '1u', val: 1 },
                          { label: '5u', val: 5 },
                          { label: '25%', val: Math.max(1, Math.floor(maxBuy * 0.25)) },
                          { label: '50%', val: Math.max(1, Math.floor(maxBuy * 0.5)) },
                          { label: 'Max', val: Math.max(1, maxBuy) },
                        ].map((q) => (
                          <button key={q.label} type="button" className="chip-btn" style={{ minHeight: 27, padding: '2px 9px', fontSize: 11 }} onClick={() => setOrderQty(q.val)}>
                            {q.label}
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: holding.units > 0 ? '1fr 1fr auto' : '1fr auto', gap: 7 }}>
                        <button type="button" className="btn-primary" style={{ minHeight: 38, fontSize: 13 }} onClick={() => onTradeInv(inv.id, 'buy', orderQty)}>
                          <TrendingUp size={15} /> Beli {orderQty}
                        </button>
                        {holding.units > 0 && (
                          <button type="button" className="btn-danger" style={{ minHeight: 38, fontSize: 13 }} onClick={() => onTradeInv(inv.id, 'sell', Math.min(holding.units, orderQty))}>
                            <TrendingDown size={15} /> Jual {Math.min(holding.units, orderQty)}
                          </button>
                        )}
                        <button type="button" className="btn-amber" style={{ minHeight: 38, width: 'auto', paddingInline: 11, fontSize: 12 }} onClick={() => onLaunchLiveTrade(inv.id, 'futures')} title="Trading Futures (Long/Short)">
                          <CandlestickChart size={15} /> Futures
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'property' && (
        <div>
          {state.age < 18 ? (
            <div className="native-info-strip">Properti &amp; KPR terbuka setelah genap 18 tahun (punya KTP dewasa).</div>
          ) : (
            <>
              {state.properties.length > 0 && (
                <>
                  <div className="native-section-bar">PROPERTI MILIKMU ({state.properties.length})</div>
                  <div className="native-list">
                    {state.properties.map((p) => {
                      const renoCost = Math.round(p.currentValue * 0.12);
                      return (
                        <div key={p.id} className="native-block-row">
                          <div className="action-left" style={{ marginBottom: 6 }}>
                            <GameIcon name="house" size={34} />
                            <div>
                              <div className="action-name">{p.name}</div>
                              <div className="action-desc tabular">
                                Nilai {formatRp(p.currentValue)} · Sewa +{formatRp(p.annualRent)}/thn · {p.tenantName ?? 'Kosong'}
                              </div>
                            </div>
                          </div>
                          <div className="chunky-bar-track" style={{ margin: '6px 0' }}>
                            <div className="chunky-bar-fill" style={{ width: `${p.condition}%`, background: p.condition < 50 ? '#C62828' : '#16A34A' }} />
                          </div>
                          <div className="npc-actions">
                            <button type="button" className="chip-btn" onClick={() => onRenovateProperty(p.id)}>
                              <Hammer size={12} style={{ verticalAlign: -1, marginRight: 4 }} /> Renovasi ({formatRp(renoCost)})
                            </button>
                            <button type="button" className="chip-btn danger" onClick={() => onSellProperty(p.id)}>
                              Jual ({formatRp(Math.max(0, p.currentValue - p.mortgageRemaining))})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="native-section-bar">PASAR PROPERTI (TUNAI ATAU KPR DP 20%)</div>
              <div className="native-list">
                {PROPERTIES.map((p) => {
                  const dp = Math.round(p.price * 0.2);
                  return (
                    <div key={p.id} className="native-block-row">
                      <div className="action-left" style={{ marginBottom: 8 }}>
                        <GameIcon name="house" size={34} />
                        <div>
                          <div className="action-name">{p.name}</div>
                          <div className="action-desc">Sewa +{formatRp(p.annualRent)}/thn · {p.desc}</div>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                        <button type="button" className="chip-btn active-chip" onClick={() => onBuyProperty(p.id, false)}>
                          Tunai {formatRp(p.price)}
                        </button>
                        <button type="button" className="chip-btn" onClick={() => onBuyProperty(p.id, true)}>
                          KPR DP {formatRp(dp)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'garage' && (
        <div>
          {state.collectibles.length > 0 && (
            <>
              <div className="native-section-bar">KOLEKSI PASAR GELAP ({state.collectibles.length})</div>
              <div className="native-list">
                {state.collectibles.map((c) => (
                  <div key={c.id} className="native-row">
                    <div className="action-left">
                      <GameIcon name="gem" size={34} />
                      <div>
                        <div className="action-name">{c.name} ({c.authentic ? 'ASLI' : 'KW'})</div>
                        <div className="action-desc tabular">Beli {formatRp(c.boughtAt)} · Nilai {formatRp(c.currentValue)}</div>
                      </div>
                    </div>
                    <button type="button" className="chip-btn" onClick={() => onSellCollectible(c.id)}>Jual</button>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="native-section-bar">GARASI &amp; KENDARAAN</div>
          <div className="native-list">
            {VEHICLES.map((v) => {
              const owned = state.vehicles.includes(v.id);
              return (
                <button key={v.id} type="button" className="native-row" disabled={owned || state.age < 17} onClick={() => onBuyVehicle(v.id)}>
                  <div className="action-left">
                    <GameIcon name="car" size={34} />
                    <div>
                      <div className="action-name">{v.name} {owned ? '(Dimiliki)' : ''}</div>
                      <div className="action-desc">{v.desc}</div>
                    </div>
                  </div>
                  <span className={`row-badge tabular ${owned ? 'gain' : ''}`}>{owned ? 'Di Garasi' : formatRp(v.price)}</span>
                </button>
              );
            })}
          </div>

          {state.age >= 18 && (
            <>
              <div className="native-section-bar danger">PINJAMAN ONLINE KILAT (DARURAT)</div>
              <div className="native-list">
                <button type="button" className="native-row" onClick={() => onBorrowPinjol(10_000_000)}>
                  <div className="action-left">
                    <GameIcon name="pinjol" size={34} />
                    <div>
                      <div className="action-name">Pinjam Rp 10 Juta Cair 5 Menit</div>
                      <div className="action-desc">Bunga 35%/tahun! Bayar cepat sebelum membengkak.</div>
                    </div>
                  </div>
                  <span className="row-badge risk">+Rp 10 jt</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
