export type AestheticPhotoCategory =
  | 'All'
  | 'Letters & Books'
  | 'Scenes & Moments'
  | 'Nature & Travel'
  | 'Cozy Kitchen';

export interface AestheticPhotoPreset {
  id: string;
  label: string;
  category: Exclude<AestheticPhotoCategory, 'All'>;
  src: string;
}

export const AESTHETIC_PHOTO_CATEGORIES: AestheticPhotoCategory[] = [
  'All',
  'Letters & Books',
  'Scenes & Moments',
  'Nature & Travel',
  'Cozy Kitchen',
];

export const AESTHETIC_PHOTO_GALLERY: AestheticPhotoPreset[] = [
  // Letters & Books
  {
    id: 'autumn-library',
    label: 'Autumn Reading Nook',
    category: 'Letters & Books',
    src: '/src/assets/images/photo_autumn_library_1797073299525.jpg',
  },
  {
    id: 'love-letters-wax',
    label: 'Wax-Sealed Letters',
    category: 'Letters & Books',
    src: '/src/assets/images/photo_love_letters_wax_1797073300892.jpg',
  },
  {
    id: 'memory-jar-shelf',
    label: 'Sunlit Memory Jar',
    category: 'Letters & Books',
    src: '/src/assets/images/photo_memory_jar_shelf_1797073301321.jpg',
  },
  {
    id: 'journal-desk',
    label: 'Journal Desk',
    category: 'Letters & Books',
    src: '/src/assets/images/cover_my_life_1796823739038.jpg',
  },
  {
    id: 'locket-book',
    label: 'Heart Locket on Book',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_locket_book.jpg',
  },
  {
    id: 'sunlit-pages',
    label: 'Sunlit Open Book',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_sunlit_pages.jpg',
  },
  {
    id: 'poetry-coffee',
    label: 'Poetry & Warm Lights',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_poetry_coffee.jpg',
  },
  {
    id: 'chantilly-study',
    label: 'Historic Library Study',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_chantilly_study.jpg',
  },
  {
    id: 'leather-notebook',
    label: 'Leather Pocket Journal',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_leather_notebook.jpg',
  },
  {
    id: 'fountain-pen-notes',
    label: 'Linen Journal & Pen',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_fountain_pen_notes.jpg',
  },
  {
    id: 'vintage-typewriter',
    label: 'Antique Typewriter',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_vintage_typewriter.jpg',
  },
  {
    id: 'message-bottle',
    label: 'Message in a Bottle',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_message_bottle.jpg',
  },
  {
    id: 'sheet-music',
    label: 'Choir Sheet Music',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_sheet_music.jpg',
  },
  {
    id: 'piano-score',
    label: 'Piano Sheet Music',
    category: 'Letters & Books',
    src: '/src/assets/images/cc0_piano_score.jpg',
  },

  // Scenes & Moments
  {
    id: 'vinyl-evening',
    label: 'Evening Vinyl & Tea',
    category: 'Scenes & Moments',
    src: '/src/assets/images/photo_vinyl_evening_1797073300591.jpg',
  },
  {
    id: 'crimson-peonies',
    label: 'Crimson Peonies',
    category: 'Scenes & Moments',
    src: '/src/assets/images/photo_crimson_peonies_1797073301328.jpg',
  },
  {
    id: 'sunlit-cafe',
    label: 'Sunlit Cafe',
    category: 'Scenes & Moments',
    src: '/src/assets/images/photo_little_moments_1796823740245.jpg',
  },
  {
    id: 'coffee-vintage-photos',
    label: 'Coffee & Snapshots',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_coffee_vintage_photos.jpg',
  },
  {
    id: 'kodak-film',
    label: 'Vintage Camera & Sprig',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_kodak_film.jpg',
  },
  {
    id: 'candle-flame',
    label: 'Evening Ceramic Candle',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_candle_flame.jpg',
  },
  {
    id: 'brass-candle',
    label: 'Brass Chamberstick',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_brass_candle.jpg',
  },
  {
    id: 'glowing-embers',
    label: 'Hearth Glowing Embers',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_glowing_embers.jpg',
  },
  {
    id: 'antique-violin',
    label: 'Mahogany Violin',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_antique_violin.jpg',
  },
  {
    id: 'piano-hammers',
    label: 'Piano Hammers & Strings',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_piano_hammers.jpg',
  },
  {
    id: 'sunset-toast',
    label: 'Golden Hour Pour',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_sunset_toast.jpg',
  },
  {
    id: 'garden-rose',
    label: 'Velvet Heirloom Rose',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_garden_rose.jpg',
  },
  {
    id: 'crimson-basket',
    label: 'Crimson Basket Blooms',
    category: 'Scenes & Moments',
    src: '/src/assets/images/cc0_crimson_basket.jpg',
  },

  // Nature & Travel
  {
    id: 'golden-vineyard',
    label: 'Golden Terrace Toast',
    category: 'Nature & Travel',
    src: '/src/assets/images/photo_golden_vineyard_1797073300210.jpg',
  },
  {
    id: 'coastal-picnic',
    label: 'Coastal Picnic',
    category: 'Nature & Travel',
    src: '/src/assets/images/cover_summer_memories_1796823738279.jpg',
  },
  {
    id: 'twilight-sea',
    label: 'Twilight Sea',
    category: 'Nature & Travel',
    src: '/src/assets/images/photo_seaside_walk_1796823740000.jpg',
  },
  {
    id: 'pressed-lavender',
    label: 'Pressed Botanicals',
    category: 'Nature & Travel',
    src: '/src/assets/images/photo_pressed_botanicals_1796823739241.jpg',
  },
  {
    id: 'paris-rooftops',
    label: 'Parisian Rooftops',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_paris_rooftops.jpg',
  },
  {
    id: 'venice-sunset',
    label: 'Venice Canal Sunset',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_venice_sunset.jpg',
  },
  {
    id: 'autumn-leaves',
    label: 'Swirling Autumn Leaves',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_autumn_leaves.jpg',
  },
  {
    id: 'autumn-lane',
    label: 'Autumn Park Lane',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_autumn_lane.jpg',
  },
  {
    id: 'forest-sunset',
    label: 'Golden Alpine Pines',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_forest_sunset.jpg',
  },
  {
    id: 'misty-lake',
    label: 'Misty Lake Dawn',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_misty_lake.jpg',
  },
  {
    id: 'beach-sunset',
    label: 'Twilight Tide',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_beach_sunset.jpg',
  },
  {
    id: 'chamomile',
    label: 'Chamomile Meadow',
    category: 'Nature & Travel',
    src: '/src/assets/images/cc0_chamomile.jpg',
  },

  // Cozy Kitchen
  {
    id: 'kitchen-stories',
    label: 'Kitchen Stories',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cover_family_stories_1796823739386.jpg',
  },
  {
    id: 'cinnamon-pancakes',
    label: 'Cinnamon Morning',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/recipe_cinnamon_pancakes_1796926672342.jpg',
  },
  {
    id: 'honey-fig-tart',
    label: 'Honey Fig Tart',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/recipe_honey_fig_tart_1796926673027.jpg',
  },
  {
    id: 'spiced-cider',
    label: 'Spiced Cider',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/recipe_winter_spiced_cider_1796926674363.jpg',
  },
  {
    id: 'herb-roast',
    label: 'Sunday Hearth',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/recipe_herb_roast_chicken_1796926675426.jpg',
  },
  {
    id: 'porcelain-tea',
    label: 'Woodland Mug of Tea',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_porcelain_tea.jpg',
  },
  {
    id: 'moka-pot',
    label: 'Stovetop Moka Pot',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_moka_pot.jpg',
  },
  {
    id: 'espresso-cream',
    label: 'Espresso & Cream',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_espresso_cream.jpg',
  },
  {
    id: 'coffee-cake',
    label: 'Crumb Cake & Latte',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_coffee_cake.jpg',
  },
  {
    id: 'bread-butter',
    label: 'Warm Loaf & Butter',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_bread_butter.jpg',
  },
  {
    id: 'artisan-loaves',
    label: 'Artisan Bakery Hearth',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_artisan_loaves.jpg',
  },
  {
    id: 'rustic-pastry',
    label: 'Croissant & Truffles',
    category: 'Cozy Kitchen',
    src: '/src/assets/images/cc0_rustic_pastry.jpg',
  },
];
