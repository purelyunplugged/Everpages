export type PrivacyLevel = 'private' | 'shared' | 'collaborative' | 'public';

export type PaperStyle =
  | 'plain'
  | 'cream'
  | 'parchment'
  | 'lined'
  | 'grid'
  | 'letter'
  | 'vintage'
  | 'terracotta'
  | 'burgundy'
  | 'pink'
  | 'watercolor'
  | 'cotton'
  | 'linen'
  | 'recycled'
  | 'botanical'
  | 'floral'
  | 'newspaper'
  | 'bookpage'
  | 'stained'
  | 'handmade'
  | 'deckle'
  | 'dark'
  | 'transparent';

export type PhotoFrameStyle =
  | 'polaroid'
  | 'film'
  | 'instant'
  | 'rounded'
  | 'filmstrip'
  | 'contact'
  | 'torn'
  | 'none';

export type TextVariant =
  | 'heading'
  | 'subheading'
  | 'caption'
  | 'paragraph'
  | 'handwritten'
  | 'quote'
  | 'date'
  | 'location'
  | 'list'
  | 'bubble'
  | 'journal'
  | 'letter'
  | 'typewriter'
  | 'newspaper'
  | 'labelmaker'
  | 'marker';

export type ElementType = 'photo' | 'text' | 'sticker' | 'washi' | 'decoration' | 'pocket' | 'music';

export interface PhotoCrop {
  zoom: number; // 1 to 2.5
  offsetX: number; // -50 to 50 %
  offsetY: number; // -50 to 50 %
}

export type SecretRevealAnimation = 'unfold' | 'envelope' | 'flip' | 'peel' | 'compartment';

export interface HiddenLayerContent {
  id: string;
  title: string;
  story: string;
  photoSrc?: string;
  animation: SecretRevealAnimation;
  privacy: PrivacyLevel;
  indicatorStyle: 'corner' | 'star' | 'seal' | 'subtle';
  isSecretDiaryParagraph?: boolean;
}

/* Part 1 — The Little Pocket */
export type PocketDesign =
  | 'vintage-envelope'
  | 'folded-paper'
  | 'floral'
  | 'notebook'
  | 'vellum'
  | 'library-card';

export type PocketShape = 'classic' | 'pointed-flap' | 'scalloped' | 'notch';

export type PocketPattern = 'solid' | 'dots' | 'stripes' | 'floral' | 'grid';

export type PocketItemType =
  | 'photo'
  | 'note'
  | 'letter'
  | 'quote'
  | 'ticket'
  | 'memory'
  | 'drawing'
  | 'card';

export interface PocketItem {
  id: string;
  type: PocketItemType;
  title: string;
  content: string;
  photoSrc?: string;
  drawingDataUrl?: string;
  dateISO?: string;
  caption?: string;
  paperColor?: string;
}

export interface LittlePocketConfig {
  design: PocketDesign;
  shape: PocketShape;
  color: string;
  pattern: PocketPattern;
  label?: string;
  hasWashiTape?: boolean;
  washiAssetId?: string;
  hasPaperClip?: boolean;
  stickerId?: string;
  items: PocketItem[];
}

/* Part 4 — Photo Behind the Photo */
export interface PhotoBehindStory {
  before?: string;
  during?: string;
  after?: string;
  whoWasThere?: string;
  rememberedMost?: string;
  howIFelt?: string;
  whySpecial?: string;
  extraPhotos: string[];
  audioDataUrl?: string;
  notes?: string;
  privacy: PrivacyLevel;
  attachAsSecretLayer?: boolean;
}

