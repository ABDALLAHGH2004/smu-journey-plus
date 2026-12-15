// SearchField.jsx
// The search box of the lists. It waits 300 ms after the last key before reporting the text,
// so typing "backpack" asks the server once, not 8 times.
// Props:
//   id, label, placeholder, className
//   value    - the search in use now ('' = none)
//   onSearch - onSearch(text), called 300 ms after the last key

import { useState, useEffect } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { Search } from 'react-bootstrap-icons';
import FilterField from './FilterField';

const WAIT_MS = 300;

function SearchField({ id, label, placeholder, className, value, onSearch }) {
  const [text, setText] = useState(value); // what is typed right now

  // "Clear filters" empties value from outside: empty the box too.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (value === '') setText('');
  }

  useEffect(() => {
    if (text === value) return undefined; // nothing new to search
    const timer = setTimeout(() => onSearch(text), WAIT_MS);
    return () => clearTimeout(timer); // another key was pressed: cancel and wait again
  }, [text, value, onSearch]);

  return (
    <FilterField label={label} htmlFor={id} className={className}>
      <InputGroup>
        <InputGroup.Text>
          <Search aria-hidden="true" />
        </InputGroup.Text>
        <Form.Control
          id={id}
          type="search"
          placeholder={placeholder}
          value={text}
          maxLength={100}
          onChange={(e) => setText(e.target.value)}
        />
      </InputGroup>
    </FilterField>
  );
}

export default SearchField;
