import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../services/api';

// Loads data and tracks loading and error state. `key` says when to load again.
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${key}#${attempt}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();

  useEffect(() => {
    let ignore = false; // stops a slow, outdated response from overwriting a newer one
    load().then(
      (data) => !ignore && setResult({ key: requestKey, data }),
      (error) => !ignore && setResult({ key: requestKey, error: errorMessage(error) }),
    );
    return () => {
      ignore = true;
    };
    // `load` is a new function on every render; requestKey describes its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const fresh = result?.key === requestKey;
  return {
    data: result?.data,
    error: fresh ? result.error : undefined,
    loading: !fresh,
    reload,
  };
}
