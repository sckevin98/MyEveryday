import { useState } from 'react';
import { BookmarkPlus, ChevronLeft, ChevronRight, Pencil, Plus, Target } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { type DateKey, keyToDate, todayKey } from '../habits/lib';
import { shiftDay } from '../planner/lib';
import { FoodPicker, FoodRow } from './FoodPicker';
import { GoalsDialog } from './GoalsDialog';
import {
  type DiaryEntry, type FoodItem, formatGrams, formatInt, formatKcal, formatMacros, type Goal, goalFor, type Meal,
  type Slot, SLOTS, suggestedMeals, sumNutrients, withGrams,
} from './lib';
import { MealEditor } from './MealEditor';
import { deleteEntry, logItems, logMeal, updateEntry, useDiary, useGoals, useMeals } from './store';

type MealDraft = { id?: string; name: string; items: FoodItem[] };

const mealDetail = (m: Meal) => `${formatKcal(sumNutrients(m.items).kcal)} · ${m.items.map((i) => i.name).join(', ')}`;

function Summary({ entries, goal, onEditGoal }: { entries: DiaryEntry[]; goal?: Goal; onEditGoal: () => void }) {
  const total = sumNutrients(entries);
  if (!goal) {
    return (
      <Card padding={4}>
        <HStack justify="between" align="center" gap={3}>
          <div className="card-title">
            <Text weight="semibold">{formatKcal(total.kcal)}</Text>
            <Text type="supporting" size="sm">{formatMacros(total)}</Text>
          </div>
          <Button label="Ziele festlegen" size="sm" onClick={onEditGoal} />
        </HStack>
      </Card>
    );
  }
  const left = goal.kcal - total.kcal;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack justify="between" align="center" gap={2}>
          <div className="card-title">
            <Heading level={2}>{formatInt(total.kcal)} / {formatKcal(goal.kcal)}</Heading>
            <Text type="supporting" size="sm">{left >= 0 ? `${formatKcal(left)} übrig` : `${formatKcal(-left)} über dem Ziel`}</Text>
          </div>
          <IconButton label="Ziele ändern" variant="ghost" icon={<Target size={18} />} onClick={onEditGoal} />
        </HStack>
        <ProgressBar label="Kalorien" isLabelHidden value={Math.min(total.kcal, goal.kcal)} max={goal.kcal} />
        <ProgressBar
          label="Eiweiß"
          value={Math.min(total.protein, goal.protein)}
          max={goal.protein}
          hasValueLabel
          formatValueLabel={() => `${formatInt(total.protein)} / ${goal.protein} g`}
          variant={total.protein >= goal.protein ? 'success' : 'accent'}
        />
        <Text type="supporting" size="sm">Kohlenhydrate {formatInt(total.carbs)} g · Fett {formatInt(total.fat)} g</Text>
      </VStack>
    </Card>
  );
}

function SlotCard({ slot, label, date, entries, yesterday, meals, onAdd, onEdit, onSaveMeal }: {
  slot: Slot;
  label: string;
  date: DateKey;
  entries: DiaryEntry[];
  yesterday: DiaryEntry[];
  meals: Meal[];
  onAdd: () => void;
  onEdit: (e: DiaryEntry) => void;
  onSaveMeal: () => void;
}) {
  const isEmpty = entries.length === 0;
  const suggestions = isEmpty ? suggestedMeals(meals, slot) : [];
  return (
    <Card padding={3}>
      <VStack gap={2}>
        <HStack gap={2} align="center">
          <div className="card-title">
            <Text weight="semibold">{label}</Text>
            {!isEmpty && <Text type="supporting" size="xsm">{formatKcal(sumNutrients(entries).kcal)} · {formatMacros(sumNutrients(entries))}</Text>}
          </div>
          {!isEmpty && <IconButton label={`${label} als Mahlzeit speichern`} variant="ghost" icon={<BookmarkPlus size={18} />} onClick={onSaveMeal} />}
          <IconButton label={`${label} hinzufügen`} icon={<Plus size={18} />} onClick={onAdd} />
        </HStack>
        {entries.map((e) => (
          <FoodRow
            key={e.id}
            title={e.name}
            detail={`${e.grams ? `${formatGrams(e.grams)} · ` : ''}${formatKcal(e.nutrients.kcal)}`}
            onClick={() => onEdit(e)}
          />
        ))}
        {(suggestions.length > 0 || (isEmpty && yesterday.length > 0)) && (
          <HStack gap={2} wrap="wrap">
            {suggestions.map((m) => (
              <Button key={m.id} label={`${m.name} eintragen`} size="sm" icon={<Plus size={14} />} onClick={() => void logMeal(date, slot, m)}>
                {m.name}
              </Button>
            ))}
            {isEmpty && yesterday.length > 0 && (
              <Button label={`${label} wie am Vortag`} size="sm" variant="ghost" onClick={() => void logItems(date, slot, yesterday)}>Wie am Vortag</Button>
            )}
          </HStack>
        )}
      </VStack>
    </Card>
  );
}

