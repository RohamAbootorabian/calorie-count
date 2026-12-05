import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Type scale (plan 0045).
 *
 * The old scale was 48 / 32 / 16 / 14 — a hole between body and 32, and no treatment for
 * numbers, which are this app's primary content. The new scale fills the gap with
 * `heading` (20) and gives figures `display`.
 *
 * WHY THE OLD NAMES STILL EXIST: they are aliases onto the new styles, so the ~150
 * existing call sites pick up the redesign without a rename sweep. Review caught the
 * hazard that makes this the safe shape — the first draft reused `title` for a DIFFERENT
 * size (48 → 20), which typechecks clean and would have silently shrunk the Dashboard's
 * calorie figure to 42% of its intended size. An alias cannot do that: `title` renders at
 * `display`'s 44, a deliberate 48→44, and every alias is removed in Wave 3.
 *
 * `smallBold` is NOT aliased to `label`. The 0044 safety copy renders at `smallBold`
 * (14/700) and the plan's floor for safety copy is ≥14px/≥600, so it keeps its own weight
 * rather than quietly dropping to `label`'s 600.
 */
export type TextRole =
  | 'display'
  | 'headline'
  | 'heading'
  | 'body'
  | 'label'
  | 'labelStrong'
  | 'caption'
  | 'link'
  | 'code'
  /** @deprecated → `display` */
  | 'title'
  /** @deprecated → `headline` */
  | 'subtitle'
  /** @deprecated → `body` */
  | 'default'
  /** @deprecated → `caption` */
  | 'small'
  /** @deprecated → `label`, or `labelStrong` where it carries safety copy */
  | 'smallBold'
  /** @deprecated → `link` */
  | 'linkPrimary';

export type ThemedTextProps = TextProps & {
  type?: TextRole;
  themeColor?: ThemeColor;
  /**
   * Tabular (monospaced) figures, so digits stop shifting as totals update. `display` gets
   * them automatically. iOS + web only — Android ignores `fontVariant`, and there is no
   * Android target.
   */
  numeric?: boolean;
};

/** Deprecated role → canonical style key. */
const ALIAS: Partial<Record<TextRole, keyof typeof styles>> = {
  smallBold: 'labelStrong',
  title: 'display',
  subtitle: 'headline',
  default: 'body',
  small: 'caption',
  linkPrimary: 'link',
};

/**
 * Dynamic Type caps. A cap, never `allowFontScaling={false}` — these are numbers and
 * headings the user needs to read. At AX5 (~3.1×) an uncapped 44pt figure is ~136pt, which
 * no phone layout survives. Note `adjustsFontSizeToFit`, the repo's other shrink
 * mechanism, is ignored by react-native-web, so the cap is the only thing that works on
 * both targets.
 */
const MAX_SCALE: Partial<Record<keyof typeof styles, number>> = {
  display: 1.5,
  headline: 1.8,
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  numeric = false,
  maxFontSizeMultiplier,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const role = ALIAS[type] ?? (type as keyof typeof styles);

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? MAX_SCALE[role]}
      style={[
        { color: theme[themeColor ?? 'ink'] },
        // Links carry the accent at runtime; a StyleSheet can't hold a themed value.
        role === 'link' && { color: theme.accent },
        styles[role],
        (numeric || role === 'display') && styles.tabular,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  /** The one big number per screen. 44/50 (not the draft's 44/46, which clipped descenders). */
  display: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '700',
    letterSpacing: -1.5,
  },
  headline: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
  },
  /** Fills the old 16→32 hole: card heads, meal names. */
  heading: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  /** Field labels — sentence case, never all-caps. */
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  /**
   * A label that must out-weigh a normal one. This is where the plan 0044 safety copy
   * lives — the allergen warning and the unconditional analysis disclaimer — so it is 700,
   * not `label`'s 600. The plan's floor for safety copy is >=14px/>=600; dropping these to
   * `label` in a mechanical sweep would have quietly spent that margin.
   */
  labelStrong: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
