import {
  ChampagneBottleKey,
  ChampagnePromisesState,
  RecipeBookState,
} from '../types/scrapbook';

export interface ChampagneBottleDefinition {
  key: ChampagneBottleKey;
  numberRoman: string;
  title: string;
  description: string;
  vintageTag: string;
  glassFrom: string;
  glassMid: string;
  glassTo: string;
  foilFrom: string;
  foilTo: string;
  labelTint: string;
  labelAccent: string;
}

export const CHAMPAGNE_BOTTLES: ChampagneBottleDefinition[] = [
  {
    key: 'dreams',
    numberRoman: 'I',
    title: 'MY DREAMS',
    description: 'For ambitions, personal dreams, projects and things I want to accomplish.',
    vintageTag: 'Cuvée des Rêves',
    glassFrom: '#4A1828',
    glassMid: '#300E19',
    glassTo: '#1A070D',
    foilFrom: '#EDA062',
    foilTo: '#9E5B36',
    labelTint: '#FBF4E7',
    labelAccent: '#5B0435',
  },
  {
    key: 'adventures',
    numberRoman: 'II',
    title: 'MY ADVENTURES',
    description: 'For travel destinations, holidays, new experiences and things I want to try.',
    vintageTag: 'Grand Cru Horizon',
    glassFrom: '#4D2F1F',
    glassMid: '#331E13',
    glassTo: '#1C0F09',
    foilFrom: '#E0AE7F',
    foilTo: '#8C583B',
    labelTint: '#F8EFE1',
    labelAccent: '#A4524C',
  },
  {
    key: 'growth',
    numberRoman: 'III',
    title: 'MY PERSONAL GROWTH',
    description: 'For new habits, skills, learning, personal challenges and self-improvement.',
    vintageTag: 'Réserve Botanique',
    glassFrom: '#45241D',
    glassMid: '#2D1611',
    glassTo: '#180B08',
    foilFrom: '#E6B284',
    foilTo: '#925A3C',
    labelTint: '#FAF3E8',
    labelAccent: '#633F34',
  },
  {
    key: 'happiness',
    numberRoman: 'IV',
    title: 'MY HAPPINESS',
    description: 'For relationships, little pleasures, meaningful experiences and things that make life beautiful.',
    vintageTag: 'Cuvée Douceur',
    glassFrom: '#3B2822',
    glassMid: '#261814',
    glassTo: '#140C0A',
    foilFrom: '#EDA062',
    foilTo: '#A4524C',
    labelTint: '#FDF5ED',
    labelAccent: '#A4524C',
  },
  {
    key: 'wishes',
    numberRoman: 'V',
    title: 'MY BIGGEST WISHES',
    description: 'For my biggest hopes, wishes and things I would love to experience.',
    vintageTag: 'Millésime Étoile',
    glassFrom: '#43122A',
    glassMid: '#2B0A1A',
    glassTo: '#17050E',
    foilFrom: '#E0AE7F',
    foilTo: '#9E5B36',
    labelTint: '#FBF3E8',
    labelAccent: '#5B0435',
  },
];

