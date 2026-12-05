/**
 * Signed-URL minter for meal photos (plan 0013; moved + generalised in plan 0045).
 *
 * The `meal-photos` bucket is PRIVATE, so a row's `image_path` can't be loaded directly —
 * we mint a short-lived signed URL per photo. This hook is DERIVED state over rows a screen
 * already fetched (it never queries `meal_logs` itself).
 *
 * WHY IT LIVES IN `capture/lib` (plan 0045 review): it used to sit in `history/lib` and was
 * typed on history's `MealCard`. The Dashboard filmstrip needs it too, and a
 * dashboard → history import would invert the codebase's own convention (the existing
 * cross-feature edge runs history → capture). `capture` owns meal photos — it already owns
 * `MEAL_PHOTOS_BUCKET`, which this file imports — so the hook belongs here, typed on the
 * minimal row shape any caller can satisfy.
 *
 * DESIGN — mint-on-set-change, no expiry bookkeeping (plan 0013 review):
 *   - Collect the DISTINCT non-null `image_path`s and batch-mint the ones we don't already
 *     have for the current user with ONE `createSignedUrls` round-trip (never per-row).
 *     `expo-image`'s `cacheKey = image_path` makes the BYTES survive URL rotation on
 *     native, so per-URL expiry tracking buys nothing there.
 *   - RETRY: the effect keys on the (sorted) path set, which gets a fresh identity on every
 *     `refetch()`. So a Refresh re-mints any STILL-missing path (offline / timeout /
 *     partial failure), while a steady-state re-render mints nothing.
 *   - EMPTY GUARD: never call `createSignedUrls([])`.
 *   - TIMEOUT: a stalled mint surfaces as a transient failure (no hang), retryable.
 *
 * ERROR HANDLING — RE-MINT ONCE, THEN NEGATIVE-CACHE (plan 0045 review):
 *   `onError` carries no status code, so a 403 from an EXPIRED url is indistinguishable
 *   from a 404 for a GONE object. The old code treated every error as "gone" and never
 *   re-signed that path for the session. At a 56px thumbnail that was a grey tile; with the
 *   photo promoted to a primary surface — and a filmstrip on a Home screen that stays
 *   mounted past the 1 h TTL — it turned into a screen of permanently empty wells. On WEB
 *   it is worse still: there is no `cacheKey`-addressed byte store (expo-image v56 uses the
 *   browser HTTP cache), so an expired url is simply a broken image every time.
 *   So: the FIRST error drops that path's url and re-mints it; only a SECOND error against
 *   a freshly-minted url is treated as genuinely gone.
 *
 * USER KEYING: the resolved URL map is keyed to the `userId` it was minted for and dropped
 * on user change, so a fast user-switch can never surface user A's signed URLs. Input
 * invariant: every `image_path` belongs to the current uid (callers filter
 * `.eq('user_id', userId)`) — never batch-sign across users.
 *
 * PRIVACY: a signed URL is an unauthenticated BEARER token for a private health photo. The
 * URL map lives ONLY in memory — never serialized, never persisted, never logged. We log a
 * structural outcome only, never a path or URL. TTL is locked at 1 h (do not raise: the
 * bytes are cached, so a longer-lived token only widens the leak window).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { TIMEOUT, withTimeout } from '@/lib/with-timeout';

import { MEAL_PHOTOS_BUCKET } from './storage';

const TTL_SECONDS = 3600; // 1 h — locked (signed URL = bearer token; do not raise).
const MINT_TIMEOUT_MS = 30_000;

/** Errors tolerated per path before it is treated as genuinely gone. */
const MAX_STRIKES = 2;

/** The minimal row shape this hook needs — any feature's row type satisfies it. */
export type PhotoRow = { image_path: string | null };

export type SignedPhotoUrls = {
  /** The currently-known signed URL for a path, or `undefined` (→ placeholder). */
  urlFor: (path: string | null) => string | undefined;
  /** Report a failed image GET: re-mints once, then negative-caches for the session. */
  reportError: (path: string | null) => void;
};

type Resolved = { userId: string; urls: ReadonlyMap<string, string> };

