import React, { useState } from 'react';
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Dice5, Play, Shuffle, Sparkles } from 'lucide-react';
import { CITIES } from '../engine/data/world';
import {
  ACCESSORIES,
  CLOTH_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  HIJAB_STYLES,
  PortraitConfig,
  SKINS,
  TOPS,
  defaultPortrait,
  randomPortrait,
} from '../engine/portrait';
import { getDailySeedKey } from '../engine/rng';
import { randomFullName } from '../engine/simulation';
import { Gender } from '../engine/types';
import { PerakitPortrait } from './PerakitPortrait';

interface CharacterCreatorProps {
  canCancel?: boolean;
  onCancel?: () => void;
  onStart: (opts: {
    name: string;
    gender: Gender;
    portrait: PortraitConfig;
    cityId: string;
    startAge: number;
  }) => void;
  onStartDaily: () => void;
}

function cycleItem<T extends { id: string }>(list: T[], currentId: string, dir: -1 | 1): T {
  const idx = Math.max(0, list.findIndex((x) => x.id === currentId));
  return list[(idx + dir + list.length) % list.length];
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ canCancel, onCancel, onStart, onStartDaily }) => {
  const [gender, setGender] = useState<Gender>('M');
  const [name, setName] = useState(() => randomFullName('M'));
  const [portrait, setPortrait] = useState<PortraitConfig>(() => defaultPortrait('M'));
  const [cityId, setCityId] = useState('jkt');
  const [startAge, setStartAge] = useState<number>(0);

  const indonesianCities = CITIES.filter((c) => !c.abroad);

  const switchGender = (g: Gender) => {
    setGender(g);
    setName(randomFullName(g));
    setPortrait((prev) => ({ ...defaultPortrait(g), skin: prev.skin }));
  };

  const activeHeadLabel =
    portrait.cover === 'hijab'
      ? `Hijab ${HIJAB_STYLES.find((h) => h.id === portrait.hijabStyle)?.label ?? ''}`
      : HAIR_STYLES.find((h) => h.id === portrait.hairStyle)?.label ?? 'Pendek';

  const activeTopLabel = TOPS.find((t) => t.id === portrait.top)?.label ?? 'Kaos';
  const activeAccLabel = ACCESSORIES.find((a) => a.id === portrait.accessory)?.label ?? 'Tanpa';

  const stepHead = (dir: -1 | 1) => {
    if (portrait.cover === 'hijab') {
      const next = cycleItem(HIJAB_STYLES, portrait.hijabStyle, dir);
      setPortrait((p) => ({ ...p, hijabStyle: next.id }));
    } else {
      const next = cycleItem(HAIR_STYLES, portrait.hairStyle, dir);
      setPortrait((p) => ({ ...p, hairStyle: next.id }));
    }
  };

  return (
    <div className="creator-shell">
      <header className="bitlife-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          {canCancel && onCancel && (
            <button type="button" className="icon-btn-header" onClick={onCancel} aria-label="Kembali">
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <h1 className="canopy-name" style={{ fontSize: 16 }}>
              GILIRAN HIDUP · BUAT TOKOH
            </h1>
            <p className="canopy-meta">Cepat &amp; simpel — tinggal acak atau geser gaya!</p>
          </div>
        </div>
        <button
          type="button"
          className="creator-rand-btn"
          onClick={() => {
            setName(randomFullName(gender));
            setPortrait(randomPortrait(gender, { age: 20 }));
          }}
        >
          <Shuffle size={14} /> Acak
        </button>
      </header>

      <div className="creator-scroll">
        {/* Compact Portrait + Name + Gender */}
        <section className="creator-stage">
          <div className="creator-portrait-box">
            <PerakitPortrait config={portrait} age={22} size={112} bg="#FAF3E3" />
          </div>

          <div className="creator-stage-right">
            <label htmlFor="creator-name" className="creator-label">
              Nama Tokoh
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="creator-name"
                type="text"
                className="creator-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button
                type="button"
                className="creator-mini-btn"
                onClick={() => setName(randomFullName(gender))}
                aria-label="Acak nama"
              >
                <Dice5 size={16} />
              </button>
            </div>

            <div className="creator-gender-row">
              {(['M', 'F'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`game-seg-btn ${gender === g ? 'active' : ''}`}
                  onClick={() => switchGender(g)}
                >
                  {g === 'M' ? 'Laki-laki' : 'Perempuan'}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Simple Single-Screen Mobile Customizer (NO nested tabs!) */}
        <section className="creator-panel">
          {/* 1. Skin Swatches */}
          <div className="creator-field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="creator-label" style={{ margin: 0 }}>Warna Kulit</span>
              {gender === 'F' && (
                <button
                  type="button"
                  className={`mini-toggle-pill ${portrait.cover === 'hijab' ? 'on' : ''}`}
                  onClick={() =>
                    setPortrait((p) => ({
                      ...p,
                      cover: p.cover === 'hijab' ? 'rambut' : 'hijab',
                    }))
                  }
                >
                  {portrait.cover === 'hijab' ? 'Mode: Hijab ✓' : 'Pakai Hijab?'}
                </button>
              )}
            </div>
            <div className="swatch-row">
              {SKINS.map((sk) => (
                <button
                  key={sk.id}
                  type="button"
                  title={sk.label}
                  className={`swatch-btn ${portrait.skin === sk.id ? 'active' : ''}`}
                  style={{ background: sk.c }}
                  onClick={() => setPortrait((p) => ({ ...p, skin: sk.id }))}
                  aria-label={`Kulit ${sk.label}`}
                />
              ))}
            </div>
          </div>

          {/* 2. Fast Stepper Controls (Rambut/Hijab, Baju, Aksesori) */}
          <div className="stepper-stack">
            <div className="stepper-row">
              <span className="stepper-lbl">{portrait.cover === 'hijab' ? 'Hijab' : 'Rambut'}</span>
              <div className="stepper-ctrl">
                <button type="button" className="step-arrow" onClick={() => stepHead(-1)} aria-label="Sebelumnya">
                  <ChevronLeft size={16} />
                </button>
                <span className="step-val">{activeHeadLabel}</span>
                <button type="button" className="step-arrow" onClick={() => stepHead(1)} aria-label="Berikutnya">
                  <ChevronRight size={16} />
                </button>
              </div>
              <button
                type="button"
                className="step-color-dot"
                title="Ganti warna rambut/hijab"
                aria-label="Ganti warna rambut atau hijab"
                style={{
                  background:
                    portrait.cover === 'hijab'
                      ? CLOTH_COLORS.find((c) => c.id === portrait.hijabColor)?.c ?? '#944857'
                      : HAIR_COLORS.find((c) => c.id === portrait.hairColor)?.c ?? '#3B2D28',
                }}
                onClick={() => {
                  if (portrait.cover === 'hijab') {
                    const next = cycleItem(CLOTH_COLORS, portrait.hijabColor, 1);
                    setPortrait((p) => ({ ...p, hijabColor: next.id }));
                  } else {
                    const next = cycleItem(HAIR_COLORS.slice(0, 8), portrait.hairColor, 1);
                    setPortrait((p) => ({ ...p, hairColor: next.id }));
                  }
                }}
              />
            </div>

            <div className="stepper-row">
              <span className="stepper-lbl">Baju</span>
              <div className="stepper-ctrl">
                <button
                  type="button"
                  className="step-arrow"
                  onClick={() => setPortrait((p) => ({ ...p, top: cycleItem(TOPS, p.top, -1).id }))}
                  aria-label="Baju sebelumnya"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="step-val">{activeTopLabel}</span>
                <button
                  type="button"
                  className="step-arrow"
                  onClick={() => setPortrait((p) => ({ ...p, top: cycleItem(TOPS, p.top, 1).id }))}
                  aria-label="Baju berikutnya"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <button
                type="button"
                className="step-color-dot"
                title="Ganti warna baju"
                aria-label="Ganti warna baju"
                style={{ background: CLOTH_COLORS.find((c) => c.id === portrait.topColor)?.c ?? '#556FA3' }}
                onClick={() => setPortrait((p) => ({ ...p, topColor: cycleItem(CLOTH_COLORS, p.topColor, 1).id }))}
              />
            </div>

            <div className="stepper-row">
              <span className="stepper-lbl">Aksesori</span>
              <div className="stepper-ctrl">
                <button
                  type="button"
                  className="step-arrow"
                  onClick={() => setPortrait((p) => ({ ...p, accessory: cycleItem(ACCESSORIES, p.accessory, -1).id }))}
                  aria-label="Aksesori sebelumnya"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="step-val">{activeAccLabel}</span>
                <button
                  type="button"
                  className="step-arrow"
                  onClick={() => setPortrait((p) => ({ ...p, accessory: cycleItem(ACCESSORIES, p.accessory, 1).id }))}
                  aria-label="Aksesori berikutnya"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <button
                type="button"
                className="step-arrow"
                title="Acak wajah"
                aria-label="Acak tampilan"
                onClick={() => setPortrait(randomPortrait(gender, { age: 20 }))}
              >
                <Shuffle size={14} />
              </button>
            </div>
          </div>

          {/* 3. City & Starting Age in one compact row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label htmlFor="creator-city" className="creator-label">
                Kota Lahir
              </label>
              <select
                id="creator-city"
                className="creator-input"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
              >
                {indonesianCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="creator-label">Umur Mulai</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                <button
                  type="button"
                  className={`game-seg-btn ${startAge === 0 ? 'active' : ''}`}
                  onClick={() => setStartAge(0)}
                >
                  0 (Bayi)
                </button>
                <button
                  type="button"
                  className={`game-seg-btn ${startAge === 18 ? 'active' : ''}`}
                  onClick={() => setStartAge(18)}
                >
                  18 (SMA+)
                </button>
              </div>
            </div>
          </div>

          <div className="fate-box">
            <Sparkles size={15} color="#9A3412" style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ fontSize: 11.5, color: '#9A3412', lineHeight: 1.35 }}>
              <strong>Takdir keluarga diacak:</strong> bisa miskin, PNS, konglomerat, single parent, atau yatim piatu!
            </div>
          </div>
        </section>
      </div>

      <div className="creator-footer" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <button
          type="button"
          className="btn-game-start"
          onClick={() =>
            onStart({
              name: name.trim() || randomFullName(gender),
              gender,
              portrait,
              cityId,
              startAge,
            })
          }
        >
          <Play size={17} fill="#FFFFFF" /> MULAI KEHIDUPAN INI!
        </button>
        <button
          type="button"
          className="btn-secondary"
          style={{ minHeight: 38, fontSize: 12, fontWeight: 800 }}
          onClick={onStartDaily}
        >
          <Calendar size={14} /> Mode Harian — Seed Hari Ini ({getDailySeedKey()})
        </button>
      </div>
    </div>
  );
};
