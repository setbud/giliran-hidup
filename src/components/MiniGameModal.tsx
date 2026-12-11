import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  Crown,
  Dices,
  DoorOpen,
  Eye,
  EyeOff,
  Flame,
  Gem,
  Heart,
  MessageCircle,
  Radio,
  Rocket,
  ShieldAlert,
  Sparkles,
  Timer,
  TrendingDown,
  TrendingUp,
  User,
  XCircle,
  Zap,
} from 'lucide-react';
import { EXAMS, formatCompactNum, formatRp } from '../engine/data/world';
import { randomPortrait } from '../engine/portrait';
import { CharacterState, MiniGameKind, PendingTrial } from '../engine/types';
import { PerakitPortrait } from './PerakitPortrait';

export interface MiniGameOutcome {
  won: boolean;
  tier: 'fail' | 'pass' | 'ace';
  summary: string;
  logTag?: string;
  logCategory?: 'career' | 'viral' | 'drama' | 'money' | 'life' | 'crime';
  flag?: string;
  cashDelta?: number;
  viralDelta?: number;
  followersDelta?: number;
  pintarDelta?: number;
  bahagiaDelta?: number;
  karmaDelta?: number;
  salaryBoostPct?: number;
  escapedPrison?: boolean;
  addPrisonYears?: number;
  triggerTrial?: PendingTrial;
  unlockSimC?: boolean;
  passCpns?: boolean;
}

interface MiniGameModalProps {
  miniGame: MiniGameKind | null;
  character: CharacterState;
  onFinish: (outcome: MiniGameOutcome) => void;
}

/* ============================================================================
   1. VISUAL STUDIO: "LIVE BALAS NETIZEN" (Interactive Livestream Mini-Game)
   ============================================================================ */
type NetizenAction = 'reply' | 'roast' | 'ignore' | 'block';

interface NetizenComment {
  id: string;
  user: string;
  badge: 'Pembeli' | 'Fans' | 'Haters' | 'Bot Spam' | 'Brand' | 'Kepo';
  avatarBg: string;
  text: string;
  best: NetizenAction;
  alt?: NetizenAction;
  payout: number;
  viewersBoost: number;
  followersBoost: number;
  successNote: string;
  failNote: string;
}

const NETIZEN_POOL: NetizenComment[] = [
  {
    id: 'n1',
    user: '@dina_jkt',
    badge: 'Pembeli',
    avatarBg: '#0F7E52',
    text: 'Kak bahannya adem nggak? Kalau ready aku langsung checkout 3 pcs sekarang!',
    best: 'reply',
    payout: 650_000,
    viewersBoost: 420,
    followersBoost: 320,
    successNote: '@dina_jkt checkout 3 pcs! +Rp 650 rb',
    failNote: 'Pembeli kecewa & batal checkout!',
  },
  {
    id: 'n2',
    user: '@maxwin_gacor88',
    badge: 'Bot Spam',
    avatarBg: '#991B1B',
    text: 'LINK SLOT GACOR ANTI RUNGKAD KLIK PROFIL SEKARANG BONUS 200%!!',
    best: 'block',
    payout: 180_000,
    viewersBoost: 150,
    followersBoost: 110,
    successNote: 'Bot judol langsung kena tendang moderator!',
    failNote: 'Spam judol bikin penonton kabur!',
  },
  {
    id: 'n3',
    user: '@julid_abadi',
    badge: 'Haters',
    avatarBg: '#C2410C',
    text: 'Alah palingan barang KW, modal tampang doang gaya-gayaan jadi sultan wkwk',
    best: 'roast',
    alt: 'ignore',
    payout: 520_000,
    viewersBoost: 1_250,
    followersBoost: 1_450,
    successNote: 'Klip roastinganmu langsung masuk FYP! Penonton meledak!',
    failNote: 'Salah respon, kolom chat malah ricuh!',
  },
  {
    id: 'n4',
    user: '@bagas_bdg',
    badge: 'Pembeli',
    avatarBg: '#1D4ED8',
    text: 'Ukuran XL warna hitam masih ada kak? Kirim ke Bandung bisa instan?',
    best: 'reply',
    payout: 720_000,
    viewersBoost: 390,
    followersBoost: 280,
    successNote: '@bagas_bdg borong + sawer mawar!',
    failNote: '@bagas_bdg pindah ke toko sebelah...',
  },
  {
    id: 'n5',
    user: '@dana_kilat_ktp',
    badge: 'Bot Spam',
    avatarBg: '#7F1D1D',
    text: 'BUTUH DANA CEPAT 50 JUTA TANPA SLIP GAJI? CHAT WA DI BIO!!',
    best: 'block',
    payout: 200_000,
    viewersBoost: 180,
    followersBoost: 90,
    successNote: 'Spam pinjol ilegal dibersihkan cepat!',
    failNote: 'Akunmu hampir kena peringatan platform!',
  },
  {
    id: 'n6',
    user: '@marketing_kopi',
    badge: 'Brand',
    avatarBg: '#7C3AED',
    text: 'Halo kak! Tim brand Kopi Senja lagi nonton, boleh minta kontak buat deal endorse?',
    best: 'reply',
    payout: 1_450_000,
    viewersBoost: 950,
    followersBoost: 700,
    successNote: 'Deal kilat Kopi Senja masuk DM! +Rp 1,45 jt',
    failNote: 'Kesempatan endorse mahal melayang!',
  },
  {
    id: 'n7',
    user: '@akun_kosong99',
    badge: 'Haters',
    avatarBg: '#B45309',
    text: 'Suaranya cempreng banget sumpah, mending tutup live tidur aja deh!',
    best: 'roast',
    alt: 'ignore',
    payout: 480_000,
    viewersBoost: 1_100,
    followersBoost: 1_300,
    successNote: 'Netizen ngakak parah dengar balasan pedasmu!',
    failNote: 'Haters malah dapat panggung!',
  },
  {
    id: 'n8',
    user: '@rani_sby',
    badge: 'Fans',
    avatarBg: '#0D9488',
    text: 'Nonton dari tahun lalu kak! Spill dong tips biar mental kuat hadapi netizen!',
    best: 'reply',
    payout: 550_000,
    viewersBoost: 620,
    followersBoost: 540,
    successNote: '@rani_sby kirim gift Paus Emas!',
    failNote: 'Fans setia kecewa berat & unfollow!',
  },
  {
    id: 'n9',
    user: '@tante_netizen',
    badge: 'Kepo',
    avatarBg: '#9A3412',
    text: 'Umur segini masih sibuk live, kapan nikah? Temenmu udah punya anak dua tuh!',
    best: 'roast',
    alt: 'ignore',
    payout: 600_000,
    viewersBoost: 1_400,
    followersBoost: 1_650,
    successNote: 'Balasan sarkasmu dipotong jadi Reels viral 500K views!',
    failNote: 'Suasana live jadi canggung banget...',
  },
  {
    id: 'n10',
    user: '@klik_hadiah_gratis',
    badge: 'Bot Spam',
    avatarBg: '#991B1B',
    text: 'SELAMAT ANDA MENANG IPHONE 18 PRO MAX!! KLIK TAUTAN SEKARANG!!',
    best: 'block',
    payout: 180_000,
    viewersBoost: 160,
    followersBoost: 100,
    successNote: 'Link phishing langsung diblokir permanen!',
    failNote: 'Penonton protes banyak link penipuan!',
  },
];

