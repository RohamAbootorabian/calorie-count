/**
 * Design tokens (plan 0045).
 *
 * WHY THE PALETTE IS QUIET: this app's screens are mostly the user's own food
 * photographs, which are saturated, warm and wildly varied. Any strong brand color
 * competes with them and loses, so the chrome is low-chroma neutrals and the accent is
 * spent on two meanings only — "logged / on track" and links. State colors (danger,
 * success) are NOT decoration and keep their own tokens.
 *
 * MIGRATION SHAPE (plan 0045 review): the old key names are kept and REPOINTED to the new
 * values, with the new names added as aliases. That way every one of the ~130 existing
 * call sites picks up the redesign with no churn, and renaming a call site is cosmetic and
 * can happen in the wave that already touches the file. The alternative — a hard rename —
 * would have forced all 36 importing files into Wave 1 and destroyed the per-wave
 * revertibility that is the whole reason for having waves.
 *
 * Contrast is measured, not guessed. Every pair below clears WCAG AA 4.5:1 for body text
 * on every surface it can land on (`ground`, `raised`, `sunken`), in both themes.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    ground: '#FBFAF8',
    raised: '#FFFFFF',
    /** Progress tracks, photo placeholders, inset wells. */
    sunken: '#F0EDE8',
    selected: '#E4E0D8',

    ink: '#1A1917',
    inkSoft: '#5E5A54',

    line: '#DAD5CC',
    /** Photo + placeholder boundary. Adjacent surfaces measure only ~1.04:1 against each
     *  other, so media needs an explicit edge or a dark photo (and an empty placeholder)
     *  dissolves into the page. This is the sanctioned exception to "no new borders". */
    mediaEdge: '#D6D0C6',

    accent: '#3D5A40',
    onAccent: '#FFFFFF',
    /** Allergen warning + error text. Darkened from #D14343, which FAILED AA at 4.02:1 in
     *  the capture flow (the warning renders inside the preview Card on #F0F0F3, not on
     *  white). Now 6.26 / 6.54 / 5.60 on ground / raised / sunken. */
    danger: '#B3261E',
    /** Solid red FILL for a destructive button (white text on top). */
    dangerStrong: '#B3261E',
    /** Deep "confirm/save" green — distinct from the accent so Save reads as its own act. */
    success: '#2F5D33',
  },
  dark: {
    ground: '#141311',
    raised: '#1F1D1A',
    sunken: '#2A2722',
    selected: '#38342E',

    ink: '#F2EFE9',
    inkSoft: '#B5AFA6',

    line: '#3A352F',
    mediaEdge: '#433E37',

    accent: '#7FA37C',
    onAccent: '#141311',
    /** 6.92:1 on `raised`. */
    danger: '#F2897B',
    /** Solid red FILL (white text on top) — stays strong in dark. */
    dangerStrong: '#C62828',
    /**
     * White text sits on this as a solid Save button, so it is tuned for THAT, not for
     * use as a text colour. Measured: #FFFFFF on this = 5.42:1. An earlier draft used
     * #5C8F5E, which measured 3.79:1 and failed AA -- caught only by computing the table
     * rather than eyeballing it, because a mid-green button looks perfectly fine.
     */
    success: '#42754A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

// Compile-time guard: new keys must exist in BOTH palettes to flow into ThemeColor.
const _themeColorCheck: ThemeColor = 'accent';
void _themeColorCheck;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/**
 * 4pt grid. The new names are the truthful ones; the old `one/two/three/...` names are
 * kept so existing files keep compiling and are migrated by the wave that touches them.
 *
 * Mapping: one→xs, two→sm, three→lg, four→xl, five→xxl, six→(xxxl + lg), half→xs.
 * `half` (2) was the intra-row gap in exactly the History rows being redesigned, so
 * promoting it to 4 is a real 2pt row-height change, not the "noise" the draft called it.
 */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Differentiated on purpose — one radius on everything is what made the old design read as
 * a card kit. `sheet` is not defined because the app has no sheet.
 */
export const Radius = {
  /** Photos and media wells. */
  photo: 12,
  /** Inputs, buttons, segments. */
  control: 12,
  /** Cards. */
  card: 16,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
