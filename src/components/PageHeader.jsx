// PageHeader.jsx
// Title at the top of every page, with an optional subtitle and buttons on the right.
// <PageHeader title="Lost & Found" subtitle="Items lost on campus" actions={<Button>Post item</Button>} />
// eyebrow: optional small line above the title (e.g. today's date)

function PageHeader({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="section-label mb-1">{eyebrow}</div>}
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}

export default PageHeader;
