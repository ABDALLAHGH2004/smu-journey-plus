// BarChart.jsx
// Horizontal bar chart made with plain divs (no chart library).
//   CS324  [██████████████████    ]  87.3
//   MATH348 [███                  ]  24.9   <- red when "danger" is true
// Optional vertical marker lines (e.g. pass mark 45 and full credit 50) cross all the bars.
// Props:
//   rows    - [{ label, value, text, danger }]  value = number for the bar width, text = what we show
//   max     - value of a full bar (100 for grades)
//   markers - [{ value, label, dashed }] vertical lines (optional)
//   ariaLabel - short description for screen readers

function BarChart({ rows, max, markers = [], ariaLabel }) {
  // value -> "57%" (CSS width / position). Never more than 100%.
  const percent = (value) => `${Math.min(100, (value / max) * 100)}%`;

  return (
    <div className="bar-chart" role="group" aria-label={ariaLabel}>
      {/* The marker lines are drawn once over the whole bar area (aria-hidden: the legend explains them) */}
      {markers.map((marker) => (
        <div
          key={marker.label}
          className={`bar-chart__marker ${marker.dashed ? 'bar-chart__marker--dashed' : ''}`}
          // --at is read by the CSS to place the line inside the bar area
          style={{ '--at': marker.value / max }}
          aria-hidden="true"
        />
      ))}

      <ul className="bar-chart__rows">
        {rows.map((row) => (
          <li key={row.label} className={`bar-chart__row ${row.danger ? 'bar-chart__row--danger' : ''}`}>
            <span className="bar-chart__label">{row.label}</span>
            <span className="bar-chart__track" aria-hidden="true">
              <span className="bar-chart__bar" style={{ width: percent(row.value) }} />
            </span>
            <span className="bar-chart__value">{row.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default BarChart;
