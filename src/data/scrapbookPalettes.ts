import { BookTheme, PaperStyle, ScrapbookPage, ScrapbookPalette } from '../types/scrapbook';

/* ============================================================================
   PART 4 & 8 — CURATED SCRAPBOOK PALETTES (Unrestricted Creative Freedom)
   Notice these palettes intentionally span pinks, coastal blues, botanical
   greens, sunny yellows, lavenders, noir blacks, etc. — never limited to brand colors.
   ============================================================================ */

export const CURATED_SCRAPBOOK_PALETTES: ScrapbookPalette[] = [
  {
    id: 'palette-vintage-romance',
    name: 'Vintage Romance',
    description: 'Blush rose, antique parchment, dried peony & dusty wine ink.',
    colors: {
      background: '#F4DFDD',
      paper: '#FDF7F5',
      heading: '#6E2B3E',
      text: '#4A3138',
      accent: '#C97B84',
      highlight: '#F6D6DB',
      border: '#B98D94',
    },
  },
  {
    id: 'palette-mediterranean-summer',
    name: 'Mediterranean Summer',
    description: 'Sunbaked limestone, azure sea tiles, lemon peel & olive grove.',
    colors: {
      background: '#DCEAF2',
      paper: '#FFFDF7',
      heading: '#1B5E8A',
      text: '#2E4352',
      accent: '#E8A838',
      highlight: '#FBE8A6',
      border: '#6E9CB8',
    },
  },
  {
    id: 'palette-botanical-garden',
    name: 'Botanical Garden',
    description: 'Pressed fern, moss sage, morning mist & wildflower cream.',
    colors: {
      background: '#DCE6D5',
      paper: '#F9FBF5',
      heading: '#2F5238',
      text: '#3A4A3E',
      accent: '#7FA174',
      highlight: '#E4EED8',
      border: '#90AA87',
    },
  },
  {
    id: 'palette-coastal-memories',
    name: 'Coastal Memories',
    description: 'Seafoam glass, bleached driftwood, tidepool navy & warm sand.',
    colors: {
      background: '#D2E6EC',
      paper: '#F7FAFC',
      heading: '#1D4966',
      text: '#354F5E',
      accent: '#4F93A8',
      highlight: '#DDF0F4',
      border: '#89B5C4',
    },
  },
  {
    id: 'palette-autumn-journal',
    name: 'Autumn Journal',
    description: 'Amber maple leaf, spiced cider, oatmeal wool & espresso ink.',
    colors: {
      background: '#ECD2BA',
      paper: '#FBF4EA',
      heading: '#8C3B20',
      text: '#4D3326',
      accent: '#D47B34',
      highlight: '#F9DFBE',
      border: '#B8815B',
    },
  },
  {
    id: 'palette-midnight-memories',
    name: 'Midnight Memories',
    description: 'Velvet indigo night, champagne moonlight & starlight paper.',
    colors: {
      background: '#161B2E',
      paper: '#20263D',
      heading: '#F2D7A6',
      text: '#E6E9F4',
      accent: '#8FA2D6',
      highlight: '#353F63',
      border: '#5E6D9C',
    },
  },
  {
    id: 'palette-strawberry-picnic',
    name: 'Strawberry Picnic',
    description: 'Gingham berry red, clotted cream, buttercup & sweet clover.',
    colors: {
      background: '#FADCE0',
      paper: '#FFFDF9',
      heading: '#B8334A',
      text: '#4F2D33',
      accent: '#E25E6D',
      highlight: '#FCE7A2',
      border: '#DC8A94',
    },
  },
  {
    id: 'palette-vintage-library',
    name: 'Vintage Library',
    description: 'Oxblood leather, aged rag paper, brass plaque & forest cloth.',
    colors: {
      background: '#E3D5C1',
      paper: '#F7EFE2',
      heading: '#562127',
      text: '#382B24',
      accent: '#2F4D3F',
      highlight: '#EBD7A7',
      border: '#8E735B',
    },
  },
  {
    id: 'palette-lavender-dreams',
    name: 'Lavender Dreams',
    description: 'Pressed violet, soft lilac cloud, misty sage & plum charcoal.',
    colors: {
      background: '#E4DCF0',
      paper: '#FBF9FE',
      heading: '#543D7A',
      text: '#3F3554',
      accent: '#9C82C4',
      highlight: '#EAE1FA',
      border: '#B5A1D6',
    },
  },
  {
    id: 'palette-monochrome-elegance',
    name: 'Monochrome Elegance',
    description: 'Gallery ivory, charcoal ink, silver halide gray & crisp border.',
    colors: {
      background: '#E5E5E5',
      paper: '#FAFAFA',
      heading: '#141414',
      text: '#2E2E2E',
      accent: '#6E6E6E',
      highlight: '#EAEAEA',
      border: '#B5B5B5',
    },
  },
];