export function createSeedChampagnePromises(): ChampagnePromisesState {
  return {
    activeYear: 2026,
    years: [
      {
        year: 2026,
        yearEndSummary: '',
        createdAt: '2026-01-01T00:05:00.000Z',
        goals: [
          {
            id: 'cg-2026-1',
            bottleKey: 'dreams',
            text: 'Finish binding my coastal summer sketchbook into print',
            originalText: 'Finish binding my coastal summer sketchbook into print',
            status: 'working',
            goldenStarAttached: false,
            personalNote: 'Already scanned twelve pages and chose cream cotton cardstock.',
            fontFamily: 'caveat',
            fontSizePx: 18,
            createdAt: '2026-01-01T10:00:00.000Z',
            updatedAt: '2026-01-01T10:00:00.000Z',
          },
          {
            id: 'cg-2026-2',
            bottleKey: 'dreams',
            text: 'Host a candlelit autumn supper club for eight dear friends',
            originalText: 'Host a candlelit autumn supper club for eight dear friends',
            status: 'achieved',
            goldenStarAttached: true,
            personalNote: 'We cooked herb roast chicken and stayed talking past midnight.',
            fontFamily: 'fraunces-italic',
            fontSizePx: 16,
            yearReflection: 'Even warmer and louder with laughter than I pictured in January.',
            createdAt: '2026-01-01T10:05:00.000Z',
            updatedAt: '2026-10-18T22:30:00.000Z',
          },
          {
            id: 'cg-2026-3',
            bottleKey: 'adventures',
            text: 'Take the slow coastal train alone with a fresh notebook',
            originalText: 'Take the slow coastal train alone with a fresh notebook',
            status: 'achieved',
            goldenStarAttached: true,
            personalNote: 'Window seat on the 8:15 departure with hot tea.',
            fontFamily: 'caveat',
            fontSizePx: 18,
            yearReflection: 'Two seaside afternoons and 18 pages of watercolour studies.',
            createdAt: '2026-01-02T09:15:00.000Z',
            updatedAt: '2026-07-14T19:00:00.000Z',
          },
          {
            id: 'cg-2026-4',
            bottleKey: 'adventures',
            text: 'Learn how to make homemade pasta from scratch',
            originalText: 'Learn how to make homemade pasta from scratch',
            status: 'working',
            goldenStarAttached: false,
            fontFamily: 'caveat',
            fontSizePx: 17,
            createdAt: '2026-01-03T11:20:00.000Z',
            updatedAt: '2026-01-03T11:20:00.000Z',
          },
          {
            id: 'cg-2026-5',
            bottleKey: 'growth',
            text: 'Read twenty-four books slowly without rushing a single chapter',
            originalText: 'Read twenty books this year',
            status: 'changed',
            goldenStarAttached: false,
            personalNote: 'Swapped quantity for unhurried reading notes in The Reading Room.',
            fontFamily: 'playfair-italic',
            fontSizePx: 16,
            createdAt: '2026-01-02T14:00:00.000Z',
            updatedAt: '2026-06-05T16:10:00.000Z',
          },
          {
            id: 'cg-2026-6',
            bottleKey: 'happiness',
            text: 'Morning coffee outside before opening my phone',
            originalText: 'Morning coffee outside before opening my phone',
            status: 'achieved',
            goldenStarAttached: true,
            personalNote: 'Twenty quiet minutes on the terrace every morning.',
            fontFamily: 'caveat',
            fontSizePx: 18,
            yearReflection: 'Changed the rhythm of my entire year.',
            createdAt: '2026-01-01T08:30:00.000Z',
            updatedAt: '2026-08-22T08:45:00.000Z',
          },
          {
            id: 'cg-2026-7',
            bottleKey: 'wishes',
            text: 'See the northern stars somewhere far from city lights',
            originalText: 'See the northern stars somewhere far from city lights',
            status: 'working',
            goldenStarAttached: false,
            personalNote: 'Saving every weekend jar note toward an autumn cabin trip.',
            fontFamily: 'fraunces-italic',
            fontSizePx: 16,
            createdAt: '2026-01-01T21:00:00.000Z',
            updatedAt: '2026-01-01T21:00:00.000Z',
          },
        ],
      },
      {
        year: 2025,
        yearEndSummary: 'A gentle year of putting down roots, cooking slower dinners, and keeping better records of small days.',
        createdAt: '2025-01-01T00:05:00.000Z',
        goals: [
          {
            id: 'cg-2025-1',
            bottleKey: 'dreams',
            text: 'Start a personal digital archive for family photos & letters',
            originalText: 'Start a personal digital archive for family photos & letters',
            status: 'achieved',
            goldenStarAttached: true,
            yearReflection: 'Every box in the hallway closet finally has a home.',
            fontFamily: 'caveat',
            fontSizePx: 18,
            createdAt: '2025-01-01T11:00:00.000Z',
            updatedAt: '2025-12-28T19:00:00.000Z',
          },
          {
            id: 'cg-2025-2',
            bottleKey: 'happiness',
            text: 'Sunday handwritten postcards to my grandparents',
            originalText: 'Sunday handwritten postcards to my grandparents',
            status: 'achieved',
            goldenStarAttached: true,
            yearReflection: 'Thirty-nine postcards sent and treasured.',
            fontFamily: 'fraunces-italic',
            fontSizePx: 16,
            createdAt: '2025-01-04T15:00:00.000Z',
            updatedAt: '2025-12-30T14:00:00.000Z',
          },
        ],
      },
    ],
    futureLetters: [
      {
        id: 'cfl-2026-nye',
        year: 2026,
        title: 'To open when the clock strikes midnight on New Year’s Eve',
        dateWrittenISO: '2026-01-01',
        openDateISO: '2026-12-31',
        content:
          'Whatever happened between January and tonight, I hope you remember to thank yourself for every quiet act of courage nobody else saw. Pour something sparkling, put a favourite record on the turntable, and notice how much warmer your table feels than last winter.',
        waxSealColor: '#5B0435',
        envelopeStyle: 'cream-gold',
        privacy: 'private',
        createdAt: '2026-01-01T12:15:00.000Z',
        updatedAt: '2026-01-01T12:15:00.000Z',
      },
    ],
  };
}