function AddDialog({ date, slot, meals, onClose }: { date: DateKey; slot: Slot; meals: Meal[]; onClose: () => void }) {
  const [added, setAdded] = useState(0);
  const [portion, setPortion] = useState<Meal>();
  const [factor, setFactor] = useState('1');
  const label = SLOTS.find((s) => s.id === slot)?.label;
  const log = async (meal: Meal, f: number) => {
    await logMeal(date, slot, meal, f);
    onClose();
  };

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen">
      <DialogHeader title={label} onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        {portion ? (
          <VStack gap={4}>
            <Text weight="semibold">{portion.name}</Text>
            <SegmentedControl label="Portion" value={factor} onChange={setFactor} layout="fill">
              {['0.5', '1', '1.5', '2'].map((f) => <SegmentedControlItem key={f} value={f} label={`${formatDecimal(Number(f))} x`} />)}
            </SegmentedControl>
            <Text>{formatKcal(sumNutrients(portion.items).kcal * Number(factor))}</Text>
            <Button label="Eintragen" variant="primary" width="100%" onClick={() => void log(portion, Number(factor))} />
            <Button label="Zurück" variant="ghost" width="100%" onClick={() => setPortion(undefined)} />
          </VStack>
        ) : (
          <FoodPicker
            onPick={(item) => {
              void logItems(date, slot, [item]);
              setAdded((n) => n + 1);
            }}
            renderTop={(needle) => {
              const shown = meals.filter((m) => m.name.toLowerCase().includes(needle));
              return shown.length > 0 && (
                <VStack gap={2}>
                  <Text type="supporting" size="sm">Deine Mahlzeiten</Text>
                  {shown.map((m) => (
                    <FoodRow
                      key={m.id}
                      title={m.name}
                      detail={mealDetail(m)}
                      onClick={() => { setFactor('1'); setPortion(m); }}
                      action={<IconButton label={`${m.name} eintragen`} variant="primary" size="sm" icon={<Plus size={16} />} onClick={() => void log(m, 1)} />}
                    />
                  ))}
                </VStack>
              );
            }}
          />
        )}
      </div>
      {added > 0 && (
        <div className="dialog-footer">
          <Text type="supporting">{added} hinzugefügt</Text>
          <Button label="Fertig" variant="primary" onClick={onClose} />
        </div>
      )}
    </Dialog>
  );
}

function EntryDialog({ entry, onClose }: { entry: DiaryEntry; onClose: () => void }) {
  const [draft, setDraft] = useState(entry);
  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen" purpose="form">
      <DialogHeader title={entry.name} onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        <VStack gap={4}>
          {draft.grams && (
            <NumberInput label="Menge (g oder ml)" size="lg" value={draft.grams} min={1} max={5000} formatValue={formatDecimal} onFocus={selectAll} onChange={(g) => setDraft((d) => withGrams(d, g))} />
          )}
          <Selector label="Mahlzeit" options={SLOTS.map((s) => ({ value: s.id, label: s.label }))} value={draft.slot} onChange={(v) => setDraft((d) => ({ ...d, slot: v as Slot }))} />
          <Card padding={3}>
            <VStack gap={0.5}>
              <Text weight="semibold">{formatKcal(draft.nutrients.kcal)}</Text>
              <Text type="supporting" size="sm">{formatMacros(draft.nutrients)}</Text>
            </VStack>
          </Card>
        </VStack>
      </div>
      <div className="dialog-footer">
        <Button label="Löschen" variant="destructive" clickAction={async () => { await deleteEntry(entry.id); onClose(); }} />
        <Button label="Speichern" variant="primary" clickAction={async () => { await updateEntry(draft); onClose(); }} />
      </div>
    </Dialog>
  );
}

