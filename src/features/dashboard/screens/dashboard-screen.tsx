/**
 * Home tab (plan 0027) — a Daily / Weekly / Monthly segmented switcher. Opens on Daily
 * (cold start; the last-chosen section is remembered across in-app tab switches) and
 * swaps the view IN PLACE (no navigation).
 *
 * The host owns the FRAME + the SHARED plumbing: `useResolvedTz` (tz + greeting +
 * profile gate) and `useDailyGoals` (goals, focus-refetched here). It pins the greeting +
 * `SegmentedControl` above a single `ScrollView`; only the active section is mounted
 * (whole-component conditional render → rules-of-hooks safe; only that section's period
 * hook fetches). `tz` + `goals` flow down as props. The profile gate renders BELOW the
 * pinned control so the switcher stays usable.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUser } from '@/lib/auth';
import { Text } from '@/shared/ui';

import { useSignedPhotoUrls } from '@/features/capture/lib/use-signed-photo-urls';

import { useDailyGoals } from '../lib/use-daily-goals';
import { useResolvedTz } from '../lib/use-resolved-tz';
import { useTodayPhotos } from '../lib/use-today-photos';
import { DailySection } from './daily-section';
import { MonthlySection } from './monthly-section';
import { SectionError, SectionSpinner } from './section-status';
import { SegmentedControl, type SegmentOption } from './segmented-control';
import { WeeklySection } from './weekly-section';

type Section = 'daily' | 'weekly' | 'monthly';

const SECTIONS: SegmentOption<Section>[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export default function DashboardScreen() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const [section, setSection] = useState<Section>('daily');
  const { tz, profile, profileLoading, profileError, refetchProfile } = useResolvedTz();
  const { goals, loading: goalsLoading, refetch: refetchGoals } = useDailyGoals();
  // Hosted HERE, not in DailySection (plan 0045 review): DailySection unmounts on every
  // Daily/Weekly/Monthly switch, so a signed-URL map living under it would be thrown away
  // and re-minted on every toggle. DashboardScreen stays mounted.
  const { photos, overflow, refetch: refetchPhotos } = useTodayPhotos(tz);
  const { urlFor, reportError } = useSignedPhotoUrls(photos);
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        refetchGoals();
        refetchPhotos();
      }
    }, [userId, refetchGoals, refetchPhotos]),
  );

  const name = profile?.display_name?.trim();

  return (
    <View style={[styles.flex, { backgroundColor: theme.ground }]}>
      <View style={[styles.frame, { paddingTop: insets.top + Spacing.lg }]}>
        <Text type="headline">{name ? `Hi, ${name}` : 'Today'}</Text>
        <SegmentedControl value={section} options={SECTIONS} onChange={setSection} />
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
        {profileLoading ? (
          <SectionSpinner />
        ) : profileError ? (
          <SectionError onRetry={refetchProfile} />
        ) : section === 'daily' ? (
          <DailySection
            tz={tz}
            goals={goals}
            photos={photos}
            overflow={overflow}
            urlFor={urlFor}
            onPhotoError={reportError}
            onOpenMeal={(id) => router.push({ pathname: '/meal-edit', params: { id } })}
            // Switches TABS rather than pushing a route onto Home (plan 0045 review).
            onAddMeal={() => router.navigate('/capture')}
          />
        ) : section === 'weekly' ? (
          <WeeklySection tz={tz} goals={goals} goalsLoading={goalsLoading} />
        ) : (
          <MonthlySection tz={tz} goals={goals} goalsLoading={goalsLoading} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  frame: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.lg,
  },
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: BottomTabInset + Spacing.xl,
  },
});
