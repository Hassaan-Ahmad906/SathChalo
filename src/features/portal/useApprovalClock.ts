import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

// Refresh presentation at the validity boundary and after returning to the app.
// This clock never authorizes a protected operation.
export function useApprovalClock(expiresAt: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const remaining = Date.parse(expiresAt ?? '') - current;
      if (remaining > 0) timer = setTimeout(refresh, Math.min(remaining + 1, 2_147_483_647));
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [expiresAt]);
  return now;
}
