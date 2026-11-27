// constants.js  (News)
// News categories: value = what we save, label = what we show.
// The color of the card top and of the tag is in news.css (.news-card--conference ...).

export const NEWS_CATEGORIES = [
  { value: 'conference', label: 'Conference' },
  { value: 'student_life', label: 'Student life' },
  { value: 'research', label: 'Research' },
  { value: 'announcement', label: 'Announcement' },
];

// 'research' -> 'Research'
export function categoryLabel(value) {
  const category = NEWS_CATEGORIES.find((c) => c.value === value);
  return category ? category.label : value;
}