export interface ScrapbookElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  locked: boolean;
  opacity: number;

  // Photo properties
  src?: string;
  frameStyle?: PhotoFrameStyle;
  borderColor?: string;
  borderWidth?: number;
  shadowIntensity?: 'none' | 'soft' | 'lifted';
  crop?: PhotoCrop;
  caption?: string;
  dateText?: string;
  locationText?: string;
  sideNote?: string;
  photoShape?: 'rect' | 'circle' | 'arch';
  photoStory?: PhotoBehindStory;

  // Text properties
  content?: string;
  textVariant?: TextVariant;
  fontFamily?: 'serif' | 'sans' | 'handwritten' | 'typewriter' | 'editorial';
  fontSize?: number;
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  highlightColor?: string;
  boxBgColor?: string;

  // Sticker / Washi / Decoration properties
  assetId?: string;
  decorationLabel?: string;
  decorationColor?: string;
  tintColor?: string;
  washiColor?: string;
  labelColor?: string;
  accentColor?: string;
  animatedEffect?: 'none' | 'float' | 'pulse' | 'flutter';

  // Little Pocket configuration
  pocket?: LittlePocketConfig;

  // Music Memory card (Everpages Radio)
  musicCard?: {
    spotifyType: 'track' | 'album' | 'playlist' | 'artist';
    spotifyId?: string;
    spotifyUri?: string;
    spotifyUrl?: string;
    title: string;
    subtitle: string;
    albumName?: string;
    artworkUrl?: string;
    story?: string;
    person?: string;
    year?: string;
    sourceMusicMemoryId?: string;
  };

  // Secret Layers: attached hidden memory
  hiddenLayer?: HiddenLayerContent;

  // Cross-links for Memory Connections
  sourceQuoteId?: string;
  sourceKeepsakeId?: string;
}

export interface ScrapbookPalette {
  id: string;
  name: string;
  description?: string;
  isCustom?: boolean;
  colors: {
    background: string;
    paper: string;
    heading: string;
    text: string;
    accent: string;
    highlight: string;
    border: string;
  };
}

export interface BookTheme {
  name?: string;
  coverColor?: string;
  coverAccent?: string;
  coverPattern?: 'linen' | 'botanical' | 'stripes' | 'minimal' | 'vintage-frame';
  defaultPaperStyle: PaperStyle;
  defaultPaperColor?: string;
  defaultBackgroundColor?: string;
  defaultTextureIntensity?: number;
  defaultFontFamily?: ScrapbookElement['fontFamily'];
  defaultHeadingColor?: string;
  defaultTextColor?: string;
  defaultPaletteId?: string;
  defaultStickerCategory?: string;
  defaultWashiId?: string;
  defaultFrameStyle?: PhotoFrameStyle;
  decorativeColors?: string[];
}

export interface SavedDesignPreset {
  id: string;
  name: string;
  kind: 'palette' | 'paper' | 'page-background' | 'book-theme' | 'text-style' | 'decorative';
  createdAt: string;
  palette?: ScrapbookPalette;
  paper?: {
    paperStyle: PaperStyle;
    paperColor?: string;
    backgroundColor?: string;
    textureIntensity?: number;
  };
  bookTheme?: BookTheme;
  textStyle?: {
    fontFamily?: ScrapbookElement['fontFamily'];
    fontSize?: number;
    textColor?: string;
    highlightColor?: string;
    boxBgColor?: string;
    borderColor?: string;
    borderWidth?: number;
  };
  decorative?: {
    washiColor?: string;
    tintColor?: string;
    decorationColor?: string;
    labelColor?: string;
    borderColor?: string;
    pocketColor?: string;
  };
}

export interface ScrapbookPage {
  id: string;
  title: string;
  paperStyle: PaperStyle;
  backgroundColor?: string;
  paperColor?: string;
  textureIntensity?: number; // 0..100
  paletteId?: string;
  headingColor?: string;
  textColor?: string;
  defaultFontFamily?: ScrapbookElement['fontFamily'];
  defaultFrameStyle?: PhotoFrameStyle;
  stickerCollection?: string;
  washiCollection?: string;
  decorativeColors?: string[];
  privacy: PrivacyLevel;
  elements: ScrapbookElement[];
  createdAt: string;
  updatedAt: string;
}

