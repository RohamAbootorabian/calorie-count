/**
 * Shared editable meal body (plan 0015 — extracted from `meal-review.tsx`).
 * Renders the dish name + per-item fields (name/calories/macros, remove) + live
 * totals + the assumptions note, with inline per-field validation. Used by BOTH
 * the create flow (`MealReview`) and the edit flow (`EditMealScreen`).
 *
 * PINNED PROPS CONTRACT (review arch #1): this component is PURELY CONTROLLED —
 * it owns no form/save state. Each host screen keeps its own form state +
 * save/error/saved lifecycle and passes the recomputed `totals`/`withinCaps`
 * down. The assumptions block reads `form.assumptions` (NOT `analysis.*`) so it
 * serves create and edit identically.
 */
import { StyleSheet, View } from 'react-native';

import { ANALYSIS_DISCLAIMER } from '@/constants/legal';
import { Spacing } from '@/constants/theme';
import { Button, Card, DateField, Input, Text } from '@/shared/ui';
import type { Nutrients } from '@/types/nutrition';

import {
  MAX_ITEMS,
  NOTE_MAX,
  validateDishName,
  validateEatenAt,
  validateItem,
  validateNote,
  type MealForm,
  type MealItemForm,
} from '../lib/meal-form';

export type MealEditorFormProps = {
  form: MealForm;
  onDishChange: (value: string) => void;
  onItemChange: (id: string, field: keyof MealItemForm, value: string) => void;
  onRemoveItem: (id: string) => void;
  /** Append a blank item (plan 0036). */
  onAddItem: () => void;
  /** Controlled note handler (plan 0020) — mirrors `onDishChange`. */
  onNoteChange: (value: string) => void;
  /** Controlled meal-date handler (plan 0028). */
  onDateChange: (value: Date) => void;
  totals: Nutrients;
  withinCaps: boolean;
};