/* ============================================================================
   PART 9 — PAPER & TEXTURE LIBRARY METADATA (Independent Color + Texture Layer)
   ============================================================================ */

export interface PaperLibraryItem {
  id: PaperStyle;
  label: string;
  group: 'Core' | 'Ruled & Editorial' | 'Artistic & Tinted';
  defaultColor: string;
  defaultBackgroundColor: string;
  defaultTextColor: string;
  textureClass: string;
  legacyClass: string;
  description: string;
}

export const PAPER_LIBRARY_ITEMS: PaperLibraryItem[] = [
  {
    id: 'plain',
    label: 'Plain',
    group: 'Core',
    defaultColor: '#FFFDF9',
    defaultBackgroundColor: '#F3ECE3',
    defaultTextColor: '#3A2E26',
    textureClass: 'paper-texture-plain',
    legacyClass: 'paper-plain',
    description: 'Crisp smooth archival sheet.',
  },
  {
    id: 'handmade',
    label: 'Handmade',
    group: 'Core',
    defaultColor: '#F2E2CE',
    defaultBackgroundColor: '#E5CEB3',
    defaultTextColor: '#4A372B',
    textureClass: 'paper-texture-handmade',
    legacyClass: 'paper-handmade',
    description: 'Soft deckled fiber paper.',
  },
  {
    id: 'linen',
    label: 'Linen',
    group: 'Core',
    defaultColor: '#F6EBD9',
    defaultBackgroundColor: '#E8D6BF',
    defaultTextColor: '#45362D',
    textureClass: 'paper-texture-linen',
    legacyClass: 'paper-linen',
    description: 'Crisp woven cloth grain.',
  },
  {
    id: 'watercolor',
    label: 'Watercolor',
    group: 'Artistic & Tinted',
    defaultColor: '#FAF3EA',
    defaultBackgroundColor: '#EBD9C5',
    defaultTextColor: '#3F312A',
    textureClass: 'paper-texture-watercolor',
    legacyClass: 'paper-watercolor',
    description: 'Cold-press pigment wash.',
  },
  {
    id: 'parchment',
    label: 'Vintage Parchment',
    group: 'Core',
    defaultColor: '#F1DFC6',
    defaultBackgroundColor: '#DEC4A3',
    defaultTextColor: '#4A3628',
    textureClass: 'paper-texture-parchment',
    legacyClass: 'paper-parchment',
    description: 'Warm softly aged parchment.',
  },
  {
    id: 'recycled',
    label: 'Recycled',
    group: 'Core',
    defaultColor: '#E9D6BE',
    defaultBackgroundColor: '#D9BE9F',
    defaultTextColor: '#423025',
    textureClass: 'paper-texture-recycled',
    legacyClass: 'paper-recycled',
    description: 'Flecked natural kraft fibers.',
  },
  {
    id: 'lined',
    label: 'Lined',
    group: 'Ruled & Editorial',
    defaultColor: '#FCF6EE',
    defaultBackgroundColor: '#ECE0D1',
    defaultTextColor: '#3D2E25',
    textureClass: 'paper-texture-lined',
    legacyClass: 'paper-lined',
    description: 'Ruled journal with margin.',
  },
  {
    id: 'grid',
    label: 'Grid',
    group: 'Ruled & Editorial',
    defaultColor: '#FAF2E8',
    defaultBackgroundColor: '#EAE0D2',
    defaultTextColor: '#3D2E25',
    textureClass: 'paper-texture-grid',
    legacyClass: 'paper-grid',
    description: 'Drafting millimeter squares.',
  },
  {
    id: 'floral',
    label: 'Floral',
    group: 'Artistic & Tinted',
    defaultColor: '#FAF0E6',
    defaultBackgroundColor: '#F2E0D4',
    defaultTextColor: '#4E3133',
    textureClass: 'paper-texture-floral',
    legacyClass: 'paper-floral',
    description: 'Delicate scattered blossoms.',
  },
  {
    id: 'botanical',
    label: 'Botanical',
    group: 'Artistic & Tinted',
    defaultColor: '#F5EFE4',
    defaultBackgroundColor: '#E1E7D8',
    defaultTextColor: '#334232',
    textureClass: 'paper-texture-botanical',
    legacyClass: 'paper-botanical',
    description: 'Pressed botanical leaf motifs.',
  },
  {
    id: 'transparent',
    label: 'Transparent Vellum',
    group: 'Artistic & Tinted',
    defaultColor: '#FBF7F2',
    defaultBackgroundColor: '#E6DDD1',
    defaultTextColor: '#44362E',
    textureClass: 'paper-texture-transparent',
    legacyClass: 'paper-transparent',
    description: 'Frosted translucent tracing sheet.',
  },
  {
    id: 'dark',
    label: 'Dark Textured',
    group: 'Artistic & Tinted',
    defaultColor: '#272026',
    defaultBackgroundColor: '#171317',
    defaultTextColor: '#F7EFE6',
    textureClass: 'paper-texture-dark',
    legacyClass: 'paper-dark',
    description: 'Rich moody velvet cardstock.',
  },
  // Preserved archival papers
  {
    id: 'cream',
    label: 'Cream Stationery',
    group: 'Core',
    defaultColor: '#FBF4EC',
    defaultBackgroundColor: '#EFE1CF',
    defaultTextColor: '#3A2E26',
    textureClass: 'paper-texture-cream',
    legacyClass: 'paper-cream',
    description: 'Classic warm ivory folio.',
  },
  {
    id: 'cotton',
    label: 'Cold Cotton',
    group: 'Core',
    defaultColor: '#FAF1E6',
    defaultBackgroundColor: '#ECDEC9',
    defaultTextColor: '#3D2E25',
    textureClass: 'paper-texture-cotton',
    legacyClass: 'paper-cotton',
    description: 'Heavy 300gsm art cardstock.',
  },
  {
    id: 'letter',
    label: 'Antique Letter',
    group: 'Ruled & Editorial',
    defaultColor: '#FBF4EC',
    defaultBackgroundColor: '#EDE0CF',
    defaultTextColor: '#482832',
    textureClass: 'paper-texture-letter',
    legacyClass: 'paper-letter',
    description: 'Engraved correspondence frame.',
  },
  {
    id: 'vintage',
    label: 'Aged Folio',
    group: 'Core',
    defaultColor: '#EBD2B7',
    defaultBackgroundColor: '#D9BC9D',
    defaultTextColor: '#422E22',
    textureClass: 'paper-texture-parchment',
    legacyClass: 'paper-vintage',
    description: 'Sun-warmed heirloom sheet.',
  },
  {
    id: 'terracotta',
    label: 'Terracotta Clay',
    group: 'Artistic & Tinted',
    defaultColor: '#DFB5A4',
    defaultBackgroundColor: '#CCA08D',
    defaultTextColor: '#3A231E',
    textureClass: 'paper-texture-parchment',
    legacyClass: 'paper-terracotta',
    description: 'Earthen sunbaked matte sheet.',
  },
  {
    id: 'burgundy',
    label: 'Burgundy Velvet',
    group: 'Artistic & Tinted',
    defaultColor: '#6B1F43',
    defaultBackgroundColor: '#4D132E',
    defaultTextColor: '#FBF4EC',
    textureClass: 'paper-texture-burgundy',
    legacyClass: 'paper-burgundy',
    description: 'Deep wine album cardstock.',
  },
  {
    id: 'pink',
    label: 'Blush Dots',
    group: 'Artistic & Tinted',
    defaultColor: '#F6E0DC',
    defaultBackgroundColor: '#EBD0CB',
    defaultTextColor: '#522E35',
    textureClass: 'paper-texture-pink',
    legacyClass: 'paper-pink',
    description: 'Soft powdery rose speckle.',
  },
  {
    id: 'newspaper',
    label: 'Newsprint',
    group: 'Ruled & Editorial',
    defaultColor: '#EDE1D0',
    defaultBackgroundColor: '#DDD0BC',
    defaultTextColor: '#332924',
    textureClass: 'paper-texture-newspaper',
    legacyClass: 'paper-newspaper',
    description: 'Vintage broadsheet columns.',
  },
  {
    id: 'bookpage',
    label: 'Book Page',
    group: 'Ruled & Editorial',
    defaultColor: '#EFE1CA',
    defaultBackgroundColor: '#E1CFB2',
    defaultTextColor: '#3B2C22',
    textureClass: 'paper-texture-bookpage',
    legacyClass: 'paper-bookpage',
    description: 'Antique printed folio plate.',
  },
  {
    id: 'stained',
    label: 'Tea-Stained',
    group: 'Artistic & Tinted',
    defaultColor: '#EED9BE',
    defaultBackgroundColor: '#DEC4A3',
    defaultTextColor: '#473022',
    textureClass: 'paper-texture-parchment',
    legacyClass: 'paper-stained',
    description: 'Organic tea ring & deckle wash.',
  },
  {
    id: 'deckle',
    label: 'Deckle Edge',
    group: 'Core',
    defaultColor: '#EED4B8',
    defaultBackgroundColor: '#DEC0A0',
    defaultTextColor: '#473022',
    textureClass: 'paper-texture-deckle',
    legacyClass: 'paper-deckle',
    description: 'Artisan torn perimeter sheet.',
  },
];

