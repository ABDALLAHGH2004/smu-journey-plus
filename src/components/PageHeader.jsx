// PageHeader.jsx
// Title at the top of every page, with an optional subtitle and buttons on the right.
// <PageHeader title="Lost & Found" subtitle="Items lost on campus" actions={<Button>Post item</Button>} />

function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h2 className="page-header__title">{title}</h2>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}

export default PageHeader;
