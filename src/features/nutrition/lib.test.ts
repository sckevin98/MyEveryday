import { describe, expect, test } from 'vitest';
import {
  type DiaryEntry, estimateGoal, type Food, goalFor, itemOf, type Meal, nutritionDays, scaleItems, sortFoods,
  suggestedMeals, sumNutrients, withGoal, withGrams,
} from './lib.ts';
import { parseProduct } from './off.ts';

const quark: Food = { id: 'q', name: 'Magerquark', per100: { kcal: 66, protein: 12, carbs: 4, fat: 0.2 } };
const entry = (over: Partial<DiaryEntry>): DiaryEntry => ({
  id: 'e', date: '2026-12-24', slot: 'breakfast', createdAt: 0, ...itemOf(quark, 500), ...over,
});

describe('amounts', () => {
  test('nutrients follow the amount', () => {
    const item = itemOf(quark, 250);
    expect(item.nutrients).toEqual({ kcal: 165, protein: 30, carbs: 10, fat: 0.5 });
    expect(withGrams(item, 500).nutrients.kcal).toBe(330);
    expect(withGrams(item, 0)).toBe(item);
  });
  test('scaling a meal keeps items without an amount', () => {
    const items = [itemOf(quark, 100), { name: 'Kuchen', nutrients: { kcal: 400, protein: 0, carbs: 0, fat: 0 } }];
    const half = scaleItems(items, 0.5);
    expect(half.map((i) => i.grams)).toEqual([50, undefined]);
    expect(sumNutrients(half).kcal).toBe(233);
  });
});

describe('sorting', () => {
  test('favorites first, then recent', () => {
    const f = (id: string, over: Partial<Food>) => ({ ...quark, id, ...over });
    expect(sortFoods([f('old', { lastUsed: 1 }), f('new', { lastUsed: 5 }), f('fav', { isFavorite: true })]).map((x) => x.id)).toEqual(['fav', 'new', 'old']);
  });
  test('an empty slot suggests its own meals and unused ones', () => {
    const m = (id: string, over: Partial<Meal>): Meal => ({ id, name: id, items: [], createdAt: 0, ...over });
    const meals = [m('lunch', { lastSlot: 'lunch', lastUsed: 9 }), m('unused', { createdAt: 1 }), m('oats', { lastSlot: 'breakfast', lastUsed: 5 })];
    expect(suggestedMeals(meals, 'breakfast').map((x) => x.id)).toEqual(['oats', 'unused']);
  });
});

describe('goals', () => {
  const goals = [{ from: '2026-12-01', kcal: 2000, protein: 60 }, { from: '2026-12-20', kcal: 2200, protein: 100 }];
  test('the goal valid on that day counts', () => {
    expect(goalFor(goals, '2026-12-19')?.protein).toBe(60);
    expect(goalFor(goals, '2026-12-20')?.protein).toBe(100);
    expect(goalFor(goals, '2026-11-30')).toBeUndefined();
    expect(withGoal(goals, { from: '2026-12-20', kcal: 1, protein: 1 })).toHaveLength(2);
  });
  test('XP days: two slots make a logged day, protein needs a goal', () => {
    expect(nutritionDays([entry({})], goals)).toEqual([{ date: '2026-12-24', isLogged: false, isProteinMet: false }]);
    expect(nutritionDays([entry({}), entry({ slot: 'dinner' })], goals)).toEqual([{ date: '2026-12-24', isLogged: true, isProteinMet: true }]);
    expect(nutritionDays([entry({}), entry({ slot: 'dinner' })], [])[0].isProteinMet).toBe(false);
  });
  test('estimate follows Mifflin-St Jeor and has a floor', () => {
    expect(estimateGoal({ isMale: true, kg: 80, cm: 180, age: 30, activity: 1.55, aim: 0 })).toEqual({ kcal: 2750, protein: 130 });
    expect(estimateGoal({ isMale: false, kg: 40, cm: 145, age: 80, activity: 1.2, aim: -300 }).kcal).toBe(1200);
  });
});

describe('Open Food Facts', () => {
  test('product with a German name and tagged brand', () => {
    const r = parseProduct({
      code: '1', product_name: 'Quark', product_name_de: 'Magerquark', brands: ['xx:gut_bio'], serving_quantity: '250',
      nutriments: { 'energy-kcal_100g': 66, proteins_100g: 12, carbohydrates_100g: 4, fat_100g: 0.2 },
    });
    expect(r).toEqual({
      isComplete: true,
      food: { id: 'off_1', name: 'Magerquark', brand: 'gut bio', portion: 250, per100: { kcal: 66, protein: 12, carbs: 4, fat: 0.2 } },
    });
  });
  test('falls back to kJ and flags missing values', () => {
    const r = parseProduct({ code: '2', product_name: 'X', brands: 'A,B', nutriments: { energy_100g: 418.4 } });
    expect(r?.food.per100.kcal).toBe(100);
    expect(r?.food.brand).toBe('A');
    expect(r?.isComplete).toBe(false);
  });
});
