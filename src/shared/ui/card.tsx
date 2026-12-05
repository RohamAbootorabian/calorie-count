import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CardProps = {
  children: ReactNode;
  /** When set, the whole card becomes a button. */
  onPress?: (event: GestureResponderEvent) => void;
  /** Accessible label when the card is tappable. */
  accessibilityLabel?: string;
  /**
   * Surface role. Defaults to `raised`. Surface roles ARE color tokens (plan 0045 review) —
   * there is no parallel concept, so anything in the palette is valid here.
   */
  surface?: ThemeColor;
  /** Corner radius role. Defaults to `card`. */
  radius?: keyof typeof Radius;
  /** Drop the default padding — for media that must reach the card's edge. */
  flush?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Themed surface container.
 *
 * WHY IT HAS A HAIRLINE NOW (plan 0045): the redesign inverts the old grey-on-white so a
 * photo sits ON a surface rather than IN a hole. The cost is that `raised` and `ground`
 * measure only ~1.04:1 against each other (1.12:1 in dark), which is imperceptible on an
 * OLED phone in daylight — the card edge would simply vanish. Principle 2 ("hierarchy from
 * surface, not decoration") therefore sanctions a `line` hairline as the fallback wherever
 * surface separation alone cannot carry the boundary. It is structure, not ornament.
 */
export function Card({
  children,
  onPress,
  accessibilityLabel,
  surface = 'raised',
  radius = 'card',
  flush = false,
  style,
}: CardProps) {
  const theme = useTheme();

  const body = (
    <ThemedView
      type={surface}
      style={[
        styles.card,
        !flush && styles.padded,
        { borderRadius: Radius[radius], borderColor: theme.line },
        style,
      ]}>
      {children}
    </ThemedView>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [pressed && styles.pressed]}>
        {body}
      </Pressable>
    );
  }

  return body;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.lg,
  },
  pressed: {
    opacity: 0.85,
  },
});
