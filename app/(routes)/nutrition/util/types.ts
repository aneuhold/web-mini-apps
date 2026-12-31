import type { WeightEntry } from './weightHistory';

/**
 * The natural reference serving for a food (e.g. one whole 476g chicken
 * breast, two scoops of whey, one bar). Macros are stored at this serving
 * size so the data file reads like a nutrition label rather than a
 * decimal-per-gram table.
 */
export interface FoodServing {
  amount: number;
  unitLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * A food item with its reference serving. Plans serve a `quantity` of the
 * food expressed in `serving.unitLabel`, and the calculator scales by
 * `quantity / serving.amount`.
 */
export interface Food {
  /**
   * Stable identifier for the food — matches the constant's export name
   * (e.g. `chickenBreast`).
   */
  id: string;
  name: string;
  serving: FoodServing;
  /**
   * Mutual-exclusion group. The optimizer picks at most one food per
   * category per day — e.g. one peanut butter, one tuna pouch, one
   * protein powder. Set whenever another food of the same type exists
   * in the pool; omit for foods that have no same-type competitor.
   */
  category?: FoodCategory;
  /**
   * Self-imposed minimum quantity (in `serving.unitLabel`) when this food
   * appears in a meal at all. Captures rules like "if chicken shows up,
   * it's at least 200g" so the constraint travels with the food rather
   * than living in plan-level prose. The optimizer reads this when
   * deciding feasible per-meal serving sizes.
   */
  minServingAmountPerMeal?: number;
  /**
   * Self-imposed maximum quantity (in `serving.unitLabel`) when this food
   * appears in a meal. Mirror of `minServingAmountPerMeal` — use for caps
   * like "no more than 32g of peanut butter per meal." The optimizer will
   * not allocate more than this in any single meal.
   */
  maxServingAmountPerMeal?: number;
  /**
   * Self-imposed maximum quantity (in `serving.unitLabel`) for this food
   * across the entire day. Use for caps like "no more than 50g of peanut
   * butter total per day." The optimizer will not allocate more than this
   * in the daily total. Combine with `maxServingAmountPerMeal` to constrain
   * both per-meal and per-day. A value of 0 disables the food entirely.
   */
  maxServingAmountPerPlan?: number;
  /**
   * Self-imposed minimum quantity (in `serving.unitLabel`) for this food
   * across the entire day.
   */
  minServingAmountPerPlan?: number;
  /**
   * The step-size of a serving amount if used in a meal. For example, if a food's serving
   * amount is 200g and `allowedStepServingAmountPerMeal` is 50g, then valid meal quantities
   * for that food are 0g, 50g, 100g, 150g, 200g, 250g, etc. This must be taken into account within
   * the constrains of `minServingAmountPerMeal` and `maxServingAmountPerMeal` if those are set.
   */
  allowedStepServingAmountPerMeal?: number;
  /**
   * Meal slots this food must not be placed in when the allocator
   * distributes portions across the day. Use for foods that are
   * inappropriate for certain feeding slots regardless of macro fit —
   * e.g. a 200g chicken serving is too substantial for a quick
   * pre-workout or break feeding. Meals with no `name` or with a name
   * not in this list remain eligible.
   */
  excludedMealNames?: MealName[];
}

/** The current diet phase, which drives macro priorities and scoring weights in the optimizer. */
export enum DietPhase {
  Cutting = 'Cutting',
  Bulking = 'Bulking',
  Maintenance = 'Maintenance'
}

/**
 * Type guard for `DietPhase` — true when the value is a valid enum member,
 * letting callers narrow from `unknown` (e.g. parsed JSON) without casts.
 *
 * @param value
 */
export const isDietPhase = (value: unknown): value is DietPhase =>
  typeof value === 'string' && value in DietPhase;

/**
 * The type of day the plan is created for. This is arbitrary and can be basically whatever
 * the plan template wants to be named.
 */
export enum DayType {
  Training = 'Training',
  LightCamping = 'LightCamping',
  NonTraining = 'NonTraining',
  NonTrainingWorkday = 'NonTrainingWorkday'
}

/**
 * Type guard for `DayType` — true when the value is a valid enum member,
 * letting callers narrow from `unknown` (e.g. parsed JSON) without casts.
 *
 * @param value
 */
export const isDayType = (value: unknown): value is DayType =>
  typeof value === 'string' && value in DayType;

/**
 * Human-facing display name for each `DayType`. Used by the day-type tab
 * strip and the variant section header.
 */
export const DAY_TYPE_LABEL: Record<DayType, string> = {
  [DayType.Training]: 'Training Day',
  [DayType.LightCamping]: 'Light Camping',
  [DayType.NonTraining]: 'Non-Training Day',
  [DayType.NonTrainingWorkday]: 'Non-Training Workday'
};

/**
 * Daily activity descriptor for a plan. Selects the plan's row in the RP
 * Table 10.1 maintenance lookup, and so its calorie target, and drives the
 * carb multiplier in the Maintenance branch of
 * `nutritionPlanCalculator.computeTargets`.
 */
export enum ActivityLevel {
  NonTraining = 'NonTraining',
  Light = 'Light',
  Moderate = 'Moderate',
  Hard = 'Hard'
}

/**
 * Groups of mutually exclusive foods: the optimizer will pick at most one
 * food from each category per day. Assign a category to a food whenever
 * another food of the same type exists in the pool.
 */
export enum FoodCategory {
  CannedVegetable = 'CannedVegetable',
  PeanutButter = 'PeanutButter',
  ProteinBar = 'ProteinBar',
  ProteinPowder = 'ProteinPowder',
  TunaPouch = 'TunaPouch'
}

/**
 * Type guard for `FoodCategory` — true when the value is a valid enum member.
 *
 * @param value
 */
export const isFoodCategory = (value: unknown): value is FoodCategory =>
  typeof value === 'string' && value in FoodCategory;

/**
 * How a custom override pins a food's daily quantity. `Minimum` requires at
 * least the configured amount and lets the optimizer use more; `Exact` pins
 * the daily total to the amount (floor and ceiling both set to it); `Maximum`
 * caps the daily total at the amount without requiring any of it (ceiling set
 * to the amount, floor left at the food's base minimum).
 */
export enum FoodOverrideMode {
  Minimum = 'Minimum',
  Exact = 'Exact',
  Maximum = 'Maximum'
}

/**
 * Type guard for `FoodOverrideMode` — true when the value is a valid enum
 * member, letting `localStorage` validation narrow from `unknown`.
 *
 * @param value
 */
export const isFoodOverrideMode = (value: unknown): value is FoodOverrideMode =>
  typeof value === 'string' && value in FoodOverrideMode;

/**
 * Canonical name of a meal slot in a plan. Used wherever code needs to
 * identify a specific feeding (e.g. the optimizer's pre-workout carb
 * cluster, a food's `excludedMealNames`). The display string for each
 * value lives in `MEAL_NAME_LABEL` — keep enum values PascalCase so the
 * JSON storage stays type-safe.
 */
export enum MealName {
  Breakfast = 'Breakfast',
  Break = 'Break',
  Lunch = 'Lunch',
  PreWorkout = 'PreWorkout',
  AfternoonSnack = 'AfternoonSnack',
  Dinner = 'Dinner',
  Meal1 = 'Meal1',
  Meal2 = 'Meal2',
  Meal3 = 'Meal3'
}

/**
 * Human-facing display string for each `MealName`. The printer and
 * `VariantTable` use this so the UI can render "Pre-workout" while the
 * code references `MealName.PreWorkout`.
 */
export const MEAL_NAME_LABEL: Record<MealName, string> = {
  [MealName.Breakfast]: 'Breakfast',
  [MealName.Break]: 'Break',
  [MealName.Lunch]: 'Lunch',
  [MealName.PreWorkout]: 'Pre-workout',
  [MealName.AfternoonSnack]: 'Afternoon snack',
  [MealName.Dinner]: 'Dinner',
  [MealName.Meal1]: 'Meal 1',
  [MealName.Meal2]: 'Meal 2',
  [MealName.Meal3]: 'Meal 3'
};

/**
 * A serving of a food inside a meal. `quantity` is expressed in the food's
 * `serving.unitLabel`. `amountDisplay` overrides the rendered amount text
 * when the default `${quantity}${unitLabel}` is not descriptive enough
 * (e.g. `1 tbsp (16g)`).
 */
export interface MealItem {
  food: Food;
  quantity: number;
  amountDisplay?: string;
  optional?: boolean;
  optionalLabel?: string;
}

/**
 * Macro totals for a serving, meal, day, or target. All values are in
 * their natural unit (kcal for calories, grams for the rest).
 */
export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Hard minimums (grams) for each macro the day must clear. Zero means no
 * floor applies in this phase. Drives the heavy `belowFloor` penalty in
 * `macroScorer.score` so the optimizer treats falling below as much worse
 * than missing the calorie target.
 */
export interface MacroFloors {
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * One feeding window within a plan. `name` doubles as the prefix for the
 * total row (`${name} total`). When `name` is omitted no total row is
 * rendered, but the meal's items still contribute to the day total.
 */
export interface Meal {
  time: string;
  name?: MealName;
  totalLabelSuffix?: string;
  items: MealItem[];
  /**
   * Relative calorie share for this meal during allocation. Defaults to 1.0.
   * The allocator picks the meal with the lowest `currentCalories / weight`,
   * so a meal with weight 1.2 ends up ~20% heavier than the others, and a
   * meal with weight 0.7 ~30% lighter. Hard per-food per-meal caps and the
   * carb-heavy pre-workout preference still apply on top.
   */
  calorieShareWeight?: number;
}

/**
 * Aggregated quantity of a single food across every meal in a plan,
 * expressed in the food's reference `serving.unitLabel`.
 */
export interface FoodTotal {
  food: Food;
  quantity: number;
}

/**
 * A complete daily nutrition plan: the ordered meals plus the phase and
 * activity level its macros are sized from, and an optional notes paragraph
 * rendered below the table.
 *
 * Bodyweight and the calorie target are deliberately absent: both are
 * measurements-in-disguise, derived from the weight log's trend bodyweight
 * by `nutritionPlanCalculator.computeTargets` rather than restated by hand
 * on every plan.
 */
export interface NutritionPlan {
  id: string;
  title: string;
  phase: DietPhase;
  /** Daily activity descriptor; selects the plan's RP maintenance row. */
  activityLevel: ActivityLevel;
  /**
   * Foods that must not appear in this plan when the optimizer selects from
   * the full food pool. Authored on templates for foods that are intentionally
   * off the table (e.g. the canned veggies kept out of every bulking variant);
   * variant resolution folds these into each food's effective daily ceiling.
   */
  excludedFoods?: Food[];
  meals: Meal[];
  notes?: string;
  /**
   * ISO timestamp set on the hand-authored template in `planTemplates.ts`
   * (e.g. the date the template was last edited). It flows through the
   * runtime optimizer unchanged onto the rendered variant.
   */
  lastUpdatedAt: string;
}

/**
 * Everything the nutrition route persists between sessions: the per-(phase ×
 * day-type) swap toggles, the active phase tab, and the active day-type tab.
 * One key, one shape, one read/write.
 */
export type NutritionViewState = {
  swapStates: AllNutritionSwapStates;
  activePhase: DietPhase;
  activeDayType: DayType;
};

/**
 * Full swap-state tree across every (phase × day-type). Keeping per-pair
 * state means editing one combination's toggles never disturbs another's
 * cached variants.
 */
export type AllNutritionSwapStates = Record<DietPhase, Record<DayType, NutritionSwapState>>;

/**
 * Per-(phase × day-type) swap state. `optionalFoods` is keyed by `food.id`
 * with `true` meaning the food is included; `categoryFoods` is keyed by the
 * `FoodCategory` enum value with the value being the selected food's `id`;
 * `overrides` is keyed by `food.id` with a custom daily-amount pin that takes
 * precedence over the other two.
 */
export type NutritionSwapState = {
  optionalFoods: Record<string, boolean>;
  categoryFoods: Partial<Record<FoodCategory, string>>;
  overrides: Record<string, FoodOverride>;
};

/**
 * A user-authored pin on one food's daily total, layered on top of the
 * template toggles. `Minimum` requires at least `amount`; `Exact` pins the
 * daily total to exactly `amount`; `Maximum` caps the daily total at `amount`
 * without requiring any of it. An override always wins over the optional-food
 * and category selections for the same food.
 */
export type FoodOverride = {
  mode: FoodOverrideMode;
  amount: number;
};

/**
 * One 7-day rolling window from the weight log with its average computed.
 */
export type WeightTrendBucket = {
  startDate: string;
  endDate: string;
  entries: WeightEntry[];
  averageLb: number;
};

/**
 * Per-activity-level calorie reference at a given bodyweight: maintenance
 * from RP Table 10.1, plus phase-adjusted cut and bulk targets via the
 * 3,500-cal rule.
 */
export type CalorieTargetsRow = {
  activityLevel: ActivityLevel;
  maintenance: number;
  cut: number;
  bulk: number;
};

/**
 * One (phase × day-type) template's resolved calorie target, alongside the
 * raw RP figure it came from so a caller can show where `MIN_CALORIE_TARGET`
 * took over.
 */
export type TemplateAnalysisRow = {
  phase: DietPhase;
  dayType: DayType;
  activityLevel: ActivityLevel;
  calorieTarget: number;
  rawCalorieTarget: number;
};

/**
 * Type guard for a non-null, non-array object, so untrusted values (e.g.
 * parsed JSON) can be read field by field.
 *
 * @param value
 */
export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
