import React from 'react';

import { SeasonName, PaperStyle } from '../types/scrapbook';

export type StickerCategory =
  | 'Flowers'
  | 'Hearts'
  | 'Stars'
  | 'Butterflies'
  | 'Bows'
  | 'Cute animals'
  | 'Food and drinks'
  | 'Travel'
  | 'Holidays'
  | 'Seasons'
  | 'Birthday decorations'
  | 'Stars and sparkles'
  | 'Doodles'
  | 'Vintage objects'
  | 'Postage stamps'
  | 'Little handwritten words'
  | 'Arrows and pointers'
  | 'Camera and photography'
  | 'Plants and nature';

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Flowers',
  'Hearts',
  'Stars',
  'Butterflies',
  'Bows',
  'Cute animals',
  'Food and drinks',
  'Travel',
  'Holidays',
  'Seasons',
  'Birthday decorations',
  'Stars and sparkles',
  'Doodles',
  'Vintage objects',
  'Postage stamps',
  'Little handwritten words',
  'Arrows and pointers',
  'Camera and photography',
  'Plants and nature',
];

export interface StickerDefinition {
  id: string;
  name: string;
  category: StickerCategory;
  season?: SeasonName;
  defaultW: number;
  defaultH: number;
  render: () => React.ReactNode;
}

export interface WashiDefinition {
  id: string;
  name: string;
  pattern: string;
  season?: SeasonName;
  bgStyle: React.CSSProperties;
}

export const SEASONAL_PACKS: Record<
  SeasonName,
  {
    label: string;
    tagline: string;
    accentColor: string;
    paperTint: string;
    recommendedPaper: PaperStyle;
  }
> = {
  spring: {
    label: 'Spring',
    tagline: 'Blossoms, meadow pastels & morning rain',
    accentColor: '#A4524C',
    paperTint: '#FBF4EC',
    recommendedPaper: 'floral',
  },
  summer: {
    label: 'Summer',
    tagline: 'Seashells, golden sunbeams & gelato cones',
    accentColor: '#EDA062',
    paperTint: '#FBE5CF',
    recommendedPaper: 'cream',
  },
  autumn: {
    label: 'Autumn',
    tagline: 'Pressed maple leaves, mushrooms & acorns',
    accentColor: '#633F34',
    paperTint: '#EDD2B5',
    recommendedPaper: 'vintage',
  },
  winter: {
    label: 'Winter',
    tagline: 'Cocoa mugs, pine sprigs & paper snowflakes',
    accentColor: '#5B0435',
    paperTint: '#F5E6D4',
    recommendedPaper: 'handmade',
  },
};