const LiveRushGame: React.FC<{
  rewardBase: number;
  topic?: string;
  character: CharacterState;
  onDone: (o: MiniGameOutcome) => void;
}> = ({ rewardBase, topic, character, onDone }) => {
  const queue = useMemo(() => {
    const copy = [...NETIZEN_POOL];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 8);
  }, []);

  const [idx, setIdx] = useState(0);
  const [hits, setHits] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hype, setHype] = useState(55);
  const [viewers, setViewers] = useState(1_200 + character.stats.viral * 85);
  const [earnedCash, setEarnedCash] = useState(0);
  const [earnedFollowers, setEarnedFollowers] = useState(0);
  const [timeLeft, setTimeLeft] = useState(26);
  const [avatarMood, setAvatarMood] = useState<'happy' | 'neutral' | 'hype' | 'stressed'>('happy');
  const [banner, setBanner] = useState<{ text: string; tone: 'win' | 'roast' | 'bad' } | null>(null);
  const [history, setHistory] = useState<Array<{ user: string; text: string; tag: string }>>([]);
  const [burstKey, setBurstKey] = useState(0);
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const total = queue.length;
  const current = queue[Math.min(idx, total - 1)];

  const finalize = (finalHits: number, finalCash: number, finalFollowers: number, finalHype: number, bestStreak: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const tier = finalHits >= 6 ? 'ace' : finalHits >= 4 ? 'pass' : 'fail';
    const baseBonus = Math.round(rewardBase * (tier === 'ace' ? 0.85 : tier === 'pass' ? 0.45 : 0.1));
    const totalPay = baseBonus + finalCash;
    const vDelta = tier === 'ace' ? 18 : tier === 'pass' ? 10 : -5;
    onDoneRef.current({
      won: tier !== 'fail',
      tier,
      logTag: 'LIVE STUDIO',
      logCategory: tier === 'fail' ? 'drama' : 'viral',
      cashDelta: totalPay,
      viralDelta: vDelta,
      followersDelta: Math.max(0, finalFollowers),
      bahagiaDelta: tier === 'fail' ? -5 : 9,
      summary:
        tier === 'ace'
          ? `LIVE PECAH! Skor ${finalHits}/${total} (Combo x${bestStreak}, Hype ${finalHype}%) · Saweran & checkout ${formatRp(totalPay)} + ${formatCompactNum(finalFollowers)} followers!`
          : tier === 'pass'
          ? `Live seru (${finalHits}/${total})! Cuan bersih ${formatRp(totalPay)} & +${formatCompactNum(finalFollowers)} followers.`
          : `Live sempat ricuh (${finalHits}/${total}). Cuma dapat ${formatRp(totalPay)} — latihan lagi biar makin jago balas netizen!`,
    });
  };

  useEffect(() => {
    const t = window.setInterval(() => {
      if (finishedRef.current || lockedRef.current) {
        window.clearInterval(t);
        return;
      }
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finalize(hits, earnedCash, earnedFollowers, hype, maxCombo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const act = (choice: NetizenAction) => {
    if (finishedRef.current || lockedRef.current) return;
    const isBest = choice === current.best;
    const isAlt = choice === current.alt;
    const ok = isBest || isAlt;

    let nextHits = hits;
    let nextCombo = combo;
    let nextHype = hype;
    let nextCash = earnedCash;
    let nextFol = earnedFollowers;

    if (ok) {
      nextHits += 1;
      nextCombo += 1;
      const mult = isBest ? 1 + Math.min(nextCombo, 5) * 0.2 : 0.5;
      const followerScale = Math.min(3.5, 0.22 + character.stats.viral / 75);
      const gainCash = Math.round(current.payout * mult * followerScale);
      const gainFol = Math.round(current.followersBoost * (isBest ? 1 : 0.35));
      nextCash += gainCash;
      nextFol += gainFol;
      nextHype = Math.min(100, hype + (isBest ? 12 : 4));
      setViewers((v) => v + Math.round(current.viewersBoost * (isBest ? 1 : 0.4)));
      setAvatarMood(choice === 'roast' || nextCombo >= 3 ? 'hype' : 'happy');
      setBanner({
        text: isBest ? current.successNote : 'Aman! Komentar julid dicuekin dengan elegan.',
        tone: choice === 'roast' ? 'roast' : 'win',
      });
      setBurstKey((k) => k + 1);
    } else {
      nextCombo = 0;
      nextHype = Math.max(10, hype - 18);
      setViewers((v) => Math.max(250, v - 480));
      setAvatarMood('stressed');
      setBanner({ text: current.failNote, tone: 'bad' });
    }

    const nextMax = Math.max(maxCombo, nextCombo);
    const labelMap: Record<NetizenAction, string> = {
      reply: 'Dibalas',
      roast: 'Di-Roast!',
      ignore: 'Dicuekin',
      block: 'Diblokir',
    };
    setHistory((h) => [...h.slice(-1), { user: current.user, text: current.text, tag: labelMap[choice] }]);
    setHits(nextHits);
    setCombo(nextCombo);
    setMaxCombo(nextMax);
    setHype(nextHype);
    setEarnedCash(nextCash);
    setEarnedFollowers(nextFol);

    if (idx + 1 >= total) {
      lockedRef.current = true;
      window.setTimeout(() => finalize(nextHits, nextCash, nextFol, nextHype, nextMax), 320);
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div className="live-studio">
      {/* Studio Stage Frame */}
      <div className="live-stage">
        <div className="live-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="live-pill">
              <span className="live-dot" /> LIVE
            </span>
            <span className="live-viewer-pill tabular">
              <Eye size={12} /> {formatCompactNum(viewers)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {combo >= 2 && (
              <span className="live-combo-pill tabular">
                <Flame size={12} /> x{combo}
              </span>
            )}
            <span className={`live-timer-pill tabular ${timeLeft <= 6 ? 'urgent' : ''}`}>
              <Timer size={12} /> {timeLeft}s
            </span>
          </div>
        </div>

        {/* Center Host Avatar + Floating Particles */}
        <div className="live-host-zone">
          <div className={`live-avatar-frame ${avatarMood}`}>
            <PerakitPortrait
              config={character.portrait}
              age={character.age}
              inPrison={character.prisonYearsLeft > 0}
              mood={avatarMood}
              size={70}
              bg="#FAF3E3"
            />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 600 }}>{topic ?? 'Live Balas Netizen'}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
              <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>HYPE STUDIO</span>
              <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: '#34D399' }}>
                {hype}% · {formatRp(earnedCash)}
              </span>
            </div>
            <div className="live-hype-track">
              <div
                className="live-hype-fill"
                style={{
                  width: `${hype}%`,
                  background: hype >= 70 ? '#22C55E' : hype >= 40 ? '#F59E0B' : '#EF4444',
                }}
              />
            </div>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }} className="tabular">
              Komentar {Math.min(idx + 1, total)}/{total} · +{formatCompactNum(earnedFollowers)} followers
            </div>
          </div>

          {/* Animated floating hearts/flames */}
          {burstKey > 0 && (
            <div key={burstKey} className="live-particles" aria-hidden="true">
              <Heart size={15} fill="#F43F5E" color="#F43F5E" className="float-p p1" />
              <Flame size={15} fill="#F59E0B" color="#F59E0B" className="float-p p2" />
              <Sparkles size={14} color="#34D399" className="float-p p3" />
            </div>
          )}
        </div>

        {/* Dynamic Event Toast inside Live Frame */}
        {banner && (
          <div className={`live-toast ${banner.tone}`}>
            {banner.tone === 'roast' ? <Flame size={14} /> : banner.tone === 'win' ? <Sparkles size={14} /> : <XCircle size={14} />}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Recent Chat + Active Netizen Comment */}
        <div className="live-chat-feed">
          {history.map((h, i) => (
            <div key={i} className="live-chat-old">
              <span style={{ fontWeight: 700, color: '#94A3B8' }}>{h.user}:</span> {h.text}{' '}
              <span className="live-chat-tag">{h.tag}</span>
            </div>
          ))}

          <div className="live-chat-active">
            <div className="live-chat-avatar" style={{ background: current.avatarBg }}>
              {current.user.slice(1, 3).toUpperCase()}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 12.5, color: '#F8FAFC' }}>{current.user}</strong>
                <span className={`netizen-badge ${current.badge.toLowerCase().replace(' ', '-')}`}>
                  {current.badge}
                </span>
              </div>
              <p className="live-chat-text">"{current.text}"</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Tactile Studio Action Controls */}
      <div className="live-actions-grid">
        <button type="button" className="live-act-btn reply" onClick={() => act('reply')}>
          <MessageCircle size={17} />
          <span>Balas Ramah</span>
          <small>Pembeli / Fans / Brand</small>
        </button>
        <button type="button" className="live-act-btn roast" onClick={() => act('roast')}>
          <Flame size={17} />
          <span>Roasting Balik!</span>
          <small>Haters / Kepo (Viral!)</small>
        </button>
        <button type="button" className="live-act-btn ignore" onClick={() => act('ignore')}>
          <EyeOff size={17} />
          <span>Cuekin Aja</span>
          <small>Aman buat Julid</small>
        </button>
        <button type="button" className="live-act-btn block" onClick={() => act('block')}>
          <Ban size={17} />
          <span>Blokir Spam</span>
          <small>Bot Judol / Scam</small>
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   2. VISUAL CANDLESTICK: SPOT & FUTURES TRADING (LONG / SHORT + LEVERAGE + LIQUIDATION!)
   ============================================================================ */
interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

const MARKET_BEATS: Array<{ headline: string; drift: number; tone: 'bull' | 'bear' | 'neutral' }> = [
  { headline: 'Dana asing mulai akumulasi perlahan di sesi pembukaan.', drift: 0.024, tone: 'bull' },
  { headline: 'Rumor akuisisi besar bocor! Volume beli melonjak tajam.', drift: 0.052, tone: 'bull' },
  { headline: 'Whale mulai distribusi & aksi ambil untung mendadak!', drift: -0.048, tone: 'bear' },
  { headline: 'Short squeeze! Harga menembus resistance harian!', drift: 0.06, tone: 'bull' },
  { headline: 'Panic selling! Likuidasi berantai membanjiri layar!', drift: -0.058, tone: 'bear' },
  { headline: 'Pasar konsolidasi menunggu rilis suku bunga & inflasi.', drift: 0.004, tone: 'neutral' },
];

type TradeSide = 'long' | 'short';
type TradeLeverage = 1 | 2 | 5 | 10 | 20;