export interface ScrapbookBook {
  id: string;
  title: string;
  subtitle?: string;
  collection: string;
  coverColor: string;
  coverAccent: string;
  coverPattern: 'linen' | 'botanical' | 'stripes' | 'minimal' | 'vintage-frame';
  coverImage?: string;
  theme?: BookTheme;
  privacy: PrivacyLevel;
  contributionsEnabled: boolean;
  publicShareSlug?: string;
  sharedWith: string[];
  pages: ScrapbookPage[];
  createdAt: string;
  updatedAt: string;
}

export type DiaryMood =
  | 'peaceful'
  | 'grateful'
  | 'nostalgic'
  | 'joyful'
  | 'reflective'
  | 'melancholy'
  | 'cozy'
  | 'hopeful';

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  dateISO: string; // YYYY-MM-DD
  timeStr: string; // HH:MM
  mood: DiaryMood;
  tags: string[];
  photos: string[];
  favorite: boolean;
  notes?: string;
  privacy: 'private';
  createdAt: string;
  updatedAt: string;
}

export interface ContributionInvite {
  id: string;
  bookId: string;
  pageId?: string;
  inviteCode: string;
  recipientName: string;
  message: string;
  createdAt: string;
  active: boolean;
}

export interface PendingContribution {
  id: string;
  bookId: string;
  pageId?: string;
  contributorName: string;
  relationship: string;
  type: 'photo' | 'memory' | 'caption' | 'quote' | 'drawing' | 'sticker';
  title: string;
  body: string;
  photoSrc?: string;
  drawingDataUrl?: string;
  stickerId?: string;
  caption?: string;
  submittedAt: string;
  status: 'pending' | 'accepted' | 'rejected' | 'changes-requested';
  ownerFeedback?: string;
  reviewedAt?: string;
}

export interface MemoryJarNote {
  id: string;
  text: string;
  photoSrc?: string;
  dateISO: string;
  mood: DiaryMood;
  person?: string;
  category: string;
  stickerId?: string;
  paperColor: string;
  createdAt: string;
}

export interface FutureLetter {
  id: string;
  title: string;
  recipientType: 'future-self' | 'younger-self' | 'future-family' | 'friend' | 'family-member';
  recipientName: string;
  body: string;
  photos: string[];
  envelopeColor: string;
  stampId: string;
  sealColor: string;
  openDateISO: string; // Enforced opening date YYYY-MM-DD
  openedAt?: string;
  createdAt: string;
}

export type LittleDetailCategory =
  | 'conversation'
  | 'thought'
  | 'inside-joke'
  | 'favorite-moment'
  | 'quote-said'
  | 'small-win'
  | 'surprise';

export interface LittleDetail {
  id: string;
  content: string;
  category: LittleDetailCategory;
  person?: string;
  tags: string[];
  dateISO: string;
  paperTint: string;
  photoSrc?: string;
  mood?: DiaryMood;
  convertedBookId?: string;
  createdAt: string;
}

/* Part 2 — Things People Said */
export type QuoteVisualStyle =
  | 'typewriter'
  | 'handwritten'
  | 'polaroid'
  | 'newspaper'
  | 'speech-bubble'
  | 'paper-strip';

export interface SpokenQuote {
  id: string;
  quote: string;
  speaker: string;
  dateISO: string;
  photoSrc?: string;
  location?: string;
  context?: string;
  tags: string[];
  linkedBookId?: string;
  linkedPageId?: string;
  visualStyle: QuoteVisualStyle;
  paperColor?: string;
  privacy: PrivacyLevel;
  createdAt: string;
}

/* Part 3 — Digital Keepsake Drawer */
export type KeepsakeCategory =
  | 'Concert Ticket'
  | 'Cinema Ticket'
  | 'Boarding Pass'
  | 'Restaurant Menu'
  | 'Postcard'
  | 'Greeting Card'
  | 'Handwritten Letter'
  | 'Receipt'
  | 'Invitation'
  | 'Pressed Flower'
  | 'Little Drawing'
  | 'Map'
  | 'Souvenir'
  | 'Old Photograph';

