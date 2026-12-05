// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/**
 * Design-token names retired by plan 0045. The old `Spacing` names lied about their
 * values (`one` was 4, `three` was 16), and the old colour names described the Expo
 * starter's grey-on-white surfaces rather than this app's roles. They were migrated and
 * deleted in Wave 3; this rule stops them reappearing by muscle memory, since a wrong
 * name here is a silent visual bug rather than a type error when a future token happens
 * to share the name.
 */
const RETIRED_SPACING = ['half', 'one', 'two', 'three', 'four', 'five', 'six'].map((name) => ({
  object: 'Spacing',
  property: name,
  message: `Spacing.${name} was retired in plan 0045. Use xs/sm/md/lg/xl/xxl/xxxl.`,
}));

const RETIRED_RADIUS = ['sm', 'md', 'lg'].map((name) => ({
  object: 'Radius',
  property: name,
  message: `Radius.${name} was retired in plan 0045. Use photo/control/card/pill.`,
}));

module.exports = defineConfig([
  expoConfig,
  {
    // `supabase/**` is Deno code (esm.sh/jsr imports, Deno.* globals) that the
    // Expo/ESLint flat config can't parse — and ESLint does NOT read
    // tsconfig.exclude, so it must be ignored here too (plan 0008 B2).
    ignores: ['dist/*', 'supabase/**'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': ['error', ...RETIRED_SPACING, ...RETIRED_RADIUS],
    },
  },
]);