const TradingGame: React.FC<{
  ticker: string;
  name: string;
  startPrice: number;
  capital: number;
  initialMode?: 'spot' | 'futures';
  onDone: (o: MiniGameOutcome) => void;
}> = ({ ticker, name, startPrice, capital, initialMode = 'futures', onDone }) => {
  const MAX_TICKS = 22;
  const safeCapital = Math.max(1_000_000, Math.round(capital));

  const [candles, setCandles] = useState<Candle[]>(() => {
    const init: Candle[] = [];
    let p = startPrice;
    for (let i = 0; i < 6; i++) {
      const ch = (Math.random() * 2 - 1) * 0.028;
      const close = Math.max(Math.round(startPrice * 0.5), Math.round(p * (1 + ch)));
      const high = Math.round(Math.max(p, close) * (1 + Math.random() * 0.015));
      const low = Math.round(Math.min(p, close) * (1 - Math.random() * 0.015));
      init.push({ open: p, high, low, close });
      p = close;
    }
    return init;
  });

  const [tick, setTick] = useState(0);
  const [beat, setBeat] = useState(MARKET_BEATS[0]);
  const [leverage, setLeverage] = useState<TradeLeverage>(initialMode === 'futures' ? 5 : 1);
  const [position, setPosition] = useState<{ side: TradeSide; entry: number; margin: number; lev: TradeLeverage; liqPrice: number } | null>(null);
  const [realizedPnl, setRealizedPnl] = useState(0);
  const [tradesCount, setTradesCount] = useState(0);
  const [liquidatedMsg, setLiquidatedMsg] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  const beatRef = useRef(beat);
  beatRef.current = beat;
  const posRef = useRef(position);
  posRef.current = position;
  const tickRef = useRef(0);
  const finishedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const availableEquity = Math.max(0, safeCapital + realizedPnl);
  const lastPrice = candles[candles.length - 1].close;

  const rawMovePct = position
    ? position.side === 'long'
      ? (lastPrice - position.entry) / position.entry
      : (position.entry - lastPrice) / position.entry
    : 0;
  const roePct = position ? rawMovePct * position.lev : 0;
  const unrealizedPnl = position ? Math.max(-position.margin, Math.round(position.margin * roePct)) : 0;
  const totalPnl = Math.max(-safeCapital, realizedPnl + unrealizedPnl);

  // Clean single interval (ZERO stale restarts or nested setState!)
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (tickRef.current >= MAX_TICKS) {
        window.clearInterval(timer);
        return;
      }
      tickRef.current += 1;
      const nextTick = tickRef.current;

      let activeBeat = beatRef.current;
      if (nextTick % 4 === 0) {
        activeBeat = MARKET_BEATS[Math.floor(Math.random() * MARKET_BEATS.length)];
        beatRef.current = activeBeat;
        setBeat(activeBeat);
      }

      setCandles((prev) => {
        const prevClose = prev[prev.length - 1].close;
        const step = activeBeat.drift + (Math.random() * 2 - 1) * 0.042;
        const close = Math.max(Math.round(startPrice * 0.25), Math.round(prevClose * (1 + step)));
        const high = Math.round(Math.max(prevClose, close) * (1 + Math.random() * 0.018));
        const low = Math.round(Math.min(prevClose, close) * (1 - Math.random() * 0.018));

        // Check Futures Liquidation (Margin Call) against candle wick!
        const curPos = posRef.current;
        if (curPos && curPos.lev > 1) {
          const hitLiq =
            (curPos.side === 'long' && low <= curPos.liqPrice) ||
            (curPos.side === 'short' && high >= curPos.liqPrice);
          if (hitLiq) {
            posRef.current = null;
            setPosition(null);
            setRealizedPnl((r) => Math.max(-safeCapital, r - curPos.margin));
            setLiquidatedMsg(
              `LIKUIDASI (${curPos.side.toUpperCase()} ${curPos.lev}x)! Harga menyentuh ${formatRp(curPos.liqPrice)} — margin -${formatRp(curPos.margin)} hangus!`
            );
          }
        }
        return [...prev.slice(-17), { open: prevClose, high, low, close }];
      });

      setTick(nextTick);
    }, 880);
    return () => window.clearInterval(timer);
  }, [paused, startPrice, safeCapital]);

  const openPosition = (side: TradeSide) => {
    if (position !== null || tick >= MAX_TICKS || availableEquity < 250_000) return;
    if (side === 'short' && leverage === 1) {
      // Short requires Futures leverage >= 2x
      setLeverage(2);
    }
    const lev: TradeLeverage = side === 'short' && leverage === 1 ? 2 : leverage;
    const liqRatio = 0.9 / lev;
    const liqPrice =
      lev === 1
        ? 0
        : side === 'long'
        ? Math.max(1, Math.round(lastPrice * (1 - liqRatio)))
        : Math.round(lastPrice * (1 + liqRatio));
    const nextPos = { side, entry: lastPrice, margin: availableEquity, lev, liqPrice };
    posRef.current = nextPos;
    setPosition(nextPos);
    setLiquidatedMsg(null);
    setTradesCount((t) => t + 1);
  };

  const closePosition = () => {
    if (!position) return;
    const move =
      position.side === 'long'
        ? (lastPrice - position.entry) / position.entry
        : (position.entry - lastPrice) / position.entry;
    const pnl = Math.max(-position.margin, Math.round(position.margin * move * position.lev));
    posRef.current = null;
    setPosition(null);
    setRealizedPnl((r) => Math.max(-safeCapital, r + pnl));
  };

  const finishSession = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPaused(true);
    const finalPnl = Math.max(-safeCapital, realizedPnl + unrealizedPnl);
    const pct = Math.round((finalPnl / safeCapital) * 100);
    const won = finalPnl > 0;
    const tier = pct >= 25 ? 'ace' : won ? 'pass' : 'fail';
    const isFutures = leverage > 1 || initialMode === 'futures';
    onDoneRef.current({
      won,
      tier,
      logTag: isFutures ? `FUTURES ${ticker}` : `TRADING ${ticker}`,
      logCategory: won ? 'money' : 'drama',
      cashDelta: finalPnl,
      pintarDelta: won ? 3 : 1,
      bahagiaDelta: won ? 8 : -7,
      summary:
        finalPnl > 0
          ? `Sesi ${isFutures ? 'Futures' : 'Trading'} ${ticker} CUAN +${formatRp(finalPnl)} (+${pct}% dari margin ${formatRp(safeCapital)})!`
          : finalPnl < 0
          ? `Sesi ${isFutures ? 'Futures' : 'Trading'} ${ticker} rugi -${formatRp(Math.abs(finalPnl))} (${pct}%). Hati-hati leverage!`
          : `Sesi Trading ${ticker} ditutup impas (Rp 0).`,
    });
  };

  // Compute SVG Candlestick scale
  const liqVisible = position && position.liqPrice > 0 ? position.liqPrice : null;
  const allHigh = Math.max(...candles.map((c) => c.high), position?.entry ?? 0);
  const allLow = Math.min(...candles.map((c) => c.low), position?.entry ?? Infinity);
  const span = Math.max(1, allHigh - allLow);
  const pad = span * 0.16;
  const maxY = allHigh + pad;
  const minY = Math.max(0, allLow - pad);
  const toY = (price: number) => Math.max(8, Math.min(154, 14 + ((maxY - price) / Math.max(1, maxY - minY)) * 132));
  const chartW = 330;
  const stepX = chartW / Math.max(candles.length, 12);

  return (
    <div className="trading-panel">
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag career">
          <Zap size={12} /> {leverage > 1 ? `FUTURES ${leverage}x` : 'SPOT 1x'} · {ticker}
        </span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
          Candle {tick}/{MAX_TICKS}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--ink)' }}>{name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }} className="tabular">
            Margin Sesi: {formatRp(safeCapital)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="tabular" style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>
            {formatRp(lastPrice)}
          </div>
          <div
            className="tabular"
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: totalPnl >= 0 ? 'var(--emerald-ink)' : 'var(--coral-alert)',
            }}
          >
            P/L: {totalPnl >= 0 ? '+' : '-'}
            {formatRp(Math.abs(totalPnl))}
          </div>
        </div>
      </div>

      {/* Live News Clue Ticker */}
      <div className={`trade-news-bar ${beat.tone}`}>
        {beat.tone === 'bull' ? <TrendingUp size={15} /> : beat.tone === 'bear' ? <TrendingDown size={15} /> : <Radio size={15} />}
        <span>{beat.headline}</span>
      </div>

      {liquidatedMsg && (
        <div className="felt-banner lose" style={{ margin: '0 0 8px', fontSize: 11.5 }}>
          {liquidatedMsg}
        </div>
      )}

      {/* Bespoke SVG Candlestick Chart */}
      <div className="candle-chart-box">
        <svg viewBox="0 0 340 162" width="100%" height="162" aria-label={`Grafik candlestick ${ticker}`}>
          {[24, 62, 100, 138].map((y) => (
            <line key={y} x1="6" y1={y} x2="334" y2={y} stroke="rgba(148,163,184,0.18)" strokeDasharray="3 3" />
          ))}

          {/* Liquidation Line for Futures */}
          {liqVisible !== null && (
            <g>
              <line x1="6" y1={toY(liqVisible)} x2="334" y2={toY(liqVisible)} stroke="#EF4444" strokeWidth="1.5" strokeDasharray="3 2" />
              <rect x="248" y={Math.max(4, toY(liqVisible) - 13)} width="84" height="13" rx="4" fill="#B91C1C" />
              <text x="253" y={Math.max(13, toY(liqVisible) - 4)} fill="#FFFFFF" fontSize="8" fontWeight="800">
                LIQ {formatRp(liqVisible).replace('Rp ', '')}
              </text>
            </g>
          )}

          {/* Entry price dashed line */}
          {position && (
            <g>
              <line
                x1="6"
                y1={toY(position.entry)}
                x2="334"
                y2={toY(position.entry)}
                stroke={position.side === 'long' ? '#38BDF8' : '#FB923C'}
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <rect
                x="8"
                y={Math.max(4, toY(position.entry) - 14)}
                width="82"
                height="14"
                rx="4"
                fill={position.side === 'long' ? '#0284C7' : '#C2410C'}
              />
              <text x="12" y={Math.max(14, toY(position.entry) - 4)} fill="#FFFFFF" fontSize="8.5" fontWeight="800">
                {position.side.toUpperCase()} {position.lev}x
              </text>
            </g>
          )}

          {/* Candles */}
          {candles.map((c, i) => {
            const x = 14 + i * stepX;
            const bullish = c.close >= c.open;
            const color = bullish ? '#22C55E' : '#F43F5E';
            const top = toY(Math.max(c.open, c.close));
            const bot = toY(Math.min(c.open, c.close));
            const bodyH = Math.max(3, bot - top);
            const bodyW = Math.max(7, Math.min(13, stepX * 0.56));
            return (
              <g key={i}>
                <line x1={x} y1={toY(c.high)} x2={x} y2={toY(c.low)} stroke={color} strokeWidth="1.8" />
                <rect x={x - bodyW / 2} y={top} width={bodyW} height={bodyH} rx="2" fill={color} />
              </g>
            );
          })}

          <line x1="6" y1={toY(lastPrice)} x2="334" y2={toY(lastPrice)} stroke="#F8FAFC" strokeOpacity="0.3" strokeDasharray="2 2" />
        </svg>
      </div>

      {/* Leverage Selector (Spot 1x + Futures 2x/5x/10x/20x) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '9px 0 7px', flexWrap: 'wrap', gap: 6 }}>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-secondary)' }} className="tabular">
          {position
            ? `${position.side.toUpperCase()} ${position.lev}x · ROE ${roePct >= 0 ? '+' : ''}${(roePct * 100).toFixed(1)}%`
            : availableEquity < 250_000
            ? 'Margin Habis (Terkuras!)'
            : 'Pilih Leverage & Arah'}
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          {([1, 2, 5, 10, 20] as TradeLeverage[]).map((lv) => (
            <button
              key={lv}
              type="button"
              disabled={position !== null}
              className={`chip-btn ${leverage === lv ? 'active-chip' : ''}`}
              style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }}
              onClick={() => setLeverage(lv)}
            >
              {lv}x
            </button>
          ))}
        </div>
      </div>

      {tick < MAX_TICKS && availableEquity >= 250_000 ? (
        position === null ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn-primary" onClick={() => openPosition('long')}>
              <TrendingUp size={16} /> LONG {leverage}x (NAIK)
            </button>
            <button type="button" className="btn-danger" onClick={() => openPosition('short')}>
              <TrendingDown size={16} /> SHORT {leverage === 1 ? '2x' : `${leverage}x`} (TURUN)
            </button>
          </div>
        ) : (
          <button type="button" className={unrealizedPnl >= 0 ? 'btn-primary' : 'btn-amber'} onClick={closePosition}>
            {unrealizedPnl >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            TUTUP {position.side.toUpperCase()} ({unrealizedPnl >= 0 ? '+' : '-'}
            {formatRp(Math.abs(unrealizedPnl))})
          </button>
        )
      ) : null}

      <button
        type="button"
        className={tick >= MAX_TICKS || availableEquity < 250_000 ? 'btn-primary' : 'btn-secondary'}
        style={{ marginTop: 8 }}
        onClick={finishSession}
      >
        {tick >= MAX_TICKS || availableEquity < 250_000
          ? `Tutup Sesi & Cairkan (${totalPnl >= 0 ? '+' : '-'}${formatRp(Math.abs(totalPnl))})`
          : tradesCount > 0
          ? 'Selesai Lebih Cepat & Kunci Hasil'
          : 'Keluar Bursa'}
      </button>
    </div>
  );
};

/* ============================================================================
   3. VISUAL 6x6 TACTICAL BOARD: PRISON ESCAPE & HOUSE BURGLARY
   ============================================================================ */
interface TacticalMap {
  size: number;
  walls: string[];
  start: { r: number; c: number };
  guard: { r: number; c: number };
  exit: { r: number; c: number };
  loot?: { r: number; c: number };
}

const ESCAPE_MAPS: TacticalMap[] = [
  {
    size: 6,
    walls: ['1,1', '1,2', '1,4', '3,1', '3,3', '3,4', '4,3'],
    start: { r: 5, c: 0 },
    guard: { r: 0, c: 2 },
    exit: { r: 0, c: 5 },
  },
  {
    size: 6,
    walls: ['0,3', '1,1', '2,1', '2,3', '2,4', '4,2', '4,4'],
    start: { r: 5, c: 1 },
    guard: { r: 1, c: 4 },
    exit: { r: 0, c: 5 },
  },
];

const BURGLARY_MAPS: TacticalMap[] = [
  {
    size: 6,
    walls: ['1,1', '1,2', '2,4', '3,1', '3,3', '4,3'],
    start: { r: 5, c: 0 },
    guard: { r: 1, c: 4 },
    loot: { r: 0, c: 4 },
    exit: { r: 5, c: 5 },
  },
  {
    size: 6,
    walls: ['1,2', '1,3', '2,1', '3,3', '3,4', '4,1'],
    start: { r: 5, c: 2 },
    guard: { r: 2, c: 4 },
    loot: { r: 0, c: 1 },
    exit: { r: 5, c: 5 },
  },
];

const TacticalBoardGame: React.FC<{
  mode: 'escape' | 'burglary';
  rewardLoot?: number;
  onDone: (o: MiniGameOutcome) => void;
}> = ({ mode, rewardLoot = 18_000_000, onDone }) => {
  const map = useMemo(() => {
    const pool = mode === 'escape' ? ESCAPE_MAPS : BURGLARY_MAPS;
    return pool[Math.floor(Math.random() * pool.length)];
  }, [mode]);

  const wallSet = useMemo(() => new Set(map.walls), [map]);
  const [player, setPlayer] = useState(map.start);
  const [guard, setGuard] = useState(map.guard);
  const [hasLoot, setHasLoot] = useState(mode === 'escape');
  const [moves, setMoves] = useState(0);
  const doneRef = useRef(false);

  const stepGuard = (g: { r: number; c: number }, target: { r: number; c: number }) => {
    let cur = { ...g };
    for (let i = 0; i < 2; i++) {
      const dc = Math.sign(target.c - cur.c);
      const dr = Math.sign(target.r - cur.r);
      const tryH = { r: cur.r, c: cur.c + dc };
      const tryV = { r: cur.r + dr, c: cur.c };
      if (dc !== 0 && !wallSet.has(`${tryH.r},${tryH.c}`)) {
        cur = tryH;
      } else if (dr !== 0 && !wallSet.has(`${tryV.r},${tryV.c}`)) {
        cur = tryV;
      }
      if (cur.r === target.r && cur.c === target.c) break;
    }
    return cur;
  };

  const move = (dr: number, dc: number) => {
    if (doneRef.current) return;
    const nr = player.r + dr;
    const nc = player.c + dc;
    if (nr < 0 || nr >= map.size || nc < 0 || nc >= map.size) return;
    if (wallSet.has(`${nr},${nc}`)) return;

    const nextP = { r: nr, c: nc };
    let lootCollected = hasLoot;
    if (mode === 'burglary' && map.loot && !lootCollected && nextP.r === map.loot.r && nextP.c === map.loot.c) {
      lootCollected = true;
      setHasLoot(true);
    }

    if (nextP.r === map.exit.r && nextP.c === map.exit.c) {
      doneRef.current = true;
      if (mode === 'escape') {
        onDone({
          won: true,
          tier: 'ace',
          escapedPrison: true,
          viralDelta: 30,
          bahagiaDelta: 22,
          summary: `KABUR SUKSES dalam ${moves + 1} langkah! Kamu lolos dari penjara dan langsung jadi berita nasional.`,
        });
        return;
      }
      if (lootCollected) {
        onDone({
          won: true,
          tier: 'ace',
          cashDelta: rewardLoot,
          karmaDelta: -18,
          bahagiaDelta: 12,
          summary: `Misi pembobolan berhasil! Brankas bernilai ${formatRp(rewardLoot)} berhasil dibawa kabur tanpa terdeteksi.`,
        });
        return;
      }
      onDone({
        won: false,
        tier: 'fail',
        bahagiaDelta: -2,
        summary: 'Kamu memutuskan mundur lewat pintu keluar dengan tangan kosong sebelum satpam datang.',
      });
      return;
    }

    if (nextP.r === guard.r && nextP.c === guard.c) {
      doneRef.current = true;
      if (mode === 'escape') {
        onDone({
          won: false,
          tier: 'fail',
          logTag: 'KABUR GAGAL',
          logCategory: 'crime',
          addPrisonYears: 2,
          bahagiaDelta: -14,
          summary: 'Ketangkap basah sipir! Hukuman ditambah +2 tahun di sel isolasi.',
        });
      } else {
        onDone({
          won: false,
          tier: 'fail',
          logTag: 'DITANGKAP',
          logCategory: 'crime',
          bahagiaDelta: -10,
          triggerTrial: {
            charge: 'Pencurian & Pembobolan Rumah Mewah',
            proposedYears: 3,
            detail: 'Pemilik rumah & satpam memergokimu! Polisi langsung membawamu ke Pengadilan Negeri.',
          },
          summary: 'Pemilik rumah & satpam memergokimu saat beraksi! Kasusmu naik ke persidangan.',
        });
      }
      return;
    }

    const nextG = stepGuard(guard, nextP);
    if (nextG.r === nextP.r && nextG.c === nextP.c) {
      doneRef.current = true;
      if (mode === 'escape') {
        onDone({
          won: false,
          tier: 'fail',
          logTag: 'KABUR GAGAL',
          logCategory: 'crime',
          addPrisonYears: 2,
          bahagiaDelta: -14,
          summary: 'Sipir memotong langkahmu di tikungan koridor! Hukuman +2 tahun.',
        });
      } else {
        onDone({
          won: false,
          tier: 'fail',
          logTag: 'DITANGKAP',
          logCategory: 'crime',
          bahagiaDelta: -10,
          triggerTrial: {
            charge: 'Pencurian & Pembobolan Rumah Mewah',
            proposedYears: 3,
            detail: 'Satpam komplek mengepungmu di ruang tamu! Berkas perkaramu masuk ruang sidang.',
          },
          summary: 'Satpam komplek mengepungmu! Kamu diborgol dan harus menghadapi sidang pengadilan.',
        });
      }
      return;
    }

    setPlayer(nextP);
    setGuard(nextG);
    setMoves((m) => m + 1);
  };

  const canTapCell = (r: number, c: number) => {
    if (wallSet.has(`${r},${c}`)) return false;
    return Math.abs(player.r - r) + Math.abs(player.c - c) === 1;
  };

  return (
    <div>
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag crime">
          {mode === 'escape' ? 'TAKTIK · KABUR PENJARA' : 'TAKTIK · BOBOL RUMAH'}
        </span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
          Langkah: {moves}
        </span>
      </div>
      <h1 className="modal-heading" style={{ fontSize: 18 }}>
        {mode === 'escape' ? 'Lolos dari Kepungan Sipir' : `Gasak Brankas (${formatRp(rewardLoot)})`}
      </h1>
      <p className="modal-body" style={{ marginBottom: 10, fontSize: 13 }}>
        {mode === 'escape'
          ? 'Ketuk kotak bersebelahan atau pakai panah menuju Pintu Keluar. Penjaga bergerak 2 langkah (prioritas mendatar) — pancing dia nyangkut di tembok!'
          : hasLoot
          ? 'Brankas sudah di tangan! Sekarang segera menuju Pintu Keluar hijau!'
          : 'Ambil Brankas Emas dulu lalu keluar lewat Pintu Hijau. Hindari satpam merah!'}
      </p>

      <div className="tactical-board" role="grid" aria-label="Papan taktis 6 kali 6">
        {Array.from({ length: map.size * map.size }).map((_, idx) => {
          const r = Math.floor(idx / map.size);
          const c = idx % map.size;
          const isWall = wallSet.has(`${r},${c}`);
          const isPlayer = player.r === r && player.c === c;
          const isGuard = guard.r === r && guard.c === c;
          const isExit = map.exit.r === r && map.exit.c === c;
          const isLoot = mode === 'burglary' && !hasLoot && map.loot?.r === r && map.loot?.c === c;
          const reachable = canTapCell(r, c);
          const cls = [
            'tactical-cell',
            isWall ? 'wall' : '',
            isPlayer ? 'player' : '',
            isGuard ? 'guard' : '',
            isExit ? 'exit' : '',
            isLoot ? 'loot' : '',
            reachable ? 'reachable' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={idx}
              type="button"
              disabled={!reachable}
              className={cls}
              onClick={() => reachable && move(r - player.r, c - player.c)}
              aria-label={`Baris ${r + 1} kolom ${c + 1}`}
            >
              {isPlayer ? (
                <User size={18} strokeWidth={2.5} />
              ) : isGuard ? (
                <ShieldAlert size={18} strokeWidth={2.4} />
              ) : isLoot ? (
                <Gem size={17} strokeWidth={2.4} />
              ) : isExit ? (
                <DoorOpen size={17} strokeWidth={2.4} />
              ) : null}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, maxWidth: 204, margin: '10px auto 0' }}>
        <div />
        <button type="button" className="btn-secondary" style={{ minHeight: 40 }} onClick={() => move(-1, 0)} aria-label="Atas">
          <ArrowUp size={18} />
        </button>
        <div />
        <button type="button" className="btn-secondary" style={{ minHeight: 40 }} onClick={() => move(0, -1)} aria-label="Kiri">
          <ArrowLeft size={18} />
        </button>
        <button type="button" className="btn-secondary" style={{ minHeight: 40 }} onClick={() => move(1, 0)} aria-label="Bawah">
          <ArrowDown size={18} />
        </button>
        <button type="button" className="btn-secondary" style={{ minHeight: 40 }} onClick={() => move(0, 1)} aria-label="Kanan">
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   4. VISUAL CASINO: BLACKJACK 21 WITH BESPOKE SVG PLAYING CARDS
   ============================================================================ */
interface Card {
  rank: string;
  suit: 'spade' | 'heart' | 'diamond' | 'club';
  value: number;
}

const SUITS: Card['suit'][] = ['spade', 'heart', 'diamond', 'club'];
const RANKS: Array<{ r: string; v: number }> = [
  { r: 'A', v: 11 },
  { r: '2', v: 2 },
  { r: '3', v: 3 },
  { r: '4', v: 4 },
  { r: '5', v: 5 },
  { r: '6', v: 6 },
  { r: '7', v: 7 },
  { r: '8', v: 8 },
  { r: '9', v: 9 },
  { r: '10', v: 10 },
  { r: 'J', v: 10 },
  { r: 'Q', v: 10 },
  { r: 'K', v: 10 },
];

function drawCard(): Card {
  const s = SUITS[Math.floor(Math.random() * SUITS.length)];
  const rk = RANKS[Math.floor(Math.random() * RANKS.length)];
  return { rank: rk.r, suit: s, value: rk.v };
}

function handTotal(cards: Card[]): number {
  let sum = cards.reduce((a, c) => a + c.value, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return sum;
}

const SuitIconSvg: React.FC<{ suit: Card['suit']; size?: number }> = ({ suit, size = 16 }) => {
  const isRed = suit === 'heart' || suit === 'diamond';
  const color = isRed ? '#DC2626' : '#0F172A';
  if (suit === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
        <path d="M12 21s-7.5-4.8-9.5-9C1 8.4 3.4 5 7 5c2.1 0 3.9 1.2 5 3 1.1-1.8 2.9-3 5-3 3.6 0 6 3.4 4.5 7-2 4.2-9.5 9-9.5 9z" />
      </svg>
    );
  }
  if (suit === 'diamond') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
        <path d="M12 2L20 12L12 22L4 12Z" />
      </svg>
    );
  }
  if (suit === 'spade') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
        <path d="M12 2C12 2 4 9.5 4 14.2C4 17 6.2 19 8.8 19C10.2 19 11.3 18.3 12 17.3C12.7 18.3 13.8 19 15.2 19C17.8 19 20 17 20 14.2C20 9.5 12 2 12 2ZM10.5 22H13.5L12.7 17.5H11.3L10.5 22Z" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <circle cx="12" cy="7.5" r="4.2" />
      <circle cx="7.5" cy="13.5" r="4.2" />
      <circle cx="16.5" cy="13.5" r="4.2" />
      <path d="M10.3 21.5H13.7L12.7 15H11.3L10.3 21.5Z" />
    </svg>
  );
};

const PlayingCardSvg: React.FC<{ card: Card; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="playing-card back" aria-label="Kartu tertutup">
        <div className="card-back-pattern" />
      </div>
    );
  }
  const isRed = card.suit === 'heart' || card.suit === 'diamond';
  return (
    <div className={`playing-card ${isRed ? 'red' : 'black'}`}>
      <div className="card-corner top">
        <span>{card.rank}</span>
      </div>
      <div className="card-center">
        <SuitIconSvg suit={card.suit} size={22} />
      </div>
      <div className="card-corner bot">
        <span>{card.rank}</span>
      </div>
    </div>
  );
};