export interface KeepsakeObject {
  id: string;
  title: string;
  dateISO: string;
  description: string;
  category: KeepsakeCategory;
  compartment: string;
  collectionName?: string;
  person?: string;
  location?: string;
  photoSrc?: string;
  linkedBookId?: string;
  linkedPageId?: string;
  privacy: PrivacyLevel;
  createdAt: string;
}

/* Part 5 — Living Seasons */
export type SeasonName = 'spring' | 'summer' | 'autumn' | 'winter';

/* Part 7 — Memory Connections */
export type MemoryNodeType =
  | 'photo'
  | 'person'
  | 'location'
  | 'quote'
  | 'keepsake'
  | 'letter'
  | 'page'
  | 'family-story'
  | 'jar';

export interface MemoryConnection {
  id: string;
  fromType: MemoryNodeType;
  fromId: string;
  fromLabel: string;
  toType: MemoryNodeType;
  toId: string;
  toLabel: string;
  note?: string;
  createdAt: string;
}

/* Part 8 — Memory Collections */
export interface MemoryCollectionItemRef {
  id: string;
  type: MemoryNodeType;
  refId: string;
  title: string;
  subtitle?: string;
  imageSrc?: string;
  bookId?: string;
  pageIndex?: number;
}

export interface MemoryCollection {
  id: string;
  title: string;
  description: string;
  coverColor: string;
  coverAccent: string;
  coverImage?: string;
  items: MemoryCollectionItemRef[];
  privacy: PrivacyLevel;
  createdAt: string;
}

export type StarVisualStyle = 'glow' | 'compass' | 'spark' | 'halo';

export type ObservatoryLinkedType =
  | 'book-page'
  | 'diary'
  | 'quote'
  | 'keepsake'
  | 'letter'
  | 'jar'
  | 'reading-book'
  | 'ordinary-day';

export interface ConstellationStar {
  id: string;
  constellationId: string;
  title: string;
  note: string;
  dateISO: string;
  person?: string;
  place?: string;
  photoSrc?: string;
  linkedBookId?: string;
  linkedPageId?: string;
  linkedItemType?: ObservatoryLinkedType;
  linkedItemId?: string;
  starStyle?: StarVisualStyle;
  x: number; // 8..92 percentage
  y: number; // 10..90 percentage
  size: 'sm' | 'md' | 'lg';
}

export interface ConstellationGroup {
  id: string;
  name: string;
  theme: string;
  description?: string;
  color: string;
  connections: Array<[string, string]>; // pairs of star IDs
}

export interface PlaceMemory {
  id: string;
  title: string;
  story: string;
  dateISO: string;
  people: string[];
  photos: string[];
  linkedBookId?: string;
  linkedPageId?: string;
}

export interface MemoryPlace {
  id: string;
  name: string;
  region: string;
  x: number; // 6..94 percentage on illustrated map
  y: number; // 10..90 percentage on illustrated map
  pinColor: string;
  memories: PlaceMemory[];
}

export interface FamilyMember {
  id: string;
  name: string;
  photoSrc?: string;
  birthdayISO?: string;
  relationship: string;
  bio: string;
  importantDates: Array<{ label: string; dateISO: string }>;
  parentIds: string[];
  partnerId?: string;
  stories: string[];
  linkedBookId?: string;
  privacy: 'private';
}

export interface AppSettings {
  ownerName: string;
  diaryPin: string;
  diaryLockEnabled: boolean;
  defaultPrivacy: PrivacyLevel;
  familyTreeEnabled?: boolean;
  subtleSurprisesEnabled?: boolean;
  todaysCornerEnabled?: boolean;
  activeSeason?: SeasonName | null;
  seasonalSuggestionEnabled?: boolean;
}

/* Everpages Radio — Music Memories & Personal Music Collections */
export type MusicRefType = 'track' | 'album' | 'playlist' | 'artist';

