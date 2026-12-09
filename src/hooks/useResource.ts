/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeError } from '@/src/services/api/errors';

/**
 * Loads data when the inputs in `deps` change, and on reload/refresh.
 * The previous value is kept while refreshing so lists do not flash.
 */
export function useResource<T>(loader: () => Promise<T>, deps: readonly unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loaderRef = useRef(loader);
  const latest = useRef(0);
  useEffect(() => { loaderRef.current = loader; });
  const key = JSON.stringify(deps);
  const run = useCallback(async (mode: 'load' | 'refresh') => {
    const ticket = ++latest.current;
    if (mode === 'refresh') setRefreshing(true); else setLoading(true);
    setError(null);
    try { const value = await loaderRef.current(); if (ticket === latest.current) setData(value); }
    catch (cause) { if (ticket === latest.current) setError(normalizeError(cause).message); }
    finally { if (ticket === latest.current) { setLoading(false); setRefreshing(false); } }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` captures the caller's inputs.
  useEffect(() => { void run('load'); }, [run]);
  const reload = useCallback(() => run('load'), [run]);
  const refresh = useCallback(() => run('refresh'), [run]);
  return { data, setData, error, loading, refreshing, reload, refresh };
}

/** Page shapes differ between services (WorkspacePage.items vs Spring Page.content). */
export function pageItems<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  const page = value as { items?: T[]; content?: T[] } | null;
  return page?.items ?? page?.content ?? [];
}
