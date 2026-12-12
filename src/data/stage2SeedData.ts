import {
  FamilyTradition,
  MuseumRoom,
  TraditionSubmission,
  UnsentLetter,
} from '../types/scrapbook';

export function createSeedMuseumRooms(): MuseumRoom[] {
  return [
    {
      id: 'mroom-childhood',
      name: 'The Childhood Gallery',
      description: 'Pressed leaves from backyard summers, bicycle scraped knees, and tiny treasures saved in shoeboxes.',
      themeStyle: 'parchment-salon',
      wallColor: '#F3E2CE',
      accentColor: '#A4524C',
      privacy: 'shared',
      createdAt: '2026-08-12T10:00:00.000Z',
      updatedAt: '2026-08-12T10:00:00.000Z',
      exhibits: [
        {
          id: 'mex-1',
          exhibitNumber: 'EX-001',
          title: 'The Tin Box of Smooth Sea Glass',
          subtitle: 'Collected along the northern pier every August',
          category: 'Keepsake',
          story:
            'Dad taught us how to hold blue and frosted green sea glass up against the sun like stained glass windows. This rusted peppermint tin followed us home from six summers.',
          dateISO: '2009-08-14',
          people: 'Dad, Clara & Me',
          location: 'North Pier Cove',
          whyItMatters: 'It reminds me that the best souvenirs cost nothing and live in small pockets.',
          photoSrc: '/src/assets/images/photo_coastal_cliffside_1796823739821.jpg',
          createdAt: '2026-08-12T10:05:00.000Z',
        },
        {
          id: 'mex-2',
          exhibitNumber: 'EX-002',
          title: 'Pressed Fern from the Garden Path',
          subtitle: 'Slip inside my very first sketchbook',
          category: 'Artifact',
          story:
            'Picked after an afternoon rainstorm when the whole garden smelled like wet brick and mint.',
          dateISO: '2011-05-22',
          people: 'Grandma Rose',
          location: 'Back Garden',
          whyItMatters: 'She showed me how pressing a leaf lets you keep an afternoon intact.',
          photoSrc: '/src/assets/images/photo_pressed_botanicals_1796823739241.jpg',
          createdAt: '2026-08-12T10:08:00.000Z',
        },
      ],
    },
    {
      id: 'mroom-summer',
      name: 'The Summer Exhibition',
      description: 'Sun-bleached postcards, late train tickets, and photographs that still feel warm to touch.',
      themeStyle: 'linen-gallery',
      wallColor: '#FBF4EC',
      accentColor: '#EDA062',
      privacy: 'shared',
      createdAt: '2026-09-02T14:00:00.000Z',
      updatedAt: '2026-09-02T14:00:00.000Z',
      exhibits: [
        {
          id: 'mex-3',
          exhibitNumber: 'EX-003',
          title: 'Morning Coffee on the Terrace Wall',
          subtitle: 'Before anyone else in the house woke up',
          category: 'Photograph',
          story:
            'The espresso cups clinked softly while swallows circled over the terracotta rooftops below.',
          dateISO: '2026-07-18',
          people: 'Elena & Me',
          location: 'Amalfi Terrace',
          whyItMatters: 'That quiet hour taught me how unhurried mornings are supposed to feel.',
          photoSrc: '/src/assets/images/photo_little_moments_1796823740245.jpg',
          createdAt: '2026-09-02T14:15:00.000Z',
        },
      ],
    },
    {
      id: 'mroom-private-vault',
      name: 'The Little Things I Treasure',
      description: 'Private cabinet of letters, turning points, and honest souvenirs kept just for myself.',
      themeStyle: 'velvet-exhibition',
      wallColor: '#5B0435',
      accentColor: '#E0AE7F',
      privacy: 'private',
      createdAt: '2026-10-01T19:00:00.000Z',
      updatedAt: '2026-10-01T19:00:00.000Z',
      exhibits: [
        {
          id: 'mex-4',
          exhibitNumber: 'EX-004',
          title: 'First Apartment Brass Keychain',
          subtitle: 'October rain & cardboard boxes',
          category: 'Keepsake',
          story:
            'Two mismatched mugs, a lamp on the floor, and the strange thrill of locking my own front door for the very first time.',
          dateISO: '2023-10-03',
          people: 'Just Me',
          location: 'Elm Street Flat',
          whyItMatters: 'A quiet turning point I never want to forget.',
          createdAt: '2026-10-01T19:10:00.000Z',
        },
      ],
    },
  ];
}

