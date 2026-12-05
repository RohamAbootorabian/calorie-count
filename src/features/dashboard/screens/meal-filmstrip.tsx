/**
 * The day, seen as food (plan 0045) — the redesign's one bold moment.
 *
 * A horizontal strip of today's own meal photos under the calorie figure. This is the
 * only place in the app where the photograph is the content rather than an attachment,
 * and everything around it stays deliberately quiet so it carries the screen.
 *
 * CONSTRAINTS, all of which came out of plan 0045's review and none of which are optional:
 *   - FIXED 1:1 ASPECT, never the photo's intrinsic ratio. A 9:16 portrait or a panorama
 *     sized from the decoded image would resize the cell after first paint and corrupt the
 *     parent ScrollView's offset — the same jump `THUMB_SIZE` exists to prevent.
 *   - `mediaEdge` HAIRLINE on every cell, loaded or not. `sunken` on `ground` measures
 *     ~1.12:1, so a placeholder without an edge is an invisible rectangle, and a
 *     mostly-dark photo (dim restaurant shots are common) loses its bounds the same way.
 *   - LAZY `FlatList`, not a `ScrollView` that mounts every cell.
 *   - CAPPED upstream at `FILMSTRIP_LIMIT`, with an "N more" cell — every cell is a signed
 *     bearer token plus a decode on the app's most-visited screen.
 *   - MEAL-IDENTIFYING LABELS. The old thumbnails were all labelled "View photo", which on
 *     a busy day gives VoiceOver N indistinguishable stops between the calorie figure and
 *     the macros. `expo-image`'s `accessible` defaults to false, so the wrapper carries it.
 *   - NO TEXT OVER A PHOTO (principle 5). A photo has no measurable contrast ratio, so any
 *     label sits beside or beneath it, never on it.
 *
 * PRIVACY: a tap passes only `meal.id`. A signed URL or an `image_path` never enters route
 * params, a deep link or persisted navigation state — the lightbox is an in-memory modal,
 * not a route, and that is the boundary. Nothing here is ever logged.
 */
import { Image } from 'expo-image';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Text } from '@/shared/ui';

import type { TodayPhoto } from '../lib/use-today-photos';

/** Cell footprint. Always reserved, so the strip's height never depends on load state. */
const CELL = 88;

export type MealFilmstripProps = {
  photos: TodayPhoto[];
  /** Today's meals not shown, from the upstream cap. */
  overflow: number;
  /** Signed URL for a path, or undefined → placeholder. */
  urlFor: (path: string | null) => string | undefined;
  /** Report a failed image GET so the path can be re-minted once. */
  onPhotoError: (path: string | null) => void;
  /** Open a meal's photo. Receives the meal id only — never a url. */
  onOpenMeal: (id: string) => void;
  /** Go to Capture. Must switch TABS, not push a route onto this one. */
  onAddMeal: () => void;
};

function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function MealFilmstrip({
  photos,
  overflow,
  urlFor,
  onPhotoError,
  onOpenMeal,
  onAddMeal,
}: MealFilmstripProps) {
  const theme = useTheme();

  const addCell = (
    <Pressable
      onPress={onAddMeal}
      accessibilityRole="button"
      accessibilityLabel="Add a meal"
      style={({ pressed }) => [
        styles.cell,
        styles.addCell,
        { borderColor: theme.line, backgroundColor: theme.sunken },
        pressed && styles.pressed,
      ]}>
      <Text type="headline" themeColor="inkSoft">
        +
      </Text>
    </Pressable>
  );

  // An empty day is the "+" cell on its own — an invitation, not a shrug. It replaces the
  // old "No meals logged today" line, which would otherwise say the same thing twice.
  if (photos.length === 0) {
    return <View style={styles.strip}>{addCell}</View>;
  }

  return (
    <FlatList
      horizontal
      data={photos}
      keyExtractor={(m) => m.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.strip}
      accessibilityRole="list"
      accessibilityLabel={`${photos.length + overflow} meals today`}
      ListFooterComponent={
        <View style={styles.footer}>
          {overflow > 0 ? (
            <View style={[styles.cell, styles.addCell, { borderColor: theme.line }]}>
              <Text type="label" themeColor="inkSoft">
                +{overflow} more
              </Text>
            </View>
          ) : null}
          {addCell}
        </View>
      }
      renderItem={({ item }) => {
        const url = urlFor(item.image_path);
        const name = item.dish_name?.trim() || 'Meal';
        const label = `${name}, ${timeLabel(item.eaten_at)}, ${Math.round(
          item.total_calories,
        )} kcal`;

        return (
          <Pressable
            onPress={() => onOpenMeal(item.id)}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [pressed && styles.pressed]}>
            <View style={[styles.cell, { borderColor: theme.mediaEdge }]}>
              {url ? (
                <Image
                  // `cacheKey` lives INSIDE `source` and keeps the BYTES across
                  // signed-URL rotation on native.
                  source={{ uri: url, cacheKey: item.image_path ?? undefined }}
                  // Resets a recycled cell so it can't flash the previous meal's photo —
                  // far more noticeable at 88px than at the old 56px.
                  recyclingKey={item.image_path ?? item.id}
                  style={styles.photo}
                  contentFit="cover"
                  transition={120}
                  onError={() => onPhotoError(item.image_path)}
                />
              ) : (
                <View style={[styles.photo, { backgroundColor: theme.sunken }]} />
              )}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
  cell: {
    width: CELL,
    height: CELL, // fixed 1:1 — never the intrinsic ratio.
    borderRadius: Radius.photo,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  addCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.8,
  },
});
