// AuthAside.jsx
// The blue band on the right of the Login and Sign up pages (desktop only, hidden under 992px).
// It only shows text: the university's name and what the app is for.
// No props, no state: it is the same on both pages.

function AuthAside() {
  return (
    <aside className="auth-aside" aria-label="About SMU Journey+">
      <div className="auth-aside__top">MedTech · South Mediterranean University</div>

      {/* a statement, not a section title: a <p>, so the page keeps one h1 ("Log in") */}
      <p className="auth-aside__title">Campus services for MedTech students and staff.</p>

      <ul className="auth-aside__list">
        <li>Book a room, or a professor&rsquo;s office hours.</li>
        <li>Ask for a transcript or a certificate and follow it.</li>
        <li>See your grades, absences and exam seat.</li>
      </ul>
    </aside>
  );
}

export default AuthAside;
