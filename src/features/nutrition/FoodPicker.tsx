import { lazy, Suspense, useRef, useState } from 'react';
import { Barcode, ChevronLeft, Search, Star } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Spinner } from '@astryxdesign/core/Spinner';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { useUndo } from '../../shared/undo';
import { newId } from '../fitness/lib';
import { type Food, type FoodItem, formatGrams, formatKcal, formatMacros, itemOf, type Nutrients } from './lib';
import { lookupBarcode, searchFoods } from './off';
import { deleteFood, getFood, saveFood, useFoods } from './store';

const Scanner = lazy(() => import('./Scanner'));

const EMPTY: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
const FIELDS: { key: keyof Nutrients; label: string; max: number }[] = [
  { key: 'kcal', label: 'Kalorien (kcal)', max: 900 },
  { key: 'protein', label: 'Eiweiß (g)', max: 100 },
  { key: 'carbs', label: 'Kohlenhydrate (g)', max: 100 },
  { key: 'fat', label: 'Fett (g)', max: 100 },
];

function NutrientFields({ value, onChange, isTotal }: { value: Nutrients; onChange: (n: Nutrients) => void; isTotal?: boolean }) {
  return (
    <div className="nutrient-grid">
      {FIELDS.map(({ key, label, max }) => (
        <NumberInput
          key={key}
          label={label}
          value={value[key]}
          min={0}
          max={isTotal ? 9999 : max}
          formatValue={formatDecimal}
          onFocus={selectAll}
          onChange={(v) => onChange({ ...value, [key]: v })}
        />
      ))}
    </div>
  );
}

function BackRow({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <HStack gap={2} align="center">
      <IconButton label="Zurück zur Liste" variant="ghost" icon={<ChevronLeft size={18} />} onClick={onBack} />
      <Text weight="semibold">{title}</Text>
    </HStack>
  );
}

/** Values per 100 g, for own foods and for correcting products. */
function FoodForm({ food, note, onSave, onDelete }: { food: Food; note?: string; onSave: (f: Food) => void; onDelete?: () => void }) {
  const [name, setName] = useState(food.name);
  const [per100, setPer100] = useState(food.per100);
  const [portion, setPortion] = useState(food.portion ?? 100);
  return (
    <VStack gap={4}>
      {note && <Banner status="info" title={note} />}
      <TextInput label="Name" value={name} onChange={setName} />
      <Text type="supporting" size="sm">Werte pro 100 g oder 100 ml, wie auf der Packung</Text>
      <NutrientFields value={per100} onChange={setPer100} />
      <NumberInput label="Übliche Portion (g oder ml)" value={portion} min={1} max={5000} formatValue={formatDecimal} onFocus={selectAll} onChange={setPortion} />
      <Button label="Speichern" variant="primary" width="100%" isDisabled={!name.trim()} onClick={() => onSave({ ...food, name: name.trim(), per100, portion })} />
      {onDelete && <Button label="Lebensmittel löschen" variant="ghost" width="100%" onClick={onDelete} />}
    </VStack>
  );
}

function AmountForm({ food, onAdd, onEdit }: { food: Food; onAdd: (grams: number, isFavorite: boolean) => void; onEdit: () => void }) {
  const [grams, setGrams] = useState(food.lastGrams ?? food.portion ?? 100);
  const [isFavorite, setFavorite] = useState(food.isFavorite ?? false);
  const { nutrients } = itemOf(food, grams);
  const presets = [...new Set([food.portion, 100, food.lastGrams].filter((g): g is number => !!g))].sort((a, b) => a - b);
  return (
    <VStack gap={4}>
      <HStack gap={2} align="center">
        <div className="card-title">
          <Text weight="semibold">{food.name}</Text>
          <Text type="supporting" size="sm">{food.brand ? `${food.brand} · ` : ''}{formatKcal(food.per100.kcal)} pro 100 g</Text>
        </div>
        <IconButton
          label={isFavorite ? 'Kein Favorit mehr' : 'Als Favorit merken'}
          variant="ghost"
          icon={<Star size={18} fill={isFavorite ? 'currentColor' : 'none'} />}
          onClick={() => setFavorite(!isFavorite)}
        />
      </HStack>
      <NumberInput label="Menge (g oder ml)" size="lg" value={grams} min={1} max={5000} formatValue={formatDecimal} onFocus={selectAll} onChange={setGrams} />
      <HStack gap={2} wrap="wrap">
        {presets.map((g) => <Button key={g} label={g === food.portion ? `Portion (${formatGrams(g)})` : formatGrams(g)} size="sm" onClick={() => setGrams(g)} />)}
      </HStack>
      <Card padding={3}>
        <VStack gap={0.5}>
          <Text weight="semibold">{formatKcal(nutrients.kcal)}</Text>
          <Text type="supporting" size="sm">{formatMacros(nutrients)}</Text>
        </VStack>
      </Card>
      <Button label="Hinzufügen" variant="primary" width="100%" onClick={() => onAdd(grams, isFavorite)} />
      <Button label="Werte korrigieren" variant="ghost" width="100%" onClick={onEdit} />
    </VStack>
  );
}