const BlackjackGame: React.FC<{ maxBet: number; onDone: (o: MiniGameOutcome) => void }> = ({ maxBet, onDone }) => {
  const chips = [500_000, 2_000_000, 5_000_000, 10_000_000].filter((c) => c <= maxBet);
  const [bet, setBet] = useState(chips[0] ?? Math.min(500_000, maxBet));
  const [phase, setPhase] = useState<'bet' | 'play' | 'done'>('bet');
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [resultMsg, setResultMsg] = useState('');
  const [roundNet, setRoundNet] = useState(0);

  const startDeal = () => {
    const p = [drawCard(), drawCard()];
    const d = [drawCard(), drawCard()];
    setPlayerHand(p);
    setDealerHand(d);
    if (handTotal(p) === 21) {
      const win = Math.round(bet * 1.5);
      setRoundNet(win);
      setResultMsg(`BLACKJACK NATURAL 21! Menang +${formatRp(win)}!`);
      setPhase('done');
    } else {
      setPhase('play');
    }
  };

  const resolveStand = (pCards: Card[], activeBet: number) => {
    const dCards = [...dealerHand];
    while (handTotal(dCards) < 17) {
      dCards.push(drawCard());
    }
    setDealerHand(dCards);
    const pTot = handTotal(pCards);
    const dTot = handTotal(dCards);
    if (dTot > 21 || pTot > dTot) {
      setRoundNet(activeBet);
      setResultMsg(dTot > 21 ? `Dealer BUST (${dTot})! Kamu menang +${formatRp(activeBet)}!` : `Skor ${pTot} vs ${dTot} — Kamu Menang +${formatRp(activeBet)}!`);
    } else if (pTot === dTot) {
      setRoundNet(0);
      setResultMsg(`Seri (Push ${pTot} vs ${dTot}). Taruhan kembali utuh.`);
    } else {
      setRoundNet(-activeBet);
      setResultMsg(`Dealer unggul (${dTot} vs ${pTot}). Kamu kalah -${formatRp(activeBet)}.`);
    }
    setPhase('done');
  };

  const handleHit = () => {
    const next = [...playerHand, drawCard()];
    setPlayerHand(next);
    if (handTotal(next) > 21) {
      setRoundNet(-bet);
      setResultMsg(`BUST (${handTotal(next)})! Kamu kalah -${formatRp(bet)}.`);
      setPhase('done');
    } else if (handTotal(next) === 21) {
      resolveStand(next, bet);
    }
  };

  const handleDouble = () => {
    const doubled = Math.min(maxBet, bet * 2);
    setBet(doubled);
    const next = [...playerHand, drawCard()];
    setPlayerHand(next);
    if (handTotal(next) > 21) {
      setRoundNet(-doubled);
      setResultMsg(`Double Down BUST (${handTotal(next)})! Kalah -${formatRp(doubled)}.`);
      setPhase('done');
    } else {
      resolveStand(next, doubled);
    }
  };

  const pTotal = handTotal(playerHand);
  const dShown = phase === 'play' && dealerHand.length > 0 ? dealerHand[0].value : handTotal(dealerHand);

  return (
    <div>
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag money">KASINO · BLACKJACK 21</span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
          Taruhan: {formatRp(bet)}
        </span>
      </div>

      <div className="casino-felt">
        {phase === 'bet' ? (
          <div style={{ textAlign: 'center', padding: '16px 6px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#D1FAE5', marginBottom: 10 }}>
              Pilih Chip Taruhan Meja
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 14 }}>
              {(chips.length > 0 ? chips : [maxBet]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`casino-chip tabular ${bet === c ? 'selected' : ''}`}
                  onClick={() => setBet(c)}
                >
                  {formatRp(c).replace('Rp ', '')}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={startDeal}>
                Bagi Kartu ({formatRp(bet)})
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', paddingInline: 14 }}
                onClick={() =>
                  onDone({
                    won: false,
                    tier: 'pass',
                    logTag: 'BLACKJACK 21',
                    logCategory: 'life',
                    cashDelta: 0,
                    summary: 'Batal masuk meja Blackjack 21.',
                  })
                }
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="felt-hand-block">
              <div className="felt-label">
                <span>DEALER</span>
                <span className="tabular">{phase === 'play' ? `${dShown} + ?` : dShown}</span>
              </div>
              <div className="card-row">
                {dealerHand.map((c, i) => (
                  <PlayingCardSvg key={i} card={c} hidden={phase === 'play' && i === 1} />
                ))}
              </div>
            </div>

            <div className="felt-divider" />

            <div className="felt-hand-block">
              <div className="felt-label">
                <span>KARTUMU</span>
                <span className="tabular" style={{ color: pTotal > 21 ? '#FCA5A5' : '#A7F3D0' }}>
                  {pTotal}
                </span>
              </div>
              <div className="card-row">
                {playerHand.map((c, i) => (
                  <PlayingCardSvg key={i} card={c} />
                ))}
              </div>
            </div>

            {resultMsg && (
              <div className={`felt-banner ${roundNet > 0 ? 'win' : roundNet < 0 ? 'lose' : 'push'}`}>
                {resultMsg}
              </div>
            )}
          </>
        )}
      </div>

      {phase === 'play' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 12 }}>
          <button type="button" className="btn-primary" onClick={handleHit}>
            HIT
          </button>
          <button type="button" className="btn-secondary" onClick={() => resolveStand(playerHand, bet)}>
            STAND
          </button>
          <button
            type="button"
            className="btn-amber"
            disabled={playerHand.length !== 2 || bet * 2 > maxBet}
            onClick={handleDouble}
          >
            2x DOUBLE
          </button>
        </div>
      )}

      {phase === 'done' && (
        <button
          type="button"
          className="btn-primary"
          style={{ marginTop: 12 }}
          onClick={() =>
            onDone({
              won: roundNet > 0,
              tier: roundNet > bet ? 'ace' : roundNet >= 0 ? 'pass' : 'fail',
              logTag: 'BLACKJACK 21',
              logCategory: roundNet >= 0 ? 'money' : 'drama',
              cashDelta: roundNet,
              bahagiaDelta: roundNet > 0 ? 9 : roundNet < 0 ? -7 : 1,
              summary: resultMsg,
            })
          }
        >
          Selesai &amp; Ambil Hasil
        </button>
      )}
    </div>
  );
};