export interface MusicMemory {
  id: string;
  spotifyType: MusicRefType;
  spotifyId: string;
  spotifyUri: string;
  spotifyUrl: string;
  title: string;
  subtitle: string; // Artist or playlist owner
  albumName?: string;
  artworkUrl?: string;
  releaseDate?: string;
  durationMs?: number;
  story: string;
  person?: string;
  year?: string;
  mood?: string;
  linkedBookId?: string;
  linkedPageId?: string;
  privacy: PrivacyLevel;
  createdAt: string;
}

export interface MusicCollectionEntry {
  id: string;
  spotifyType: MusicRefType;
  spotifyId: string;
  spotifyUri: string;
  spotifyUrl: string;
  title: string;
  subtitle: string;
  artworkUrl?: string;
  note?: string;
}

export interface MusicCollection {
  id: string;
  title: string;
  description: string;
  coverColor: string;
  coverAccent: string;
  coverArtworkUrl?: string;
  linkedBookIds: string[];
  items: MusicCollectionEntry[];
  privacy: PrivacyLevel;
  createdAt: string;
}

/* The Reading Room — Personal Library & Book Journal */
export type ReadingStatus = 'read' | 'currently-reading' | 'want-to-read' | 'just-bought';

export type SpineMaterial = 'linen' | 'cloth' | 'matte' | 'leather' | 'embossed' | 'buckram';

export type SpineBorderStyle =
  | 'none'
  | 'double-rule'
  | 'filigree'
  | 'bands'
  | 'corner-frame'
  | 'minimal-tick';

export type SpineIllustration =
  | 'none'
  | 'star'
  | 'botanical'
  | 'moon'
  | 'crown'
  | 'key'
  | 'compass'
  | 'flower'
  | 'ribbon';

export interface BookSpineDesign {
  presetId: string;
  color: string;
  accentColor: string;
  material: SpineMaterial;
  titleTypography: 'serif' | 'editorial' | 'handwritten' | 'typewriter' | 'sans';
  authorTypography: 'serif' | 'sans' | 'typewriter' | 'handwritten';
  borderStyle: SpineBorderStyle;
  goldFoil: boolean;
  illustration: SpineIllustration;
  heightPx: number;
  widthPx: number;
}

export type BookQuoteStyle = 'typewriter' | 'serif' | 'handwritten' | 'editorial' | 'clipping';

export interface BookQuote {
  id: string;
  quote: string;
  pageNumber?: string;
  personalNote?: string;
  whyItMatters?: string;
  style: BookQuoteStyle;
  createdAt: string;
}

export interface BookReadingNote {
  id: string;
  content: string;
  pageNumber?: string;
  createdAt: string;
}

export interface BookReadingMemory {
  id: string;
  title: string;
  story: string;
  dateISO?: string;
  people?: string;
  photoSrc?: string;
  linkedScrapbookBookId?: string;
  createdAt: string;
}

export interface DigitalBookmark {
  enabled: boolean;
  color: string;
  accentColor: string;
  pattern: 'solid' | 'botanical' | 'stripes' | 'stars' | 'pressed-flower';
  ribbonTail: boolean;
  inscription?: string;
  pageMark?: number;
}

export interface LibraryCheckoutCard {
  accessionNo?: string;
  borrowerName?: string;
  dueOrFinishDate?: string;
  notes: string;
  entries: Array<{ id: string; dateISO: string; reader: string; note: string }>;
}

export interface BookplateDesign {
  enabled: boolean;
  ownerLine: string;
  inscription?: string;
  style: 'botanical' | 'crest' | 'minimalist' | 'vintage-folio';
  paperColor: string;
  inkColor: string;
}

