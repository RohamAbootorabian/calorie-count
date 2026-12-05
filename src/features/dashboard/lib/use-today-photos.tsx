/**
 * Today's meal photos for the Dashboard filmstrip (plan 0045).
 *
 * WHY THIS IS A SEPARATE QUERY rather than widening `useOwnedMealRows` (plan 0045
 * review): that hook's `SELECT_COLUMNS` is a deliberate privacy allowlist, and it is
 * SHARED by the daily, weekly and monthly totals. Adding `image_path` there would make the
 * monthly fetch pull photo paths for ~30 days of rows that nothing renders. So the
 * filmstrip gets its own narrow, daily-window read and the shared allowlist is left alone.
 *
 * The plan's first draft claimed the filmstrip reused History's signed URLs and therefore
 * cost nothing. That was false twice over: the Dashboard fetches neither `id` nor
 * `image_path`, and the URL map is per-hook-instance state, so Dashboard and History cannot
 * share one. This file is the honest version of that cost — one extra narrow query, and
 * one batched mint capped at `FILMSTRIP_LIMIT` paths.
 *
 * SECURITY: mandatory in-code `.eq('user_id', userId)` owner filter (defense-in-depth +
 * index). PRIVACY: strict `Pick<>` allowlist — never `select('*')`; never logs a row, a
 * path, a dish name or the Postgrest error.
 *
 * TZ BUCKET: identical rule to `useDailyTotals` — a 48 h tz-independent window re-bucketed
 * against the live day key, so a tz or midnight change re-buckets with no refetch.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

import { makeDayFormatter } from './day-formatter';
import { useCurrentDayKey } from './use-current-day-key';

const WINDOW_MS = 48 * 60 * 60 * 1000; // same provable bound as useDailyTotals.

/**
 * Cells rendered before the strip collapses into an "N more" affordance. A cap is not
 * cosmetic: every cell is a signed bearer token and a decoded image on the app's
 * most-visited screen, so an unbounded strip on a 20-meal day is a real cost.
 */
export const FILMSTRIP_LIMIT = 6;

/** Only what a filmstrip cell renders or needs to navigate — over-fetch = compile error. */
export type TodayPhoto = Pick<
  Database['public']['Tables']['meal_logs']['Row'],
  'id' | 'eaten_at' | 'image_path' | 'dish_name' | 'total_calories'
>;

const SELECT_COLUMNS = 'id, eaten_at, image_path, dish_name, total_calories';

export type TodayPhotosStatus = {
  /** Today's meals, newest first, capped at `FILMSTRIP_LIMIT`. */
  photos: TodayPhoto[];
  /** How many of today's meals are NOT shown (drives the "N more" cell). */
  overflow: number;
  loading: boolean;
  error: boolean;
  refetch: () => void;
};

const EMPTY: TodayPhoto[] = [];

export function useTodayPhotos(tz: string): TodayPhotosStatus {
  const { user } = useUser();
  const userId = user?.id ?? null;

  const [reloadKey, setReloadKey] = useState(0);
  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

  type Outcome =
    | { userId: string; reloadKey: number; kind: 'ok'; rows: TodayPhoto[] }
    | { userId: string; reloadKey: number; kind: 'error' };
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    void (async () => {
      const since = new Date(Date.now() - WINDOW_MS).toISOString();
      const { data, error } = await supabase
        .from('meal_logs')
        .select(SELECT_COLUMNS)
        .eq('user_id', userId) // defense-in-depth; RLS already scopes this.
        .gte('eaten_at', since)
        .order('eaten_at', { ascending: false });

      if (!active || !mounted.current) return;
      if (error || data == null) {
        console.warn('[useTodayPhotos] fetch failed'); // structural only — never the error.
        setOutcome({ userId, reloadKey, kind: 'error' });
        return;
      }
      setOutcome({ userId, reloadKey, kind: 'ok', rows: data as TodayPhoto[] });
    })();

    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  // Live "today" — advances at local midnight / on resume so the bucket re-buckets
  // without a refetch (same rule as useDailyTotals).
  const todayKey = useCurrentDayKey(tz);

  const fresh =
    outcome && outcome.userId === userId && outcome.reloadKey === reloadKey ? outcome : null;

  const { photos, overflow } = useMemo(() => {
    if (!fresh || fresh.kind !== 'ok') return { photos: EMPTY, overflow: 0 };
    const fmt = makeDayFormatter(tz);
    const today = fresh.rows.filter((r) => {
      const d = new Date(r.eaten_at);
      return !Number.isNaN(d.getTime()) && fmt.format(d) === todayKey;
    });
    return {
      photos: today.slice(0, FILMSTRIP_LIMIT),
      overflow: Math.max(today.length - FILMSTRIP_LIMIT, 0),
    };
  }, [fresh, tz, todayKey]);

  return {
    photos,
    overflow,
    loading: !!userId && fresh === null,
    error: fresh?.kind === 'error',
    refetch,
  };
}
