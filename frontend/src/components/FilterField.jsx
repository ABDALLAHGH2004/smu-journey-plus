// FilterField.jsx
// A filter or search control with a small label you can see above it ("Category", "Date"...).
// A placeholder alone disappears as soon as you type, and some people never see it:
// a visible <label> tells everyone what the field is for.
// Props:
//   label     - the text of the label
//   htmlFor   - the id of the control inside (links the label to it)
//   className - layout class for the whole field (e.g. how wide it is in the toolbar)
//   children  - the control itself (Form.Select, Form.Control, InputGroup...)
// <FilterField label="Category" htmlFor="lf-category" className="lf-filters__select">
//   <Form.Select id="lf-category" ...>...</Form.Select>
// </FilterField>

function FilterField({ label, htmlFor, className = '', children }) {
  return (
    <div className={`filter-field ${className}`}>
      <label className="filter-field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

export default FilterField;