export interface ReadingRoomBook {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  publisher?: string;
  genre: string;
  publicationYear?: string;
  pageCount?: number;
  coverImage?: string;
  description?: string;
  status: ReadingStatus;
  collectionIds: string[];
  tags: string[];
  dateAdded: string;
  startDate?: string;
  finishDate?: string;
  currentPage?: number;
  rating?: number;
  // Wishlist fields
  wishlistPriority?: 'high' | 'medium' | 'someday';
  whyWantToRead?: string;
  wishlistNotes?: string;
  // Purchase fields
  purchaseDate?: string;
  boughtWhere?: string;
  purchasePrice?: string;
  whyBought?: string;
  wasGift?: boolean;
  giftFrom?: string;
  purchaseNotes?: string;
  // Personal Reading Journal
  journalThoughts?: string;
  personalReview?: string;
  favouriteCharacters?: string;
  favouriteMoments?: string;
  whatILearned?: string;
  howIFelt?: string;
  wouldRecommend?: 'yes' | 'maybe' | 'no' | '';
  recommendationNote?: string;
  finalReflection?: string;
  // Rich Sub-collections
  quotes: BookQuote[];
  readingNotes: BookReadingNote[];
  readingMemories: BookReadingMemory[];
  // Physical & Keepsake Details
  spine: BookSpineDesign;
  bookmark?: DigitalBookmark;
  libraryCard?: LibraryCheckoutCard;
  bookplate?: BookplateDesign;
  updatedAt: string;
}

export interface ReadingShelfCollection {
  id: string;
  name: string;
  description?: string;
  isPreset?: boolean;
  createdAt: string;
}

/* Stage 1 — Moodboard of a Moment */
export type MoodboardItemType =
  | 'photo'
  | 'swatch'
  | 'texture'
  | 'sticker'
  | 'washi'
  | 'quote'
  | 'note'
  | 'postcard'
  | 'shape';

export interface MoodboardElement {
  id: string;
  type: MoodboardItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  // Photo / Postcard
  src?: string;
  caption?: string;
  // Swatch / Texture / Shape
  color?: string;
  label?: string;
  textureKind?: 'linen' | 'velvet' | 'watercolor' | 'kraft' | 'silk' | 'botanical-paper';
  shapeKind?: 'arch' | 'circle' | 'pill' | 'stamp' | 'torn-paper';
  // Sticker / Washi
  assetId?: string;
  // Text / Quote / Note
  text?: string;
  fontFamily?: 'serif' | 'editorial' | 'handwritten' | 'typewriter' | 'sans';
  textColor?: string;
  bgColor?: string;
}

export interface MoodboardCanvas {
  id: string;
  title: string;
  themeName: string;
  memoryNote: string;
  dateISO: string;
  canvasBgColor: string;
  paperTexture: PaperStyle;
  paletteSwatches: string[];
  linkedBookId?: string;
  linkedPageId?: string;
  elements: MoodboardElement[];
  createdAt: string;
  updatedAt: string;
}

/* Stage 1 — Open When... Sealed Messages */
export type OpenWhenEnvelopeStyle =
  | 'vintage-parchment'
  | 'pressed-botanical'
  | 'crimson-ribbon'
  | 'airmail-stripe'
  | 'linen-keepsake';

export interface OpenWhenEnvelope {
  id: string;
  instruction: string; // e.g. "Open when you are sad"
  recipientName: string;
  senderName?: string;
  message: string;
  photos: string[];
  envelopeStyle: OpenWhenEnvelopeStyle;
  envelopeColor: string;
  sealColor: string;
  unlockDateISO?: string;
  privacy: PrivacyLevel;
  openedAt?: string;
  createdAt: string;
}

/* Stage 2 — The Secret Museum */
export type MuseumRoomStyle =
  | 'linen-gallery'
  | 'walnut-cabinet'
  | 'velvet-exhibition'
  | 'parchment-salon';

export interface MuseumExhibit {
  id: string;
  exhibitNumber: string; // e.g. "EX-001"
  title: string;
  subtitle?: string;
  category:
    | 'Photograph'
    | 'Keepsake'
    | 'Letter'
    | 'Quote'
    | 'Artifact'
    | 'Story';
  story: string;
  dateISO: string;
  people: string;
  location?: string;
  whyItMatters: string;
  photoSrc?: string;
  linkedBookId?: string;
  linkedPageIndex?: number;
  createdAt: string;
}

