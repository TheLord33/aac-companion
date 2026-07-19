import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useAuth } from './AuthProvider';
import { supabase } from './supabase';

interface FamilyRow {
  id: string;
  name: string;
  invite_code: string;
}

interface FamilyContextValue {
  familyId: string | null;
  familyName: string | null;
  inviteCode: string | null;
  loading: boolean;
  createFamily: (name: string) => Promise<{ error: string | null }>;
  joinFamily: (code: string) => Promise<{ error: string | null }>;
  refresh: () => Promise<void>;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

export function FamilyProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const [family, setFamily] = useState<FamilyRow | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!session) {
      setFamily(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: profile } = await supabase
      .from('profiles')
      .select('family_id')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!profile?.family_id) {
      setFamily(null);
      setLoading(false);
      return;
    }

    const { data: familyRow } = await supabase
      .from('families')
      .select('id, name, invite_code')
      .eq('id', profile.family_id)
      .maybeSingle();

    setFamily(familyRow ?? null);
    setLoading(false);
  }, [session]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<FamilyContextValue>(
    () => ({
      familyId: family?.id ?? null,
      familyName: family?.name ?? null,
      inviteCode: family?.invite_code ?? null,
      loading,
      createFamily: async (name: string) => {
        const { error } = await supabase.rpc('create_family', { family_name: name });
        if (!error) await refresh();
        return { error: error?.message ?? null };
      },
      joinFamily: async (code: string) => {
        const { error } = await supabase.rpc('join_family', { code });
        if (!error) await refresh();
        return { error: error?.message ?? null };
      },
      refresh,
    }),
    [family, loading, refresh]
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used within FamilyProvider');
  return ctx;
}
