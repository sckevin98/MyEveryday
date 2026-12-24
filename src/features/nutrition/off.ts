// Open Food Facts client. Limits per IP: 15 product reads and 10 searches a minute,
// so searches run on submit only, never while typing.
import type { Food } from './lib.ts';

const FIELDS = 'code,product_name,product_name_de,brands,serving_quantity,nutriments';

export interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_de?: string;
  /** Comma separated from the product API, tagged like "xx:some_brand" from the search. */
  brands?: string | string[];
  serving_quantity?: number | string;
  nutriments?: Record<string, number | string | undefined>;
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number.parseFloat(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** `isComplete` is false when volunteers left out the name, energy or a macro. */
export function parseProduct(p: OffProduct): { food: Food; isComplete: boolean } | null {
  if (!p.code) return null;
  const n = p.nutriments ?? {};
  const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g']);
  const kcal = num(n['energy-kcal_100g']) ?? (kj === undefined ? undefined : kj / 4.184);
  const protein = num(n.proteins_100g);
  const carbs = num(n.carbohydrates_100g);
  const fat = num(n.fat_100g);
  const name = (p.product_name_de || p.product_name || '').trim();
  const brand = (Array.isArray(p.brands) ? p.brands : (p.brands ?? '').split(','))[0]?.replace(/^[a-z]{2}:/, '').replace(/[_-]/g, ' ').trim();
  const portion = num(p.serving_quantity);
  return {
    isComplete: !!name && [kcal, protein, carbs, fat].every((v) => v !== undefined),
    food: {
      id: `off_${p.code}`,
      name,
      ...(brand && { brand }),
      ...(portion && { portion }),
      per100: { kcal: Math.round(kcal ?? 0), protein: protein ?? 0, carbs: carbs ?? 0, fat: fat ?? 0 },
    },
  };
}

async function getJson(url: string): Promise<{ status: number; json: unknown }> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  } catch {
    throw new Error('Open Food Facts ist nicht erreichbar. Bist du online?');
  }
  if (res.status === 404) return { status: 404, json: null };
  if (res.status === 429) throw new Error('Zu viele Anfragen. Warte kurz und versuch es noch mal.');
  if (!res.ok) throw new Error('Open Food Facts antwortet gerade nicht. Versuch es später noch mal.');
  return { status: res.status, json: await res.json() };
}

/** Null when the barcode is unknown. */
export async function lookupBarcode(code: string) {
  const { json } = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  const product = (json as { product?: OffProduct } | null)?.product;
  return product ? parseProduct({ ...product, code }) : null;
}

/** Complete products only. */
export async function searchFoods(query: string): Promise<Food[]> {
  // The search has its own query syntax; plain words are all we want.
  const words = query.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (!words) return [];
  const { json } = await getJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(words)}&langs=de&page_size=25&fields=${FIELDS}`);
  const hits = (json as { hits?: OffProduct[] } | null)?.hits ?? [];
  return hits.flatMap((h) => {
    const parsed = parseProduct(h);
    return parsed?.isComplete ? [parsed.food] : [];
  });
}
