import { BookTheme, PaperStyle, ScrapbookPage, ScrapbookPalette } from '../types/scrapbook';

/* ============================================================================
   PART 4 & 8 — CURATED SCRAPBOOK PALETTES (Five-Color Warm Palette Harmony)
   Strictly anchored in Crimson Violet (#5B0435), Terracotta Clay (#A4524C),
   Sandy Brown (#EDA062), Sandy Clay (#E0AE7F), Chocolate Plum (#633F34),
   plus close warm tints, shades, and ivory stationery papers.
   ============================================================================ */

export const CURATED_SCRAPBOOK_PALETTES: ScrapbookPalette[] = [
  {
    id: 'palette-vintage-romance',
    name: 'Terracotta Heirloom',
    description: 'Warm clay cream, antique parchment, sunbaked terracotta & crimson ink.',
    colors: {
      background: '#EED6C4',
      paper: '#FBF4EC',
      heading: '#5B0435',
      text: '#633F34',
      accent: '#A4524C',
      highlight: '#F3D6BC',
      border: '#C48A73',
    },
  },
  {
    id: 'palette-mediterranean-summer',
    name: 'Sunlit Ochre',
    description: 'Sunbaked limestone, sandy brown amber, toasted clay & dark plum.',
    colors: {
      background: '#F2DFC8',
      paper: '#FFFDF8',
      heading: '#8C3F2B',
      text: '#633F34',
      accent: '#EDA062',
      highlight: '#F8DFC0',
      border: '#C89268',
    },
  },
  {
    id: 'palette-botanical-garden',
    name: 'Pressed Autumn Folio',
    description: 'Dry harvest clay, toasted almond paper, honey amber & deep plum ink.',
    colors: {
      background: '#EAD5BC',
      paper: '#FAF2E7',
      heading: '#633F34',
      text: '#4B2E26',
      accent: '#C98350',
      highlight: '#F3DFC6',
      border: '#B88D6B',
    },
  },
  {
    id: 'palette-coastal-memories',
    name: 'Warm Driftwood',
    description: 'Bleached linen, sandy clay dunes, toasted sienna & espresso plum.',
    colors: {
      background: '#E8D5C2',
      paper: '#FBF5EE',
      heading: '#633F34',
      text: '#4F322A',
      accent: '#A4524C',
      highlight: '#EFE0CD',
      border: '#C39A79',
    },
  },
  {
    id: 'palette-autumn-journal',
    name: 'Autumn Journal',
    description: 'Spiced terracotta, sandy brown maple, oatmeal linen & espresso ink.',
    colors: {
      background: '#ECD2BA',
      paper: '#FBF4EA',
      heading: '#8C3B28',
      text: '#633F34',
      accent: '#EDA062',
      highlight: '#F3D6BC',
      border: '#B8815B',
    },
  },
  {
    id: 'palette-midnight-memories',
    name: 'Plum Nocturne',
    description: 'Deep crimson-plum velvet, candlelit sandy gold & toasted ivory.',
    colors: {
      background: '#380922',
      paper: '#4C172D',
      heading: '#EDA062',
      text: '#FBF4EC',
      accent: '#E0AE7F',
      highlight: '#5B0435',
      border: '#A4524C',
    },
  },
  {
    id: 'palette-strawberry-picnic',
    name: 'Spiced Clay Table',
    description: 'Sunbaked terracotta clay, clotted ivory cream & warm caramel border.',
    colors: {
      background: '#EED3C4',
      paper: '#FFFBF6',
      heading: '#5B0435',
      text: '#633F34',
      accent: '#A4524C',
      highlight: '#F5DFC2',
      border: '#A4524C',
    },
  },
  {
    id: 'palette-vintage-library',
    name: 'Vintage Library',
    description: 'Crimson violet leather, aged rag paper, antique brass & chocolate plum.',
    colors: {
      background: '#E3D0BA',
      paper: '#F7EFE2',
      heading: '#5B0435',
      text: '#633F34',
      accent: '#A4524C',
      highlight: '#E8C9AA',
      border: '#8E6753',
    },
  },
  {
    id: 'palette-lavender-dreams',
    name: 'Crimson Velvet Study',
    description: 'Soft plum mist, warm ivory rag paper, terracotta wash & deep wine.',
    colors: {
      background: '#EEDCC5',
      paper: '#FBF5F0',
      heading: '#5B0435',
      text: '#633F34',
      accent: '#A4524C',
      highlight: '#F7E9D7',
      border: '#A4524C',
    },
  },
  {
    id: 'palette-monochrome-elegance',
    name: 'Espresso Monochrome',
    description: 'Warm rag ivory, dark chocolate-plum ink & sepia stone borders.',
    colors: {
      background: '#E9DCCD',
      paper: '#FAF4EC',
      heading: '#3D211B',
      text: '#633F34',
      accent: '#8D6758',
      highlight: '#EFE2D3',
      border: '#B79C88',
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
    defaultBackgroundColor: '#E8C9AA',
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
    label: 'Autumn Botanical',
    group: 'Artistic & Tinted',
    defaultColor: '#F7EBDC',
    defaultBackgroundColor: '#EBD5BE',
    defaultTextColor: '#633F34',
    textureClass: 'paper-texture-botanical',
    legacyClass: 'paper-botanical',
    description: 'Pressed warm botanical motifs.',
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
    label: 'Dark Plum Velvet',
    group: 'Artistic & Tinted',
    defaultColor: '#361A1E',
    defaultBackgroundColor: '#240E13',
    defaultTextColor: '#FBF4EC',
    textureClass: 'paper-texture-dark',
    legacyClass: 'paper-dark',
    description: 'Rich moody chocolate-plum cardstock.',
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
    defaultColor: '#5B0435',
    defaultBackgroundColor: '#49032B',
    defaultTextColor: '#FBF4EC',
    textureClass: 'paper-texture-burgundy',
    legacyClass: 'paper-burgundy',
    description: 'Deep wine album cardstock.',
  },
  {
    id: 'pink',
    label: 'Clay Dots',
    group: 'Artistic & Tinted',
    defaultColor: '#F3DFCE',
    defaultBackgroundColor: '#E0AE7F',
    defaultTextColor: '#5B0435',
    textureClass: 'paper-texture-pink',
    legacyClass: 'paper-pink',
    description: 'Warm terracotta-clay speckled sheet.',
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
    defaultBackgroundColor: '#E8C9AA',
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
    label: 'Terracotta Heirloom',
    theme: {
      name: 'Terracotta Heirloom',
      coverColor: '#A4524C',
      coverAccent: '#FBF4EC',
      coverPattern: 'vintage-frame',
      defaultPaperStyle: 'floral',
      defaultPaperColor: '#FBF4EC',
      defaultBackgroundColor: '#EED6C4',
      defaultTextureIntensity: 78,
      defaultFontFamily: 'serif',
      defaultHeadingColor: '#5B0435',
      defaultTextColor: '#633F34',
      defaultPaletteId: 'palette-vintage-romance',
      defaultStickerCategory: 'Botanical',
      defaultFrameStyle: 'polaroid',
      decorativeColors: ['#A4524C', '#E0AE7F', '#5B0435'],
    },
  },
  {
    id: 'theme-coastal-journal',
    label: 'Warm Driftwood',
    theme: {
      name: 'Warm Driftwood',
      coverColor: '#633F34',
      coverAccent: '#F3E2CE',
      coverPattern: 'stripes',
      defaultPaperStyle: 'linen',
      defaultPaperColor: '#FBF5EE',
      defaultBackgroundColor: '#E8D5C2',
      defaultTextureIntensity: 80,
      defaultFontFamily: 'editorial',
      defaultHeadingColor: '#633F34',
      defaultTextColor: '#4F322A',
      defaultPaletteId: 'palette-coastal-memories',
      defaultStickerCategory: 'Travel',
      defaultFrameStyle: 'instant',
      decorativeColors: ['#A4524C', '#E0AE7F', '#EDA062'],
    },
  },
  {
    id: 'theme-botanical',
    label: 'Pressed Autumn Folio',
    theme: {
      name: 'Pressed Autumn Folio',
      coverColor: '#E0AE7F',
      coverAccent: '#5B0435',
      coverPattern: 'botanical',
      defaultPaperStyle: 'botanical',
      defaultPaperColor: '#FAF2E7',
      defaultBackgroundColor: '#EAD5BC',
      defaultTextureIntensity: 85,
      defaultFontFamily: 'serif',
      defaultHeadingColor: '#633F34',
      defaultTextColor: '#4B2E26',
      defaultPaletteId: 'palette-botanical-garden',
      defaultStickerCategory: 'Botanical',
      defaultFrameStyle: 'torn',
      decorativeColors: ['#EDA062', '#E0AE7F', '#633F34'],
    },
  },
  {
    id: 'theme-midnight',
    label: 'Crimson Nocturne',
    theme: {
      name: 'Crimson Nocturne',
      coverColor: '#5B0435',
      coverAccent: '#EDA062',
      coverPattern: 'vintage-frame',
      defaultPaperStyle: 'dark',
      defaultPaperColor: '#4C172D',
      defaultBackgroundColor: '#380922',
      defaultTextureIntensity: 88,
      defaultFontFamily: 'editorial',
      defaultHeadingColor: '#EDA062',
      defaultTextColor: '#FBF4EC',
      defaultPaletteId: 'palette-midnight-memories',
      defaultStickerCategory: 'Whimsical',
      defaultFrameStyle: 'film',
      decorativeColors: ['#EDA062', '#E0AE7F', '#A4524C'],
    },
  },
  {
    id: 'theme-autumn',
    label: 'Autumn Journal',
    theme: {
      name: 'Autumn Journal',
      coverColor: '#EDA062',
      coverAccent: '#5B0435',
      coverPattern: 'linen',
      defaultPaperStyle: 'parchment',
      defaultPaperColor: '#FBF4EA',
      defaultBackgroundColor: '#ECD2BA',
      defaultTextureIntensity: 85,
      defaultFontFamily: 'handwritten',
      defaultHeadingColor: '#8C3B28',
      defaultTextColor: '#633F34',
      defaultPaletteId: 'palette-autumn-journal',
      defaultStickerCategory: 'Seasonal',
      defaultFrameStyle: 'polaroid',
      decorativeColors: ['#EDA062', '#A4524C', '#E0AE7F'],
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
      '#F3E2CE',
      '#E0AE7F',
      '#A4524C',
      '#633F34',
      '#5B0435',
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

export interface PaletteSwatchOption {
  label: string;
  value: string;
}

export const PALETTE_PAPER_SWATCHES: PaletteSwatchOption[] = [
  { label: 'Warm Ivory', value: '#FBF4EC' },
  { label: 'Cream Stationery', value: '#F7E9D7' },
  { label: 'Honey Parchment', value: '#F6E3CA' },
  { label: 'Antique Sand', value: '#F3E2CE' },
  { label: 'Apricot Clay', value: '#F5D6B5' },
  { label: 'Soft Linen', value: '#EEDCC5' },
  { label: 'Peach Ochre', value: '#EFC6A8' },
  { label: 'Blush Terracotta', value: '#E9BFB2' },
  { label: 'Toasted Clay', value: '#E8C9AA' },
  { label: 'Dusty Clay', value: '#DCACA1' },
  { label: 'Sandy Clay', value: '#E0AE7F' },
  { label: 'Sandy Brown', value: '#EDA062' },
  { label: 'Terracotta Clay', value: '#A4524C' },
  { label: 'Crimson Violet', value: '#5B0435' },
  { label: 'Chocolate Plum', value: '#633F34' },
];

export const PALETTE_ACCENT_SWATCHES: PaletteSwatchOption[] = [
  { label: 'Crimson Violet', value: '#5B0435' },
  { label: 'Deep Wine', value: '#3E0524' },
  { label: 'Velvet Mulberry', value: '#74184A' },
  { label: 'Terracotta Clay', value: '#A4524C' },
  { label: 'Rust Garnet', value: '#843B37' },
  { label: 'Spiced Clay', value: '#B96452' },
  { label: 'Burnished Copper', value: '#C67C46' },
  { label: 'Sandy Brown', value: '#EDA062' },
  { label: 'Amber Ochre', value: '#D58648' },
  { label: 'Sandy Clay', value: '#E0AE7F' },
  { label: 'Chocolate Plum', value: '#633F34' },
  { label: 'Roasted Espresso', value: '#472A22' },
  { label: 'Antique Sand', value: '#F3E2CE' },
];

