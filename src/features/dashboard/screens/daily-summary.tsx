/**
 * Today's numeric summary — calories + macros against the daily goals (plan 0014,
 * extracted in 0026 for reuse by Home AND the standalone Daily screen). Pure
 * presentational: it takes the already-fetched `totals` + `goals` and renders the
 * two cards; the host screen owns the data plumbing + gates.
 *
 * `progressFor` shares the divide-by-zero guard with the rings via `guardedRatio`
 * (a missing/zero goal → `hasGoal:false`, never NaN). PRIVACY: renders numbers as
 * plain text; never logs a value.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Card, Text } from '@/shared/ui';

import { guardedRatio } from '../lib/guarded-ratio';
import type { DailyGoals } from '../lib/use-daily-goals';
import type { DailyTotals } from '../lib/use-daily-totals';

type Progress = { fraction: number; remaining: number; over: number; hasGoal: boolean };

/**
 * The single guarded progress helper — `goal > 0` is the only "has target" case.
 * Shares the divide-by-zero guard with the rings via `guardedRatio` (plan 0021 SF4);
 * here we clamp the fraction for the bar + derive remaining/over.
 */
function progressFor(consumed: number, goal: number | null | undefined): Progress {
  const ratio = guardedRatio(consumed, goal);
  if (ratio === null) {
    return { fraction: 0, remaining: 0, over: 0, hasGoal: false };
  }
  return {
    fraction: Math.min(ratio, 1),
    remaining: Math.max((goal as number) - consumed, 0),
    over: Math.max(consumed - (goal as number), 0),
    hasGoal: true,
  };
}

function round(n: number): number {
  return Math.round(n);
}

export function DailySummary({
  totals,
  goals,
  filmstrip,
}: {
  totals: DailyTotals;
  goals: DailyGoals | null;
  /** Today's meal photos, rendered between the figure and the macros. */
  filmstrip?: ReactNode;
}) {
  const cal = progressFor(totals.calories, goals?.calories);
  return (
    <>
      {/* Calories — the one display figure on the screen. The goal and the remainder are
          deliberately demoted to a single supporting line so the number carries alone. */}
      <Card style={styles.calCard}>
        <Text type="caption" themeColor="inkSoft">
          Calories today
        </Text>
        {cal.hasGoal ? (
          <>
            <Text type="display">{round(totals.calories)}</Text>
            <Text type="body" themeColor={cal.over > 0 ? 'danger' : 'inkSoft'} numeric>
              {cal.over > 0
                ? `of ${round(goals!.calories)} kcal — over by ${round(cal.over)}`
                : `of ${round(goals!.calories)} kcal — ${round(cal.remaining)} left`}
            </Text>
          </>
        ) : (
          <>
            <Text type="display">{round(totals.calories)}</Text>
            <Text type="body" themeColor="inkSoft">
              kcal today. Set your goals in Settings to track progress.
            </Text>
          </>
        )}
        <Bar fraction={cal.fraction} large />
        {filmstrip}
      </Card>

      {/* Macros — a quiet three-row block; deliberately not competing with the figure. */}
      <Card style={styles.macroCard}>
        <MetricBar label="Protein" consumed={totals.protein} goal={goals?.protein} unit="g" />
        <MetricBar label="Carbs" consumed={totals.carbs} goal={goals?.carbs} unit="g" />
        <MetricBar label="Fat" consumed={totals.fat} goal={goals?.fat} unit="g" />
      </Card>
    </>
  );
}

// --- Subcomponents ----------------------------------------------------------

function Bar({ fraction, large }: { fraction: number; large?: boolean }) {
  const theme = useTheme();
  const width = `${Math.max(0, Math.min(fraction, 1)) * 100}%` as DimensionValue;
  return (
    <View style={[styles.track, large && styles.trackLg, { backgroundColor: theme.sunken }]}>
      <View style={[styles.fill, { width, backgroundColor: theme.accent }]} />
    </View>
  );
}

function MetricBar({
  label,
  consumed,
  goal,
  unit,
}: {
  label: string;
  consumed: number;
  goal: number | null | undefined;
  unit: string;
}) {
  const p = progressFor(consumed, goal);
  return (
    <View style={styles.metric}>
      <View style={styles.metricTop}>
        <Text type="label">{label}</Text>
        <Text type="caption" themeColor="inkSoft" numeric>
          {p.hasGoal
            ? `${round(consumed)} / ${round(goal as number)} ${unit}`
            : `${round(consumed)} ${unit}`}
        </Text>
      </View>
      <Bar fraction={p.fraction} />
      {p.over > 0 && (
        <Text type="caption" themeColor="danger" numeric>
          over by {round(p.over)} {unit}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calCard: { gap: Spacing.sm },
  macroCard: { gap: Spacing.lg },
  metric: { gap: Spacing.xs },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  trackLg: { height: 12 },
  fill: { height: '100%', borderRadius: Radius.pill },
});