export const PRESET_RECIPE_CATEGORIES: Array<{
  name: string;
  tagline: string;
  photoSrc?: string;
}> = [
  {
    name: 'Breakfast',
    tagline: 'Sunlit morning skillets, warm oats & slow coffee pairings',
    photoSrc: '/src/assets/images/recipe_cinnamon_pancakes_1796926672342.jpg',
  },
  {
    name: 'Lunch',
    tagline: 'Crusty tartines, market salads & bright noon bowls',
  },
  {
    name: 'Dinner',
    tagline: 'Cast-iron roasts, candlelit suppers & comforting sauces',
    photoSrc: '/src/assets/images/recipe_herb_roast_chicken_1796926675426.jpg',
  },
  {
    name: 'Desserts',
    tagline: 'Fruit galettes, poached pears & spoonable puddings',
    photoSrc: '/src/assets/images/recipe_honey_fig_tart_1796926673027.jpg',
  },
  {
    name: 'Cakes and Baking',
    tagline: 'Flour-dusted counters, butter sponges & afternoon loaves',
  },
  {
    name: 'Snacks',
    tagline: 'Sea-salt crackers, spiced nuts & little plate bites',
  },
  {
    name: 'Drinks',
    tagline: 'Steaming winter spiced mugs & sparkling garden infusions',
    photoSrc: '/src/assets/images/recipe_winter_spiced_cider_1796926674363.jpg',
  },
  {
    name: 'Family Recipes',
    tagline: 'Dishes tied to birthdays, kitchens, and familiar voices',
  },
  {
    name: 'Christmas and Holidays',
    tagline: 'Pine-scented evenings, mulling spices & festive tables',
  },
  {
    name: 'Special Occasions',
    tagline: 'Anniversaries, Sunday suppers & celebration centerpieces',
  },
  {
    name: 'Quick and Easy',
    tagline: 'Twenty-minute skillet suppers on busy weeknights',
  },
  {
    name: 'My Absolute Favourites',
    tagline: 'The dog-eared pages I return to every single season',
  },
  {
    name: 'Recipes From My Family',
    tagline: 'Handwritten cards, stories & treasured dishes passed down',
  },
];