export function detectCalendarSeason(date = new Date()): SeasonName {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export interface DecorationDefinition {
  id: string;
  name: string;
  kind:
    | 'paper-clip'
    | 'binder-clip'
    | 'safety-pin'
    | 'ribbon'
    | 'photo-corner'
    | 'torn-strip'
    | 'sticky-note'
    | 'label-tag'
    | 'vintage-ticket'
    | 'decorative-border'
    | 'paper-pocket'
    | 'folded-letter'
    | 'mini-calendar'
    | 'handwritten-date'
    | 'journal-label';
  defaultW: number;
  defaultH: number;
  supportsText?: boolean;
  defaultText?: string;
}

export const STICKER_LIBRARY: StickerDefinition[] = [
  // Flowers
  {
    id: 'flower-daisy',
    name: 'Pressed Daisy',
    category: 'Flowers',
    season: 'spring',
    defaultW: 90,
    defaultH: 90,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <g transform="translate(50,50)">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-26"
              rx="8"
              ry="19"
              fill="#FFFDF8"
              stroke="#E5D7C3"
              strokeWidth="1.2"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="14" fill="#EDA062" stroke="#E0AE7F" strokeWidth="1.5" />
          <circle cx="-4" cy="-3" r="2" fill="#A4524C" opacity="0.65" />
          <circle cx="4" cy="2" r="1.8" fill="#A4524C" opacity="0.65" />
          <circle cx="1" cy="-5" r="1.5" fill="#A4524C" opacity="0.65" />
        </g>
      </svg>
    ),
  },
  {
    id: 'flower-lavender',
    name: 'Lavender Sprig',
    category: 'Flowers',
    defaultW: 76,
    defaultH: 120,
    render: () => (
      <svg viewBox="0 0 80 130" className="w-full h-full drop-shadow-sm">
        <path d="M40 122 C41 86, 40 50, 42 18" stroke="#633F34" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M40 94 C28 84, 24 76, 20 72" stroke="#633F34" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M40 82 C52 72, 56 66, 60 60" stroke="#633F34" strokeWidth="2" fill="none" strokeLinecap="round" />
        {[
          [42, 18], [34, 26], [49, 27], [33, 38], [49, 40], [34, 51], [48, 52], [35, 63], [47, 65],
        ].map(([cx, cy], idx) => (
          <ellipse
            key={idx}
            cx={cx}
            cy={cy}
            rx="6"
            ry="8.5"
            fill={idx % 2 === 0 ? '#A4524C' : '#EDA062'}
            stroke="#5B0435"
            strokeWidth="1"
            transform={`rotate(${idx % 2 === 0 ? -18 : 18} ${cx} ${cy})`}
          />
        ))}
      </svg>
    ),
  },
  {
    id: 'flower-rose',
    name: 'Terracotta Rose',
    category: 'Flowers',
    defaultW: 88,
    defaultH: 88,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M22 68 C14 55, 22 42, 34 48" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.5" />
        <path d="M78 66 C86 53, 78 40, 66 46" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.5" />
        <circle cx="50" cy="48" r="26" fill="#F2DEC9" stroke="#A4524C" strokeWidth="1.5" />
        <path d="M35 45 C35 30, 65 30, 65 45 C65 58, 38 60, 38 46 C38 38, 56 38, 56 47 C56 52, 46 52, 46 46" fill="none" stroke="#A4524C" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },

  // Hearts
  {
    id: 'heart-wax-seal',
    name: 'Wax Seal Heart',
    category: 'Hearts',
    defaultW: 82,
    defaultH: 82,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path
          d="M50 8 C63 7, 74 14, 83 21 C92 29, 93 43, 90 55 C88 68, 84 80, 71 86 C58 92, 44 93, 30 88 C17 83, 9 72, 9 58 C8 43, 12 29, 22 20 C31 12, 39 9, 50 8 Z"
          fill="#A4524C"
          stroke="#5B0435"
          strokeWidth="2"
        />
        <circle cx="50" cy="50" r="28" fill="none" stroke="#F3E2CE" strokeWidth="1.5" opacity="0.65" />
        <path
          d="M50 66 C50 66, 31 53, 31 41 C31 35, 36 31, 41 31 C45 31, 48 34, 50 37 C52 34, 55 31, 59 31 C64 31, 69 35, 69 41 C69 53, 50 66, 50 66 Z"
          fill="#FBF4EC"
        />
      </svg>
    ),
  },
  {
    id: 'heart-doodle',
    name: 'Sketch Heart',
    category: 'Hearts',
    defaultW: 76,
    defaultH: 76,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path
          d="M50 80 C24 62, 16 44, 19 30 C22 18, 38 16, 50 31 C62 16, 78 18, 81 30 C84 44, 76 62, 50 80 Z"
          fill="#E0AE7F"
          stroke="#633F34"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },

  // Stars & Sparkles
  {
    id: 'star-gold',
    name: 'Foil Gold Star',
    category: 'Stars',
    defaultW: 74,
    defaultH: 74,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <polygon
          points="50,8 61,36 91,38 67,56 75,86 50,69 25,86 33,56 9,38 39,36"
          fill="#EDA062"
          stroke="#A4524C"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'sparkle-cluster',
    name: 'Starlight Sparkles',
    category: 'Stars and sparkles',
    defaultW: 86,
    defaultH: 86,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M52 14 L57 38 L81 43 L57 48 L52 72 L47 48 L23 43 L47 38 Z" fill="#EDA062" stroke="#633F34" strokeWidth="1.8" />
        <path d="M24 66 L27 75 L36 78 L27 81 L24 90 L21 81 L12 78 L21 75 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.4" />
        <circle cx="77" cy="23" r="4" fill="#A4524C" stroke="#633F34" strokeWidth="1.2" />
      </svg>
    ),
  },

  // Butterflies
  {
    id: 'butterfly-meadow',
    name: 'Meadow Butterfly',
    category: 'Butterflies',
    defaultW: 92,
    defaultH: 82,
    render: () => (
      <svg viewBox="0 0 100 90" className="w-full h-full drop-shadow-sm">
        <path d="M50 40 C34 12, 8 18, 14 42 C18 55, 36 52, 50 45 Z" fill="#EDA062" stroke="#5B0435" strokeWidth="1.8" />
        <path d="M50 40 C66 12, 92 18, 86 42 C82 55, 64 52, 50 45 Z" fill="#EDA062" stroke="#5B0435" strokeWidth="1.8" />
        <path d="M50 46 C34 50, 18 68, 28 78 C38 86, 48 68, 50 52 Z" fill="#E0AE7F" stroke="#5B0435" strokeWidth="1.8" />
        <path d="M50 46 C66 50, 82 68, 72 78 C62 86, 52 68, 50 52 Z" fill="#E0AE7F" stroke="#5B0435" strokeWidth="1.8" />
        <line x1="50" y1="26" x2="50" y2="66" stroke="#4E3F35" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M49 26 C44 17, 38 15, 36 16" fill="none" stroke="#4E3F35" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M51 26 C56 17, 62 15, 64 16" fill="none" stroke="#4E3F35" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },

  // Bows
  {
    id: 'bow-linen',
    name: 'Velvet Ribbon Bow',
    category: 'Bows',
    defaultW: 98,
    defaultH: 76,
    render: () => (
      <svg viewBox="0 0 120 90" className="w-full h-full drop-shadow-sm">
        <path d="M58 44 L34 80 L48 76 L60 48 Z" fill="#A4524C" stroke="#633F34" strokeWidth="1.6" />
        <path d="M62 44 L86 80 L72 76 L60 48 Z" fill="#A4524C" stroke="#633F34" strokeWidth="1.6" />
        <path d="M56 42 C24 14, 10 38, 24 54 C35 64, 52 50, 56 44 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.8" />
        <path d="M64 42 C96 14, 110 38, 96 54 C85 64, 68 50, 64 44 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.8" />
        <rect x="53" y="36" width="14" height="14" rx="5" fill="#FBF4EC" stroke="#633F34" strokeWidth="1.8" />
      </svg>
    ),
  },

  // Cute animals
  {
    id: 'animal-cat',
    name: 'Sleepy Kitty',
    category: 'Cute animals',
    defaultW: 88,
    defaultH: 88,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M24 44 L22 18 L42 30 C48 28, 52 28, 58 30 L78 18 L76 44 C83 53, 82 72, 68 80 C58 86, 42 86, 32 80 C18 72, 17 53, 24 44 Z" fill="#FFFDF8" stroke="#633F34" strokeWidth="2.2" />
        <path d="M34 52 Q38 56 42 52" fill="none" stroke="#633F34" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M58 52 Q62 56 66 52" fill="none" stroke="#633F34" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="31" cy="60" r="4.5" fill="#E0AE7F" opacity="0.8" />
        <circle cx="69" cy="60" r="4.5" fill="#E0AE7F" opacity="0.8" />
        <path d="M47 59 L53 59 L50 63 Z" fill="#A4524C" />
        <path d="M44 65 Q50 70 56 65" fill="none" stroke="#633F34" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'animal-bunny',
    name: 'Pocket Bunny',
    category: 'Cute animals',
    defaultW: 80,
    defaultH: 96,
    render: () => (
      <svg viewBox="0 0 90 110" className="w-full h-full drop-shadow-sm">
        <ellipse cx="33" cy="28" rx="8" ry="22" fill="#FBF4EC" stroke="#633F34" strokeWidth="2" transform="rotate(-8 33 28)" />
        <ellipse cx="57" cy="28" rx="8" ry="22" fill="#FBF4EC" stroke="#633F34" strokeWidth="2" transform="rotate(8 57 28)" />
        <ellipse cx="33" cy="28" rx="4" ry="14" fill="#E0AE7F" transform="rotate(-8 33 28)" />
        <ellipse cx="57" cy="28" rx="4" ry="14" fill="#E0AE7F" transform="rotate(8 57 28)" />
        <circle cx="45" cy="66" r="26" fill="#FFFDF8" stroke="#806B5B" strokeWidth="2.2" />
        <circle cx="36" cy="62" r="2.6" fill="#4E3F35" />
        <circle cx="54" cy="62" r="2.6" fill="#4E3F35" />
        <circle cx="45" cy="68" r="2.5" fill="#A4524C" />
      </svg>
    ),
  },

  // Food and drinks
  {
    id: 'food-latte',
    name: 'Morning Cup',
    category: 'Food and drinks',
    defaultW: 88,
    defaultH: 88,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M36 22 Q32 14 38 8" fill="none" stroke="#806B5B" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M52 20 Q48 12 54 6" fill="none" stroke="#806B5B" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M22 36 H68 V60 C68 75, 58 84, 45 84 C32 84, 22 75, 22 60 Z" fill="#F7F1E8" stroke="#806B5B" strokeWidth="2.2" />
        <path d="M68 42 C82 42, 82 64, 68 64" fill="none" stroke="#806B5B" strokeWidth="2.4" />
        <ellipse cx="45" cy="36" rx="23" ry="6" fill="#D5B698" stroke="#806B5B" strokeWidth="1.8" />
        <ellipse cx="45" cy="86" rx="30" ry="5" fill="#E8DFD1" stroke="#806B5B" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    id: 'food-strawberry',
    name: 'Garden Berry',
    category: 'Food and drinks',
    defaultW: 78,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 90 100" className="w-full h-full drop-shadow-sm">
        <path d="M45 24 C22 24, 16 48, 25 68 C32 82, 41 90, 45 90 C49 90, 58 82, 65 68 C74 48, 68 24, 45 24 Z" fill="#A4524C" stroke="#633F34" strokeWidth="2" />
        <path d="M28 25 C34 15, 42 18, 45 24 C48 18, 56 15, 62 25 C54 29, 36 29, 28 25 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.6" />
        {[[35,44],[52,42],[44,54],[33,62],[55,60],[45,74]].map(([x,y],i)=>(
          <circle key={i} cx={x} cy={y} r="1.8" fill="#EDA062" />
        ))}
      </svg>
    ),
  },

  // Travel
  {
    id: 'travel-suitcase',
    name: 'Vintage Suitcase',
    category: 'Travel',
    defaultW: 96,
    defaultH: 82,
    render: () => (
      <svg viewBox="0 0 110 90" className="w-full h-full drop-shadow-sm">
        <path d="M42 22 V14 C42 10, 68 10, 68 14 V22" fill="none" stroke="#633F34" strokeWidth="3" />
        <rect x="16" y="22" width="78" height="54" rx="8" fill="#E0AE7F" stroke="#633F34" strokeWidth="2.2" />
        <rect x="30" y="22" width="7" height="54" fill="#633F34" />
        <rect x="73" y="22" width="7" height="54" fill="#633F34" />
        <circle cx="55" cy="48" r="9" fill="#EDA062" stroke="#633F34" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'travel-compass',
    name: 'Brass Compass',
    category: 'Travel',
    defaultW: 84,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <circle cx="50" cy="52" r="34" fill="#EDA062" stroke="#633F34" strokeWidth="2.5" />
        <circle cx="50" cy="52" r="27" fill="#FBF4EC" stroke="#633F34" strokeWidth="1.2" />
        <polygon points="50,28 57,52 50,48 43,52" fill="#A4524C" />
        <polygon points="50,76 57,52 50,56 43,52" fill="#633F34" />
        <circle cx="50" cy="52" r="3.5" fill="#5B0435" />
      </svg>
    ),
  },

  // Holidays & Seasons
  {
    id: 'holiday-crescent',
    name: 'Winter Moon & Bough',
    category: 'Holidays',
    defaultW: 86,
    defaultH: 86,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M58 18 C36 22, 26 45, 36 66 C44 82, 66 86, 78 74 C60 76, 46 62, 46 44 C46 31, 51 23, 58 18 Z" fill="#EDA062" stroke="#633F34" strokeWidth="2" />
        <polygon points="68,44 58,64 78,64" fill="#A4524C" stroke="#5B0435" strokeWidth="1.6" />
        <polygon points="68,32 60,48 76,48" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'season-autumn-leaf',
    name: 'Pressed Maple Leaf',
    category: 'Seasons',
    season: 'autumn',
    defaultW: 86,
    defaultH: 86,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path
          d="M50 12 L58 32 L78 26 L68 46 L86 56 L66 64 L70 76 L52 70 L50 88 L48 70 L30 76 L34 64 L14 56 L32 46 L22 26 L42 32 Z"
          fill="#EDA062"
          stroke="#633F34"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line x1="50" y1="24" x2="50" y2="86" stroke="#633F34" strokeWidth="1.6" />
      </svg>
    ),
  },

  // Birthday
  {
    id: 'birthday-cake',
    name: 'Celebration Cake',
    category: 'Birthday decorations',
    defaultW: 88,
    defaultH: 92,
    render: () => (
      <svg viewBox="0 0 100 105" className="w-full h-full drop-shadow-sm">
        <rect x="47" y="18" width="6" height="18" rx="2" fill="#EDA062" stroke="#633F34" strokeWidth="1.5" />
        <path d="M50 8 C54 13, 54 17, 50 18 C46 17, 46 13, 50 8 Z" fill="#A4524C" />
        <rect x="22" y="36" width="56" height="24" rx="6" fill="#E0AE7F" stroke="#633F34" strokeWidth="2" />
        <rect x="16" y="58" width="68" height="28" rx="6" fill="#FBF4EC" stroke="#633F34" strokeWidth="2" />
        <path d="M22 46 Q30 53 38 46 Q46 53 54 46 Q62 53 70 46 Q74 50 78 46" fill="none" stroke="#FBF4EC" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },

  // Doodles
  {
    id: 'doodle-swirl',
    name: 'Notebook Swirl',
    category: 'Doodles',
    defaultW: 88,
    defaultH: 52,
    render: () => (
      <svg viewBox="0 0 120 60" className="w-full h-full">
        <path
          d="M10 38 C28 12, 42 46, 56 26 C70 6, 84 48, 108 22"
          fill="none"
          stroke="#806B5B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },

  // Vintage objects
  {
    id: 'vintage-key',
    name: 'Brass Diary Key',
    category: 'Vintage objects',
    defaultW: 92,
    defaultH: 56,
    render: () => (
      <svg viewBox="0 0 120 60" className="w-full h-full drop-shadow-sm">
        <circle cx="28" cy="30" r="16" fill="none" stroke="#E0AE7F" strokeWidth="5" />
        <circle cx="28" cy="30" r="8" fill="none" stroke="#633F34" strokeWidth="1.5" />
        <line x1="44" y1="30" x2="105" y2="30" stroke="#E0AE7F" strokeWidth="5" strokeLinecap="round" />
        <path d="M84 30 V44 M96 30 V42" stroke="#E0AE7F" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
    ),
  },

  // Postage stamps
  {
    id: 'stamp-airmail',
    name: 'Vintage Air Mail Stamp',
    category: 'Postage stamps',
    defaultW: 92,
    defaultH: 108,
    render: () => (
      <svg viewBox="0 0 100 116" className="w-full h-full drop-shadow-sm">
        <rect x="6" y="6" width="88" height="104" fill="#FCF7EE" stroke="#806B5B" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="14" y="14" width="72" height="88" fill="#E8CFC2" stroke="#633F34" strokeWidth="1.2" />
        <circle cx="50" cy="52" r="22" fill="#FBF4EC" opacity="0.85" />
        <path d="M36 55 L50 40 L64 55 L50 50 Z" fill="#5B0435" />
        <text x="50" y="92" textAnchor="middle" fontSize="9" fill="#3D211B" fontFamily="Courier Prime, monospace" fontWeight="bold">
          PAR AVION · 25¢
        </text>
      </svg>
    ),
  },
  {
    id: 'stamp-botanical',
    name: 'Botanical Post Stamp',
    category: 'Postage stamps',
    defaultW: 92,
    defaultH: 108,
    render: () => (
      <svg viewBox="0 0 100 116" className="w-full h-full drop-shadow-sm">
        <rect x="6" y="6" width="88" height="104" fill="#FBF4EC" stroke="#633F34" strokeWidth="1.5" strokeDasharray="3 4" />
        <rect x="14" y="14" width="72" height="88" fill="#E0AE7F" opacity="0.55" stroke="#633F34" strokeWidth="1.2" />
        <path d="M50 80 V36 M50 62 C38 56, 35 45, 42 40 M50 52 C62 46, 65 36, 58 32" fill="none" stroke="#5B0435" strokeWidth="2.2" strokeLinecap="round" />
        <text x="50" y="94" textAnchor="middle" fontSize="8" fill="#3D211B" fontFamily="Fraunces, serif">
          EVERPAGES POST
        </text>
      </svg>
    ),
  },

  // Little handwritten words
  {
    id: 'word-remember',
    name: '"remember this"',
    category: 'Little handwritten words',
    defaultW: 138,
    defaultH: 48,
    render: () => (
      <svg viewBox="0 0 180 60" className="w-full h-full">
        <text x="90" y="37" textAnchor="middle" fontSize="27" fill="#3A2E26" fontFamily="Caveat, cursive" fontWeight="700">
          remember this
        </text>
        <path d="M22 45 Q90 52 158 43" fill="none" stroke="#A4524C" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'word-forever',
    name: '"little joys"',
    category: 'Little handwritten words',
    defaultW: 120,
    defaultH: 48,
    render: () => (
      <svg viewBox="0 0 160 60" className="w-full h-full">
        <rect x="10" y="12" width="140" height="36" rx="6" fill="#E0AE7F" opacity="0.65" />
        <text x="80" y="37" textAnchor="middle" fontSize="26" fill="#3A2E26" fontFamily="Caveat, cursive" fontWeight="700">
          little joys
        </text>
      </svg>
    ),
  },

  // Arrows and pointers
  {
    id: 'arrow-curved',
    name: 'Hand-Drawn Arrow',
    category: 'Arrows and pointers',
    defaultW: 96,
    defaultH: 54,
    render: () => (
      <svg viewBox="0 0 120 65" className="w-full h-full">
        <path d="M12 46 Q56 12 104 34" fill="none" stroke="#806B5B" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M92 22 L106 35 L89 42" fill="none" stroke="#806B5B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  // Camera and photography
  {
    id: 'camera-analog',
    name: '35mm Film Camera',
    category: 'Camera and photography',
    defaultW: 100,
    defaultH: 76,
    render: () => (
      <svg viewBox="0 0 120 90" className="w-full h-full drop-shadow-sm">
        <rect x="14" y="24" width="92" height="54" rx="8" fill="#4A3F38" stroke="#3A2E26" strokeWidth="2" />
        <rect x="14" y="24" width="92" height="17" rx="4" fill="#D9CFC3" stroke="#3A2E26" strokeWidth="1.8" />
        <rect x="42" y="14" width="26" height="10" rx="3" fill="#D9CFC3" stroke="#3A2E26" strokeWidth="1.8" />
        <circle cx="62" cy="53" r="18" fill="#E6DFD5" stroke="#3A2E26" strokeWidth="2" />
        <circle cx="62" cy="53" r="11" fill="#3A2E26" />
        <circle cx="58" cy="49" r="3" fill="#F7F1E8" opacity="0.65" />
        <circle cx="29" cy="48" r="5" fill="#A4524C" />
      </svg>
    ),
  },

  // Plants and nature
  {
    id: 'plant-fern',
    name: 'Pressed Autumn Branch',
    category: 'Plants and nature',
    defaultW: 86,
    defaultH: 112,
    render: () => (
      <svg viewBox="0 0 90 120" className="w-full h-full drop-shadow-sm">
        <path d="M44 112 Q46 65 50 18" fill="none" stroke="#633F34" strokeWidth="2.4" strokeLinecap="round" />
        {[
          [48, 28, -32], [52, 34, 30], [46, 48, -35], [52, 54, 34], [45, 68, -35], [51, 74, 32], [44, 88, -30],
        ].map(([x, y, rot], idx) => (
          <ellipse
            key={idx}
            cx={x + (rot < 0 ? -12 : 12)}
            cy={y}
            rx="11"
            ry="5"
            fill="#E0AE7F"
            stroke="#633F34"
            strokeWidth="1.4"
            transform={`rotate(${rot} ${x + (rot < 0 ? -12 : 12)} ${y})`}
          />
        ))}
      </svg>
    ),
  },

  // Expanded Seasonal & Handwritten Stickers
  {
    id: 'season-spring-blossom',
    name: 'Spring Blossom',
    category: 'Seasons',
    season: 'spring',
    defaultW: 84,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="50"
            cy="28"
            rx="14"
            ry="18"
            fill="#F3E2CE"
            stroke="#A4524C"
            strokeWidth="1.5"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <circle cx="50" cy="50" r="10" fill="#EDA062" stroke="#633F34" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'season-summer-sun',
    name: 'Warm Summer Sun',
    category: 'Seasons',
    season: 'summer',
    defaultW: 84,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="10"
            x2="50"
            y2="21"
            stroke="#EDA062"
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <circle cx="50" cy="50" r="21" fill="#EDA062" stroke="#A4524C" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'season-winter-snowflake',
    name: 'Paper Snowflake',
    category: 'Seasons',
    season: 'winter',
    defaultW: 82,
    defaultH: 82,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <circle cx="50" cy="50" r="40" fill="#F3E2CE" opacity="0.65" />
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 50 50)`}>
            <line x1="50" y1="14" x2="50" y2="86" stroke="#5B0435" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M42 26 L50 34 L58 26 M42 74 L50 66 L58 74" fill="none" stroke="#5B0435" strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    id: 'word-december',
    name: '"our year"',
    category: 'Little handwritten words',
    defaultW: 128,
    defaultH: 50,
    render: () => (
      <svg viewBox="0 0 160 60" className="w-full h-full">
        <rect x="14" y="10" width="132" height="38" rx="18" fill="#E0AE7F" opacity="0.72" />
        <text x="80" y="37" textAnchor="middle" fontSize="27" fill="#5B0435" fontFamily="Caveat, cursive" fontWeight="700">
          our year
        </text>
      </svg>
    ),
  },
  {
    id: 'doodle-balloon',
    name: 'Drifting Balloon',
    category: 'Birthday decorations',
    defaultW: 72,
    defaultH: 108,
    render: () => (
      <svg viewBox="0 0 80 120" className="w-full h-full drop-shadow-sm">
        <path d="M40 72 Q35 92 43 114" fill="none" stroke="#633F34" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="40" cy="40" rx="24" ry="30" fill="#A4524C" stroke="#5B0435" strokeWidth="2" />
        <ellipse cx="32" cy="30" rx="6" ry="10" fill="#FBF4EC" opacity="0.55" transform="rotate(-18 32 30)" />
        <polygon points="36,70 44,70 40,75" fill="#5B0435" />
      </svg>
    ),
  },
  {
    id: 'butterfly-gold',
    name: 'Sunlit Swallowtail',
    category: 'Butterflies',
    season: 'summer',
    defaultW: 90,
    defaultH: 80,
    render: () => (
      <svg viewBox="0 0 100 90" className="w-full h-full drop-shadow-sm">
        <path d="M50 40 C30 14, 10 22, 16 44 C20 56, 38 52, 50 45 Z" fill="#EDA062" stroke="#633F34" strokeWidth="1.8" />
        <path d="M50 40 C70 14, 90 22, 84 44 C80 56, 62 52, 50 45 Z" fill="#EDA062" stroke="#633F34" strokeWidth="1.8" />
        <path d="M50 46 C34 52, 22 72, 30 80 C40 85, 48 68, 50 52 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.6" />
        <path d="M50 46 C66 52, 78 72, 70 80 C60 85, 52 68, 50 52 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.6" />
        <line x1="50" y1="26" x2="50" y2="66" stroke="#3D211B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  // Part 5 — Living Seasons Stickers
  {
    id: 'season-spring-tulip',
    name: 'Garden Tulip',
    category: 'Seasons',
    season: 'spring',
    defaultW: 76,
    defaultH: 102,
    render: () => (
      <svg viewBox="0 0 80 110" className="w-full h-full drop-shadow-sm">
        <path d="M40 98 V54" stroke="#633F34" strokeWidth="3" strokeLinecap="round" />
        <path d="M40 84 C26 78, 22 66, 26 58 C34 64, 38 74, 40 84 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="1.4" />
        <path d="M24 38 C22 18, 34 16, 40 30 C46 16, 58 18, 56 38 C56 52, 24 52, 24 38 Z" fill="#A4524C" stroke="#5B0435" strokeWidth="1.8" />
        <path d="M33 22 C37 14, 43 14, 47 22 L40 42 Z" fill="#EDA062" opacity="0.85" />
      </svg>
    ),
  },
  {
    id: 'season-spring-rain',
    name: 'Spring Shower',
    category: 'Seasons',
    season: 'spring',
    defaultW: 88,
    defaultH: 82,
    render: () => (
      <svg viewBox="0 0 100 90" className="w-full h-full drop-shadow-sm">
        <path d="M26 52 H74 C83 52, 86 38, 76 34 C74 20, 56 16, 48 26 C38 20, 22 28, 24 40 C16 42, 18 52, 26 52 Z" fill="#FBF4EC" stroke="#633F34" strokeWidth="2" />
        <path d="M36 62 L32 74 M50 62 L46 76 M64 62 L60 74" stroke="#A4524C" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'season-summer-shell',
    name: 'Scallop Seashell',
    category: 'Seasons',
    season: 'summer',
    defaultW: 84,
    defaultH: 76,
    render: () => (
      <svg viewBox="0 0 100 90" className="w-full h-full drop-shadow-sm">
        <path d="M50 74 C24 72, 12 46, 20 26 C34 14, 66 14, 80 26 C88 46, 76 72, 50 74 Z" fill="#F5E6D4" stroke="#A4524C" strokeWidth="2" />
        <line x1="50" y1="74" x2="30" y2="24" stroke="#E0AE7F" strokeWidth="1.6" />
        <line x1="50" y1="74" x2="50" y2="18" stroke="#E0AE7F" strokeWidth="1.6" />
        <line x1="50" y1="74" x2="70" y2="24" stroke="#E0AE7F" strokeWidth="1.6" />
        <rect x="42" y="72" width="16" height="8" rx="3" fill="#EDA062" stroke="#633F34" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'season-summer-icecream',
    name: 'Gelato Cone',
    category: 'Seasons',
    season: 'summer',
    defaultW: 72,
    defaultH: 100,
    render: () => (
      <svg viewBox="0 0 80 110" className="w-full h-full drop-shadow-sm">
        <polygon points="24,52 56,52 40,98" fill="#E0AE7F" stroke="#633F34" strokeWidth="2" strokeLinejoin="round" />
        <line x1="30" y1="64" x2="48" y2="64" stroke="#633F34" strokeWidth="1.2" opacity="0.5" />
        <line x1="34" y1="76" x2="45" y2="76" stroke="#633F34" strokeWidth="1.2" opacity="0.5" />
        <circle cx="34" cy="40" r="14" fill="#F3E2CE" stroke="#A4524C" strokeWidth="1.8" />
        <circle cx="48" cy="42" r="13" fill="#EDA062" stroke="#633F34" strokeWidth="1.8" />
        <circle cx="41" cy="28" r="12" fill="#FBF4EC" stroke="#633F34" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    id: 'season-autumn-mushroom',
    name: 'Woodland Mushroom',
    category: 'Seasons',
    season: 'autumn',
    defaultW: 80,
    defaultH: 88,
    render: () => (
      <svg viewBox="0 0 90 100" className="w-full h-full drop-shadow-sm">
        <path d="M35 50 H55 L58 86 C58 90, 32 90, 32 86 Z" fill="#FBF4EC" stroke="#633F34" strokeWidth="2" />
        <path d="M14 52 C14 24, 76 24, 76 52 C62 56, 28 56, 14 52 Z" fill="#A4524C" stroke="#5B0435" strokeWidth="2" />
        <circle cx="32" cy="39" r="4.5" fill="#FBF4EC" />
        <circle cx="52" cy="34" r="5" fill="#FBF4EC" />
        <circle cx="62" cy="45" r="3.2" fill="#FBF4EC" />
      </svg>
    ),
  },
  {
    id: 'season-autumn-acorn',
    name: 'Oak Acorn',
    category: 'Seasons',
    season: 'autumn',
    defaultW: 72,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 80 95" className="w-full h-full drop-shadow-sm">
        <path d="M22 42 C22 70, 34 82, 40 85 C46 82, 58 70, 58 42 Z" fill="#E0AE7F" stroke="#633F34" strokeWidth="2" />
        <path d="M16 42 C16 24, 64 24, 64 42 Z" fill="#633F34" stroke="#472B22" strokeWidth="2" />
        <path d="M40 26 V14 C40 12, 44 10, 47 12" fill="none" stroke="#633F34" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'season-winter-cocoa',
    name: 'Hot Chocolate Mug',
    category: 'Seasons',
    season: 'winter',
    defaultW: 84,
    defaultH: 84,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M24 38 H70 V68 C70 80, 60 86, 47 86 C34 86, 24 80, 24 68 Z" fill="#A4524C" stroke="#5B0435" strokeWidth="2.2" />
        <path d="M70 46 C82 46, 82 66, 70 66" fill="none" stroke="#5B0435" strokeWidth="2.4" />
        <ellipse cx="47" cy="38" rx="23" ry="6" fill="#633F34" />
        <rect x="34" y="30" width="9" height="8" rx="2" fill="#FBF4EC" />
        <rect x="48" y="29" width="9" height="8" rx="2" fill="#FBF4EC" />
        <path d="M38 18 Q35 12 40 8 M54 17 Q51 11 56 7" fill="none" stroke="#633F34" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'season-winter-pine',
    name: 'Winter Pine & Berries',
    category: 'Seasons',
    season: 'winter',
    defaultW: 88,
    defaultH: 88,
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <path d="M24 78 Q50 50 76 22" fill="none" stroke="#633F34" strokeWidth="2.4" strokeLinecap="round" />
        {[32, 44, 56, 68].map((t, i) => (
          <g key={i}>
            <line x1={t} y1={100 - t} x2={t - 14} y2={100 - t - 10} stroke="#633F34" strokeWidth="2.4" strokeLinecap="round" />
            <line x1={t} y1={100 - t} x2={t + 8} y2={100 - t + 14} stroke="#633F34" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        <circle cx="46" cy="54" r="5" fill="#5B0435" />
        <circle cx="54" cy="48" r="4.5" fill="#A4524C" />
        <circle cx="42" cy="45" r="4" fill="#A4524C" />
      </svg>
    ),
  },
];

export const WASHI_LIBRARY: WashiDefinition[] = [
  {
    id: 'washi-floral',
    name: 'Meadow Floral',
    pattern: 'Floral',
    bgStyle: {
      backgroundColor: 'rgba(247, 236, 224, 0.85)',
      backgroundImage:
        'radial-gradient(circle at 12px 12px, rgba(164, 82, 76, 0.72) 3.5px, transparent 4px), radial-gradient(circle at 24px 16px, rgba(99, 63, 52, 0.65) 2.5px, transparent 3px), radial-gradient(circle at 36px 9px, rgba(237, 160, 98, 0.8) 3px, transparent 3.5px)',
      backgroundSize: '44px 26px',
    },
  },
  {
    id: 'washi-polka',
    name: 'Butter Polka Dots',
    pattern: 'Polka dots',
    bgStyle: {
      backgroundColor: 'rgba(237, 160, 98, 0.72)',
      backgroundImage: 'radial-gradient(rgba(251, 244, 236, 0.9) 3px, transparent 3.5px)',
      backgroundSize: '16px 16px',
    },
  },
  {
    id: 'washi-stripes',
    name: 'Warm Clay Stripes',
    pattern: 'Stripes',
    bgStyle: {
      backgroundColor: 'rgba(224, 174, 127, 0.82)',
      backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 7px, rgba(251,244,236,0.5) 7px, rgba(251,244,236,0.5) 13px)',
    },
  },
  {
    id: 'washi-gingham',
    name: 'Terracotta Gingham',
    pattern: 'Gingham',
    bgStyle: {
      backgroundColor: 'rgba(240, 214, 194, 0.86)',
      backgroundImage:
        'linear-gradient(90deg, rgba(164, 82, 76, 0.22) 50%, transparent 50%), linear-gradient(rgba(164, 82, 76, 0.22) 50%, transparent 50%)',
      backgroundSize: '14px 14px',
    },
  },
  {
    id: 'washi-lavender',
    name: 'Plum Pastel Mist',
    pattern: 'Pastel colors',
    bgStyle: {
      backgroundColor: 'rgba(232, 207, 194, 0.84)',
    },
  },
  {
    id: 'washi-vintage',
    name: 'Vintage Script',
    pattern: 'Vintage patterns',
    bgStyle: {
      backgroundColor: 'rgba(229, 211, 184, 0.84)',
      backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 5px, rgba(128,107,91,0.22) 5px, rgba(128,107,91,0.22) 6px)',
    },
  },
  {
    id: 'washi-transparent',
    name: 'Frosted Clear Tape',
    pattern: 'Transparent tape',
    bgStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.42)',
      borderTop: '1px solid rgba(255,255,255,0.65)',
      borderBottom: '1px solid rgba(128,107,91,0.12)',
    },
  },
  {
    id: 'washi-handdrawn',
    name: 'Hand-Drawn Grid',
    pattern: 'Hand-drawn patterns',
    bgStyle: {
      backgroundColor: 'rgba(252, 247, 238, 0.86)',
      backgroundImage:
        'linear-gradient(to right, rgba(128, 107, 91, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(128, 107, 91, 0.25) 1px, transparent 1px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'washi-hearts',
    name: 'Tiny Hearts',
    pattern: 'Tiny hearts',
    bgStyle: {
      backgroundColor: 'rgba(247, 233, 215, 0.88)',
      backgroundImage:
        'radial-gradient(circle at 8px 10px, rgba(164,82,76,0.75) 2.5px, transparent 3px), radial-gradient(circle at 12px 10px, rgba(164,82,76,0.75) 2.5px, transparent 3px)',
      backgroundSize: '24px 22px',
    },
  },
  {
    id: 'washi-stars',
    name: 'Twilight Stars',
    pattern: 'Stars',
    season: 'winter',
    bgStyle: {
      backgroundColor: 'rgba(65, 56, 52, 0.82)',
      backgroundImage:
        'radial-gradient(rgba(237, 160, 98, 0.9) 1.5px, transparent 2px), radial-gradient(rgba(255, 255, 255, 0.7) 1px, transparent 1.5px)',
      backgroundSize: '20px 20px',
      backgroundPosition: '0 0, 10px 10px',
    },
  },
  {
    id: 'washi-spring-petals',
    name: 'Spring Petal Tape',
    pattern: 'Spring',
    season: 'spring',
    bgStyle: {
      backgroundColor: 'rgba(251, 244, 236, 0.88)',
      backgroundImage:
        'radial-gradient(circle at 10px 11px, rgba(164, 82, 76, 0.45) 4px, transparent 4.5px), radial-gradient(circle at 26px 15px, rgba(237, 160, 98, 0.5) 3px, transparent 3.5px)',
      backgroundSize: '36px 24px',
    },
  },
  {
    id: 'washi-summer-stripes',
    name: 'Sunlit Summer Stripes',
    pattern: 'Summer',
    season: 'summer',
    bgStyle: {
      backgroundColor: 'rgba(237, 160, 98, 0.82)',
      backgroundImage:
        'repeating-linear-gradient(90deg, rgba(251, 244, 236, 0.65), rgba(251, 244, 236, 0.65) 8px, transparent 8px, transparent 18px)',
    },
  },
  {
    id: 'washi-autumn-plaid',
    name: 'Autumn Harvest Plaid',
    pattern: 'Autumn',
    season: 'autumn',
    bgStyle: {
      backgroundColor: 'rgba(224, 174, 127, 0.86)',
      backgroundImage:
        'linear-gradient(90deg, rgba(99, 63, 52, 0.22) 3px, transparent 3px), linear-gradient(rgba(164, 82, 76, 0.22) 3px, transparent 3px)',
      backgroundSize: '18px 18px',
    },
  },
  {
    id: 'washi-winter-frost',
    name: 'Crimson Velvet & Frost',
    pattern: 'Winter',
    season: 'winter',
    bgStyle: {
      backgroundColor: 'rgba(91, 4, 53, 0.86)',
      backgroundImage:
        'radial-gradient(rgba(251, 244, 236, 0.85) 1.5px, transparent 2px)',
      backgroundSize: '18px 18px',
    },
  },
];

export const DECORATION_LIBRARY: DecorationDefinition[] = [
  { id: 'dec-paperclip', name: 'Brass Paper Clip', kind: 'paper-clip', defaultW: 48, defaultH: 96 },
  { id: 'dec-binderclip', name: 'Vintage Binder Clip', kind: 'binder-clip', defaultW: 64, defaultH: 64 },
  { id: 'dec-safetypin', name: 'Antique Safety Pin', kind: 'safety-pin', defaultW: 84, defaultH: 36 },
  { id: 'dec-ribbon', name: 'Silk Ribbon Strip', kind: 'ribbon', defaultW: 210, defaultH: 42 },
  { id: 'dec-photocorner', name: 'Photo Corner Mount', kind: 'photo-corner', defaultW: 46, defaultH: 46 },
  { id: 'dec-tornstrip', name: 'Torn Kraft Strip', kind: 'torn-strip', defaultW: 220, defaultH: 66 },
  { id: 'dec-stickynote', name: 'Butter Sticky Note', kind: 'sticky-note', defaultW: 168, defaultH: 158, supportsText: true, defaultText: 'Don’t forget this golden afternoon...' },
  { id: 'dec-label', name: 'Kraft Specimen Label', kind: 'label-tag', defaultW: 150, defaultH: 56, supportsText: true, defaultText: 'ARCHIVE · NO. 04' },
  { id: 'dec-ticket', name: 'Vintage Train Ticket', kind: 'vintage-ticket', defaultW: 196, defaultH: 88, supportsText: true, defaultText: 'ADMIT ONE · SUMMER EXPRESS' },
  { id: 'dec-border', name: 'Pressed Frame Border', kind: 'decorative-border', defaultW: 280, defaultH: 220 },
  { id: 'dec-pocket', name: 'Kraft Paper Pocket', kind: 'paper-pocket', defaultW: 184, defaultH: 150, supportsText: true, defaultText: 'KEEPSAKE POCKET' },
  { id: 'dec-folded-letter', name: 'Folded Wax Letter', kind: 'folded-letter', defaultW: 176, defaultH: 120, supportsText: true, defaultText: 'for a rainy afternoon' },
  { id: 'dec-minicalendar', name: 'Mini Calendar Page', kind: 'mini-calendar', defaultW: 146, defaultH: 158, supportsText: true, defaultText: 'DECEMBER · 09' },
  { id: 'dec-handdate', name: 'Handwritten Date', kind: 'handwritten-date', defaultW: 186, defaultH: 54, supportsText: true, defaultText: 'December 9, 2026' },
  { id: 'dec-journallabel', name: 'Journal Chapter Tab', kind: 'journal-label', defaultW: 170, defaultH: 56, supportsText: true, defaultText: 'LITTLE CHAPTERS' },
];

export function renderDecorationGraphic(
  def: DecorationDefinition,
  label?: string,
  color?: string
): React.ReactNode {
  switch (def.kind) {
    case 'paper-clip':
      return (
        <svg viewBox="0 0 60 120" className="w-full h-full drop-shadow-sm">
          <path
            d="M22 92 V30 C22 14, 42 14, 42 30 V88 C42 104, 16 104, 16 88 V34 C16 22, 34 22, 34 34 V78"
            fill="none"
            stroke={color || '#EDA062'}
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M22 92 V30 C22 14, 42 14, 42 30 V88 C42 104, 16 104, 16 88 V34 C16 22, 34 22, 34 34 V78"
            fill="none"
            stroke="#FBF4EC"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      );
    case 'binder-clip':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-sm">
          <path d="M30 34 C20 12, 34 6, 40 22 C46 6, 60 12, 50 34" fill="none" stroke="#E0AE7F" strokeWidth="3.2" />
          <polygon points="18,34 62,34 68,68 12,68" fill={color || '#5B0435'} />
          <rect x="12" y="61" width="56" height="8" rx="3" fill="#633F34" />
          <line x1="20" y1="39" x2="60" y2="39" stroke="#EDA062" strokeWidth="1.2" opacity="0.65" />
        </svg>
      );
    case 'safety-pin':
      return (
        <svg viewBox="0 0 120 50" className="w-full h-full drop-shadow-sm">
          <circle cx="22" cy="25" r="8" fill="none" stroke="#EDA062" strokeWidth="3.5" />
          <line x1="28" y1="19" x2="96" y2="19" stroke="#E0AE7F" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="28" y1="31" x2="96" y2="31" stroke="#E0AE7F" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M90 12 C108 12, 108 38, 90 38 Z" fill="#EDA062" stroke="#633F34" strokeWidth="1.8" />
        </svg>
      );
    case 'ribbon':
      return (
        <div
          className="w-full h-full flex items-center justify-center relative shadow-[0_3px_8px_rgba(91,4,53,0.2)]"
          style={{
            backgroundColor: color || '#A4524C',
            backgroundImage:
              'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, transparent 45%, rgba(0,0,0,0.14) 100%)',
            clipPath: 'polygon(0 0, 100% 0, 95% 50%, 100% 100%, 0 100%, 5% 50%)',
          }}
        >
          <div className="w-full border-t border-b border-dashed border-[#FBF4EC]/50 h-5" />
        </div>
      );
    case 'photo-corner':
      return (
        <svg viewBox="0 0 60 60" className="w-full h-full drop-shadow-sm">
          <polygon points="4,4 56,4 4,56" fill={color || '#5B0435'} />
          <line x1="8" y1="8" x2="42" y2="8" stroke="#EDA062" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.7" />
          <line x1="8" y1="8" x2="8" y2="42" stroke="#EDA062" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.7" />
        </svg>
      );
    case 'torn-strip':
      return (
        <div
          className="w-full h-full torn-edge-photo paper-fiber-overlay shadow-sm"
          style={{
            backgroundColor: color || '#E0AE7F',
            backgroundImage: 'radial-gradient(rgba(99,63,52,0.14) 1px, transparent 0)',
            backgroundSize: '12px 12px',
          }}
        />
      );
    case 'sticky-note':
      return (
        <div
          className="w-full h-full p-4 flex flex-col justify-between paper-fiber-overlay relative border border-[#633F34]/15"
          style={{
            backgroundColor: color || '#F7E2C2',
            borderBottomRightRadius: '20px',
            boxShadow: 'inset 0 12px 18px -12px rgba(255,255,255,0.85), 2px 8px 16px -4px rgba(99,63,52,0.24)',
          }}
        >
          <div className="w-12 h-2.5 bg-[#EDA062]/45 mx-auto -mt-5 mb-2 rounded-xs border border-[#633F34]/15" />
          <p className="font-handwritten text-xl leading-snug text-[#5B0435] break-words">
            {label ?? def.defaultText}
          </p>
        </div>
      );
    case 'label-tag':
      return (
        <div
          className="w-full h-full px-3 py-2 flex items-center justify-center paper-fiber-overlay border border-[#633F34]/45 shadow-xs relative"
          style={{ backgroundColor: color || '#FBF4EC' }}
        >
          <div className="w-full h-full border border-[#A4524C]/45 flex items-center justify-center px-2">
            <span className="font-typewriter text-xs tracking-wider text-[#5B0435] text-center truncate">
              {label ?? def.defaultText}
            </span>
          </div>
        </div>
      );
    case 'vintage-ticket':
      return (
        <div
          className="w-full h-full flex items-center justify-between px-4 py-2 border-2 border-dashed border-[#A4524C]/70 paper-fiber-overlay shadow-sm relative"
          style={{
            backgroundColor: color || '#F3E2CE',
            borderRadius: '6px',
          }}
        >
          <div className="flex flex-col justify-center w-full text-center">
            <span className="font-typewriter text-[10px] tracking-widest text-[#A4524C]">
              EVERPAGES PASS
            </span>
            <span className="font-serif-display font-semibold text-sm text-[#5B0435] mt-0.5 truncate">
              {label ?? def.defaultText}
            </span>
          </div>
        </div>
      );
    case 'decorative-border':
      return (
        <div
          className="w-full h-full border-2 border-dashed rounded-md pointer-events-none"
          style={{ borderColor: color || '#A4524C' }}
        >
          <div className="w-full h-full border border-[#633F34]/35 m-1.5 rounded-xs" />
        </div>
      );
    case 'paper-pocket':
      return (
        <div className="w-full h-full relative flex flex-col justify-end">
          <div
            className="w-full h-[85%] rounded-b-lg border border-[#633F34]/35 paper-fiber-overlay shadow-sm flex flex-col items-center justify-center p-3 relative"
            style={{
              backgroundColor: color || '#E0AE7F',
              clipPath: 'polygon(0 0, 35% 0, 50% 14%, 65% 0, 100% 0, 100% 100%, 0 100%)',
            }}
          >
            <div className="w-full h-full border border-dashed border-[#633F34]/40 rounded-b-md flex items-center justify-center px-2 pt-3">
              <span className="font-typewriter text-[10px] tracking-widest text-[#5B0435] text-center truncate">
                {label ?? def.defaultText}
              </span>
            </div>
          </div>
        </div>
      );
    case 'folded-letter':
      return (
        <div
          className="w-full h-full relative border border-[#633F34]/32 paper-fiber-overlay shadow-sm rounded-sm overflow-hidden flex flex-col justify-end p-3"
          style={{ backgroundColor: color || '#FBF4EC' }}
        >
          <div
            className="absolute inset-x-0 top-0 h-[55%] bg-[#F3E2CE] border-b border-[#633F34]/25"
            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          />
          <div className="w-6 h-6 rounded-full bg-radial from-[#A4524C] to-[#5B0435] border border-[#EDA062]/70 shadow-sm mx-auto mb-1 relative z-10" />
          <span className="font-handwritten text-base text-[#5B0435] text-center truncate relative z-10">
            {label ?? def.defaultText}
          </span>
        </div>
      );
    case 'mini-calendar': {
      const raw = (label ?? def.defaultText ?? 'DECEMBER · 09').split('·');
      const month = (raw[0] || 'DECEMBER').trim();
      const day = (raw[1] || '09').trim();
      return (
        <div className="w-full h-full bg-[#FFFDF9] paper-fiber-overlay border border-[#633F34]/30 rounded-lg shadow-sm overflow-hidden flex flex-col">
          <div
            className="px-2 py-1.5 text-center font-typewriter text-[10px] tracking-widest text-[#FBF4EC]"
            style={{ backgroundColor: color || '#5B0435' }}
          >
            {month}
          </div>
          <div className="flex-1 flex flex-col items-center justify-center p-2">
            <span className="font-serif-display text-3xl font-bold text-[#5B0435] tabular-nums leading-none">
              {day}
            </span>
            <div className="grid grid-cols-7 gap-1 mt-2 w-full px-1 opacity-45">
              {Array.from({ length: 14 }).map((_, i) => (
                <span key={i} className="h-1 rounded-full bg-[#A4524C]" />
              ))}
            </div>
          </div>
        </div>
      );
    }
    case 'handwritten-date':
      return (
        <div className="w-full h-full flex items-center justify-center px-2 border-b border-dashed border-[#A4524C]/55">
          <span
            className="font-handwritten text-2xl truncate"
            style={{ color: color || '#5B0435' }}
          >
            {label ?? def.defaultText}
          </span>
        </div>
      );
    case 'journal-label':
      return (
        <div
          className="w-full h-full rounded-r-full border border-[#633F34]/35 paper-fiber-overlay shadow-xs flex items-center px-4"
          style={{ backgroundColor: color || '#E0AE7F' }}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#FBF4EC] border border-[#5B0435]/60 mr-2.5 shrink-0" />
          <span className="font-serif-display text-xs font-semibold tracking-wider text-[#5B0435] truncate">
            {label ?? def.defaultText}
          </span>
        </div>
      );
  }
}
