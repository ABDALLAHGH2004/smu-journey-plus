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

// 'cards' -> 'Cards & IDs'
export function getCategoryLabel(value) {
  const category = CATEGORIES.find((c) => c.value === value);
  return category ? category.label : value;
}
