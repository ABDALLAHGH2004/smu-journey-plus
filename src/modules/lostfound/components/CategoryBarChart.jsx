// CategoryBarChart.jsx
// A bar chart without a chart library: each bar is a <div> whose CSS width
// is a percentage of the biggest category.
// Example: max = 4 items, "Keys" has 2 -> width 50%.
// Props:
//   items - all Lost & Found items

import { useMemo } from 'react';
import { CATEGORIES } from '../constants';

function CategoryBarChart({ items }) {
  // [{ value: 'keys', label: 'Keys', count: 2 }, ...]
  const rows = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        ...category,
        count: items.filter((item) => item.category === category.value).length,
      })),
    [items]
  );

  // Biggest count (at least 1, so we never divide by 0).
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <div className="lf-chart">
      {rows.map((row) => (
        <div key={row.value} className="lf-chart__row">
          <span className="lf-chart__label">{row.label}</span>
          <div className="lf-chart__track">
            <div className="lf-chart__bar" style={{ width: `${(row.count / max) * 100}%` }} />
          </div>
          <span className="lf-chart__count">{row.count}</span>
        </div>
      ))}
    </div>
  );
}

export default CategoryBarChart;