function QuickForm({ onAdd }: { onAdd: (item: FoodItem) => void }) {
  const [name, setName] = useState('');
  const [nutrients, setNutrients] = useState(EMPTY);
  return (
    <VStack gap={4}>
      <TextInput label="Was war es?" value={name} onChange={setName} placeholder="z. B. Pizza im Restaurant" hasAutoFocus />
      <NutrientFields value={nutrients} onChange={setNutrients} isTotal />
      <Text type="supporting" size="sm">Nur die Kalorien sind nötig, der Rest ist optional.</Text>
      <Button label="Hinzufügen" variant="primary" width="100%" isDisabled={nutrients.kcal <= 0} onClick={() => onAdd({ name: name.trim() || 'Schnelleintrag', nutrients })} />
    </VStack>
  );
}

function CodeInput({ onCode }: { onCode: (code: string) => void }) {
  const [code, setCode] = useState('');
  const isValid = /^\d{8,14}$/.test(code.trim());
  return (
    <HStack gap={2} align="end">
      <TextInput label="Oder Nummer eintippen" value={code} onChange={setCode} inputMode="numeric" width="100%" onEnter={() => isValid && onCode(code.trim())} />
      <Button label="Suchen" style={{ flexShrink: 0 }} isDisabled={!isValid} onClick={() => onCode(code.trim())} />
    </HStack>
  );
}

export function FoodRow({ title, detail, onClick, action }: { title: string; detail: string; onClick: () => void; action?: React.ReactNode }) {
  return (
    <div className="food-row">
      <button type="button" onClick={onClick}>
        <Text size="sm" weight="semibold" maxLines={1}>{title}</Text>
        <Text type="supporting" size="xsm" maxLines={1}>{detail}</Text>
      </button>
      {action}
    </div>
  );
}

const foodDetail = (f: Food) => `${f.brand ? `${f.brand} · ` : ''}${formatKcal(f.per100.kcal)} pro 100 g`;

type Mode =
  | { type: 'list' } | { type: 'scan' } | { type: 'quick' } | { type: 'loading' }
  | { type: 'amount'; food: Food } | { type: 'form'; food: Food; note?: string };

interface Props {
  onPick: (item: FoodItem) => void;
  /** Extra content above the foods, filtered by the same search text. */
  renderTop?: (query: string) => React.ReactNode;
  startsWithScan?: boolean;
}