/* ============================================================================
   5. STARDEW-STYLE FISHING BAR NEGOTIATION (Hold to Rise, Catch the Deal!)
   ============================================================================ */
const NegotiateGame: React.FC<{
  mode: 'raise' | 'bribe' | 'endorse';
  stake: number;
  title: string;
  subtitle: string;
  character: CharacterState;
  onDone: (o: MiniGameOutcome) => void;
}> = ({ mode, stake, title, character, onDone }) => {
  const bosNpc = character.npcs.find((n) => n.role === 'bos' && n.alive);
  const bosPortrait = useMemo(
    () => bosNpc?.portrait ?? randomPortrait('M', { age: 44, role: 'bos' }),
    [bosNpc]
  );
  const bosRel = bosNpc?.relation ?? 52;

  // Bar height scales with Karisma + Pintar + Bos Relation (like Stardew Fishing level!)
  const barHeight = Math.round(
    24 + ((character.stats.karisma + character.stats.pintar) / 200) * 14 + (bosRel / 100) * 6
  ); // ~30% to 44% of track height

  const [started, setStarted] = useState(false);
  const [holding, setHolding] = useState(false);
  const [barY, setBarY] = useState(14); // 0 = bottom, 100 - barHeight = top
  const [targetY, setTargetY] = useState(32); // 6..94
  const [progress, setProgress] = useState(32); // 0..100
  const [catching, setCatching] = useState(true);
  const [resultState, setResultState] = useState<'none' | 'win' | 'perfect' | 'fail'>('none');

  const holdingRef = useRef(false);
  const barPosRef = useRef(14);
  const barVelRef = useRef(0);
  const targetPosRef = useRef(32);
  const targetGoalRef = useRef(62);
  const targetTimerRef = useRef(0);
  const progressRef = useRef(32);
  const perfectStreakRef = useRef(true);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const bosNameRef = useRef(bosNpc?.name ?? 'Bos');
  bosNameRef.current = bosNpc?.name ?? 'Bos';

  const setHold = (active: boolean) => {
    holdingRef.current = active;
    setHolding(active);
    if (active && !started) setStarted(true);
  };

  // Support Spacebar on desktop & global pointerup safety
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setHold(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setHold(false);
      }
    };
    const onGlobalPointerUp = () => {
      if (holdingRef.current) setHold(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  // 60fps Stardew Valley Fishing Physics Loop!
  useEffect(() => {
    if (!started || doneRef.current) return;
    let raf = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // 1. Player green bar gravity & upward thrust (authentic Stardew feel with soft floor bounce)
      const accel = holdingRef.current ? 185 : -175;
      barVelRef.current = Math.max(-78, Math.min(82, barVelRef.current + accel * dt));
      barPosRef.current += barVelRef.current * dt;

      const maxBarY = 100 - barHeight;
      if (barPosRef.current <= 0) {
        barPosRef.current = 0;
        barVelRef.current = Math.abs(barVelRef.current) > 18 ? Math.abs(barVelRef.current) * 0.28 : 0;
      } else if (barPosRef.current >= maxBarY) {
        barPosRef.current = maxBarY;
        barVelRef.current = 0;
      }

      // 2. Target ("Ikan ACC") smooth darts up & down
      targetTimerRef.current -= dt;
      if (targetTimerRef.current <= 0) {
        targetTimerRef.current = 0.65 + Math.random() * 0.95;
        const dart = mode === 'bribe' ? 58 : 48;
        const raw = targetPosRef.current + (Math.random() * 2 - 1) * dart;
        targetGoalRef.current = Math.max(8, Math.min(92, raw));
      }
      const diff = targetGoalRef.current - targetPosRef.current;
      const moveSpeed = mode === 'bribe' ? 3.4 : 2.8;
      targetPosRef.current += diff * Math.min(1, dt * moveSpeed);

      // 3. Overlap check
      const tPos = targetPosRef.current;
      const inside = tPos >= barPosRef.current - 3 && tPos <= barPosRef.current + barHeight + 3;
      if (!inside) perfectStreakRef.current = false;

      progressRef.current = Math.max(
        0,
        Math.min(100, progressRef.current + (inside ? 22 : -15) * dt)
      );

      setBarY(barPosRef.current);
      setTargetY(tPos);
      setProgress(progressRef.current);
      setCatching(inside);

      if (progressRef.current >= 100) {
        doneRef.current = true;
        const isPerfect = perfectStreakRef.current;
        setResultState(isPerfect ? 'perfect' : 'win');
        window.setTimeout(() => {
          if (mode === 'raise') {
            const pct = isPerfect ? 0.25 : 0.15;
            onDoneRef.current({
              won: true,
              tier: isPerfect ? 'ace' : 'pass',
              logTag: 'NAIK GAJI',
              logCategory: 'money',
              salaryBoostPct: pct,
              bahagiaDelta: isPerfect ? 12 : 8,
              summary: isPerfect
                ? `PERFECT DEAL! ${bosNameRef.current} langsung ACC kenaikan gaji +25%!`
                : `Negosiasi berhasil! Gajimu resmi naik +15% mulai tahun ini.`,
            });
          } else {
            const gain = Math.round(stake * (isPerfect ? 1.35 : 0.95));
            onDoneRef.current({
              won: true,
              tier: isPerfect ? 'ace' : 'pass',
              logTag: 'DEAL SUKSES',
              logCategory: 'money',
              cashDelta: gain,
              bahagiaDelta: 9,
              karmaDelta: mode === 'bribe' ? -15 : 0,
              summary: `Deal terkunci! +${formatRp(gain)} masuk kantongmu.`,
            });
          }
        }, 620);
        return;
      }

      if (progressRef.current <= 0) {
        doneRef.current = true;
        setResultState('fail');
        window.setTimeout(() => {
          if (mode === 'bribe') {
            onDoneRef.current({
              won: false,
              tier: 'fail',
              logTag: 'OPERASI TANGKAP',
              logCategory: 'crime',
              triggerTrial: {
                charge: 'Percobaan Suap & Gratifikasi Proyek',
                proposedYears: 2,
                detail: 'Negosiasi gagal & vendor merekam percakapan! Kamu diseret ke sidang Tipikor.',
              },
              viralDelta: 22,
              bahagiaDelta: -12,
              summary: 'Deal lepas & vendor merekam percakapan! Berkas dilimpahkan ke Pengadilan.',
            });
          } else {
            onDoneRef.current({
              won: false,
              tier: 'fail',
              logTag: 'NEGOSIASI GAGAL',
              logCategory: 'drama',
              bahagiaDelta: -6,
              summary: `${bosNameRef.current} belum menyetujui kenaikan gajimu kali ini. Coba lagi tahun depan!`,
            });
          }
        }, 620);
        return;
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [started, barHeight, mode, stake]);

  const bosMood: 'hype' | 'happy' | 'neutral' | 'stressed' =
    resultState === 'win' || resultState === 'perfect'
      ? 'hype'
      : progress >= 68
      ? 'happy'
      : progress < 28
      ? 'stressed'
      : 'neutral';

  return (
    <div style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag career">MINI-GAME · {title.toUpperCase()}</span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: catching ? '#15803D' : '#C62828' }}>
          ACC: {Math.round(progress)}%
        </span>
      </div>

      {/* Boss Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div className="trial-portrait-frame">
          <PerakitPortrait config={bosPortrait} age={bosNpc?.age ?? 44} mood={bosMood} size={52} bg="#FAF3E3" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--ink)' }}>
            {bosNpc?.name ?? 'Manajemen HRD'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', lineHeight: 1.35 }}>
            Tahan tombol di bawah agar <strong>kotak hijau</strong> terus memeluk <strong>Target ACC</strong> sampai bar kanan penuh 100%!
          </div>
        </div>
      </div>

      {/* STARDEW-STYLE VERTICAL FISHING ARENA */}
      <div
        className="stardew-arena"
        onPointerDown={(e) => {
          if (resultState !== 'none') return;
          e.preventDefault();
          setHold(true);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Left: Vertical Catch Track */}
        <div className="stardew-track">
          {/* Player Green Catch Bar */}
          <div
            className={`stardew-catch-bar ${catching ? 'hit' : 'miss'}`}
            style={{
              height: `${barHeight}%`,
              bottom: `${barY}%`,
            }}
          />

          {/* Moving Target Icon ("Ikan ACC") */}
          <div
            className="stardew-target"
            style={{ bottom: `calc(${targetY}% - 15px)` }}
          >
            <CircleDollarSign size={18} color="#FFFFFF" strokeWidth={2.6} />
          </div>
        </div>

        {/* Right: Progress Gauge (0% -> 100%) */}
        <div className="stardew-gauge-wrap">
          <div className="stardew-gauge-track">
            <div
              className="stardew-gauge-fill"
              style={{
                height: `${progress}%`,
                background: progress >= 65 ? '#16A34A' : progress >= 30 ? '#EAB308' : '#DC2626',
              }}
            />
          </div>
          <span className="tabular" style={{ fontSize: 10.5, fontWeight: 900, color: '#FAF3E3', marginTop: 4 }}>
            {Math.round(progress)}%
          </span>
        </div>

        {/* Side status cue */}
        <div className="stardew-side-info">
          <div className="stardew-stat-chip">
            <span>Lebar Kotak</span>
            <strong className="tabular">{barHeight}%</strong>
          </div>
          <div className="stardew-stat-chip">
            <span>Status</span>
            <strong style={{ color: catching ? '#4ADE80' : '#FCA5A5' }}>
              {resultState === 'perfect'
                ? 'PERFECT!'
                : resultState === 'win'
                ? 'DEAL ACC!'
                : resultState === 'fail'
                ? 'LEPAS!'
                : !started
                ? 'SIAP'
                : catching
                ? 'MENEMPEL!'
                : 'KEJAR!'}
            </strong>
          </div>
          <div style={{ fontSize: 11, color: '#CBD5E1', lineHeight: 1.35 }}>
            {started
              ? 'Lepas = turun · Tahan = naik!'
              : 'Tap & tahan tombol hijau di bawah (atau Spasi) untuk mulai!'}
          </div>
        </div>
      </div>

      {/* Giant Hold-to-Rise Tactile Button (Mobile & Desktop Friendly) */}
      <button
        type="button"
        className={`stardew-hold-btn ${holding ? 'pressed' : ''}`}
        disabled={resultState !== 'none'}
        onPointerDown={(e) => {
          e.preventDefault();
          setHold(true);
        }}
        onPointerUp={() => setHold(false)}
        onPointerLeave={() => setHold(false)}
        onPointerCancel={() => setHold(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <ArrowUp size={20} strokeWidth={3} />
        <span>
          {resultState === 'perfect'
            ? 'PERFECT! GAJI NAIK +25%!'
            : resultState === 'win'
            ? 'BERHASIL! GAJI NAIK +15%!'
            : resultState === 'fail'
            ? 'GAGAL — DEAL LEPAS!'
            : holding
            ? 'MENAHAN — NAIK TERUS!'
            : started
            ? 'TAHAN UNTUK NAIK (LEPAS = TURUN)'
            : 'TAHAN DI SINI UNTUK MULAI!'}
        </span>
      </button>
    </div>
  );
};

/* ============================================================================
   6. VISUAL EXAM SHEET (SIM C / UTBK / CPNS)
   ============================================================================ */
const ExamGame: React.FC<{ examId: 'simC' | 'utbk' | 'cpns'; onDone: (o: MiniGameOutcome) => void }> = ({
  examId,
  onDone,
}) => {
  const bank = EXAMS[examId];
  const [qIdx, setQIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const q = bank.questions[qIdx];

  const pickOption = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    const isRight = optIdx === q.correct;
    const nextCorrect = correct + (isRight ? 1 : 0);
    window.setTimeout(() => {
      setPicked(null);
      if (qIdx + 1 >= bank.questions.length) {
        const passed = nextCorrect >= bank.passScore;
        onDone({
          won: passed,
          tier: nextCorrect === bank.questions.length ? 'ace' : passed ? 'pass' : 'fail',
          pintarDelta: passed ? 7 : 1,
          bahagiaDelta: passed ? 10 : -5,
          cashDelta: passed && examId === 'utbk' ? 5_000_000 : 0,
          unlockSimC: passed && examId === 'simC',
          passCpns: passed && examId === 'cpns',
          summary: passed
            ? `LULUS ${bank.title}! Skor ${nextCorrect}/${bank.questions.length}.${examId === 'utbk' ? ' Bonus beasiswa awal +Rp 5 juta!' : ''}`
            : `Belum lulus ${bank.title} (${nextCorrect}/${bank.questions.length}). Bisa dicoba lagi!`,
        });
      } else {
        setCorrect(nextCorrect);
        setQIdx(qIdx + 1);
      }
    }, 420);
  };

  return (
    <div>
      <div className="log-meta-row" style={{ marginBottom: 10 }}>
        <span className="log-tag career">
          UJIAN · {qIdx + 1}/{bank.questions.length}
        </span>
        <div style={{ display: 'flex', gap: 5 }}>
          {bank.questions.map((_, i) => (
            <span
              key={i}
              style={{
                width: 18,
                height: 6,
                borderRadius: 99,
                background: i < qIdx ? 'var(--emerald-cta)' : i === qIdx ? 'var(--brand-red)' : '#E2E8F0',
              }}
            />
          ))}
        </div>
      </div>
      <h1 className="modal-heading">{bank.title}</h1>
      <p className="modal-body" style={{ marginBottom: 12, fontWeight: 700, color: 'var(--ink)' }}>
        {q.q}
      </p>
      <div className="choice-stack">
        {q.options.map((opt, idx) => {
          const isPicked = picked === idx;
          const isRight = idx === q.correct;
          const tone =
            picked !== null
              ? isRight
                ? 'primary'
                : isPicked
                ? 'danger'
                : ''
              : '';
          return (
            <button key={idx} type="button" className={`choice-btn ${tone}`} onClick={() => pickOption(idx)}>
              <span className="choice-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{opt}</span>
                {picked !== null && isRight && <CheckCircle2 size={16} />}
                {picked !== null && isPicked && !isRight && <XCircle size={16} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   7. VISUAL JUDI ONLINE: SLOT GACOR 777 (3-Reel Animated Cabinet)
   ============================================================================ */
interface SlotSymbol {
  id: string;
  label: string;
  mult3: number;
  bg: string;
  color: string;
}

const SLOT_SYMBOLS: SlotSymbol[] = [
  { id: 'crown', label: 'Mahkota', mult3: 15, bg: '#FEF3C7', color: '#B45309' },
  { id: 'gem', label: 'Berlian', mult3: 8, bg: '#DBEAFE', color: '#1D4ED8' },
  { id: 'seven', label: '777', mult3: 6, bg: '#FEE2E2', color: '#B91C1C' },
  { id: 'bolt', label: 'Petir', mult3: 4, bg: '#EDE9FE', color: '#6D28D9' },
  { id: 'coin', label: 'Koin', mult3: 2.5, bg: '#DCFCE7', color: '#15803D' },
  { id: 'star', label: 'Bintang', mult3: 1.8, bg: '#FFEDD5', color: '#C2410C' },
];

const SlotIcon: React.FC<{ sym: SlotSymbol }> = ({ sym }) => {
  if (sym.id === 'crown') return <Crown size={30} color={sym.color} strokeWidth={2.4} />;
  if (sym.id === 'gem') return <Gem size={30} color={sym.color} strokeWidth={2.4} />;
  if (sym.id === 'seven') {
    return (
      <span className="tabular" style={{ fontSize: 28, fontWeight: 900, color: sym.color, lineHeight: 1 }}>
        7
      </span>
    );
  }
  if (sym.id === 'bolt') return <Zap size={30} color={sym.color} strokeWidth={2.4} />;
  if (sym.id === 'coin') return <CircleDollarSign size={30} color={sym.color} strokeWidth={2.4} />;
  return <Award size={30} color={sym.color} strokeWidth={2.4} />;
};

function rollWeightedSymbol(): number {
    // Stronger realistic house edge so Slot 777 is risky, never an ATM!
    const r = Math.random();
    if (r < 0.03) return 0; // crown
    if (r < 0.10) return 1; // gem
    if (r < 0.22) return 2; // seven
    if (r < 0.42) return 3; // bolt
    if (r < 0.68) return 4; // coin
    return 5; // star
}

const SlotMachineGame: React.FC<{ maxBet: number; onDone: (o: MiniGameOutcome) => void }> = ({ maxBet, onDone }) => {
  const bets = [100_000, 500_000, 2_000_000, 5_000_000].filter((b) => b <= maxBet);
  const [bet, setBet] = useState(bets[0] ?? Math.min(100_000, maxBet));
  const [reels, setReels] = useState<[number, number, number]>([2, 0, 2]);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [sessionNet, setSessionNet] = useState(0);
  const [spins, setSpins] = useState(0);
  const [banner, setBanner] = useState<{ text: string; tone: 'win' | 'jackpot' | 'lose' } | null>(null);
  const spinningRef = useRef<[boolean, boolean, boolean]>([false, false, false]);
  const timersRef = useRef<number[]>([]);
  const isBusy = spinning[0] || spinning[1] || spinning[2];
  const remainingBankroll = maxBet + sessionNet;

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!isBusy) return;
    const t = window.setInterval(() => {
      const sp = spinningRef.current;
      setReels((prev) => [
        sp[0] ? Math.floor(Math.random() * SLOT_SYMBOLS.length) : prev[0],
        sp[1] ? Math.floor(Math.random() * SLOT_SYMBOLS.length) : prev[1],
        sp[2] ? Math.floor(Math.random() * SLOT_SYMBOLS.length) : prev[2],
      ]);
    }, 65);
    return () => window.clearInterval(t);
  }, [isBusy]);

  const spin = () => {
    if (isBusy) return;
    const activeBet = Math.min(bet, remainingBankroll);
    if (activeBet < 100_000) {
      setBanner({ text: 'Saldo habis! Rungkad total — keluar dulu dari mesin.', tone: 'lose' });
      return;
    }

    setBanner(null);
    spinningRef.current = [true, true, true];
    setSpinning([true, true, true]);
    const finalReels: [number, number, number] = [
      rollWeightedSymbol(),
      rollWeightedSymbol(),
      rollWeightedSymbol(),
    ];

    const t1 = window.setTimeout(() => {
      spinningRef.current = [false, true, true];
      setReels((r) => [finalReels[0], r[1], r[2]]);
      setSpinning([false, true, true]);
    }, 480);

    const t2 = window.setTimeout(() => {
      spinningRef.current = [false, false, true];
      setReels((r) => [finalReels[0], finalReels[1], r[2]]);
      setSpinning([false, false, true]);
    }, 860);

    const t3 = window.setTimeout(() => {
      spinningRef.current = [false, false, false];
      setReels(finalReels);
      setSpinning([false, false, false]);
      setSpins((s) => s + 1);

      const [a, b, c] = finalReels;
      if (a === b && b === c) {
        const sym = SLOT_SYMBOLS[a];
        const gross = Math.round(activeBet * sym.mult3);
        const profit = gross - activeBet;
        setSessionNet((n) => n + profit);
        setBanner({
          text: `MAXWIN ${sym.label.toUpperCase()} x${sym.mult3}! +${formatRp(profit)}!`,
          tone: 'jackpot',
        });
      } else if (a === b || b === c || a === c) {
        const pairIdx = a === b ? a : b === c ? b : a;
        const sym = SLOT_SYMBOLS[pairIdx];
        const mult = pairIdx <= 1 ? 1.25 : 0.4;
        const delta = Math.round(activeBet * mult) - activeBet;
        setSessionNet((n) => n + delta);
        setBanner({
          text:
            delta > 0
              ? `2x ${sym.label}! Bonus tipis +${formatRp(delta)}`
              : `Nyaris! 2x ${sym.label}, cashback tipis (${formatRp(delta)})`,
          tone: delta > 0 ? 'win' : 'lose',
        });
      } else {
        setSessionNet((n) => n - activeBet);
        setBanner({ text: `RUNGKAD! -${formatRp(activeBet)} melayang ke bandar.`, tone: 'lose' });
      }
    }, 1220);
    timersRef.current = [t1, t2, t3];
  };

  const leave = () => {
    const won = sessionNet > 0;
    const rungkadParah = sessionNet <= -3_000_000;
    onDone({
      won,
      tier: sessionNet >= 5_000_000 ? 'ace' : won ? 'pass' : 'fail',
      logTag: 'JUDOL · SLOT 777',
      logCategory: won ? 'money' : 'crime',
      flag: rungkadParah ? 'judol_rungkad' : undefined,
      cashDelta: sessionNet,
      bahagiaDelta: won ? 8 : rungkadParah ? -14 : -5,
      karmaDelta: -5,
      summary:
        spins === 0
          ? 'Kamu batal main Slot 777 dan langsung menutup situs.'
          : won
          ? `Hoki di Slot 777 (${spins}x putar)! Tarik WD bersih +${formatRp(sessionNet)} sebelum bandar balik narik!`
          : `Rungkad di Slot 777 (${spins}x putar) sebesar -${formatRp(Math.abs(sessionNet))}! Bandar tersenyum lebar.`,
    });
  };

  return (
    <div className="judol-cabinet">
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag crime" style={{ background: '#F59E0B', color: '#0F172A' }}>
          SIMULASI JUDOL · SLOT 777
        </span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: sessionNet >= 0 ? '#4ADE80' : '#FCA5A5' }}>
          Net: {sessionNet >= 0 ? '+' : '-'}
          {formatRp(Math.abs(sessionNet))}
        </span>
      </div>

      {/* Paytable strip */}
      <div className="slot-paytable tabular">
        <span>Mahkota 15x</span>
        <span>Berlian 8x</span>
        <span>777 6x</span>
        <span>Petir 4x</span>
        <span>Koin 2.5x</span>
      </div>

      {/* 3-Reel Window */}
      <div className="slot-window">
        <div className="slot-winline" aria-hidden="true" />
        {reels.map((symIdx, idx) => {
          const sym = SLOT_SYMBOLS[symIdx];
          return (
            <div
              key={idx}
              className={`slot-reel ${spinning[idx] ? 'spinning' : ''}`}
              style={{ background: sym.bg }}
            >
              <SlotIcon sym={sym} />
              <span style={{ fontSize: 10, fontWeight: 800, color: sym.color }}>{sym.label}</span>
            </div>
          );
        })}
      </div>

      {banner && (
        <div className={`felt-banner ${banner.tone === 'lose' ? 'lose' : 'win'}`} style={{ marginTop: 10 }}>
          {banner.text}
        </div>
      )}

      {/* Bet chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', margin: '11px 0' }}>
        {(bets.length > 0 ? bets : [Math.max(100_000, maxBet)]).map((b) => (
          <button
            key={b}
            type="button"
            disabled={isBusy}
            className={`casino-chip tabular ${bet === b ? 'selected' : ''}`}
            onClick={() => setBet(b)}
          >
            {formatRp(b).replace('Rp ', '')}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 8 }}>
        <button type="button" className="btn-amber" disabled={isBusy || remainingBankroll < 100_000} onClick={spin}>
          <Zap size={16} /> {isBusy ? 'Memutar...' : `PUTAR (${formatRp(Math.min(bet, remainingBankroll)).replace('Rp ', '')})`}
        </button>
        <button type="button" className="btn-secondary" disabled={isBusy} onClick={leave}>
          {spins > 0 ? 'Tarik & Keluar' : 'Batal'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   8. VISUAL JUDI ONLINE: ROKET SPACEMAN / CRASH (Live Multiplier Curve)
   ============================================================================ */
const CrashRocketGame: React.FC<{ maxBet: number; onDone: (o: MiniGameOutcome) => void }> = ({ maxBet, onDone }) => {
  const bets = [100_000, 500_000, 2_000_000, 5_000_000].filter((b) => b <= maxBet);
  const [bet, setBet] = useState(bets[0] ?? Math.min(100_000, maxBet));
  const [phase, setPhase] = useState<'idle' | 'flying' | 'cashed' | 'crashed'>('idle');
  const [mult, setMult] = useState(1.0);
  const [history, setHistory] = useState<number[]>([2.41, 1.18, 4.82, 1.54]);
  const [sessionNet, setSessionNet] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [msg, setMsg] = useState('Pasang taruhan & tekan Cash Out sebelum roket meledak!');
  const crashAtRef = useRef(2.0);
  const multRef = useRef(1.0);
  const activeBetRef = useRef(bet);
  const remainingBankroll = maxBet + sessionNet;

  useEffect(() => {
    if (phase !== 'flying') return;
    const t = window.setInterval(() => {
      const next = Number((multRef.current * 1.032 + 0.015).toFixed(2));
      multRef.current = next;
      if (next >= crashAtRef.current) {
        window.clearInterval(t);
        setMult(crashAtRef.current);
        setPhase('crashed');
        setHistory((h) => [crashAtRef.current, ...h].slice(0, 5));
        setSessionNet((n) => n - activeBetRef.current);
        setMsg(`DUAAR! Roket meledak di ${crashAtRef.current.toFixed(2)}x — rugi -${formatRp(activeBetRef.current)}!`);
      } else {
        setMult(next);
      }
    }, 95);
    return () => window.clearInterval(t);
  }, [phase]);

  const launch = () => {
    const activeBet = Math.min(bet, remainingBankroll);
    if (activeBet < 100_000) {
      setMsg('Saldo habis! Keluar dulu sebelum makin rungkad.');
      return;
    }
    activeBetRef.current = activeBet;
    // Realistic house-edged crash curve (frequent early busts at 1.0x–1.6x!)
    const u = Math.max(0.01, Math.random());
    const crashPoint = Math.max(1.03, Math.min(12.0, Number((0.86 / u).toFixed(2))));
    crashAtRef.current = crashPoint;
    multRef.current = 1.0;
    setMult(1.0);
    setRounds((r) => r + 1);
    setPhase('flying');
    setMsg('Roket meluncur! Klik TARIK CUAN kapan saja!');
  };

  const cashOut = () => {
    if (phase !== 'flying') return;
    const locked = multRef.current;
    const profit = Math.round(activeBetRef.current * (locked - 1));
    setPhase('cashed');
    setSessionNet((n) => n + profit);
    setHistory((h) => [locked, ...h].slice(0, 5));
    setMsg(`CASH OUT di ${locked.toFixed(2)}x! Cuan +${formatRp(profit)} (meledak di ${crashAtRef.current.toFixed(2)}x)!`);
  };

  const leave = () => {
    const won = sessionNet > 0;
    const rungkadParah = sessionNet <= -3_000_000;
    onDone({
      won,
      tier: sessionNet >= 5_000_000 ? 'ace' : won ? 'pass' : 'fail',
      logTag: 'JUDOL · ROKET CRASH',
      logCategory: won ? 'money' : 'crime',
      flag: rungkadParah ? 'judol_rungkad' : undefined,
      cashDelta: sessionNet,
      bahagiaDelta: won ? 8 : rungkadParah ? -14 : -5,
      karmaDelta: -5,
      summary:
        rounds === 0
          ? 'Kamu batal main Roket Crash.'
          : won
          ? `Jago baca timing di Roket Crash (${rounds} ronde)! Tarik bersih +${formatRp(sessionNet)}!`
          : `Telat Cash Out di Roket Crash (${rounds} ronde) — rungkad -${formatRp(Math.abs(sessionNet))}!`,
    });
  };

  // Visual rocket progress along curve
  const progress = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(8));
  const rx = 24 + progress * 255;
  const ry = 122 - Math.pow(progress, 1.35) * 94;
  const pathD = `M 24 122 Q ${(24 + rx) / 2} 122 ${rx.toFixed(1)} ${ry.toFixed(1)}`;
  const curveColor = phase === 'crashed' ? '#EF4444' : phase === 'cashed' ? '#4ADE80' : '#38BDF8';

  return (
    <div className="judol-cabinet">
      <div className="log-meta-row" style={{ marginBottom: 6 }}>
        <span className="log-tag crime" style={{ background: '#38BDF8', color: '#0F172A' }}>
          SIMULASI JUDOL · ROKET CRASH
        </span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: sessionNet >= 0 ? '#4ADE80' : '#FCA5A5' }}>
          Net: {sessionNet >= 0 ? '+' : '-'}
          {formatRp(Math.abs(sessionNet))}
        </span>
      </div>

      {/* Previous rounds chips */}
      <div style={{ display: 'flex', gap: 5, marginBottom: 8, overflowX: 'auto' }}>
        {history.map((h, i) => (
          <span
            key={i}
            className="tabular"
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: 99,
              background: h >= 2 ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.22)',
              color: h >= 2 ? '#86EFAC' : '#FCA5A5',
            }}
          >
            {h.toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Live Space Multiplier SVG */}
      <div className="crash-stage">
        <svg viewBox="0 0 320 140" width="100%" height="140" aria-label="Grafik Roket Crash">
          {[32, 62, 92, 122].map((y) => (
            <line key={y} x1="14" y1={y} x2="306" y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="3 3" />
          ))}
          <path d={pathD} fill="none" stroke={curveColor} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx={rx} cy={ry} r={phase === 'crashed' ? 12 : 6} fill={curveColor} opacity={phase === 'crashed' ? 0.35 : 0.9} />
        </svg>
        <div className="crash-mult-overlay">
          <div
            className="tabular"
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: phase === 'crashed' ? '#F87171' : phase === 'cashed' ? '#4ADE80' : '#FFFFFF',
              lineHeight: 1,
            }}
          >
            {mult.toFixed(2)}x
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#CBD5E1', marginTop: 4 }}>
            {phase === 'crashed' ? 'MELEDAK / RUNGKAD!' : phase === 'cashed' ? 'AMAN TERCAIRKAN!' : phase === 'flying' ? `Potensi: ${formatRp(Math.round(activeBetRef.current * mult))}` : 'SIAP MELUNCUR'}
          </div>
        </div>
      </div>

      <p style={{ margin: '8px 0 10px', fontSize: 12, color: '#E2E8F0', textAlign: 'center', fontWeight: 600 }}>{msg}</p>

      {phase !== 'flying' && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
          {(bets.length > 0 ? bets : [Math.max(100_000, maxBet)]).map((b) => (
            <button
              key={b}
              type="button"
              className={`casino-chip tabular ${bet === b ? 'selected' : ''}`}
              onClick={() => setBet(b)}
            >
              {formatRp(b).replace('Rp ', '')}
            </button>
          ))}
        </div>
      )}

      {phase === 'flying' ? (
        <button type="button" className="btn-primary" onClick={cashOut}>
          <CircleDollarSign size={17} /> TARIK CUAN ({formatRp(Math.round(activeBetRef.current * mult))})
        </button>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 8 }}>
          <button type="button" className="btn-amber" disabled={remainingBankroll < 100_000} onClick={launch}>
            <Rocket size={16} /> TERBANGKAN!
          </button>
          <button type="button" className="btn-secondary" onClick={leave}>
            {rounds > 0 ? 'Tarik & Keluar' : 'Batal'}
          </button>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   9. VISUAL JUDI ONLINE: DADU KOPROK / SIC BO (3 Animated SVG Dice)
   ============================================================================ */
type DiceBetType = 'kecil' | 'besar' | 'genap' | 'ganjil' | 'triple';

const DieSvg: React.FC<{ value: number; rolling: boolean }> = ({ value, rolling }) => {
  const pipCoords: Record<number, Array<[number, number]>> = {
    1: [[26, 26]],
    2: [[15, 15], [37, 37]],
    3: [[15, 15], [26, 26], [37, 37]],
    4: [[15, 15], [37, 15], [15, 37], [37, 37]],
    5: [[15, 15], [37, 15], [26, 26], [15, 37], [37, 37]],
    6: [[15, 14], [37, 14], [15, 26], [37, 26], [15, 38], [37, 38]],
  };
  const pips = pipCoords[value] ?? pipCoords[1];
  return (
    <svg
      width="54"
      height="54"
      viewBox="0 0 52 52"
      className={rolling ? 'die-shake' : ''}
      aria-label={`Dadu ${value}`}
    >
      <rect x="2" y="2" width="48" height="48" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      {pips.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="4.3" fill={value === 1 || value === 4 ? '#DC2626' : '#0F172A'} />
      ))}
    </svg>
  );
};

const DiceKoprokGame: React.FC<{ maxBet: number; onDone: (o: MiniGameOutcome) => void }> = ({ maxBet, onDone }) => {
  const bets = [100_000, 500_000, 2_000_000, 5_000_000].filter((b) => b <= maxBet);
  const [bet, setBet] = useState(bets[0] ?? Math.min(100_000, maxBet));
  const [pickType, setPickType] = useState<DiceBetType>('besar');
  const [dice, setDice] = useState<[number, number, number]>([4, 5, 2]);
  const [rolling, setRolling] = useState(false);
  const [sessionNet, setSessionNet] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [msg, setMsg] = useState('Pilih tebakan Besar/Kecil/Triple lalu kocok 3 dadu!');
  const remainingBankroll = maxBet + sessionNet;

  useEffect(() => {
    if (!rolling) return;
    const t = window.setInterval(() => {
      setDice([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
    }, 80);
    return () => window.clearInterval(t);
  }, [rolling]);

  const roll = () => {
    if (rolling) return;
    const activeBet = Math.min(bet, remainingBankroll);
    if (activeBet < 100_000) {
      setMsg('Saldo habis! Keluar dulu dari meja dadu.');
      return;
    }
    setRolling(true);
    window.setTimeout(() => {
      const res: [number, number, number] = [
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ];
      setDice(res);
      setRolling(false);
      setRounds((r) => r + 1);

      const sum = res[0] + res[1] + res[2];
      const isTriple = res[0] === res[1] && res[1] === res[2];
      let won = false;
      let profit = -activeBet;

      if (pickType === 'triple' && isTriple) {
        won = true;
        profit = activeBet * 11;
      } else if (pickType === 'kecil' && !isTriple && sum >= 4 && sum <= 10) {
        won = true;
        profit = activeBet;
      } else if (pickType === 'besar' && !isTriple && sum >= 11 && sum <= 17) {
        won = true;
        profit = activeBet;
      } else if (pickType === 'genap' && !isTriple && sum % 2 === 0) {
        won = true;
        profit = activeBet;
      } else if (pickType === 'ganjil' && !isTriple && sum % 2 === 1) {
        won = true;
        profit = activeBet;
      }

      setSessionNet((n) => n + profit);
      setMsg(
        won
          ? `Total ${sum}${isTriple ? ' (TRIPLE!!)' : ''} — MENANG +${formatRp(profit)}!`
          : `Total ${sum}${isTriple ? ' (Triple dimakan bandar!)' : ''} — Kalah -${formatRp(activeBet)}!`
      );
    }, 780);
  };

  const leave = () => {
    const won = sessionNet > 0;
    const rungkadParah = sessionNet <= -3_000_000;
    onDone({
      won,
      tier: sessionNet >= 5_000_000 ? 'ace' : won ? 'pass' : 'fail',
      logTag: 'JUDOL · DADU KOPROK',
      logCategory: won ? 'money' : 'crime',
      flag: rungkadParah ? 'judol_rungkad' : undefined,
      cashDelta: sessionNet,
      bahagiaDelta: won ? 7 : -6,
      karmaDelta: -4,
      summary:
        rounds === 0
          ? 'Kamu batal main Dadu Koprok.'
          : won
          ? `Hoki di Dadu Koprok (${rounds}x kocok)! Bawa pulang +${formatRp(sessionNet)}!`
          : `Kalah di Dadu Koprok (${rounds}x kocok) sebesar -${formatRp(Math.abs(sessionNet))}.`,
    });
  };

  const totalSum = dice[0] + dice[1] + dice[2];

  return (
    <div className="judol-cabinet">
      <div className="log-meta-row" style={{ marginBottom: 8 }}>
        <span className="log-tag crime" style={{ background: '#EC4899', color: '#FFFFFF' }}>
          SIMULASI JUDOL · DADU KOPROK
        </span>
        <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: sessionNet >= 0 ? '#4ADE80' : '#FCA5A5' }}>
          Net: {sessionNet >= 0 ? '+' : '-'}
          {formatRp(Math.abs(sessionNet))}
        </span>
      </div>

      {/* 3 Dice Tray */}
      <div className="dice-tray">
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          {dice.map((v, i) => (
            <DieSvg key={i} value={v} rolling={rolling} />
          ))}
        </div>
        <div className="tabular" style={{ marginTop: 8, fontSize: 12, fontWeight: 800, color: '#FDE68A' }}>
          {rolling ? 'Mengocok dadu...' : `Total Mata Dadu: ${totalSum}`}
        </div>
      </div>

      {/* Betting Board */}
      <div className="dice-bet-grid">
        {(
          [
            { id: 'kecil', label: 'KECIL (4–10)', odds: '2x' },
            { id: 'besar', label: 'BESAR (11–17)', odds: '2x' },
            { id: 'genap', label: 'GENAP', odds: '2x' },
            { id: 'ganjil', label: 'GANJIL', odds: '2x' },
            { id: 'triple', label: 'TRIPLE KEMBAR', odds: '12x' },
          ] as Array<{ id: DiceBetType; label: string; odds: string }>
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={rolling}
            className={`dice-bet-tile ${pickType === opt.id ? 'active' : ''} ${opt.id === 'triple' ? 'wide' : ''}`}
            onClick={() => setPickType(opt.id)}
          >
            <span>{opt.label}</span>
            <small className="tabular">{opt.odds}</small>
          </button>
        ))}
      </div>

      <p style={{ margin: '8px 0', fontSize: 12, color: '#E2E8F0', textAlign: 'center', fontWeight: 600 }}>{msg}</p>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
        {(bets.length > 0 ? bets : [Math.max(100_000, maxBet)]).map((b) => (
          <button
            key={b}
            type="button"
            disabled={rolling}
            className={`casino-chip tabular ${bet === b ? 'selected' : ''}`}
            onClick={() => setBet(b)}
          >
            {formatRp(b).replace('Rp ', '')}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 8 }}>
        <button type="button" className="btn-amber" disabled={rolling || remainingBankroll < 100_000} onClick={roll}>
          <Dices size={16} /> {rolling ? 'Mengocok...' : 'KOCOK DADU!'}
        </button>
        <button type="button" className="btn-secondary" disabled={rolling} onClick={leave}>
          {rounds > 0 ? 'Tarik & Keluar' : 'Batal'}
        </button>
      </div>
    </div>
  );
};

export const MiniGameModal: React.FC<MiniGameModalProps> = ({ miniGame, character, onFinish }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const labelId = useId();
  const [instanceKey, setInstanceKey] = useState(0);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (miniGame) {
      setInstanceKey((k) => k + 1);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [miniGame]);

  if (!miniGame) return null;

  const isDarkCabinet =
    miniGame.type === 'liveRush' ||
    miniGame.type === 'slots' ||
    miniGame.type === 'crash' ||
    miniGame.type === 'dice';

  return (
    <dialog ref={ref} aria-labelledby={labelId} onCancel={(e) => e.preventDefault()}>
      <div className={`modal-card ${isDarkCabinet ? 'live-modal-card' : ''}`} id={labelId} key={instanceKey}>
        {miniGame.type === 'negotiate' && (
          <NegotiateGame
            mode={miniGame.mode}
            stake={miniGame.stake}
            title={miniGame.title}
            subtitle={miniGame.subtitle}
            character={character}
            onDone={onFinish}
          />
        )}
        {miniGame.type === 'tactical' && (
          <TacticalBoardGame mode={miniGame.mode} rewardLoot={miniGame.rewardLoot} onDone={onFinish} />
        )}
        {miniGame.type === 'liveRush' && (
          <LiveRushGame
            rewardBase={miniGame.rewardBase}
            topic={miniGame.topic}
            character={character}
            onDone={onFinish}
          />
        )}
        {miniGame.type === 'trading' && (
          <TradingGame
            ticker={miniGame.ticker}
            name={miniGame.name}
            startPrice={miniGame.startPrice}
            capital={miniGame.capital}
            initialMode={miniGame.mode ?? 'futures'}
            onDone={onFinish}
          />
        )}
        {miniGame.type === 'blackjack' && <BlackjackGame maxBet={miniGame.maxBet} onDone={onFinish} />}
        {miniGame.type === 'slots' && <SlotMachineGame maxBet={miniGame.maxBet} onDone={onFinish} />}
        {miniGame.type === 'crash' && <CrashRocketGame maxBet={miniGame.maxBet} onDone={onFinish} />}
        {miniGame.type === 'dice' && <DiceKoprokGame maxBet={miniGame.maxBet} onDone={onFinish} />}
        {miniGame.type === 'exam' && <ExamGame examId={miniGame.examId} onDone={onFinish} />}
      </div>
    </dialog>
  );
};
