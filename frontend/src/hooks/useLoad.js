// useLoad.js
// Loads data for a page, with the 3 possible situations: loading, error, data.
// Every page uses it, so no page can stay on an endless spinner when the server fails.
//
//   const load = useCallback(() => getItem(id), [id]);   // useCallback: same function while id is the same
//   const { data: item, error, reload } = useLoad(load);
//   if (error) return <ErrorState error={error} onRetry={reload} />;
//   if (!item) return <LoadingSpinner />;
//
// It loads when the page opens, when "load" changes (another id, another filter...) and when
// reload() is called. During a reload the old data stays on the screen (no flashing).

import { useState, useEffect, useCallback } from 'react';

export function useLoad(load) {
  const [data, setData] = useState(null); // null = not loaded yet
  const [error, setError] = useState(null); // the Error thrown by the service (message + status)
  const [attempt, setAttempt] = useState(0); // +1 = load again

  useEffect(() => {
    // If the page is closed or the filter changes before the answer arrives, this answer is
    // too old: "outdated" tells us to ignore it.
    let outdated = false;
    load()
      .then((result) => {
        if (outdated) return;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (!outdated) setError(err);
      });
    return () => {
      outdated = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  return { data, error, reload };
}
