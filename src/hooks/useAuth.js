import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useAuth() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      // Keep the same object across token refreshes so the app doesn't reload.
      setUser((current) => (current?.id === session?.user.id && current ? current : (session?.user ?? null)));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { user, recovering, finishRecovery: () => setRecovering(false) };
}
