import React from 'react';

export type GameIconName =
  | 'career'
  | 'assets'
  | 'relations'
  | 'activities'
  | 'live'
  | 'sport'
  | 'gym'
  | 'health'
  | 'study'
  | 'beauty'
  | 'slots'
  | 'rocket'
  | 'dice'
  | 'cards'
  | 'lottery'
  | 'gem'
  | 'crime'
  | 'court'
  | 'pet'
  | 'globe'
  | 'love'
  | 'house'
  | 'car'
  | 'pinjol'
  | 'toddler'
  | 'prison'
  | 'stocks'
  | 'hustle'
  | 'megaphone';

const INK = '#35241E';

export const GameIcon: React.FC<{ name: GameIconName; size?: number }> = ({ name, size = 34 }) => {
  const renderArt = () => {
    switch (name) {
      /* === DOCK & CAREER: Leather Briefcase with Gold Clasp === */
      case 'career':
        return (
          <g>
            <path d="M 14 12 V 9 Q 14 6 17 6 H 23 Q 26 6 26 9 V 12" fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <rect x="5" y="12" width="30" height="22" rx="4.5" fill="#B56E42" stroke={INK} strokeWidth="2.6" />
            <path d="M 5 17 Q 20 23 35 17 V 15 Q 35 12 31 12 H 9 Q 5 12 5 15 Z" fill="#D08452" stroke={INK} strokeWidth="2.4" />
            <rect x="16.5" y="18" width="7" height="5.5" rx="1.5" fill="#FACC15" stroke={INK} strokeWidth="2.2" />
            <path d="M 9 28 H 15" stroke="#8C4F2B" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
          </g>
        );

      /* === DOCK & ASSETS: Gold Coins + Upward Chart === */
      case 'assets':
        return (
          <g>
            <ellipse cx="14" cy="29" rx="9" ry="4" fill="#EAB308" stroke={INK} strokeWidth="2.4" />
            <path d="M 5 24 V 29 C 5 31.2 9 33 14 33 C 19 33 23 31.2 23 29 V 24" fill="#FACC15" stroke={INK} strokeWidth="2.4" />
            <ellipse cx="14" cy="24" rx="9" ry="4" fill="#FEF08A" stroke={INK} strokeWidth="2.4" />
            <path d="M 19 19 L 25 13 L 28.5 16.5 L 35 9" fill="none" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 29.5 9 H 35 V 14.5" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="29" cy="27" r="6.5" fill="#22C55E" stroke={INK} strokeWidth="2.4" />
            <text x="29" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">Rp</text>
          </g>
        );

      /* === DOCK & RELATIONS: Warm Glossy Heart + People Badge === */
      case 'relations':
        return (
          <g>
            <path
              d="M 20 34 C 14 29 5 22.5 5 14.5 C 5 9.5 9 6 13.5 6 C 16.5 6 18.8 7.6 20 10 C 21.2 7.6 23.5 6 26.5 6 C 31 6 35 9.5 35 14.5 C 35 22.5 26 29 20 34 Z"
              fill="#E53935"
              stroke={INK}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M 10.5 13.5 Q 11 10 14.5 9.5" fill="none" stroke="#FFCDD2" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="20" cy="18.5" r="3.4" fill="#FFF8E1" stroke={INK} strokeWidth="1.8" />
            <path d="M 14.5 26 C 15.5 22.8 24.5 22.8 25.5 26" fill="#FFF8E1" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );

      /* === DOCK & ACTIVITIES: Compass Adventure Badge === */
      case 'activities':
        return (
          <g>
            <circle cx="20" cy="20" r="15" fill="#FDE68A" stroke={INK} strokeWidth="2.6" />
            <circle cx="20" cy="20" r="11.5" fill="#FFFDF7" stroke={INK} strokeWidth="2" />
            <path d="M 20 9.5 L 24 20 L 20 18.5 L 16 20 Z" fill="#DC2626" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M 20 30.5 L 16 20 L 20 21.5 L 24 20 Z" fill="#2563EB" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="20" cy="20" r="2.6" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
          </g>
        );

      /* === LIVE BALAS NETIZEN === */
      case 'live':
        return (
          <g>
            <rect x="8" y="6" width="24" height="28" rx="5" fill="#1E293B" stroke={INK} strokeWidth="2.6" />
            <rect x="11" y="10" width="18" height="19" rx="2.5" fill="#38BDF8" stroke={INK} strokeWidth="1.8" />
            <rect x="12.5" y="11.5" width="10" height="5" rx="2" fill="#DC2626" />
            <circle cx="15" cy="14" r="1.2" fill="#FFFFFF" />
            <circle cx="20" cy="21" r="3.5" fill="#F7CFA9" stroke={INK} strokeWidth="1.6" />
            <path d="M 14.5 28 C 15.5 24.5 24.5 24.5 25.5 28" fill="#EF4444" stroke={INK} strokeWidth="1.6" />
            <circle cx="31" cy="11" r="4" fill="#EF4444" stroke={INK} strokeWidth="2" />
          </g>
        );

      /* === JOGGING / FREE SPORT === */
      case 'sport':
        return (
          <g>
            <path d="M 7 25 L 11 13 L 17 14 Q 20 19 26 20 L 32 22 Q 35 23 35 27 V 29 H 7 Z" fill="#0EA5E9" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="6" y="27" width="30" height="4.5" rx="2" fill="#FFFFFF" stroke={INK} strokeWidth="2.3" />
            <path d="M 15 17 L 19 19 M 13 20 L 17 22" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <path d="M 5 17 H 9 M 4 21 H 7" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );

      /* === GYM / WORKOUT === */
      case 'gym':
        return (
          <g>
            <rect x="12" y="17.5" width="16" height="5" rx="1.5" fill="#94A3B8" stroke={INK} strokeWidth="2.4" />
            <rect x="7" y="11" width="6.5" height="18" rx="2.5" fill="#2563EB" stroke={INK} strokeWidth="2.4" />
            <rect x="26.5" y="11" width="6.5" height="18" rx="2.5" fill="#2563EB" stroke={INK} strokeWidth="2.4" />
            <rect x="3.5" y="14" width="4" height="12" rx="1.5" fill="#1E40AF" stroke={INK} strokeWidth="2.2" />
            <rect x="32.5" y="14" width="4" height="12" rx="1.5" fill="#1E40AF" stroke={INK} strokeWidth="2.2" />
          </g>
        );

      /* === HEALTH / HOSPITAL / BPJS === */
      case 'health':
        return (
          <g>
            <path d="M 15 11 V 8 Q 15 6 17 6 H 23 Q 25 6 25 8 V 11" fill="none" stroke={INK} strokeWidth="2.6" />
            <rect x="5" y="11" width="30" height="23" rx="4.5" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
            <path d="M 17 16 H 23 V 20 H 27 V 26 H 23 V 30 H 17 V 26 H 13 V 20 H 17 Z" fill="#DC2626" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </g>
        );

      /* === STUDY / LIBRARY / COLLEGE === */
      case 'study':
        return (
          <g>
            <path d="M 4 16 L 20 8 L 36 16 L 20 24 Z" fill="#1D4ED8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 10 20 V 28 Q 20 33 30 28 V 20" fill="#2563EB" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 32 18 V 28" stroke="#FACC15" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="32" cy="29.5" r="2.5" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
          </g>
        );

      /* === BEAUTY / ESTETIKA === */
      case 'beauty':
        return (
          <g>
            <rect x="17.5" y="25" width="5" height="10" rx="2.5" fill="#F472B6" stroke={INK} strokeWidth="2.3" />
            <ellipse cx="20" cy="16" rx="11" ry="11.5" fill="#EC4899" stroke={INK} strokeWidth="2.5" />
            <ellipse cx="20" cy="16" rx="7.5" ry="8" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
            <path d="M 16 12 L 22 18 M 16 17 L 19 20" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 31 6 L 32.2 9 L 35 10 L 32.2 11 L 31 14 L 29.8 11 L 27 10 L 29.8 9 Z" fill="#FACC15" stroke={INK} strokeWidth="1.4" />
          </g>
        );

      /* === SLOTS 777 === */
      case 'slots':
        return (
          <g>
            <rect x="5" y="8" width="26" height="25" rx="5" fill="#DC2626" stroke={INK} strokeWidth="2.5" />
            <rect x="8.5" y="13" width="19" height="12" rx="2.5" fill="#FEF9C3" stroke={INK} strokeWidth="2" />
            <line x1="15" y1="13" x2="15" y2="25" stroke={INK} strokeWidth="1.6" />
            <line x1="21.5" y1="13" x2="21.5" y2="25" stroke={INK} strokeWidth="1.6" />
            <text x="18" y="22.5" textAnchor="middle" fill="#B91C1C" fontSize="9.5" fontWeight="900">777</text>
            <path d="M 31 22 H 35 V 13" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="35" cy="11.5" r="3.2" fill="#FACC15" stroke={INK} strokeWidth="2" />
          </g>
        );

      /* === ROCKET CRASH === */
      case 'rocket':
        return (
          <g>
            <path d="M 11 29 Q 7 33 6 35 Q 10 34 14 31 Z" fill="#F97316" stroke={INK} strokeWidth="2" />
            <path d="M 12 22 L 8 27 L 14 27 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M 18 28 L 13 32 L 13 26 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M 14 26 C 14 16 22 7 33 7 C 33 18 24 26 14 26 Z" fill="#F8FAFC" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 26 8 C 29 7 33 7 33 7 C 33 7 33 11 32 14 Z" fill="#DC2626" stroke={INK} strokeWidth="2" />
            <circle cx="23" cy="17" r="3.4" fill="#38BDF8" stroke={INK} strokeWidth="2" />
          </g>
        );

      /* === DICE KOPROK === */
      case 'dice':
        return (
          <g>
            <rect x="6" y="13" width="18" height="18" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
            <circle cx="11" cy="18" r="1.8" fill={INK} />
            <circle cx="19" cy="26" r="1.8" fill={INK} />
            <circle cx="15" cy="22" r="2" fill="#DC2626" />
            <rect x="17" y="7" width="17" height="17" rx="4" fill="#FEE2E2" stroke={INK} strokeWidth="2.5" />
            <circle cx="22" cy="12" r="1.7" fill="#DC2626" />
            <circle cx="29" cy="12" r="1.7" fill="#DC2626" />
            <circle cx="22" cy="19" r="1.7" fill="#DC2626" />
            <circle cx="29" cy="19" r="1.7" fill="#DC2626" />
          </g>
        );

      /* === BLACKJACK CARDS === */
      case 'cards':
        return (
          <g>
            <rect x="6" y="9" width="18" height="24" rx="3.5" transform="rotate(-10 15 21)" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
            <rect x="16" y="8" width="18" height="24" rx="3.5" transform="rotate(8 25 20)" fill="#FFFBEB" stroke={INK} strokeWidth="2.4" />
            <path d="M 25 14 L 29 19 L 25 24 L 21 19 Z" fill="#DC2626" />
            <text x="12" y="20" fill={INK} fontSize="8.5" fontWeight="900">A</text>
          </g>
        );

      /* === LOTTERY TICKET === */
      case 'lottery':
        return (
          <g>
            <path d="M 5 12 H 35 V 17 A 3 3 0 0 0 35 23 V 28 H 5 V 23 A 3 3 0 0 0 5 17 Z" fill="#FACC15" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 20 14.5 L 21.8 18 L 25.5 18.5 L 22.8 21 L 23.5 24.8 L 20 23 L 16.5 24.8 L 17.2 21 L 14.5 18.5 L 18.2 18 Z" fill="#DC2626" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        );

      /* === GEM / LOOT / AUCTION === */
      case 'gem':
        return (
          <g>
            <path d="M 11 9 H 29 L 35 17 L 20 33 L 5 17 Z" fill="#38BDF8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 11 9 L 15 17 L 20 33 L 25 17 L 29 9 M 5 17 H 35" fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M 11 9 L 15 17 H 25 L 29 9 Z" fill="#BAE6FD" opacity="0.7" />
          </g>
        );

      /* === CRIME / BANDIT === */
      case 'crime':
        return (
          <g>
            <path d="M 5 19 C 8 12 32 12 35 19 C 34 26 26 27 22 23 Q 20 21 18 23 C 14 27 6 26 5 19 Z" fill="#1E293B" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <ellipse cx="13.5" cy="19.5" rx="3.4" ry="2.2" fill="#FEF08A" />
            <ellipse cx="26.5" cy="19.5" rx="3.4" ry="2.2" fill="#FEF08A" />
            <path d="M 10 11 L 14 7 H 26 L 30 11" fill="#DC2626" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          </g>
        );

      /* === COURT / GAVEL / CORRUPTION === */
      case 'court':
        return (
          <g>
            <rect x="6" y="30" width="22" height="4.5" rx="2" fill="#92400E" stroke={INK} strokeWidth="2.3" />
            <g transform="rotate(-35 21 18)">
              <rect x="19" y="14" width="4.5" height="19" rx="2" fill="#B45309" stroke={INK} strokeWidth="2.2" />
              <rect x="12" y="7" width="18" height="9" rx="2.5" fill="#D97706" stroke={INK} strokeWidth="2.4" />
            </g>
          </g>
        );

      /* === PET (KUCING OYEN) === */
      case 'pet':
        return (
          <g>
            <path d="M 9 16 L 8 7 L 16 12 H 24 L 32 7 L 31 16 C 34 21 32 32 20 32 C 8 32 6 21 9 16 Z" fill="#FB923C" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="15" cy="21" r="2.2" fill={INK} />
            <circle cx="25" cy="21" r="2.2" fill={INK} />
            <path d="M 18 25 Q 20 27 22 25" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <polygon points="18.5,23.5 21.5,23.5 20,25.5" fill="#F43F5E" />
            <path d="M 18 12 V 16 M 22 12 V 16" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
          </g>
        );

      /* === EMIGRATE / GLOBE === */
      case 'globe':
        return (
          <g>
            <circle cx="20" cy="20" r="14" fill="#38BDF8" stroke={INK} strokeWidth="2.6" />
            <path d="M 11 14 Q 16 12 18 17 Q 15 21 19 25 Q 14 29 10 24 Z" fill="#22C55E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M 24 11 Q 30 14 29 21 Q 24 22 23 17 Z" fill="#22C55E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M 26 27 L 35 23 L 31 32 L 29 28.5 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </g>
        );

      /* === LOVE / DATING === */
      case 'love':
        return (
          <g>
            <rect x="6" y="11" width="28" height="20" rx="4" fill="#FFF1F2" stroke={INK} strokeWidth="2.5" />
            <path d="M 6 13 L 20 22 L 34 13" fill="none" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M 20 25 C 17 22.5 14 20 14 17.2 C 14 15.2 15.6 14 17.2 14 C 18.5 14 19.5 14.8 20 15.8 C 20.5 14.8 21.5 14 22.8 14 C 24.4 14 26 15.2 26 17.2 C 26 20 23 22.5 20 25 Z" fill="#E11D48" stroke={INK} strokeWidth="1.8" />
          </g>
        );

      /* === PROPERTY / KOS-KOSAN HOUSE === */
      case 'house':
        return (
          <g>
            <path d="M 5 19 L 20 7 L 35 19 Z" fill="#DC2626" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="9" y="19" width="22" height="15" fill="#FEF3C7" stroke={INK} strokeWidth="2.5" />
            <rect x="16.5" y="24" width="7" height="10" fill="#B45309" stroke={INK} strokeWidth="2.2" />
            <rect x="11.5" y="21.5" width="3.5" height="4" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
            <rect x="25" y="21.5" width="3.5" height="4" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
          </g>
        );

      /* === CAR / VEHICLE === */
      case 'car':
        return (
          <g>
            <path d="M 6 24 L 9 16 Q 11 13 15 13 H 25 Q 29 13 31 16 L 34 24 V 28 H 6 Z" fill="#2563EB" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 11 20 L 13 15.5 H 27 L 29 20 Z" fill="#BAE6FD" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="12" cy="28.5" r="4" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
            <circle cx="28" cy="28.5" r="4" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
            <circle cx="12" cy="28.5" r="1.4" fill="#E2E8F0" />
            <circle cx="28" cy="28.5" r="1.4" fill="#E2E8F0" />
          </g>
        );

      /* === PINJOL / CREDIT ALERT === */
      case 'pinjol':
        return (
          <g>
            <rect x="5" y="11" width="30" height="20" rx="4" fill="#EF4444" stroke={INK} strokeWidth="2.5" />
            <rect x="5" y="15" width="30" height="4.5" fill="#1E293B" />
            <path d="M 22 18 L 16 25 H 20.5 L 18.5 31 L 25.5 23.5 H 21 Z" fill="#FACC15" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        );

      /* === TODDLER BLOCKS === */
      case 'toddler':
        return (
          <g>
            <rect x="6" y="20" width="13" height="13" rx="2.5" fill="#EF4444" stroke={INK} strokeWidth="2.3" />
            <rect x="21" y="20" width="13" height="13" rx="2.5" fill="#3B82F6" stroke={INK} strokeWidth="2.3" />
            <rect x="13.5" y="7" width="13" height="13" rx="2.5" fill="#FACC15" stroke={INK} strokeWidth="2.3" />
            <text x="20" y="16.5" textAnchor="middle" fill={INK} fontSize="8.5" fontWeight="900">A</text>
            <text x="12.5" y="29.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">B</text>
            <text x="27.5" y="29.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">C</text>
          </g>
        );

      /* === PRISON === */
      case 'prison':
        return (
          <g>
            <rect x="6" y="7" width="28" height="26" rx="3" fill="#475569" stroke={INK} strokeWidth="2.5" />
            <line x1="13" y1="7" x2="13" y2="33" stroke="#E2E8F0" strokeWidth="2.8" />
            <line x1="20" y1="7" x2="20" y2="33" stroke="#E2E8F0" strokeWidth="2.8" />
            <line x1="27" y1="7" x2="27" y2="33" stroke="#E2E8F0" strokeWidth="2.8" />
            <rect x="15" y="18" width="10" height="9" rx="2" fill="#F97316" stroke={INK} strokeWidth="2.2" />
          </g>
        );

      /* === STOCKS / CANDLESTICKS === */
      case 'stocks':
        return (
          <g>
            <rect x="5" y="7" width="30" height="26" rx="4.5" fill="#0F172A" stroke={INK} strokeWidth="2.5" />
            <line x1="12" y1="14" x2="12" y2="28" stroke="#22C55E" strokeWidth="2" />
            <rect x="9.5" y="17" width="5" height="8" rx="1" fill="#22C55E" />
            <line x1="20" y1="12" x2="20" y2="26" stroke="#F43F5E" strokeWidth="2" />
            <rect x="17.5" y="15" width="5" height="7" rx="1" fill="#F43F5E" />
            <line x1="28" y1="10" x2="28" y2="24" stroke="#22C55E" strokeWidth="2" />
            <rect x="25.5" y="12" width="5" height="9" rx="1" fill="#22C55E" />
          </g>
        );

      /* === SIDE HUSTLE LAPTOP === */
      case 'hustle':
        return (
          <g>
            <rect x="8" y="9" width="24" height="16" rx="3" fill="#3B82F6" stroke={INK} strokeWidth="2.5" />
            <rect x="11" y="12" width="18" height="10" rx="1.5" fill="#DBEAFE" />
            <path d="M 4 28 L 8 25 H 32 L 36 28 Q 36 31 33 31 H 7 Q 4 31 4 28 Z" fill="#94A3B8" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        );

      /* === MEGAPHONE / ENDORSE === */
      case 'megaphone':
        return (
          <g>
            <path d="M 12 24 L 15 32 H 19 L 17 24 Z" fill="#FACC15" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M 7 16 H 16 L 30 9 V 29 L 16 22 H 7 Q 5 22 5 19 Q 5 16 7 16 Z" fill="#F97316" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 33 14 L 36 12 M 33 19 H 37 M 33 24 L 36 26" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {renderArt()}
    </svg>
  );
};