export const PAPER_LIBRARY_MAP: Record<PaperStyle, PaperLibraryItem> = PAPER_LIBRARY_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PaperStyle, PaperLibraryItem>
);

export const BOOK_THEME_PRESETS: Array<{ id: string; label: string; theme: BookTheme }> = [
  {
    id: 'theme-vintage-romance',
    label: 'Vintage Romance',
    theme: {
      name: 'Vintage Romance',
      coverColor: '#C97B84',
      coverAccent: '#FDF7F5',
      coverPattern: 'vintage-frame',
      defaultPaperStyle: 'floral',
      defaultPaperColor: '#FDF7F5',
      defaultBackgroundColor: '#F4DFDD',
      defaultTextureIntensity: 78,
      defaultFontFamily: 'serif',
      defaultHeadingColor: '#6E2B3E',
      defaultTextColor: '#4A3138',
      defaultPaletteId: 'palette-vintage-romance',
      defaultStickerCategory: 'Botanical',
      defaultFrameStyle: 'polaroid',
      decorativeColors: ['#C97B84', '#E8B8BE', '#6E2B3E'],
    },
  },
  {
    id: 'theme-coastal-journal',
    label: 'Coastal Memories',
    theme: {
      name: 'Coastal Memories',
      coverColor: '#2B5B78',
      coverAccent: '#E7F3F7',
      coverPattern: 'stripes',
      defaultPaperStyle: 'linen',
      defaultPaperColor: '#F7FAFC',
      defaultBackgroundColor: '#D2E6EC',
      defaultTextureIntensity: 80,
      defaultFontFamily: 'editorial',
      defaultHeadingColor: '#1D4966',
      defaultTextColor: '#354F5E',
      defaultPaletteId: 'palette-coastal-memories',
      defaultStickerCategory: 'Travel',
      defaultFrameStyle: 'instant',
      decorativeColors: ['#4F93A8', '#89B5C4', '#E8C99B'],
    },
  },
  {
    id: 'theme-botanical',
    label: 'Botanical Garden',
    theme: {
      name: 'Botanical Garden',
      coverColor: '#4E6B4F',
      coverAccent: '#F3F7EE',
      coverPattern: 'botanical',
      defaultPaperStyle: 'botanical',
      defaultPaperColor: '#F9FBF5',
      defaultBackgroundColor: '#DCE6D5',
      defaultTextureIntensity: 85,
      defaultFontFamily: 'serif',
      defaultHeadingColor: '#2F5238',
      defaultTextColor: '#3A4A3E',
      defaultPaletteId: 'palette-botanical-garden',
      defaultStickerCategory: 'Botanical',
      defaultFrameStyle: 'torn',
      decorativeColors: ['#7FA174', '#B5C9A8', '#2F5238'],
    },
  },
  {
    id: 'theme-midnight',
    label: 'Midnight Memories',
    theme: {
      name: 'Midnight Memories',
      coverColor: '#1B2238',
      coverAccent: '#F2D7A6',
      coverPattern: 'vintage-frame',
      defaultPaperStyle: 'dark',
      defaultPaperColor: '#20263D',
      defaultBackgroundColor: '#141929',
      defaultTextureIntensity: 88,
      defaultFontFamily: 'editorial',
      defaultHeadingColor: '#F2D7A6',
      defaultTextColor: '#E6E9F4',
      defaultPaletteId: 'palette-midnight-memories',
      defaultStickerCategory: 'Whimsical',
      defaultFrameStyle: 'film',
      decorativeColors: ['#F2D7A6', '#8FA2D6', '#5E6D9C'],
    },
  },
  {
    id: 'theme-autumn',
    label: 'Autumn Journal',
    theme: {
      name: 'Autumn Journal',
      coverColor: '#A24B2A',
      coverAccent: '#FBF4EA',
      coverPattern: 'linen',
      defaultPaperStyle: 'parchment',
      defaultPaperColor: '#FBF4EA',
      defaultBackgroundColor: '#ECD2BA',
      defaultTextureIntensity: 85,
      defaultFontFamily: 'handwritten',
      defaultHeadingColor: '#8C3B20',
      defaultTextColor: '#4D3326',
      defaultPaletteId: 'palette-autumn-journal',
      defaultStickerCategory: 'Seasonal',
      defaultFrameStyle: 'polaroid',
      decorativeColors: ['#D47B34', '#A24B2A', '#B8815B'],
    },
  },
];