function MealsView({ meals, onEdit }: { meals: Meal[]; onEdit: (m: MealDraft) => void }) {
  const create = () => onEdit({ name: '', items: [] });
  if (!meals.length) {
    return (
      <EmptyState
        title="Speichere, was du oft isst"
        description="Einmal zusammenstellen, danach mit einem Tipp eintragen."
        actions={<Button label="Neue Mahlzeit" variant="primary" onClick={create} />}
      />
    );
  }
  return (
    <Card padding={3}>
      <VStack gap={2}>
        {meals.map((m) => (
          <FoodRow
            key={m.id}
            title={m.name}
            detail={mealDetail(m)}
            onClick={() => onEdit(m)}
            action={<IconButton label={`${m.name} bearbeiten`} variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => onEdit(m)} />}
          />
        ))}
        <Button label="Neue Mahlzeit" icon={<Plus size={16} />} width="100%" onClick={create} />
      </VStack>
    </Card>
  );
}

export function NutritionScreen() {
  const today = todayKey();
  const toast = useToast();
  const [date, setDate] = useState(today);
  const [view, setView] = useState('diary');
  const [adding, setAdding] = useState<Slot>();
  const [editing, setEditing] = useState<DiaryEntry>();
  const [meal, setMeal] = useState<MealDraft>();
  const [isGoalOpen, setGoalOpen] = useState(false);
  const before = shiftDay(date, -1);
  const diary = useDiary(before, date);
  const meals = useMeals();
  const goals = useGoals();
  if (!diary || !meals || !goals) return null;

  const ofDay = diary.filter((e) => e.date === date);
  const goal = goalFor(goals, date);

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <div className="card-title">
          <Text type="supporting">{keyToDate(date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          <Heading level={1}>Kalorien</Heading>
        </div>
        {date !== today && <Button label="Heute" onClick={() => setDate(today)} />}
        <IconButton label="Tag zurück" icon={<ChevronLeft size={18} />} onClick={() => setDate(before)} />
        <IconButton label="Tag vor" icon={<ChevronRight size={18} />} isDisabled={date >= today} onClick={() => setDate(shiftDay(date, 1))} />
      </HStack>
      <SegmentedControl label="Ansicht" value={view} onChange={setView} layout="fill">
        <SegmentedControlItem value="diary" label="Tagebuch" />
        <SegmentedControlItem value="meals" label="Mahlzeiten" />
      </SegmentedControl>

      {view === 'meals' ? <MealsView meals={meals} onEdit={setMeal} /> : (
        <>
          <Summary entries={ofDay} goal={goal} onEditGoal={() => setGoalOpen(true)} />
          {SLOTS.map(({ id, label }) => {
            const entries = ofDay.filter((e) => e.slot === id);
            return (
              <SlotCard
                key={id}
                slot={id}
                label={label}
                date={date}
                entries={entries}
                yesterday={diary.filter((e) => e.date === before && e.slot === id)}
                meals={meals}
                onAdd={() => setAdding(id)}
                onEdit={setEditing}
                onSaveMeal={() => setMeal({ name: '', items: entries.map(({ name, grams, nutrients }) => ({ name, nutrients, ...(grams && { grams }) })) })}
              />
            );
          })}
        </>
      )}

      {adding && <AddDialog date={date} slot={adding} meals={meals} onClose={() => setAdding(undefined)} />}
      {editing && <EntryDialog entry={editing} onClose={() => setEditing(undefined)} />}
      {meal && <MealEditor initial={meal} onClose={() => setMeal(undefined)} />}
      {isGoalOpen && (
        <GoalsDialog
          existing={goalFor(goals, today)}
          onClose={() => {
            setGoalOpen(false);
            if (date !== today) toast({ body: 'Neue Ziele gelten ab heute.' });
          }}
        />
      )}
    </VStack>
  );
}
