// constants.js  (Module 1 – Lost & Found)
// Lists and small helpers used by several Lost & Found components.

// value = what we save, label = what we show
export const CATEGORIES = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'cards', label: 'Cards & IDs' },
  { value: 'keys', label: 'Keys' },
  { value: 'bags', label: 'Bags' },
  { value: 'clothes', label: 'Clothes' },
  { value: 'books', label: 'Books' },
  { value: 'other', label: 'Other' },
];

// Places on campus (used in the form and in the filter).
export const PLACES = [
  'Library',
  'Cafeteria',
  'Amphi A',
  'Amphi B',
  'Lab 2',
  'Room 105',
  'Room 204',
  'Sports hall',
  'Parking',
  'Main entrance',
];

// Max photo size: 1 MB (the server refuses bigger files too, see backend/middleware/upload.js).
export const MAX_PHOTO_SIZE = 1024 * 1024;

// 'cards' -> 'Cards & IDs'
export function getCategoryLabel(value) {
  const category = CATEGORIES.find((c) => c.value === value);
  return category ? category.label : value;
}

// '2026-11-19' -> '19 Nov 2026'
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Today as 'YYYY-MM-DD' (the format of <input type="date">), in local time.
export function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