/** Finds a food (device, online, barcode, own, plain calories) and an amount. */
export function FoodPicker({ onPick, renderTop, startsWithScan }: Props) {
  const showUndo = useUndo();
  const foods = useFoods();
  const [mode, setMode] = useState<Mode>({ type: startsWithScan ? 'scan' : 'list' });
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState<Food[] | 'loading'>();
  const [error, setError] = useState<string>();
  const latest = useRef(0);
  if (!foods) return null;

  const toList = () => setMode({ type: 'list' });
  const newFood = (over: Partial<Food> = {}): Food => ({ id: newId('f'), name: query.trim(), per100: EMPTY, ...over });

  const search = async () => {
    if (!query.trim()) return;
    const id = ++latest.current;
    setError(undefined);
    setOnline('loading');
    try {
      const found = await searchFoods(query);
      if (id === latest.current) setOnline(found);
    } catch (e) {
      if (id !== latest.current) return;
      setOnline(undefined);
      setError((e as Error).message);
    }
  };

  const openCode = async (code: string) => {
    const id = ++latest.current;
    setError(undefined);
    setMode({ type: 'loading' });
    try {
      // The copy on the device wins: it may hold corrected values, and it works offline.
      const known = await getFood(`off_${code}`);
      const found = known ? { food: known, isComplete: true } : await lookupBarcode(code);
      if (id !== latest.current) return;
      if (found?.isComplete) setMode({ type: 'amount', food: found.food });
      else {
        setMode({
          type: 'form',
          food: found?.food ?? newFood({ id: `off_${code}`, name: '' }),
          note: found ? 'Hier fehlen Angaben. Ergänze sie von der Packung.' : 'Dieses Produkt ist noch nicht bekannt. Trag es einmal ein, danach findet der Scanner es.',
        });
      }
    } catch (e) {
      if (id !== latest.current) return;
      setError((e as Error).message);
      toList();
    }
  };

  const add = async (food: Food, grams: number, isFavorite: boolean) => {
    await saveFood({ ...food, isFavorite, lastGrams: grams, lastUsed: Date.now() });
    onPick(itemOf(food, grams));
    setQuery('');
    setOnline(undefined);
    toList();
  };

  if (mode.type === 'loading') return <HStack justify="center"><Spinner label="Produkt wird gesucht" /></HStack>;
  if (mode.type === 'scan') {
    return (
      <VStack gap={4}>
        <BackRow title="Barcode scannen" onBack={toList} />
        <Suspense fallback={<HStack justify="center"><Spinner label="Scanner wird geladen" /></HStack>}>
          <Scanner onCode={(c) => void openCode(c)} />
        </Suspense>
        <CodeInput onCode={(c) => void openCode(c)} />
      </VStack>
    );
  }
  if (mode.type === 'quick') {
    return (
      <VStack gap={4}>
        <BackRow title="Nur Kalorien" onBack={toList} />
        <QuickForm onAdd={(item) => { onPick(item); toList(); }} />
      </VStack>
    );
  }
  if (mode.type === 'form') {
    const { food } = mode;
    return (
      <VStack gap={4}>
        <BackRow title="Lebensmittel" onBack={toList} />
        <FoodForm
          food={food}
          note={mode.note}
          onSave={async (f) => {
            await saveFood(f);
            setMode({ type: 'amount', food: f });
          }}
          onDelete={foods.some((f) => f.id === food.id) ? async () => {
            showUndo(`${food.name} gelöscht`, await deleteFood(food.id));
            toList();
          } : undefined}
        />
      </VStack>
    );
  }
  if (mode.type === 'amount') {
    return (
      <VStack gap={4}>
        <BackRow title="Menge" onBack={toList} />
        <AmountForm food={mode.food} onAdd={(g, fav) => void add(mode.food, g, fav)} onEdit={() => setMode({ type: 'form', food: mode.food })} />
      </VStack>
    );
  }

  const needle = query.trim().toLowerCase();
  const local = foods.filter((f) => `${f.name} ${f.brand ?? ''}`.toLowerCase().includes(needle));
  const localIds = new Set(foods.map((f) => f.id));
  return (
    <VStack gap={4}>
      <TextInput
        label="Suchen"
        isLabelHidden
        type="search"
        placeholder="Lebensmittel oder Mahlzeit"
        value={query}
        hasClear
        enterKeyHint="search"
        onChange={(v) => { setQuery(v); setOnline(undefined); }}
        onEnter={() => void search()}
      />
      <div className="picker-actions">
        <Button label="Scannen" icon={<Barcode size={16} />} onClick={() => setMode({ type: 'scan' })} />
        <Button label="Eigenes" onClick={() => setMode({ type: 'form', food: newFood() })} />
        <Button label="Nur kcal" onClick={() => setMode({ type: 'quick' })} />
      </div>
      {error && <Banner status="error" title={error} isDismissable onDismiss={() => setError(undefined)} />}
      {renderTop?.(needle)}
      {local.length > 0 && (
        <VStack gap={2}>
          <Text type="supporting" size="sm">Deine Lebensmittel</Text>
          {local.slice(0, 30).map((f) => (
            <FoodRow key={f.id} title={`${f.isFavorite ? '★ ' : ''}${f.name}`} detail={foodDetail(f)} onClick={() => setMode({ type: 'amount', food: f })} />
          ))}
        </VStack>
      )}
      {needle && !online && <Button label={`„${query.trim()}“ online suchen`} icon={<Search size={16} />} width="100%" onClick={() => void search()} />}
      {online === 'loading' && <HStack justify="center"><Spinner label="Suche läuft" /></HStack>}
      {Array.isArray(online) && (
        <VStack gap={2}>
          <Text type="supporting" size="sm">Open Food Facts</Text>
          {online.length === 0 && <Text>Nichts gefunden. Leg es über „Eigenes“ selbst an.</Text>}
          {online.filter((f) => !localIds.has(f.id)).map((f) => (
            <FoodRow key={f.id} title={f.name} detail={foodDetail(f)} onClick={() => setMode({ type: 'amount', food: f })} />
          ))}
        </VStack>
      )}
      <Text type="supporting" size="xsm" justify="center">
        Produktdaten: <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> (ODbL), von Freiwilligen gepflegt
      </Text>
    </VStack>
  );
}
