import React, { useId } from 'react';
import {
  CLOTH_COLORS,
  HAIR_COLORS,
  INK,
  INK2,
  PortraitConfig,
  SKINS,
} from '../engine/portrait';

function hexToRgb(h: string): [number, number, number] {
  let clean = String(h || '#888888').replace('#', '');
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return '#' + [ch(r), ch(g), ch(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function byId<T extends { id: string }>(list: T[], id: string): T {
  return list.find((x) => x.id === id) ?? list[0];
}

function faceGeom(faceId: string) {
  if (faceId === 'oval') return { rx: 63, ry: 73 };
  if (faceId === 'lonjong') return { rx: 59, ry: 76 };
  if (faceId === 'kotak') return { rx: 66, ry: 70 };
  return { rx: 68, ry: 71 };
}

function hijabDepth(style: string) {
  if (style === 'turban') return 236;
  if (style === 'syari') return 288;
  if (style === 'bergo') return 250;
  if (style === 'pashmina') return 238;
  return 244;
}

export interface PerakitPortraitProps {
  config: PortraitConfig;
  age?: number;
  inPrison?: boolean;
  mood?: 'happy' | 'neutral' | 'hype' | 'stressed';
  size?: number;
  bg?: string;
}

/**
 * Direct TypeScript port of the user's "Perakit Tokoh" 2D chibi portrait engine.
 * Warm dark-brown outlines (#35241E), cel-shading, Indonesian tops/hijab/peci,
 * automatic baby/school/elder/prison adaptations.
 */
export const PerakitPortrait: React.FC<PerakitPortraitProps> = ({
  config,
  age = 22,
  inPrison = false,
  mood,
  size = 52,
  bg = '#FBF6EC',
}) => {
  const uid = useId().replace(/:/g, '');
  const isBaby = age < 3;
  const isElder = age >= 62;
  const isSchool = age >= 6 && age <= 17 && !inPrison;

  const skin = byId(SKINS, config.skin).c;
  const skinSh = shade(skin, -18);
  const g = isBaby ? { rx: 69, ry: 68 } : faceGeom(config.face);

  const effectiveCover = isBaby ? 'rambut' : config.cover;
  const effectiveHairColor = isElder ? '#CBD5E1' : byId(HAIR_COLORS, config.hairColor).c;
  const hairSh = shade(effectiveHairColor, -18);
  const hairHi = shade(effectiveHairColor, 26);

  const hijabC = byId(CLOTH_COLORS, config.hijabColor).c;
  const hijabSh = shade(hijabC, -18);
  const hijabHi = shade(hijabC, 16);

  const effectiveTop = inPrison ? 'prison' : isBaby ? 'baby' : isSchool && config.top === 'kaos' ? 'seragamsekolah' : config.top;
  const topC =
    effectiveTop === 'prison'
      ? '#EA580C'
      : effectiveTop === 'baby'
      ? '#FDE68A'
      : effectiveTop === 'seragamsekolah'
      ? '#FAF9F4'
      : byId(CLOTH_COLORS, config.topColor).c;
  const topSh = shade(topC, -20);
  const topHi = shade(topC, 16);

  // Mood overrides for dynamic gameplay reactions
  const eyesType =
    mood === 'hype' ? 'sipit' : mood === 'stressed' ? 'ngantuk' : config.eyes;
  const browsType =
    mood === 'stressed' ? 'khawatir' : config.brows;
  const mouthType =
    mood === 'hype'
      ? 'tertawa'
      : mood === 'happy'
      ? 'senyum'
      : mood === 'stressed'
      ? 'cemberut'
      : mood === 'neutral'
      ? 'datar'
      : config.mouth;

  const topY = 104 - g.ry;
  const hl = 128 - g.rx - 4;
  const hr = 128 + g.rx + 4;
  const tp = 'M 84 196 Q 128 184 172 196 Q 182 238 180 280 Q 128 290 76 280 Q 74 238 84 196 Z';

  /* ---- Hair Back ---- */
  const renderHairBack = () => {
    if (isBaby) return null;
    const hs = config.hairStyle;
    if (hs === 'panjang' || hs === 'gelombang' || hs === 'tengah') {
      const depth = hs === 'tengah' ? 224 : 265;
      const d =
        hs === 'gelombang'
          ? `M 56 102 C 44 40 78 16 128 16 C 178 16 212 40 200 102 C 210 152 212 204 202 ${depth - 16} Q 192 ${depth} 178 ${depth - 10} L 78 ${depth - 10} Q 64 ${depth} 54 ${depth - 16} C 44 204 46 152 56 102 Z`
          : `M 58 100 C 46 40 78 16 128 16 C 178 16 210 40 198 100 L 204 ${depth} Q 128 ${depth + 12} 52 ${depth} Z`;
      return <path d={d} fill={hairSh} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />;
    }
    if (hs === 'bob') {
      return (
        <path
          d="M 52 104 C 42 36 78 14 128 14 C 178 14 214 36 204 104 Q 210 164 196 178 Q 128 190 60 178 Q 46 164 52 104 Z"
          fill={hairSh}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      );
    }
    if (hs === 'layer') {
      return (
        <path
          d="M 56 102 C 46 38 78 16 128 16 C 178 16 210 38 200 102 L 204 198 L 188 202 L 190 230 Q 128 240 66 230 L 68 202 L 52 198 Z"
          fill={hairSh}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      );
    }
    if (hs === 'kuncirtinggi') {
      return (
        <path
          d="M 142 22 C 194 34 216 98 208 188 C 204 214 182 216 180 186 C 176 116 164 60 136 38 Z"
          fill={hairSh}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      );
    }
    if (hs === 'kuncir1') {
      return (
        <path
          d="M 188 66 C 218 74 228 118 218 170 C 214 194 195 196 193 168 C 190 120 186 88 180 72 Z"
          fill={hairSh}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      );
    }
    if (hs === 'kuncir2') {
      return (
        <g>
          <path
            d="M 68 66 C 38 74 28 118 38 168 C 42 192 61 194 63 166 C 66 118 70 88 76 72 Z"
            fill={hairSh}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path
            d="M 188 66 C 218 74 228 118 218 168 C 214 192 195 194 193 166 C 190 118 186 88 180 72 Z"
            fill={hairSh}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    return null;
  };

  /* ---- Hair Front ---- */
  const renderHairFront = () => {
    if (isBaby) {
      return (
        <path
          d={`M 118 ${topY + 8} Q 124 ${topY - 12} 136 ${topY + 2} Q 130 ${topY + 12} 118 ${topY + 8} Z`}
          fill={effectiveHairColor}
          stroke={INK}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
      );
    }
    const gloss = (
      <path
        d={`M 92 ${topY + 20} Q 116 ${topY + 10} 142 ${topY + 14}`}
        fill="none"
        stroke={hairHi}
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.36"
      />
    );
    const cap = (
      <g>
        <path
          d={`M ${hl} 112 C ${hl - 6} 52 80 ${topY - 10} 128 ${topY - 10} C 176 ${topY - 10} ${hr + 6} 52 ${hr} 112 L ${hr - 6} 112 Q ${hr - 10} 84 ${hr - 18} ${topY + 46} Q 152 ${topY + 30} 128 ${topY + 44} Q 104 ${topY + 30} ${hl + 18} ${topY + 46} Q ${hl + 10} 84 ${hl + 6} 112 Z`}
          fill={effectiveHairColor}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
        {gloss}
      </g>
    );

    switch (config.hairStyle) {
      case 'botak':
        return (
          <path
            d={`M 96 ${topY + 18} A 32 12 0 0 1 126 ${topY + 8}`}
            fill="none"
            stroke="#fff"
            strokeOpacity="0.5"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        );
      case 'cepak':
        return (
          <path
            d={`M ${hl + 3} 102 C ${hl + 1} 50 82 ${topY - 4} 128 ${topY - 4} C 174 ${topY - 4} ${hr - 1} 50 ${hr - 3} 102 L ${hr - 8} 100 Q 170 ${topY + 26} 128 ${topY + 28} Q 86 ${topY + 26} ${hl + 8} 100 Z`}
            fill={effectiveHairColor}
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        );
      case 'mohawk':
        return (
          <g>
            <path
              d="M 106 82 C 98 28 112 8 128 8 C 144 8 158 28 150 82 Q 128 66 106 82 Z"
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'keriting':
        return (
          <g>
            <path
              d={`M ${hl - 4} 108 C ${hl - 16} 88 ${hl - 12} 64 ${hl + 2} 54 C ${hl + 2} 32 82 14 104 20 C 116 6 140 6 152 20 C 174 14 198 32 198 54 C 212 64 216 88 ${hr + 4} 108 L ${hr - 7} 106 Q 178 72 156 76 Q 140 64 128 74 Q 116 64 100 76 Q 78 72 ${hl + 7} 106 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'ikal':
        return (
          <g>
            <path
              d={`M ${hl} 112 C ${hl - 8} 50 78 ${topY - 12} 128 ${topY - 12} C 178 ${topY - 12} ${hr + 8} 50 ${hr} 112 Q 186 80 162 82 Q 144 66 128 80 Q 112 66 94 82 Q 70 80 ${hl} 112 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'sanggul':
        return (
          <g>
            <circle cx="128" cy={topY - 12} r="16" fill={effectiveHairColor} stroke={INK} strokeWidth="4.4" />
            {cap}
          </g>
        );
      case 'kuncir1':
        return (
          <g>
            {cap}
            <circle cx={hr - 4} cy={topY + 30} r="6.5" fill="#D95338" stroke={INK} strokeWidth="2.4" />
          </g>
        );
      case 'kuncir2':
        return (
          <g>
            {cap}
            <circle cx={hl + 4} cy={topY + 30} r="6.5" fill="#D95338" stroke={INK} strokeWidth="2.4" />
            <circle cx={hr - 4} cy={topY + 30} r="6.5" fill="#D95338" stroke={INK} strokeWidth="2.4" />
          </g>
        );
      case 'tengah':
        return (
          <g>
            <path
              d={`M ${hl} 116 C ${hl - 6} 50 80 ${topY - 10} 128 ${topY - 10} C 176 ${topY - 10} ${hr + 6} 50 ${hr} 116 Q 172 90 128 ${topY + 36} Q 84 90 ${hl} 116 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            <path d={`M 128 ${topY + 6} L 128 ${topY + 36}`} stroke={INK2} strokeWidth="2.4" strokeLinecap="round" />
            {gloss}
          </g>
        );
      case 'samping':
        return (
          <g>
            <path
              d={`M ${hl} 112 C ${hl - 6} 50 80 ${topY - 10} 128 ${topY - 10} C 176 ${topY - 10} ${hr + 6} 50 ${hr} 112 L ${hr - 6} 102 Q 172 ${topY + 26} 154 ${topY + 38} Q 112 ${topY + 54} ${hl} 112 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'bob':
        return (
          <g>
            <path
              d={`M ${hl - 5} 168 C ${hl - 10} 94 ${hl - 6} 46 82 ${topY - 10} C 102 ${topY - 14} 154 ${topY - 14} 174 ${topY - 10} C ${hr + 6} 46 ${hr + 10} 94 ${hr + 5} 168 Q ${hr - 4} 172 ${hr - 13} 162 Q ${hr - 8} 116 ${hr - 14} 80 Q 128 66 ${hl + 14} 80 Q ${hl + 8} 116 ${hl + 13} 162 Q ${hl + 4} 172 ${hl - 5} 168 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'pixie':
        return (
          <g>
            <path
              d={`M ${hl} 102 C ${hl - 4} 48 82 ${topY - 8} 128 ${topY - 8} C 174 ${topY - 8} ${hr + 4} 48 ${hr} 102 Q 172 72 150 76 L 136 62 L 122 76 L 104 68 Q 82 74 ${hl} 102 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'undercut':
        return (
          <g>
            <path
              d={`M ${hl + 3} 102 C ${hl + 1} 54 84 ${topY - 2} 128 ${topY - 2} C 172 ${topY - 2} ${hr - 1} 54 ${hr - 3} 102 L ${hr - 8} 100 Q 128 68 ${hl + 8} 100 Z`}
              fill={shade(effectiveHairColor, -14)}
              stroke={INK}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path
              d={`M ${hl + 12} 76 C ${hl + 8} 24 102 ${topY - 14} 132 ${topY - 12} C 168 ${topY - 10} ${hr - 6} 24 ${hr - 10} 74 Q 130 56 ${hl + 12} 76 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'layer':
        return (
          <g>
            <path
              d={`M ${hl} 116 C ${hl - 6} 50 80 ${topY - 10} 128 ${topY - 10} C 176 ${topY - 10} ${hr + 6} 50 ${hr} 116 L ${hr - 8} 118 Q 176 88 156 80 L 142 74 L 128 84 L 112 74 L 98 82 Q 80 88 ${hl + 8} 118 Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {gloss}
          </g>
        );
      case 'kepang2': {
        const renderBraid = (cx: number) => (
          <g key={cx}>
            {[122, 148, 174].map((y, k) => (
              <ellipse
                key={y}
                cx={cx + (k % 2 ? 2.2 : -2.2)}
                cy={y}
                rx="10.5"
                ry="13.5"
                fill={effectiveHairColor}
                stroke={INK}
                strokeWidth="3.4"
              />
            ))}
            <circle cx={cx} cy="194" r="5" fill="#D95338" stroke={INK} strokeWidth="2.2" />
            <path d={`M ${cx - 5} 198 Q ${cx} 215 ${cx + 5} 198 Z`} fill={effectiveHairColor} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          </g>
        );
        return (
          <g>
            {cap}
            {renderBraid(hl + 4)}
            {renderBraid(hr - 4)}
          </g>
        );
      }
      case 'kuncirtinggi':
        return (
          <g>
            {cap}
            <path
              d={`M 112 ${topY + 2} Q 128 ${topY - 16} 144 ${topY + 2} Q 128 ${topY + 8} 112 ${topY + 2} Z`}
              fill={effectiveHairColor}
              stroke={INK}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <circle cx="128" cy={topY - 5} r="6.5" fill="#D95338" stroke={INK} strokeWidth="2.4" />
          </g>
        );
      default:
        return cap;
    }
  };

  /* ---- Hijab ---- */
  const renderHijabBack = () => {
    const len = hijabDepth(config.hijabStyle);
    let d = `M 54 108 C 46 38 82 14 128 14 C 174 14 210 38 202 108 C 208 158 206 ${len - 16} 202 ${len - 4}`;
    d +=
      config.hijabStyle === 'segiempat'
        ? ` Q 186 ${len + 4} 128 ${len + 14} Q 70 ${len + 4} 54 ${len - 4}`
        : ` Q 202 ${len} 186 ${len} L 70 ${len} Q 54 ${len} 54 ${len - 4}`;
    d += ` C 50 ${len - 16} 48 158 54 108 Z`;
    return <path d={d} fill={hijabSh} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />;
  };

  const renderHijabDrape = () => {
    const len = hijabDepth(config.hijabStyle);
    let d = `M 66 176 C 62 204 60 ${len - 24} 62 ${len - 10}`;
    d +=
      config.hijabStyle === 'segiempat'
        ? ` Q 72 ${len} 128 ${len + 12} Q 184 ${len} 194 ${len - 10}`
        : ` Q 62 ${len} 78 ${len} L 178 ${len} Q 194 ${len} 194 ${len - 10}`;
    d += ` C 196 ${len - 24} 194 204 190 176 Q 128 202 66 176 Z`;
    return (
      <g>
        <path d={d} fill={hijabC} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
        <path d={`M 88 198 Q 92 222 86 ${len - 16}`} fill="none" stroke={hijabSh} strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
        <path d={`M 168 198 Q 164 222 170 ${len - 16}`} fill="none" stroke={hijabSh} strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
      </g>
    );
  };

  const renderHijabFrame = () => {
    const orx = g.rx - 2;
    const ory = g.ry - (config.hijabStyle === 'turban' ? 7 : 1);
    const cy = config.hijabStyle === 'turban' ? 111 : 105;
    const outer = 'M 48 102 C 48 34 84 14 128 14 C 172 14 208 34 208 102 C 208 162 174 190 128 190 C 82 190 48 162 48 102 Z';
    const open = `M ${128 - orx} ${cy} A ${orx} ${ory} 0 1 0 ${128 + orx} ${cy} A ${orx} ${ory} 0 1 0 ${128 - orx} ${cy} Z`;
    return (
      <g>
        <path fillRule="evenodd" d={`${outer} ${open}`} fill={hijabC} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
        <path
          d={`M ${128 - orx + 14} ${cy - ory + 16} Q 128 ${cy - ory + 2} ${128 + orx - 14} ${cy - ory + 16}`}
          fill="none"
          stroke={hijabSh}
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path d="M 92 28 Q 128 18 164 28" fill="none" stroke={hijabHi} strokeWidth="4" strokeLinecap="round" opacity="0.32" />
      </g>
    );
  };

  /* ---- Eyes / Brows / Nose / Mouth ---- */
  const renderOneEye = (cx: number, dir: number) => {
    const lash = (
      <path
        d={`M ${cx + dir * 7.5} 106 Q ${cx + dir * 11} 102 ${cx + dir * 12.5} 103.5`}
        fill="none"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    );
    if (eyesType === 'melotot') {
      return (
        <g key={`eye-${cx}`}>
          <circle cx={cx} cy="113" r="11.5" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
          <circle cx={cx} cy="114" r="4.6" fill={INK} />
          <circle cx={cx - 1.8} cy="111.5" r="1.8" fill="#fff" />
        </g>
      );
    }
    if (eyesType === 'sipit') {
      return <path key={`eye-${cx}`} d={`M ${cx - 10.5} 116 Q ${cx} 104 ${cx + 10.5} 116`} fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />;
    }
    if (eyesType === 'ngantuk') {
      return (
        <g key={`eye-${cx}`}>
          <ellipse cx={cx} cy="114" rx="9" ry="6.2" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" />
          <circle cx={cx} cy="115.5" r="4" fill={INK} />
          <circle cx={cx - 1.5} cy="114" r="1.4" fill="#fff" />
          <path d={`M ${cx - 10.5} 109.5 Q ${cx} 111.5 ${cx + 10.5} 109.5`} fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );
    }
    if (eyesType === 'tajam') {
      return (
        <g key={`eye-${cx}`}>
          <path d={`M ${cx - 10} 109 L ${cx + 10} 107 L ${cx + 7.5} 119 Q ${cx} 121 ${cx - 8} 118 Z`} fill="#FFFDF8" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx={cx} cy="113.5" r="4.2" fill={INK} />
          <circle cx={cx - 1.6} cy="111.5" r="1.5" fill="#fff" />
        </g>
      );
    }
    if (eyesType === 'berbinar') {
      return (
        <g key={`eye-${cx}`}>
          <ellipse cx={cx} cy="113.5" rx="9.2" ry="10.2" fill={INK} />
          <ellipse cx={cx} cy="116.8" rx="6.2" ry="4.5" fill="#6B4535" opacity="0.65" />
          <circle cx={cx - 3.1} cy="109.6" r="3.2" fill="#fff" />
          <circle cx={cx + 3.2} cy="117.2" r="1.7" fill="#fff" />
          {lash}
        </g>
      );
    }
    if (eyesType === 'normal') {
      return (
        <g key={`eye-${cx}`}>
          <ellipse cx={cx} cy="113.5" rx="7.6" ry="9" fill="#FFFDF8" stroke={INK} strokeWidth="2.5" />
          <ellipse cx={cx} cy="114" rx="4.6" ry="5.6" fill={INK} />
          <circle cx={cx - 1.8} cy="111" r="1.8" fill="#fff" />
          {lash}
        </g>
      );
    }
    return (
      <g key={`eye-${cx}`}>
        <ellipse cx={cx} cy="113.5" rx="8.8" ry="10.2" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" />
        <ellipse cx={cx} cy="114.2" rx="5.5" ry="6.4" fill={INK} />
        <circle cx={cx - 2.1} cy="110.8" r="2.2" fill="#fff" />
        <circle cx={cx + 2.1} cy="117.2" r="1.2" fill="#fff" />
        {lash}
      </g>
    );
  };

  const renderBrow = (cx: number, dir: number) => {
    const w = browsType === 'tebal' ? 4.8 : 3.2;
    if (browsType === 'lurus') return <path key={`brow-${cx}`} d={`M ${cx - 11} 94 L ${cx + 11} 94`} stroke={INK} strokeWidth={w} strokeLinecap="round" />;
    if (browsType === 'khawatir') return <path key={`brow-${cx}`} d={`M ${cx - dir * 11} 90 Q ${cx} 92 ${cx + dir * 11} 97`} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />;
    if (browsType === 'marah') return <path key={`brow-${cx}`} d={`M ${cx - dir * 11} 98 L ${cx + dir * 11} 90`} stroke={INK} strokeWidth={w} strokeLinecap="round" />;
    return <path key={`brow-${cx}`} d={`M ${cx - 11} 96 Q ${cx} 88 ${cx + 11} 95`} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />;
  };

  const renderNose = () => {
    if (config.nose === 'mancung') return <path d="M 130 123 L 125 133 L 131.5 133" fill="none" stroke={INK2} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />;
    if (config.nose === 'bulat') return <ellipse cx="128" cy="130" rx="4.2" ry="3.2" fill={skinSh} stroke={INK2} strokeWidth="2" />;
    if (config.nose === 'pesek') {
      return (
        <g>
          <circle cx="124.5" cy="131" r="1.5" fill={INK2} />
          <circle cx="131.5" cy="131" r="1.5" fill={INK2} />
        </g>
      );
    }
    return <path d="M 129 125 Q 125.5 130.5 130 132" fill="none" stroke={INK2} strokeWidth="2.3" strokeLinecap="round" />;
  };

  const renderMouth = () => {
    if (isBaby && mood !== 'stressed') {
      return (
        <g>
          <circle cx="128" cy="150" r="8" fill="#60A5FA" stroke={INK} strokeWidth="2.6" />
          <circle cx="128" cy="150" r="3.6" fill="#EFF6FF" stroke={INK} strokeWidth="2" />
        </g>
      );
    }
    if (mouthType === 'gigi') {
      return <path d="M 114 145 Q 128 159 142 145 Q 128 150.5 114 145 Z" fill="#fff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />;
    }
    if (mouthType === 'tertawa') {
      return (
        <g>
          <path d="M 113 144 Q 128 147 143 144 Q 141 163 128 163 Q 115 163 113 144 Z" fill="#8C3328" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M 120 158 Q 128 153 136 158 Q 128 164 120 158 Z" fill="#F2857A" />
          <path d="M 117 146 Q 128 149 139 146" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    }
    if (mouthType === 'datar') return <path d="M 118 150 Q 128 151.5 138 150" fill="none" stroke={INK2} strokeWidth="3" strokeLinecap="round" />;
    if (mouthType === 'cemberut') return <path d="M 117 154 Q 128 146 139 154" fill="none" stroke={INK2} strokeWidth="3" strokeLinecap="round" />;
    return <path d="M 116 146 Q 128 157 140 146" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />;
  };

  /* ---- Head Accessories ---- */
  const renderHeadAccessory = () => {
    if (isBaby || inPrison) return null;
    switch (config.accessory) {
      case 'kacamata':
        return (
          <g>
            <circle cx="103" cy="113.5" r="17.5" fill="#fff" fillOpacity="0.16" stroke={INK} strokeWidth="3.2" />
            <circle cx="153" cy="113.5" r="17.5" fill="#fff" fillOpacity="0.16" stroke={INK} strokeWidth="3.2" />
            <path d="M 120.5 113.5 Q 128 111 135.5 113.5 M 85.5 111 L 60 105 M 170.5 111 L 196 105" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 94 106 L 99 102 M 144 106 L 149 102" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          </g>
        );
      case 'kacamatahitam':
        return (
          <g>
            <path d="M 83 102 L 122 102 L 119.5 121 Q 103 128 86 120 Z" fill="#23252C" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M 134 102 L 173 102 L 170 120 Q 153 128 136.5 121 Z" fill="#23252C" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M 122 107 L 134 107 M 83 105 L 60 100 M 173 105 L 196 100" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 90 108 L 106 108 M 141 108 L 157 108" stroke="#fff" strokeWidth="2.8" opacity="0.4" strokeLinecap="round" />
          </g>
        );
      case 'topi':
        if (effectiveCover === 'hijab') return null;
        return (
          <g>
            <path d={`M 56 ${topY + 34} C 58 ${topY - 12} 198 ${topY - 12} 200 ${topY + 34} Q 128 ${topY + 24} 56 ${topY + 34} Z`} fill="#C96A4B" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <path d={`M 180 ${topY + 28} L 222 ${topY + 36} Q 226 ${topY + 45} 214 ${topY + 45} L 176 ${topY + 40} Z`} fill="#A85237" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="128" cy={topY - 3} r="5" fill="#E6BF5E" stroke={INK} strokeWidth="2.4" />
          </g>
        );
      case 'beanie':
        if (effectiveCover === 'hijab') return null;
        return (
          <g>
            <path d={`M 56 ${topY + 38} C 56 ${topY - 14} 200 ${topY - 14} 200 ${topY + 38} Z`} fill="#3B877C" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <rect x="52" y={topY + 30} width="152" height="15" rx="7.5" fill="#2E6B62" stroke={INK} strokeWidth="3.6" />
            <circle cx="128" cy={topY - 9} r="7.5" fill="#E6BF5E" stroke={INK} strokeWidth="2.8" />
          </g>
        );
      case 'peci':
        if (effectiveCover === 'hijab') return null;
        return (
          <path
            d={`M 84 ${topY - 12} L 172 ${topY - 12} Q 182 ${topY - 12} 181 ${topY + 4} L 178 ${topY + 42} Q 128 ${topY + 34} 78 ${topY + 42} L 75 ${topY + 4} Q 74 ${topY - 12} 84 ${topY - 12} Z`}
            fill="#2D2B30"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
        );
      case 'anting':
        if (effectiveCover === 'hijab') return null;
        return (
          <g>
            <circle cx={128 - g.rx - 4} cy="126" r="4.2" fill="#E6BF5E" stroke={INK} strokeWidth="2.2" />
            <circle cx={128 + g.rx + 4} cy="126" r="4.2" fill="#E6BF5E" stroke={INK} strokeWidth="2.2" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="32 -10 192 230"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, background: bg }}
    >
      {/* Back Hair or Back Hijab */}
      {effectiveCover === 'hijab' ? renderHijabBack() : renderHairBack()}

      {/* Torso / Outfit */}
      <path d={tp} fill={topC} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
      <clipPath id={`tc-${uid}`}>
        <path d={tp} />
      </clipPath>
      <g clipPath={`url(#tc-${uid})`}>
        <path d="M 156 188 L 184 188 L 184 290 L 160 290 Z" fill={topSh} opacity="0.4" />
        <path d="M 86 194 Q 100 232 92 278" fill="none" stroke={topHi} strokeWidth="6" opacity="0.34" />
        {effectiveTop === 'prison' && (
          <g stroke="#7C2D12" strokeWidth="6" opacity="0.55">
            <line x1="74" y1="210" x2="184" y2="210" />
            <line x1="74" y1="230" x2="184" y2="230" />
            <line x1="74" y1="250" x2="184" y2="250" />
          </g>
        )}
        {effectiveTop === 'garis' && (
          <g fill="#fff" opacity="0.55">
            <rect x="74" y="206" width="108" height="6.5" />
            <rect x="74" y="221" width="108" height="6.5" />
            <rect x="74" y="236" width="108" height="6.5" />
          </g>
        )}
        {effectiveTop === 'batik' && (
          <g>
            {[
              [104, 214],
              [152, 214],
              [128, 232],
            ].map(([px, py]) => (
              <g key={`${px}-${py}`}>
                <path d={`M ${px} ${py - 8} L ${px + 7} ${py} L ${px} ${py + 8} L ${px - 7} ${py} Z`} fill="#E6BF5E" opacity="0.92" />
                <circle cx={px} cy={py} r="2.2" fill={topC} />
              </g>
            ))}
          </g>
        )}
        {effectiveTop === 'jaket' && (
          <g>
            <rect x="110" y="186" width="36" height="98" fill="#FAF9F4" />
            <path d="M 110 186 L 110 286 M 146 186 L 146 286" stroke={INK} strokeWidth="2.8" />
          </g>
        )}
        {effectiveTop === 'blazer' && (
          <g>
            <path d="M 106 186 L 128 220 L 150 186 L 144 286 L 112 286 Z" fill="#FAF9F4" />
            <path d="M 106 186 L 128 220 L 116 254 M 150 186 L 128 220 L 140 254" fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          </g>
        )}
      </g>

      {/* Collars */}
      {effectiveTop === 'seragamsekolah' && (
        <g>
          <path d="M 109 188 L 128 202 L 147 188 L 140 198 L 128 206 L 116 198 Z" fill="#274666" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 128 203 L 122 212 L 124 232 L 128 238 L 132 232 L 134 212 Z" fill="#C43D2B" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      )}
      {(effectiveTop === 'kemeja' || effectiveTop === 'batik') && (
        <path d="M 109 188 L 128 202 L 147 188 L 140 198 L 128 206 L 116 198 Z" fill={topC} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {effectiveTop === 'bajukoko' && (
        <rect x="106" y="186" width="44" height="14" rx="6" fill={topC} stroke={INK} strokeWidth="3" />
      )}
      {effectiveTop === 'hoodie' && (
        <g>
          <path d="M 100 190 Q 128 176 156 190 Q 148 203 128 203 Q 108 203 100 190 Z" fill={topSh} stroke={INK} strokeWidth="3.4" />
          <path d="M 118 200 L 116 218 M 138 200 L 140 218" stroke="#FAF9F4" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}
      {effectiveTop === 'kebaya' && (
        <path d="M 90 198 L 172 246 L 166 260 L 84 212 Z" fill="#D9A33A" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      )}

      {/* Hijab Chest Drape */}
      {effectiveCover === 'hijab' && renderHijabDrape()}

      {/* Neck & Ears */}
      {effectiveCover !== 'hijab' && (
        <g>
          <rect x="115" y="160" width="26" height="36" rx="10" fill={skin} stroke={INK} strokeWidth="3.6" />
          <path d="M 116 170 Q 128 182 140 170 L 140 162 L 116 162 Z" fill={skinSh} opacity="0.75" />
          <ellipse cx={128 - g.rx} cy="112" rx="9" ry="13" fill={skin} stroke={INK} strokeWidth="3.6" />
          <ellipse cx={128 + g.rx} cy="112" rx="9" ry="13" fill={skin} stroke={INK} strokeWidth="3.6" />
        </g>
      )}

      {/* Head Silhouette */}
      {config.face === 'kotak' && !isBaby ? (
        <rect
          x={128 - g.rx}
          y={104 - g.ry}
          width={g.rx * 2}
          height={g.ry * 2}
          rx="28"
          fill={skin}
          stroke={INK}
          strokeWidth="4.6"
        />
      ) : (
        <ellipse cx="128" cy="104" rx={g.rx} ry={g.ry} fill={skin} stroke={INK} strokeWidth="4.6" />
      )}

      {/* Warm Cheeks */}
      <ellipse cx="86" cy="136" rx="12" ry="5.5" fill="#ED8278" opacity={isBaby ? '0.4' : '0.26'} />
      <ellipse cx="170" cy="136" rx="12" ry="5.5" fill="#ED8278" opacity={isBaby ? '0.4' : '0.26'} />

      {/* Elder Laugh Lines */}
      {isElder && (
        <path d="M 88 122 Q 91 124 94 122 M 162 122 Q 165 124 168 122" fill="none" stroke={INK2} strokeWidth="1.8" opacity="0.4" strokeLinecap="round" />
      )}

      {/* Face Features */}
      {renderBrow(103, -1)}
      {renderBrow(153, 1)}
      {renderOneEye(103, -1)}
      {renderOneEye(153, 1)}
      {renderNose()}
      {renderMouth()}

      {/* Front Hair or Hijab Frame */}
      {effectiveCover === 'hijab' ? renderHijabFrame() : renderHairFront()}

      {/* Head Accessory */}
      {renderHeadAccessory()}
    </svg>
  );
};
