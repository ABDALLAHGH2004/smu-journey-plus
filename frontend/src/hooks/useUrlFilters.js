// useUrlFilters.js
// Keeps the filters (and the page number) of a list in the address:
//   /requests?status=all&search=amira&page=2
// So the browser's Back button, a refresh or a shared link bring back exactly the same list.
//
//   const DEFAULTS = { status: 'open', search: '', page: '1' };   // outside the component; all texts
//   const { filters, setFilter, resetFilters } = useUrlFilters(DEFAULTS);
//   setFilter('status', 'all');

import { useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useUrlFilters(defaults) {
  const [params, setParams] = useSearchParams(); // the part of the address after "?"

  // { status: 'all', search: '', page: '2' }: the value in the address, or the default one.
  // useMemo: the same object until the address changes, so the list is not loaded for nothing.
  const filters = useMemo(() => {
    const values = {};
    Object.keys(defaults).forEach((name) => {
      values[name] = params.get(name) ?? defaults[name];
    });
    return values;
  }, [params, defaults]);

  const setFilter = useCallback(
    (name, value) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === defaults[name]) next.delete(name); // keep the address short
          else next.set(name, value);
          if (name !== 'page') next.delete('page'); // another filter: back to page 1
          return next;
        },
        { replace: true } // don't add one step to the Back button for each filter change
      );
    },
    [setParams, defaults]
  );

  const resetFilters = useCallback(() => setParams({}, { replace: true }), [setParams]);

  return { filters, setFilter, resetFilters };
}