export function createSeedUnsentLetters(): UnsentLetter[] {
  return [
    {
      id: 'ul-younger-self',
      title: 'For the girl worrying at sixteen',
      recipientCategory: 'younger-self',
      recipientName: 'Sixteen-Year-Old Me',
      senderName: 'Your Older Self',
      body:
        'You think you have to figure everything out by Friday, and you carry every awkward conversation like a stone in your pocket.\n\nPlease take a breath. You find friends who laugh at the exact same strange jokes you do. You keep filling notebooks, and one day you look back with nothing but fondness for how earnestly you tried.',
      paperStyle: 'parchment',
      fontFamily: 'handwritten',
      envelopeColor: '#F3E2CE',
      sealColor: '#5B0435',
      ribbonColor: '#EDA062',
      stampId: 'stamp-botanical',
      postmarkLabel: 'VIA MEMORY POST · OCT 19',
      writtenDateISO: '2026-10-19',
      status: 'private',
      sealed: false,
      photos: [],
      createdAt: '2026-10-19T20:00:00.000Z',
      updatedAt: '2026-10-19T20:00:00.000Z',
    },
    {
      id: 'ul-thank-you',
      title: 'For leaving the porch light on after late shifts',
      recipientCategory: 'someone-to-thank',
      recipientName: 'Aunt Mara',
      senderName: 'Stephanie',
      body:
        'I never said properly how much that yellow porch lamp meant when I walked up the steps at 11 p.m. There was always a mug waiting near the kettle and never any rush to talk unless I wanted to.\n\nThank you for making ordinary kindness feel effortless.',
      paperStyle: 'floral',
      fontFamily: 'serif',
      envelopeColor: '#F3DFCE',
      sealColor: '#A4524C',
      ribbonColor: '#5B0435',
      stampId: 'stamp-butterfly',
      postmarkLabel: 'SAVED FOR GRATITUDE',
      writtenDateISO: '2026-11-04',
      status: 'shared',
      sealed: true,
      photos: [],
      createdAt: '2026-11-04T18:30:00.000Z',
      updatedAt: '2026-11-04T18:30:00.000Z',
    },
    {
      id: 'ul-future-milestone',
      title: 'On the morning you turn thirty-five',
      recipientCategory: 'future-self',
      recipientName: 'Future Me',
      senderName: '2026 Me',
      body:
        'Look at the shelf behind you—how many scrapbooks have you finished since writing this? I hope the kitchen still smells like cinnamon on Sundays and that you kept at least half of our wildflowers.',
      paperStyle: 'vintage',
      fontFamily: 'typewriter',
      envelopeColor: '#E0AE7F',
      sealColor: '#633F34',
      ribbonColor: '#5B0435',
      stampId: 'stamp-airmail',
      postmarkLabel: 'TIME SEALED ARCHIVE',
      writtenDateISO: '2026-11-28',
      openDateISO: '2028-06-15',
      status: 'future',
      sealed: true,
      photos: [],
      createdAt: '2026-11-28T11:15:00.000Z',
      updatedAt: '2026-11-28T11:15:00.000Z',
    },
  ];
}

export function createSeedTraditions(): FamilyTradition[] {
  return [
    {
      id: 'trad-sunday-pancakes',
      collection: 'Family Recipes',
      title: 'Grandma’s Sunday Cinnamon-Butter Pancakes',
      description:
        'Nobody ever sets an alarm on Sundays, yet everyone wakes up within ten minutes of the browned butter hitting the cast-iron skillet.',
      dateOrFrequency: 'Every rainy or slow Sunday morning',
      peopleInvolved: 'Mom, Grandma Rose, Lucas & Me',
      personalStories: [
        {
          id: 'ts-1',
          author: 'Stephanie',
          text: 'The very first pancake always looks crooked and gets torn up between whoever happens to be standing by the stove.',
          addedAt: '2026-09-14T10:00:00.000Z',
        },
        {
          id: 'ts-2',
          author: 'Mom',
          text: 'Rose wrote the measurements in teacup scoops on the back of a 1984 grocery receipt—never use a metal spoon or she claims it changes the batter!',
          addedAt: '2026-09-15T09:20:00.000Z',
        },
      ],
      recipe: {
        prepTime: '20 mins',
        serves: '4 hungry people',
        ingredients: [
          '1.5 cups flour sifted twice',
          '2 tbsp melted brown butter + pinch of sea salt',
          '1 tsp warm ground cinnamon & splash of vanilla',
          '1.25 cups buttermilk & 1 beaten egg',
        ],
        steps:
          'Whisk wet ingredients gently into dry until only small lumps remain. Ladle onto a medium cast-iron pan brushed with salted butter and wait for bubbles around the edges before flipping.',
        originNote: 'Passed down from Grandma Rose’s yellow kitchen notebook.',
      },
      photographs: ['/src/assets/images/photo_little_moments_1796823740245.jpg'],
      connectedBookId: 'book-family-stories',
      privacy: 'shared',
      createdAt: '2026-09-14T10:00:00.000Z',
      updatedAt: '2026-09-15T09:20:00.000Z',
    },
    {
      id: 'trad-christmas-wishes',
      collection: 'Christmas Traditions',
      title: 'The Ribbon Box of Christmas Eve Wishes',
      description:
        'Before going to bed on December 24th, everyone writes one private hope for the next year on heavy cream cardstock and seals it inside the tartan box until next Christmas.',
      dateOrFrequency: 'Every December 24 at 9:30 PM',
      peopleInvolved: 'The Entire Garland Family',
      personalStories: [
        {
          id: 'ts-3',
          author: 'Clara',
          text: 'Reading last year’s cards over hot chocolate is the funniest and most emotional twenty minutes of the whole winter.',
          addedAt: '2026-12-01T18:00:00.000Z',
        },
      ],
      photographs: [],
      connectedBookId: 'book-family-stories',
      privacy: 'shared',
      createdAt: '2026-12-01T18:00:00.000Z',
      updatedAt: '2026-12-01T18:00:00.000Z',
    },
  ];
}

export function createSeedTraditionSubmissions(): TraditionSubmission[] {
  return [
    {
      id: 'tsub-1',
      traditionId: 'trad-sunday-pancakes',
      targetCollection: 'Family Recipes',
      title: 'Grandma’s Sunday Cinnamon-Butter Pancakes',
      contributorName: 'Lucas',
      relationship: 'Brother',
      story:
        'Don’t forget we always sneak chocolate chips into the last four pancakes after Mom turns around to pour the orange juice!',
      submittedAt: '2026-12-06T11:30:00.000Z',
      status: 'pending',
    },
  ];
}
