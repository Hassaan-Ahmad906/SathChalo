import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { getStaffAssignments } from './staffAccessRepository';

export function StaffEntry({ disabled = false }: { disabled?: boolean }) {
  const { account, client } = useAuth();
  const router = useRouter();
  const [visibleFor, setVisibleFor] = useState<string | null>(null);
  const accountId = account?.id;
  useFocusEffect(useCallback(() => {
    let active = true;
    if (client && accountId) void getStaffAssignments(client, accountId)
      .then((rows) => { if (active) setVisibleFor(rows.length ? accountId : null); })
      .catch(() => { if (active) setVisibleFor(null); });
    return () => { active = false; };
  }, [client, accountId]));
  return accountId && visibleFor === accountId ? <Button label="Staff workspace" kind="secondary" disabled={disabled} onPress={() => router.push('/staff')} /> : null;
}