export function createSeedRecipeBook(): RecipeBookState {
  return {
    customCategories: [],
    cookingSessions: {},
    shoppingList: [
      {
        id: 'sl-seed-1',
        name: 'Salted butter',
        quantity: 250,
        unit: 'g',
        checked: false,
        sourceRecipeTitles: ['Brown-Butter Cinnamon Buttermilk Pancakes'],
      },
      {
        id: 'sl-seed-2',
        name: 'Fresh purple figs',
        quantity: 6,
        unit: 'whole',
        checked: false,
        sourceRecipeTitles: ['Honey & Roasted Fig Almond Galette'],
      },
    ],
    recipes: [
      {
        id: 'rec-pancakes',
        title: 'Brown-Butter Cinnamon Buttermilk Pancakes',
        subtitle: 'Golden lacy edges with a warm maple pour',
        mainPhotoSrc: '/src/assets/images/recipe_cinnamon_pancakes_1796926672342.jpg',
        galleryPhotos: ['/src/assets/images/recipe_cinnamon_pancakes_1796926672342.jpg'],
        description:
          'Toasting the butter until it smells like hazelnuts turns an ordinary Sunday pancake stack into something unforgettable.',
        portions: 4,
        prepTimeMinutes: 12,
        cookTimeMinutes: 15,
        difficulty: 'Easy',
        category: 'Breakfast',
        tags: ['Sunday morning', 'cinnamon', 'family favourite'],
        dateAddedISO: '2026-09-14',
        lastCookedISO: '2026-12-01',
        sourceOrAuthor: 'Grandma Rose’s Yellow Notebook',
        isFamilyRecipe: true,
        familyProvenance: {
          sharedBy: 'Grandma Rose',
          relationship: 'Maternal Grandmother',
          familyStory:
            'Written originally in teacup scoops on the back of a 1984 grocery receipt. Everyone always argued over who got the crooked first pancake.',
          traditions: 'Made whenever rain taps the kitchen window on a Sunday morning.',
          privacy: 'shared',
        },
        privacy: 'shared',
        ingredients: [
          { id: 'ing-p1', name: 'Plain flour', quantity: 220, unit: 'g' },
          { id: 'ing-p2', name: 'Salted butter (browned)', quantity: 60, unit: 'g' },
          { id: 'ing-p3', name: 'Buttermilk', quantity: 320, unit: 'ml' },
          { id: 'ing-p4', name: 'Large eggs', quantity: 2, unit: 'whole' },
          { id: 'ing-p5', name: 'Caster sugar', quantity: 3, unit: 'tbsp' },
          { id: 'ing-p6', name: 'Ground cinnamon', quantity: 1.5, unit: 'tsp' },
          { id: 'ing-p7', name: 'Baking powder', quantity: 2, unit: 'tsp' },
        ],
        steps: [
          {
            id: 'stp-p1',
            stepNumber: 1,
            instruction:
              'Melt the butter gently in a small saucepan over medium heat, swirling until foaming subsides and golden toasted specks form with a nutty aroma. Let cool slightly.',
            timerMinutes: 4,
          },
          {
            id: 'stp-p2',
            stepNumber: 2,
            instruction:
              'Whisk together the sifted flour, caster sugar, ground cinnamon, baking powder, and a pinch of flaky salt in a large earthenware bowl.',
          },
          {
            id: 'stp-p3',
            stepNumber: 3,
            instruction:
              'In a jug, whisk the buttermilk and eggs, then fold gently into the dry ingredients with the cooled brown butter until just combined (leave small lumps!).',
          },
          {
            id: 'stp-p4',
            stepNumber: 4,
            instruction:
              'Warm a seasoned cast-iron skillet on medium-low heat. Ladle batter and cook until bubbles pop across the surface before flipping.',
            timerMinutes: 3,
          },
        ],
        personalNotes: 'Never over-mix the batter; resting it for 5 minutes makes them extra tall.',
        notebook: {
          whatIChanged: 'Added an extra half-teaspoon of cinnamon and browned the butter completely.',
          workedWell: 'Using a cast-iron pan gave crisp golden rims around every pancake.',
          doDifferently: 'Warm the ceramic plates in a low oven first so every stack arrives piping hot.',
          madeForWhom: 'Mom, Lucas & Sunday guests',
          everyoneEnjoyed: 'Cleared every single crumb off the platter.',
          memories: 'Listening to acoustic vinyl while the syrup pitcher steamed by the window.',
          rating: 5,
          isAbsoluteFavourite: true,
          definitelyMakeAgain: true,
          updatedAt: '2026-12-01T10:30:00.000Z',
        },
        createdAt: '2026-09-14T10:00:00.000Z',
        updatedAt: '2026-12-01T10:30:00.000Z',
      },
      {
        id: 'rec-chicken',
        title: 'Skillet Lemon & Thyme Roast Chicken',
        subtitle: 'Blistered shallots, garlic confit & crusty bread juices',
        mainPhotoSrc: '/src/assets/images/recipe_herb_roast_chicken_1796926675426.jpg',
        galleryPhotos: ['/src/assets/images/recipe_herb_roast_chicken_1796926675426.jpg'],
        description:
          'A whole pasture-raised bird roasted slowly in butter, halved lemons, and fresh garden thyme until the pan juices beg for thick slices of sourdough.',
        portions: 4,
        prepTimeMinutes: 20,
        cookTimeMinutes: 65,
        difficulty: 'Medium',
        category: 'Dinner',
        tags: ['cast-iron', 'supper club', 'autumn'],
        dateAddedISO: '2026-10-18',
        lastCookedISO: '2026-10-18',
        sourceOrAuthor: 'October Supper Club Menu',
        privacy: 'shared',
        ingredients: [
          { id: 'ing-c1', name: 'Whole roasting chicken', quantity: 1.6, unit: 'kg' },
          { id: 'ing-c2', name: 'Softened salted butter', quantity: 75, unit: 'g' },
          { id: 'ing-c3', name: 'Unwaxed lemons (halved)', quantity: 2, unit: 'whole' },
          { id: 'ing-c4', name: 'Banana shallots (halved)', quantity: 4, unit: 'whole' },
          { id: 'ing-c5', name: 'Fresh thyme sprigs', quantity: 8, unit: 'sprigs' },
          { id: 'ing-c6', name: 'Garlic cloves (unpeeled)', quantity: 6, unit: 'cloves' },
        ],
        steps: [
          {
            id: 'stp-c1',
            stepNumber: 1,
            instruction:
              'Preheat oven to 200°C (180°C fan). Pat chicken completely dry with linen towels and season generously inside and out with sea salt and cracked pepper.',
          },
          {
            id: 'stp-c2',
            stepNumber: 2,
            instruction:
              'Rub the softened butter over the breast and legs. Tuck halved lemons, thyme sprigs, and garlic cloves into the cast-iron skillet alongside the shallots.',
          },
          {
            id: 'stp-c3',
            stepNumber: 3,
            instruction:
              'Roast uncovered until the skin is lacquered mahogany gold and juices run clear when pierced at the thigh.',
            timerMinutes: 60,
          },
          {
            id: 'stp-c4',
            stepNumber: 4,
            instruction:
              'Rest on a warm board loosely tented for 15 minutes before carving so all the lemon-butter pan juices stay tender.',
            timerMinutes: 15,
          },
        ],
        personalNotes: 'Serve straight in the skillet at the center of the table.',
        notebook: {
          whatIChanged: 'Added sourdough slices directly alongside the skillet after resting.',
          workedWell: 'Charred lemon halves squeezed over the carved breast.',
          doDifferently: 'Double the roasted shallots—everyone fought over them!',
          madeForWhom: 'My autumn supper club (8 friends)',
          everyoneEnjoyed: 'Quiet applause when the skillet landed on the linen cloth.',
          memories: 'Checked off Bottle I (My Dreams) after hosting this dinner.',
          rating: 5,
          isAbsoluteFavourite: true,
          definitelyMakeAgain: true,
        },
        createdAt: '2026-10-18T17:00:00.000Z',
        updatedAt: '2026-10-18T22:00:00.000Z',
      },
      {
        id: 'rec-fig-tart',
        title: 'Honey & Roasted Fig Almond Tart',
        subtitle: 'Crisp shortcrust pastry filled with fragrant almond frangipane',
        mainPhotoSrc: '/src/assets/images/recipe_honey_fig_tart_1796926673027.jpg',
        galleryPhotos: ['/src/assets/images/recipe_honey_fig_tart_1796926673027.jpg'],
        description:
          'Ripe late-summer figs nestled into browned almond cream and glazed warm from the oven with wildflower blossom honey.',
        portions: 6,
        prepTimeMinutes: 30,
        cookTimeMinutes: 38,
        difficulty: 'Medium',
        category: 'Cakes and Baking',
        tags: ['pastry', 'afternoon tea', 'figs'],
        dateAddedISO: '2026-09-28',
        lastCookedISO: '2026-06-12',
        sourceOrAuthor: 'Bakery Notebook Draft',
        privacy: 'shared',
        ingredients: [
          { id: 'ing-f1', name: 'Sweet shortcrust pastry sheet', quantity: 320, unit: 'g' },
          { id: 'ing-f2', name: 'Ground almonds', quantity: 140, unit: 'g' },
          { id: 'ing-f3', name: 'Unsalted butter', quantity: 120, unit: 'g' },
          { id: 'ing-f4', name: 'Golden caster sugar', quantity: 110, unit: 'g' },
          { id: 'ing-f5', name: 'Fresh purple figs (quartered)', quantity: 6, unit: 'whole' },
          { id: 'ing-f6', name: 'Flaked almonds & blossom honey', quantity: 3, unit: 'tbsp' },
        ],
        steps: [
          {
            id: 'stp-f1',
            stepNumber: 1,
            instruction:
              'Line a fluted tart tin with pastry, prick the base gently, and chill for 15 minutes while preheating the oven to 180°C.',
            timerMinutes: 15,
          },
          {
            id: 'stp-f2',
            stepNumber: 2,
            instruction:
              'Cream the butter and sugar until pale, then beat in eggs and fold in ground almonds to form silky frangipane.',
          },
          {
            id: 'stp-f3',
            stepNumber: 3,
            instruction:
              'Spread frangipane evenly into the pastry case, press fig quarters upright into the cream, scatter flaked almonds, and bake until deeply golden.',
            timerMinutes: 35,
          },
          {
            id: 'stp-f4',
            stepNumber: 4,
            instruction:
              'Brush generously with warmed blossom honey while still warm from the oven.',
          },
        ],
        personalNotes: 'Pairs wonderfully with Earl Grey tea and a spoonful of crème fraîche.',
        notebook: {
          whatIChanged: 'Added a squeeze of lemon zest into the frangipane.',
          workedWell: 'Chilling the pastry before baking kept the fluted edges tall and crisp.',
          doDifferently: 'Save two extra raw figs to crown the centre right before serving.',
          madeForWhom: 'Elena’s afternoon garden visit',
          everyoneEnjoyed: 'Gone in twenty minutes!',
          memories: 'Warm daylight stretching across parchment paper by the leaded window.',
          rating: 5,
          isAbsoluteFavourite: false,
          definitelyMakeAgain: true,
        },
        createdAt: '2026-09-28T13:00:00.000Z',
        updatedAt: '2026-09-28T15:00:00.000Z',
      },
      {
        id: 'rec-spiced-cider',
        title: 'Candlelit Spiced Cranberry Orchard Punch',
        subtitle: 'Whole star anise, cinnamon quills & sliced winter oranges',
        mainPhotoSrc: '/src/assets/images/recipe_winter_spiced_cider_1796926674363.jpg',
        galleryPhotos: ['/src/assets/images/recipe_winter_spiced_cider_1796926674363.jpg'],
        description:
          'Steeped gently on the stove for half an hour so the entire hallway smells like spiced fruit and cloves before guests even knock.',
        portions: 4,
        prepTimeMinutes: 10,
        cookTimeMinutes: 25,
        difficulty: 'Easy',
        category: 'Christmas and Holidays',
        tags: ['winter', 'mulled', 'festive', 'drinks'],
        dateAddedISO: '2026-12-03',
        sourceOrAuthor: 'Garland Family Christmas Eve',
        privacy: 'shared',
        ingredients: [
          { id: 'ing-s1', name: 'Cloudy orchard apple juice', quantity: 750, unit: 'ml' },
          { id: 'ing-s2', name: 'Unsweetened cranberry juice', quantity: 350, unit: 'ml' },
          { id: 'ing-s3', name: 'Cinnamon sticks', quantity: 3, unit: 'whole' },
          { id: 'ing-s4', name: 'Whole star anise', quantity: 4, unit: 'whole' },
          { id: 'ing-s5', name: 'Orange slices & fresh cranberries', quantity: 1, unit: 'handful' },
        ],
        steps: [
          {
            id: 'stp-s1',
            stepNumber: 1,
            instruction:
              'Pour the apple and cranberry juices into a heavy enameled pot with cinnamon sticks, star anise, and half the orange slices.',
          },
          {
            id: 'stp-s2',
            stepNumber: 2,
            instruction:
              'Warm gently just below a simmer—never let it boil—so the spices steep softly and perfume the kitchen.',
            timerMinutes: 20,
          },
          {
            id: 'stp-s3',
            stepNumber: 3,
            instruction:
              'Ladle into cut-glass mugs garnished with fresh floating cranberries and a crisp cinnamon quill.',
          },
        ],
        personalNotes: 'Keep on the lowest burner setting for refills throughout Christmas Eve.',
        notebook: {
          whatIChanged: 'Reduced sugar and let the tart cranberries balance the orchard apple juice.',
          workedWell: 'Pre-warming the mugs kept every sip hot until the wish-box cards were opened.',
          doDifferently: 'Make a double batch next December.',
          madeForWhom: 'Family Christmas Eve gathering',
          everyoneEnjoyed: 'Requested every year without fail.',
          memories: 'Sipping beside the hearth right before sealing the Ribbon Box.',
          rating: 5,
          isAbsoluteFavourite: true,
          definitelyMakeAgain: true,
        },
        createdAt: '2026-12-03T18:00:00.000Z',
        updatedAt: '2026-12-03T19:00:00.000Z',
      },
      {
        id: 'rec-family-shortbread',
        title: 'Aunt Mara’s Midnight Rosemary Shortbread',
        subtitle: 'Pressed wooden tin biscuits passed down two generations',
        galleryPhotos: [],
        description:
          'Tender, sandy butter shortbread with finely minced garden rosemary and flaky sea salt crystals—kept privately inside the family tin.',
        portions: 12,
        prepTimeMinutes: 15,
        cookTimeMinutes: 22,
        difficulty: 'Easy',
        category: 'Recipes From My Family',
        tags: ['heirloom', 'tea', 'shortbread'],
        dateAddedISO: '2026-04-02',
        lastCookedISO: '2026-05-10',
        sourceOrAuthor: 'Aunt Mara',
        isFamilyRecipe: true,
        familyProvenance: {
          sharedBy: 'Aunt Mara',
          relationship: 'Aunt',
          familyStory:
            'She used to keep a round biscuit tin beside the porch kettle so anyone coming home late had something buttery to eat with tea.',
          traditions: 'Baked in early spring and packed into brown parchment parcels.',
          privacy: 'private',
        },
        privacy: 'private',
        ingredients: [
          { id: 'ing-m1', name: 'Salted butter (room temp)', quantity: 200, unit: 'g' },
          { id: 'ing-m2', name: 'Plain flour', quantity: 260, unit: 'g' },
          { id: 'ing-m3', name: 'Rice flour (for crispness)', quantity: 40, unit: 'g' },
          { id: 'ing-m4', name: 'Icing sugar', quantity: 90, unit: 'g' },
          { id: 'ing-m5', name: 'Finely minced rosemary', quantity: 1.5, unit: 'tsp' },
        ],
        steps: [
          {
            id: 'stp-m1',
            stepNumber: 1,
            instruction:
              'Beat butter and icing sugar softly until creamy—do not whip too much air in. Stir through flours and minced rosemary until clumps form.',
          },
          {
            id: 'stp-m2',
            stepNumber: 2,
            instruction:
              'Press evenly into a parchment-lined square tin, prick gently with a silver fork, and chill 20 minutes.',
            timerMinutes: 20,
          },
          {
            id: 'stp-m3',
            stepNumber: 3,
            instruction:
              'Bake at 165°C until edges turn pale biscuit gold, then slice into fingers while still warm.',
            timerMinutes: 22,
          },
        ],
        personalNotes: 'Wait ten minutes before lifting off the tray so they crisp neatly.',
        notebook: {
          whatIChanged: 'Added a tiny pinch of sea salt crystals on top right before baking.',
          workedWell: 'Rice flour keeps the crumb impossibly delicate.',
          doDifferently: 'Try half orange zest next time for holidays.',
          madeForWhom: 'Just for myself & Mara’s birthday visit',
          everyoneEnjoyed: 'Tastes exactly like walking into her kitchen.',
          memories: 'Rain on the porch roof and yellow lamp glow.',
          rating: 5,
          isAbsoluteFavourite: true,
          definitelyMakeAgain: true,
        },
        createdAt: '2026-04-02T19:00:00.000Z',
        updatedAt: '2026-05-10T16:00:00.000Z',
      },
    ],
  };
}