export interface MuseumRoom {
  id: string;
  name: string;
  description: string;
  themeStyle: MuseumRoomStyle;
  wallColor: string;
  accentColor: string;
  privacy: PrivacyLevel;
  exhibits: MuseumExhibit[];
  createdAt: string;
  updatedAt: string;
}

/* Stage 2 — Letters That Never Had to Be Sent */
export type UnsentRecipientCategory =
  | 'future-self'
  | 'younger-self'
  | 'family-member'
  | 'friend'
  | 'someone-i-miss'
  | 'someone-to-thank'
  | 'someone-i-cannot-speak-to';

export type UnsentLetterStatus = 'private' | 'shared' | 'future' | 'archived';

export interface UnsentLetter {
  id: string;
  title: string;
  recipientCategory: UnsentRecipientCategory;
  recipientName: string;
  senderName?: string;
  body: string;
  paperStyle: 'cream' | 'parchment' | 'lined' | 'floral' | 'dark' | 'vintage';
  fontFamily: 'handwritten' | 'typewriter' | 'serif';
  envelopeColor: string;
  sealColor: string;
  ribbonColor: string;
  stampId: string;
  postmarkLabel?: string;
  writtenDateISO: string;
  openDateISO?: string; // Enforced when status === 'future' or set explicitly
  status: UnsentLetterStatus;
  sealed: boolean;
  openedAt?: string;
  photos: string[];
  createdAt: string;
  updatedAt: string;
}

/* Stage 2 — Tiny Traditions Archive */
export interface TraditionStoryEntry {
  id: string;
  author: string;
  text: string;
  addedAt: string;
}

export interface FamilyTradition {
  id: string;
  collection: string;
  title: string;
  description: string;
  dateOrFrequency: string;
  peopleInvolved: string;
  personalStories: TraditionStoryEntry[];
  recipe?: {
    prepTime?: string;
    serves?: string;
    ingredients: string[];
    steps: string;
    originNote?: string;
  };
  photographs: string[];
  connectedBookId?: string;
  privacy: PrivacyLevel;
  createdAt: string;
  updatedAt: string;
}

export interface TraditionSubmission {
  id: string;
  traditionId?: string;
  targetCollection: string;
  title: string;
  contributorName: string;
  relationship: string;
  story: string;
  photoSrc?: string;
  recipeNote?: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'declined';
}

/* Feature 1 — The Champagne Promises */
export type ChampagneBottleKey = 'dreams' | 'adventures' | 'growth' | 'happiness' | 'wishes';

export type ChampagneGoalStatus = 'working' | 'achieved' | 'changed' | 'released';

export type ChalkFontOption = 'caveat' | 'fraunces-italic' | 'playfair-italic' | 'typewriter';