/* ============================================================================
   COLOR CONVERSION, CONTRAST & HARMONY ASSISTANT HELPERS
   ============================================================================ */

export function normalizeHex(input: string, fallback = '#FBF4EC'): string {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[0] + cleaned[0];
    const g = cleaned[1] + cleaned[1];
    const b = cleaned[2] + cleaned[2];
    return `#${(r + g + b).toUpperCase()}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex, '#FBF4EC').slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

/**
 * Computes perceptual relative luminance (0..1) and returns true when dark ink should flip to light.
 */
export function isColorDark(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq < 142;
}

export function getContrastingInk(hex: string): string {
  return isColorDark(hex) ? '#F7F1E8' : '#322520';
}

export interface ColorHarmonySet {
  complementary: string[];
  analogous: string[];
  monochromatic: string[];
  warm: string[];
  cool: string[];
}

export function getColorHarmonies(baseHex: string): ColorHarmonySet {
  const { h, s, l } = hexToHsl(baseHex);
  const baseSat = Math.max(24, Math.min(82, s || 48));
  const baseLight = Math.max(24, Math.min(78, l || 55));

  return {
    complementary: [
      normalizeHex(baseHex),
      hslToHex(h, Math.max(18, baseSat - 22), Math.min(92, baseLight + 22)),
      hslToHex(h + 180, baseSat, baseLight),
      hslToHex(h + 180, Math.max(18, baseSat - 18), Math.min(90, baseLight + 20)),
      hslToHex(h + 180, Math.min(85, baseSat + 10), Math.max(20, baseLight - 24)),
    ],
    analogous: [
      hslToHex(h - 36, baseSat, Math.min(86, baseLight + 12)),
      hslToHex(h - 18, baseSat, baseLight),
      normalizeHex(baseHex),
      hslToHex(h + 18, baseSat, baseLight),
      hslToHex(h + 36, Math.max(20, baseSat - 10), Math.max(24, baseLight - 14)),
    ],
    monochromatic: [
      hslToHex(h, Math.max(14, baseSat - 26), 92),
      hslToHex(h, Math.max(18, baseSat - 14), 76),
      normalizeHex(baseHex),
      hslToHex(h, Math.min(86, baseSat + 8), Math.max(26, baseLight - 18)),
      hslToHex(h, Math.min(90, baseSat + 12), Math.max(15, baseLight - 34)),
    ],
    warm: [
      hslToHex(14, Math.max(36, baseSat), Math.min(88, baseLight + 18)),
      hslToHex(28, Math.max(40, baseSat), Math.max(36, Math.min(68, baseLight))),
      hslToHex(42, Math.max(45, baseSat), Math.min(82, baseLight + 12)),
      hslToHex(352, Math.max(38, baseSat - 6), Math.max(32, Math.min(58, baseLight))),
      hslToHex(22, 32, 24),
    ],
    cool: [
      hslToHex(196, Math.max(30, baseSat), Math.min(90, baseLight + 18)),
      hslToHex(212, Math.max(36, baseSat), Math.max(38, Math.min(66, baseLight))),
      hslToHex(162, Math.max(26, baseSat - 8), Math.min(78, baseLight + 10)),
      hslToHex(248, Math.max(30, baseSat - 6), Math.max(36, Math.min(64, baseLight))),
      hslToHex(218, 34, 24),
    ],
  };
}

/**
 * Resolves effective page visual settings combining Page overrides, Book Theme defaults, and Paper Library fallbacks.
 */
export function resolvePageAppearance(page: ScrapbookPage, bookTheme?: BookTheme) {
  const paperStyle = page.paperStyle || bookTheme?.defaultPaperStyle || 'cream';
  const paperMeta = PAPER_LIBRARY_MAP[paperStyle] ?? PAPER_LIBRARY_MAP.cream;
  const paperColor = page.paperColor || bookTheme?.defaultPaperColor || paperMeta.defaultColor;
  const backgroundColor =
    page.backgroundColor || bookTheme?.defaultBackgroundColor || paperMeta.defaultBackgroundColor;
  const textureIntensity =
    typeof page.textureIntensity === 'number'
      ? Math.max(0, Math.min(100, page.textureIntensity))
      : typeof bookTheme?.defaultTextureIntensity === 'number'
        ? Math.max(0, Math.min(100, bookTheme.defaultTextureIntensity))
        : 82;
  const isDarkPaper = isColorDark(paperColor);
  const headingColor =
    page.headingColor || bookTheme?.defaultHeadingColor || (isDarkPaper ? '#FBF4EC' : paperMeta.defaultTextColor);
  const textColor =
    page.textColor || bookTheme?.defaultTextColor || (isDarkPaper ? '#EFE5DA' : paperMeta.defaultTextColor);

  return {
    paperStyle,
    paperMeta,
    paperColor,
    backgroundColor,
    textureIntensity,
    headingColor,
    textColor,
    isDarkPaper,
  };
}
