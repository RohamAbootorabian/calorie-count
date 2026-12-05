/**
 * The design system's public surface. Features import primitives from here only.
 *
 *   import { Button, Card, Input, Screen, Text } from '@/shared/ui';
 */
export { Button } from './button';
export type { ButtonProps, ButtonVariant } from './button';

export { Card } from './card';
export type { CardProps } from './card';

export { DateField } from './date-field';
export type { DateFieldProps } from './date-field';

export { Input } from './input';
export type { InputProps } from './input';

export { Screen, ScreenPadding } from './screen';
export type { ScreenProps } from './screen';

export { TimeField } from './time-field';
export type { TimeFieldProps } from './time-field';

export { Text } from './text';
export type { ThemedTextProps, TextRole } from './text';