export function MealEditorForm({
  form,
  onDishChange,
  onItemChange,
  onRemoveItem,
  onAddItem,
  onNoteChange,
  onDateChange,
  totals,
  withinCaps,
}: MealEditorFormProps) {
  const dishError = validateDishName(form.dishName);
  const noteError = validateNote(form.note);
  const dateError = validateEatenAt(form.eatenAt);

  return (
    <View style={styles.body}>
      <Text type="caption" themeColor="inkSoft">
        Confidence: {form.confidence}
        {form.quality ? ` · Quality ${Math.round(form.quality.score)}/100` : ''}
      </Text>

      {/* Allergen warnings (plan 0032): a RED, top-of-form safety cue when the meal
          likely conflicts with a declared allergy. ⚠️ prefix (not color alone) for
          accessibility. Review-time only — absent on a History edit (not persisted).
          The disclaimer below it (plan 0044) is UNCONDITIONAL: a missing warning must
          not read as "safe", since it also means "no allergy declared" or "History
          edit, never checked". Grouped in one wrapper so the caption can't be mistaken
          for the Dish-name input's hint; it is a SIBLING of the alert node, so a screen
          reader announces the warnings first. No accessible={true} here — it would
          merge warning + caption into one swipe stop and bury the warning. */}
      <View style={styles.allergenBlock}>
        {form.allergenWarnings && form.allergenWarnings.length > 0 ? (
          <View
            style={styles.allergenBlock}
            accessibilityRole="alert"
            accessibilityLabel={`Allergen warning: ${form.allergenWarnings.join('. ')}`}>
            {form.allergenWarnings.map((w, i) => (
              <Text key={i} type="labelStrong" themeColor="danger">
                ⚠️ {w}
              </Text>
            ))}
          </View>
        ) : null}
        {/* `labelStrong` (14/700), NOT `label` (14/600): plan 0044's floor for safety
            copy is >=14px/>=600, and a mechanical smallBold->label sweep would have spent
            that whole margin silently. The caption stays a SIBLING of the alert node so a
            screen reader announces the warnings first. */}
        <Text type="labelStrong" themeColor="inkSoft">
          {ANALYSIS_DISCLAIMER}
        </Text>
      </View>

      <Input
        label="Dish name"
        value={form.dishName}
        onChangeText={onDishChange}
        error={dishError}
        autoCapitalize="sentences"
      />

      <DateField
        label="Date"
        value={form.eatenAt}
        onChange={onDateChange}
        maximumDate={new Date()}
        error={dateError}
      />

      <Input
        label="Note (optional)"
        value={form.note}
        onChangeText={onNoteChange}
        error={noteError}
        hint={`${[...form.note].length}/${NOTE_MAX}`}
        placeholder="e.g. fried in butter, 2 cups of rice"
        autoCapitalize="sentences"
        multiline
        maxLength={NOTE_MAX}
        style={styles.noteInput}
      />

      {form.items.map((item, index) => (
        <ItemRow
          key={item.id}
          item={item}
          index={index}
          onChange={(field, value) => onItemChange(item.id, field, value)}
          onRemove={() => onRemoveItem(item.id)}
          canRemove={form.items.length > 1}
        />
      ))}

      {form.items.length === 0 ? (
        <Text type="caption" themeColor="danger">
          Add at least one item to save (remove undid the last one).
        </Text>
      ) : null}

      {/* Add item (plan 0036) — capped at the RPC's 50-item limit. */}
      <Button
        variant="secondary"
        onPress={onAddItem}
        disabled={form.items.length >= MAX_ITEMS}
        fullWidth>
        Add item
      </Button>
      {form.items.length >= MAX_ITEMS ? (
        <Text type="caption" themeColor="inkSoft">
          Up to {MAX_ITEMS} items per meal.
        </Text>
      ) : null}

      {/* Live totals -------------------------------------------------------- */}
      <Card>
        <Text type="label" themeColor="inkSoft">
          Meal totals
        </Text>
        <View style={styles.totalsRows}>
          <TotalRow label="Calories" value={`${Math.round(totals.calories)}`} />
          <TotalRow label="Protein" value={`${Math.round(totals.protein)} g`} />
          <TotalRow label="Carbs" value={`${Math.round(totals.carbs)} g`} />
          <TotalRow label="Fat" value={`${Math.round(totals.fat)} g`} />
          <TotalRow label="Sugar" value={`${Math.round(totals.sugar)} g`} />
          <TotalRow label="Fiber" value={`${Math.round(totals.fiber)} g`} />
          <TotalRow label="Sodium" value={`${Math.round(totals.sodium)} mg`} />
        </View>
        {!withinCaps ? (
          <Text type="caption" themeColor="danger">
            These totals are too large to save — remove or reduce items.
          </Text>
        ) : null}
      </Card>

      {form.assumptions && form.assumptions.length > 0 ? (
        <Text type="caption" themeColor="inkSoft">
          Assumed: {form.assumptions.join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}

/** One editable item: name + calories/protein/carbs/fat + remove. */
function ItemRow({
  item,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  item: MealItemForm;
  index: number;
  onChange: (field: keyof MealItemForm, value: string) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const errors = validateItem(item);
  return (
    <Card style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <Text type="label" themeColor="inkSoft">
          Item {index + 1}
        </Text>
        <Button variant="secondary" onPress={onRemove} disabled={!canRemove}>
          Remove
        </Button>
      </View>

      <Input
        label="Name"
        value={item.name}
        onChangeText={(value) => onChange('name', value)}
        error={errors.name}
        placeholder="e.g. Apple"
      />

      <View style={styles.nutrientGrid}>
        <View style={styles.nutrientCell}>
          <Input
            label="Calories"
            value={item.calories}
            onChangeText={(value) => onChange('calories', value)}
            error={errors.calories}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <View style={styles.nutrientCell}>
          <Input
            label="Protein (g)"
            value={item.protein}
            onChangeText={(value) => onChange('protein', value)}
            error={errors.protein}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <View style={styles.nutrientCell}>
          <Input
            label="Carbs (g)"
            value={item.carbs}
            onChangeText={(value) => onChange('carbs', value)}
            error={errors.carbs}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <View style={styles.nutrientCell}>
          <Input
            label="Fat (g)"
            value={item.fat}
            onChangeText={(value) => onChange('fat', value)}
            error={errors.fat}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
      </View>
    </Card>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.totalRow}>
      <Text type="body">{label}</Text>
      <Text type="body">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: Spacing.lg,
  },
  noteInput: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  allergenBlock: {
    gap: Spacing.xs,
  },
  itemCard: {
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nutrientGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  nutrientCell: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  totalsRows: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