export interface ChampagneGoal {
  id: string;
  bottleKey: ChampagneBottleKey;
  text: string;
  originalText: string;
  status: ChampagneGoalStatus;
  goldenStarAttached: boolean;
  personalNote?: string;
  fontFamily: ChalkFontOption;
  fontSizePx: number;
  yearReflection?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChampagneBottleCelebration {
  poppedAt: string;
  sipsTaken: number; // 0 to 5 sips per poured glass
  toastedNote?: string;
}

export interface ChampagneAnnualCollection {
  year: number;
  goals: ChampagneGoal[];
  yearEndSummary?: string;
  poppedBottles?: Partial<Record<ChampagneBottleKey, ChampagneBottleCelebration>>;
  createdAt: string;
}

export interface ChampagneFutureLetter {
  id: string;
  year: number;
  title: string;
  dateWrittenISO: string;
  openDateISO?: string;
  content: string;
  waxSealColor: string;
  envelopeStyle: 'cream-gold' | 'crimson-velvet' | 'parchment-botanical';
  privacy: PrivacyLevel;
  openedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChampagnePromisesState {
  activeYear: number;
  years: ChampagneAnnualCollection[];
  futureLetters: ChampagneFutureLetter[];
}

/* Feature 2 — The Everpages Recipe Book */
export type RecipeDifficulty = 'Easy' | 'Medium' | 'A Labour of Love';

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  note?: string;
}

export interface RecipeStep {
  id: string;
  stepNumber: number;
  instruction: string;
  timerMinutes?: number;
  tip?: string;
}

export interface RecipePersonalNote {
  whatIChanged: string;
  workedWell: string;
  doDifferently: string;
  madeForWhom: string;
  everyoneEnjoyed: string;
  memories: string;
  rating?: number;
  isAbsoluteFavourite?: boolean;
  definitelyMakeAgain?: boolean;
  updatedAt?: string;
}

export interface FamilyRecipeProvenance {
  sharedBy: string;
  relationship?: string;
  familyStory?: string;
  traditions?: string;
  handwrittenScanSrc?: string;
  privacy: PrivacyLevel;
}

export interface RecipeBookEntry {
  id: string;
  title: string;
  subtitle?: string;
  mainPhotoSrc?: string;
  galleryPhotos: string[];
  description: string;
  ingredients: RecipeIngredient[];
  portions: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficulty: RecipeDifficulty;
  steps: RecipeStep[];
  personalNotes: string;
  notebook: RecipePersonalNote;
  category: string;
  tags: string[];
  dateAddedISO: string;
  lastCookedISO?: string;
  sourceOrAuthor?: string;
  isFamilyRecipe?: boolean;
  familyProvenance?: FamilyRecipeProvenance;
  privacy: PrivacyLevel;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeCookingSession {
  recipeId: string;
  checkedIngredientIds: string[];
  checkedStepIds: string[];
  activePortions: number;
  manualIngredientOverrides?: Record<string, number>;
  focusMode?: boolean;
  focusStepIndex?: number;
  updatedAt: string;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  checked: boolean;
  sourceRecipeTitles: string[];
}

export interface RecipeBookState {
  recipes: RecipeBookEntry[];
  customCategories: string[];
  cookingSessions: Record<string, RecipeCookingSession>;
  shoppingList: ShoppingListItem[];
}

export interface DriveStoredFileRecord {
  id: string;
  driveFileId: string;
  folderId: string;
  name: string;
  mimeType: string;
  size: number;
  uploadDate: string;
  webViewLink?: string;
}

export interface EverpagesStore {
  version: number;
  books: ScrapbookBook[];
  diaryEntries: DiaryEntry[];
  invites: ContributionInvite[];
  contributions: PendingContribution[];
  memoryJar: MemoryJarNote[];
  futureLetters: FutureLetter[];
  littleDetails: LittleDetail[];
  spokenQuotes: SpokenQuote[];
  keepsakes: KeepsakeObject[];
  memoryConnections: MemoryConnection[];
  memoryCollections: MemoryCollection[];
  musicMemories: MusicMemory[];
  musicCollections: MusicCollection[];
  constellations: ConstellationGroup[];
  constellationStars: ConstellationStar[];
  memoryPlaces: MemoryPlace[];
  familyMembers: FamilyMember[];
  customPalettes: ScrapbookPalette[];
  savedDesigns: SavedDesignPreset[];
  readingBooks: ReadingRoomBook[];
  readingCollections: ReadingShelfCollection[];
  bookOfTheMonthId?: string | null;
  moodboards: MoodboardCanvas[];
  openWhenNotes: OpenWhenEnvelope[];
  museumRooms: MuseumRoom[];
  unsentLetters: UnsentLetter[];
  traditions: FamilyTradition[];
  traditionSubmissions: TraditionSubmission[];
  champagnePromises: ChampagnePromisesState;
  recipeBook: RecipeBookState;
  driveFiles: DriveStoredFileRecord[];
  settings: AppSettings;
  lastSavedAt: string;
}
