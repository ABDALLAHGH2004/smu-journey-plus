// lostFoundSeed.js  (Module 1 – Lost & Found)
// Fake Lost & Found items. Imported by src/services/seed.js, which writes them
// to localStorage (collection "lostItems") on the first run.
// postedBy = id of a user from seed.js (u1 Abdallah, u2 Souha, u3 Dr. Sami Ben Ali, u4 Admin).
//
// photo: the sample photos are files in public/sample-items/, so we only store their path
// (e.g. '/sample-items/keys.jpg'). Photos uploaded by users are stored as base64 text instead.
// Items with photo: null show the placeholder icon.

// 'YYYY-MM-DD' for "daysAgo" days before today.
function dayString(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

// Full date-time "daysAgo" days before now.
function isoDaysAgo(daysAgo) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

export const lostItemsSeed = [
  {
    id: 'item1',
    type: 'lost',
    title: 'Black HP laptop charger',
    description: 'HP 65W charger with a small sticker on the cable. Probably left on a table.',
    category: 'electronics',
    place: 'Library',
    date: dayString(1),
    photo: '/sample-items/laptop-charger.jpg',
    postedBy: 'u1',
    status: 'open',
    createdAt: isoDaysAgo(1),
  },
  {
    id: 'item2',
    type: 'found',
    title: 'Student card – Year 2',
    description: 'Found a MedTech student card near the coffee machine. Name visible on the card.',
    category: 'cards',
    place: 'Cafeteria',
    date: dayString(2),
    photo: null,
    postedBy: 'u2',
    status: 'open',
    createdAt: isoDaysAgo(2),
  },
  {
    id: 'item3',
    type: 'found',
    title: 'Keys with a red keychain',
    description: 'Two keys on a ring with a small red keychain, found on the ground.',
    category: 'keys',
    place: 'Parking',
    date: dayString(3),
    photo: '/sample-items/keys.jpg',
    postedBy: 'u3',
    status: 'open',
    createdAt: isoDaysAgo(3),
  },
  {
    id: 'item4',
    type: 'lost',
    title: 'Red Wenger backpack',
    description: 'Red backpack with a laptop sleeve and a CS331 notebook inside.',
    category: 'bags',
    place: 'Amphi A',
    date: dayString(4),
    photo: '/sample-items/backpack.jpg',
    postedBy: 'u2',
    status: 'open',
    createdAt: isoDaysAgo(4),
  },
  {
    id: 'item5',
    type: 'found',
    title: 'Black hoodie',
    description: 'Size M black hoodie with a print on the front, left in the sports hall changing room.',
    category: 'clothes',
    place: 'Sports hall',
    date: dayString(6),
    photo: '/sample-items/hoodie.jpg',
    postedBy: 'u4',
    status: 'open',
    createdAt: isoDaysAgo(6),
  },
  {
    id: 'item6',
    type: 'lost',
    title: 'Graph Theory textbook',
    description: '"Introduction to Graph Theory" (West), with my notes in pencil.',
    category: 'books',
    place: 'Room 204',
    date: dayString(8),
    photo: null,
    postedBy: 'u1',
    status: 'returned',
    createdAt: isoDaysAgo(8),
    returnedAt: isoDaysAgo(2),
  },
  {
    id: 'item7',
    type: 'found',
    title: 'AirPods case (white)',
    description: 'White AirPods case with both earbuds inside.',
    category: 'electronics',
    place: 'Lab 2',
    date: dayString(10),
    photo: '/sample-items/airpods.jpg',
    postedBy: 'u1',
    status: 'returned',
    createdAt: isoDaysAgo(10),
    returnedAt: isoDaysAgo(5),
  },
  {
    id: 'item8',
    type: 'lost',
    title: 'Blue water bottle',
    description: 'Blue metal water bottle with a black cap.',
    category: 'other',
    place: 'Main entrance',
    date: dayString(12),
    photo: '/sample-items/water-bottle.jpg',
    postedBy: 'u2',
    status: 'open',
    createdAt: isoDaysAgo(12),
  },
];
