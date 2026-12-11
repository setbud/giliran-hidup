---
world: bitlife-modern-clean
seed: seed:e69c9e80d21c2a33
---

# Design System — Giliran Hidup (v2 BitLife × Seandainya)

## Direction

**BitLife-Inspired Indonesian Life-Sim** — mobile-first sandbox combining BitLife's crisp ruby top bar, year-grouped continuous white journal, 5-slot navy action dock above 4 full-width horizontal stat bars, and categorized drill-down activity menus with Seandainya's Indonesian cultural depth, visual interactive mini-games, and multi-asset trading hub.

- **Depth strategy**: Crisp flat white journal paper on timeline, subtle hairline 1px borders (`rgba(15, 23, 42, 0.08)`) with soft tinted elevation on interactive cards and modals. Zero one-sided accent bars, zero raw system emojis.
- **Iconography & visuals**: `lucide-react` 2px stroke icons, reactive `AvatarSvg` portrait (mood-responsive in Live Studio), inline SVG sparklines, real-time SVG candlestick chart, 6×6 architectural tactical board, and bespoke SVG playing cards.
- **Browser UI theming**: Native `<dialog>` modals with `overscroll-behavior: contain`, custom `scrollbar-color`, `accent-color`, and tinted `::selection`.

## Color Tokens

| Token | Value | Role |
| :--- | :--- | :--- |
| `--brand-red-top` | `#C81E2B` | Signature BitLife ruby top header |
| `--brand-red-deep` | `#991B1B` | Top header gradient anchor |
| `--sheet` | `#FFFFFF` | Journal paper, stat dock, elevated cards |
| `--mist` | `#F2F5F8` | Secondary tab canvas |
| `--ink` | `#0F172A` | Primary text |
| `--ink-secondary` | `#334155` | Body / secondary text |
| `--ink-muted` | `#526075` | Captions, years, helper text (≥ 4.5:1) |
| `--emerald-cta-fill` | `#0F7E52` | Elevated `+ UMUR` & primary CTA fill (≥ 4.5:1) |
| `--coral-cta-fill` | `#B91C1C` | Alert & sell CTA fill (≥ 5.0:1) |
| `--amber-fill` | `#B45309` | Roast & 2x Double interactive actions |
| `--dock` | `#162032` | BitLife-style navy navigation dock above stat bars |

## Typography

- **UI & Display**: `Figtree` (self-hosted variable WOFF2, weights 300–900).
- **Data & Counters**: `JetBrains Mono` (self-hosted variable WOFF2, `tabular-nums` for Rupiah, sparklines, P/L, percentages, and timers).

## Layout & Thumb Zone

- **Viewport frame**: Full `100dvh` on mobile; centered `max-width: 430px` app shell on desktop (`>= 520px`).
- **BitLife bottom stack**: 5-slot dock (`Karier`, `Aset`, elevated `66px` circular `+ UMUR`, `Relasi`, `Aktivitas`) positioned cleanly above the 4 compact full-width horizontal stat bars (`Bahagia`, `Sehat`, `Pintar`, `Karisma`).