export function useSignedPhotoUrls(rows: readonly PhotoRow[]): SignedPhotoUrls {
  const { user } = useUser();
  const userId = user?.id ?? null;

  // Resolved URLs as STATE (not a bare ref) so a partial/failed mint can be retried on a
  // later render; an `entryRef` lets the mint effect read the latest map WITHOUT taking it
  // as a dep (which would re-fire the effect on every mint).
  const [entry, setEntry] = useState<Resolved | null>(null);
  const entryRef = useRef<Resolved | null>(null);
  useEffect(() => {
    entryRef.current = entry;
  }, [entry]);

  // Paths that have exhausted their strikes — never re-sign a genuinely-gone object.
  const deadRef = useRef<Set<string>>(new Set());
  // Error count per path, so the first failure can be retried and the second cannot.
  const strikesRef = useRef<Map<string, number>>(new Map());
  // Bumped when a path is dropped for re-minting; re-fires the effect, whose other deps
  // (the path set) are unchanged in that case.
  const [retryTick, setRetryTick] = useState(0);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Drop the per-session error state when the user changes (the URL map is keyed to userId
  // in `entry` itself, so it's ignored for a different user automatically).
  useEffect(() => {
    deadRef.current = new Set();
    strikesRef.current = new Map();
  }, [userId]);

  // Distinct, non-null image paths, sorted → a fresh identity per `refetch()`.
  const paths = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) if (r.image_path) set.add(r.image_path);
    return [...set].sort();
  }, [rows]);

  useEffect(() => {
    if (!userId || paths.length === 0) return; // empty guard — no `createSignedUrls([])`.

    // Reuse URLs already minted for THIS user; otherwise start a fresh map.
    const base = entryRef.current?.userId === userId ? entryRef.current.urls : null;
    const missing = paths.filter((p) => !deadRef.current.has(p) && !base?.has(p));
    if (missing.length === 0) return; // all known/dead — nothing to mint (no storm).

    let active = true;
    void (async () => {
      let result: Awaited<ReturnType<typeof mint>> | typeof TIMEOUT;
      const mint = () =>
        supabase.storage.from(MEAL_PHOTOS_BUCKET).createSignedUrls(missing, TTL_SECONDS);
      try {
        result = await withTimeout(mint(), MINT_TIMEOUT_MS);
      } catch {
        return; // thrown → transport failure; transient, retryable on Refresh.
      }
      if (!active || !mounted.current) return;
      if (result === TIMEOUT) return;

      const { data, error } = result;
      if (error || data == null) {
        console.warn('[useSignedPhotoUrls] mint failed'); // structural only — no path/url.
        return;
      }

      const next = new Map(base ?? []);
      let added = 0;
      for (const item of data) {
        // Write ONLY a genuinely-signed entry: an item can be `error:null` with a null
        // `signedUrl` — caching that would feed `<Image uri={null}>`.
        if (item.error == null && item.path && item.signedUrl) {
          next.set(item.path, item.signedUrl);
          added += 1;
        }
      }
      if (added === 0) return; // nothing usable — leave state, retryable on Refresh.
      setEntry({ userId, urls: next });
    })();

    return () => {
      active = false;
    };
  }, [userId, paths, retryTick]);

  const urlFor = useCallback(
    (path: string | null): string | undefined => {
      if (!path || !userId || deadRef.current.has(path)) return undefined;
      return entry?.userId === userId ? entry.urls.get(path) : undefined;
    },
    [entry, userId],
  );

  const reportError = useCallback((path: string | null) => {
    if (!path) return;
    const strikes = (strikesRef.current.get(path) ?? 0) + 1;
    strikesRef.current.set(path, strikes);

    if (strikes >= MAX_STRIKES) {
      // Two failures against a freshly-minted url → the object is genuinely gone.
      deadRef.current.add(path);
      return;
    }

    // First failure: most likely an expired token. Drop the url so the mint effect sees
    // the path as missing, and bump the tick so it re-fires (the path set is unchanged).
    setEntry((prev) => {
      if (!prev?.urls.has(path)) return prev;
      const next = new Map(prev.urls);
      next.delete(path);
      return { userId: prev.userId, urls: next };
    });
    setRetryTick((t) => t + 1);
  }, []);

  return useMemo(() => ({ urlFor, reportError }), [urlFor, reportError]);
}
