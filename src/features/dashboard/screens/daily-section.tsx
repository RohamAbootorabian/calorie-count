/**
 * Daily section of the Home switcher (plan 0027) — today's calories, the meal filmstrip,
 * and macros. Bare content (no `Screen`/scroll/insets; the host owns the frame). Takes the
 * resolved `tz` + shared `goals` from the host; owns only `useDailyTotals(tz)` + its
 * focus-refetch + inline gates.
 *
 * The filmstrip's DATA is owned by `DashboardScreen`, not here (plan 0045 review): this
 * component unmounts on every Daily/Weekly/Monthly switch, so a signed-URL map living here
 * would be discarded and re-minted on every toggle.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useUser } from '@/lib/auth';

import type { DailyGoals } from '../lib/use-daily-goals';
import { useDailyTotals } from '../lib/use-daily-totals';
import type { TodayPhoto } from '../lib/use-today-photos';
import { DailySummary } from './daily-summary';
import { MealFilmstrip } from './meal-filmstrip';
import { SectionError, SectionSpinner } from './section-status';

export type DailySectionProps = {
  tz: string;
  goals: DailyGoals | null;
  photos: TodayPhoto[];
  overflow: number;
  urlFor: (path: string | null) => string | undefined;
  onPhotoError: (path: string | null) => void;
  onOpenMeal: (id: string) => void;
  onAddMeal: () => void;
};

export function DailySection({
  tz,
  goals,
  photos,
  overflow,
  urlFor,
  onPhotoError,
  onOpenMeal,
  onAddMeal,
}: DailySectionProps) {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const { totals, loading, error, refetch } = useDailyTotals(tz);

  useFocusEffect(
    useCallback(() => {
      if (userId) refetch();
    }, [userId, refetch]),
  );

  if (loading) return <SectionSpinner />;
  if (error) return <SectionError onRetry={refetch} />;

  return (
    <View style={styles.body}>
      {/* The day, seen as food — sits between the calorie figure and the macros so the
          screen reads: how much, what it was, what it was made of. The old
          "No meals logged today" line is gone; the strip's "+" cell says it better. */}
      <DailySummary
        totals={totals}
        goals={goals}
        filmstrip={
          <MealFilmstrip
            photos={photos}
            overflow={overflow}
            urlFor={urlFor}
            onPhotoError={onPhotoError}
            onOpenMeal={onOpenMeal}
            onAddMeal={onAddMeal}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.lg },
});
