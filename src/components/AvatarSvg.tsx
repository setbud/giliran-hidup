import React from 'react';
import { Gender } from '../engine/types';

interface AvatarSvgProps {
  gender: Gender;
  age: number;
  bahagia: number;
  pintar: number;
  inPrison: boolean;
  size?: number;
  mood?: 'happy' | 'neutral' | 'hype' | 'stressed';
}

export const AvatarSvg: React.FC<AvatarSvgProps> = ({
  gender,
  age,
  bahagia,
  pintar,
  inPrison,
  size = 46,
  mood,
}) => {
  const hairColor = age >= 65 ? '#CBD5E1' : '#1E242B';
  const skin = '#E8B896';
  const skinShade = '#D7A17C';
  const shirt = inPrison ? '#EA580C' : gender === 'M' ? '#0F766E' : '#1D4ED8';
  const collar = inPrison ? '#C2410C' : '#FFFFFF';
  const bg = inPrison ? '#334155' : '#D9EFE9';
  const glasses = pintar >= 76 && age >= 12;
  const effectiveMood = mood ?? (bahagia >= 65 ? 'happy' : bahagia >= 35 ? 'neutral' : 'stressed');
  const mouth =
    effectiveMood === 'hype'
      ? 'M 25 35 Q 32 43 39 35 Z'
      : effectiveMood === 'happy'
      ? 'M 26 36 Q 32 41 38 36'
      : effectiveMood === 'neutral'
      ? 'M 27 37 L 37 37'
      : 'M 26 39 Q 32 35 38 39';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <circle cx="32" cy="32" r="32" fill={bg} />
      {/* Shoulders & Shirt */}
      <path d="M 10 64 C 12 49 20 46 32 46 C 44 46 52 49 54 64 Z" fill={shirt} />
      {inPrison ? (
        <g stroke="#FDBA74" strokeWidth="1.8" opacity="0.65">
          <line x1="16" y1="53" x2="48" y2="53" />
          <line x1="14" y1="59" x2="50" y2="59" />
        </g>
      ) : (
        <path d="M 26 46 L 32 53 L 38 46" fill="none" stroke={collar} strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {/* Neck */}
      <rect x="27.5" y="40" width="9" height="9" rx="4" fill={skinShade} />
      {/* Back Hair for Female */}
      {gender === 'F' && (
        <path
          d="M 16 28 C 16 14 48 14 48 28 L 49 44 C 46 47 18 47 15 44 Z"
          fill={hairColor}
        />
      )}
      {/* Ears */}
      <circle cx="19" cy="30" r="3.2" fill={skinShade} />
      <circle cx="45" cy="30" r="3.2" fill={skinShade} />
      {/* Head */}
      <rect x="20" y="16" width="24" height="28" rx="11.5" fill={skin} />
      {/* Top Hair */}
      {gender === 'M' ? (
        <path
          d="M 19 26 C 19 14 27 11 33 12 C 41 12 46 17 45 26 C 43 21 38 19 31 20 C 26 20 22 22 19 26 Z"
          fill={hairColor}
        />
      ) : (
        <path
          d="M 19 25 C 20 14 28 11 35 12 C 42 13 46 18 45 25 C 40 20 33 19 26 21 C 23 22 21 23 19 25 Z"
          fill={hairColor}
        />
      )}
      {/* Brows */}
      <path d="M 24 25 Q 27 23.8 29.5 24.8" fill="none" stroke={hairColor} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 34.5 24.8 Q 37 23.8 40 25" fill="none" stroke={hairColor} strokeWidth="1.6" strokeLinecap="round" />
      {/* Eyes */}
      <circle cx="27" cy="29" r="1.8" fill="#0F172A" />
      <circle cx="37" cy="29" r="1.8" fill="#0F172A" />
      {/* Optional Glasses */}
      {glasses && (
        <g fill="none" stroke="#1E293B" strokeWidth="1.4">
          <rect x="23" y="26.2" width="8" height="5.6" rx="2" />
          <rect x="33" y="26.2" width="8" height="5.6" rx="2" />
          <line x1="31" y1="29" x2="33" y2="29" />
        </g>
      )}
      {/* Mouth */}
      <path
        d={mouth}
        fill={effectiveMood === 'hype' ? '#7C3F2C' : 'none'}
        stroke="#7C3F2C"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
