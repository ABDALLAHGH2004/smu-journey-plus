// StatCard.jsx
// A small card with a number, e.g. "Pending requests: 2".
// Props:
//   label   - text under the number
//   value   - the number (or short text)
//   icon    - icon component from react-bootstrap-icons (optional)
//   variant - 'accent' | 'success' | 'warning' | 'danger' (changes the icon color)

function StatCard({ label, value, icon: Icon, variant = 'accent' }) {
  return (
    <div className="stat-card card-surface">
      {Icon && (
        <div className={`stat-card__icon stat-card__icon--${variant}`}>
          <Icon size={22} />
        </div>
      )}
      <div>
        <div className="stat-card__value">{value}</div>
        <div className="stat-card__label">{label}</div>
      </div>
    </div>
  );
}

export default StatCard;
