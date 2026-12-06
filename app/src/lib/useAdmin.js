import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useApp } from './store';

// Loads admin data with the admin key and reloads it whenever the screen is shown.
export function useAdmin(fetcher) {
  const { adminKey, toast } = useApp();
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    try { setData(await fetcher(adminKey)); } catch (e) { toast(e.message); }
  }, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const run = async (fn, msg) => {
    try { await fn(adminKey); await load(); if (msg) toast(msg); } catch (e) { toast(e.message); }
  };
  return { data, load, run, adminKey };
}
