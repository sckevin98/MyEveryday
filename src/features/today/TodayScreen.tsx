import { useNavigate } from 'react-router';
import { ChevronRight, Play, Plus } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { saveBackup, snoozeBackup, useBackupState } from '../../shared/backup';
import { DoneIcon } from '../../shared/DoneIcon';
import { useUndo } from '../../shared/undo';
import { useNow } from '../../shared/useNow';
import { nextPlans } from '../fitness/lib';
import { startWorkout, usePlans, useWorkouts } from '../fitness/store';
import { BossStatus } from '../game/BossCard';
import { ChestCard } from '../game/ChestCard';
import { bonusQuestsFor } from '../game/engine';
import { toggleBonus, useBonusDoneToday, useProgress } from '../game/store';
import { todayKey, weekdayIndex } from '../habits/lib';
import { checkIn, useHabits } from '../habits/store';
import { formatInt, formatKcal, goalFor, slotAt, suggestedMeals, sumNutrients } from '../nutrition/lib';
import { logMeal, useDiary, useGoals, useMeals } from '../nutrition/store';
import { EntryBlock } from '../planner/EntryBlock';
import { formatTime } from '../planner/lib';
import { useEntries } from '../planner/store';
import { TodayCards } from '../planner/TodayCards';

function Section({ title, detail, to, children }: { title: string; detail?: string; to: string; children?: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <Card padding={3}>
      <VStack gap={2}>
        <HStack gap={2} align="center">
          <div className="card-title">
            <Text weight="semibold">{title}</Text>
            {detail && <Text type="supporting" size="sm">{detail}</Text>}
          </div>
          <IconButton label={`${title} öffnen`} variant="ghost" size="sm" icon={<ChevronRight size={18} />} onClick={() => navigate(to)} />
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

function BackupReminder() {
  const state = useBackupState();
  if (!state?.isDue) return null;
  return (
    <Card padding={3}>
      <VStack gap={2}>
        <Text weight="semibold">Zeit für ein Backup</Text>
        <Text type="supporting" size="sm">Deine Daten liegen nur auf diesem Gerät. Sichere sie z. B. in deiner Cloud.</Text>
        <HStack gap={2}>
          <Button label="Jetzt sichern" size="sm" variant="primary" clickAction={saveBackup} />
          <Button label="Morgen erinnern" size="sm" variant="ghost" onClick={() => void snoozeBackup()} />
        </HStack>
      </VStack>
    </Card>
  );
}

function PlannerSection({ today }: { today: string }) {
  const navigate = useNavigate();
  const entries = useEntries(today, today);
  if (!entries) return null;
  const open = entries.filter((e) => !e.done);
  const detail = !entries.length ? 'Noch nichts geplant' : open.length ? `${open.length} offen` : 'Alles erledigt';
  return (
    <Section title="Plan" detail={detail} to="/planner">
      {open.slice(0, 3).map((e) => (
        <EntryBlock key={e.id} entry={e} detail={e.time === undefined ? undefined : `${formatTime(e.time)} Uhr`} onEdit={() => navigate('/planner')} />
      ))}
    </Section>
  );
}

function HabitsSection({ today }: { today: string }) {
  const habits = useHabits();
  if (!habits) return null;
  const isDone = (h: (typeof habits)[number]) => (h.entries[today] || 0) >= h.target;
  const due = habits.filter((h) => h.schedule.includes(weekdayIndex(new Date())));
  const done = due.filter(isDone).length;
  return (
    <Section title="Habits" detail={due.length ? `${done} von ${due.length} erledigt` : 'Heute steht nichts an'} to="/habits">
      <HStack gap={2} wrap="wrap">
        {due.map((h) => {
          const count = h.target > 1 ? ` ${h.entries[today] || 0}/${h.target}` : '';
          return (
            <Button
              key={h.id}
              label={`${h.name}${count} ${isDone(h) ? 'zurücksetzen' : 'abhaken'}`}
              size="sm"
              variant={isDone(h) ? 'primary' : 'secondary'}
              icon={<DoneIcon isDone={isDone(h)} />}
              onClick={() => void checkIn(h.id)}
            >
              {h.icon} {h.name}{count}
            </Button>
          );
        })}
      </HStack>
    </Section>
  );
}

function TrainingSection({ today }: { today: string }) {
  const navigate = useNavigate();
  const plans = usePlans();
  const workouts = useWorkouts();
  if (!plans || !workouts) return null;
  const active = workouts.find((w) => !w.finishedAt);
  const done = workouts.filter((w) => w.finishedAt && w.date === today);
  if (active) {
    return (
      <Section title="Training" detail={`${active.name} läuft`} to="/fitness">
        <Button label="Weiter trainieren" variant="primary" width="100%" onClick={() => navigate('/fitness/training')} />
      </Section>
    );
  }
  if (done.length) return <Section title="Training" detail={`Geschafft: ${done.map((w) => w.name).join(', ')}`} to="/fitness" />;
  return (
    <Section title="Training" detail={plans.length ? 'Am längsten her zuerst' : 'Noch kein Plan angelegt'} to="/fitness">
      {plans.length > 0 && (
        <HStack gap={2} wrap="wrap">
          {nextPlans(plans, workouts).slice(0, 3).map((p) => (
            <Button
              key={p.id}
              label={`${p.name} starten`}
              size="sm"
              icon={<Play size={14} />}
              onClick={async () => {
                await startWorkout(p);
                navigate('/fitness/training');
              }}
            >
              {p.name}
            </Button>
          ))}
        </HStack>
      )}
    </Section>
  );
}

function FoodSection({ today, hour }: { today: string; hour: number }) {
  const diary = useDiary(today, today);
  const goals = useGoals();
  const meals = useMeals();
  const showUndo = useUndo();
  if (!diary || !goals || !meals) return null;
  const total = sumNutrients(diary);
  const goal = goalFor(goals, today);
  const slot = slotAt(hour);
  const suggestions = diary.some((e) => e.slot === slot) ? [] : suggestedMeals(meals, slot);
  return (
    <Section title="Essen" detail={goal ? `${formatInt(total.kcal)} von ${formatKcal(goal.kcal)}` : formatKcal(total.kcal)} to="/nutrition">
      {goal && (
        <ProgressBar
          label="Eiweiß"
          value={Math.min(total.protein, goal.protein)}
          max={goal.protein}
          hasValueLabel
          formatValueLabel={() => `${formatInt(total.protein)} / ${goal.protein} g`}
          variant={total.protein >= goal.protein ? 'success' : 'accent'}
        />
      )}
      {suggestions.length > 0 && (
        <HStack gap={2} wrap="wrap">
          {suggestions.map((m) => (
            <Button key={m.id} label={`${m.name} eintragen`} size="sm" icon={<Plus size={14} />} onClick={async () => showUndo(`${m.name} eingetragen`, await logMeal(today, slot, m))}>
              {m.name}
            </Button>
          ))}
        </HStack>
      )}
    </Section>
  );
}

function QuestSection({ today }: { today: string }) {
  const done = useBonusDoneToday();
  if (!done) return null;
  const quests = bonusQuestsFor(today);
  return (
    <Section title="Bonus-Quests" detail={`${quests.filter((q) => done.has(q.id)).length} von ${quests.length} geschafft`} to="/status">
      {quests.map((q) => (
        <HStack key={q.id} justify="between" align="center" gap={2}>
          <Text size="sm" hasStrikethrough={done.has(q.id)}>{q.title} (+{q.xp} XP)</Text>
          <IconButton
            label={`${q.title} ${done.has(q.id) ? 'wieder öffnen' : 'erledigt'}`}
            size="sm"
            variant={done.has(q.id) ? 'primary' : 'secondary'}
            icon={<DoneIcon isDone={done.has(q.id)} />}
            onClick={() => void toggleBonus(today, q.id)}
          />
        </HStack>
      ))}
    </Section>
  );
}

function BossSection() {
  const navigate = useNavigate();
  const p = useProgress();
  if (!p) return null;
  return (
    <>
      <ChestCard state={p} />
      <ClickableCard label="Bosse öffnen" padding={3} onClick={() => navigate('/status')}>
        <VStack gap={3}>
          {[p.dailyFights.at(-1), p.fights.at(-1)].map((f) => f && <BossStatus key={f.boss.id} fight={f} isChestClosed={p.chests.includes(f)} />)}
        </VStack>
      </ClickableCard>
    </>
  );
}

export function TodayScreen() {
  const hour = new Date(useNow(60_000)).getHours();
  const today = todayKey();
  const greeting = hour < 5 ? 'Gute Nacht' : hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';
  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        <Text type="supporting">{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        <Heading level={1}>{greeting}</Heading>
      </VStack>
      <BackupReminder />
      <TodayCards />
      <BossSection />
      <PlannerSection today={today} />
      <HabitsSection today={today} />
      <TrainingSection today={today} />
      <FoodSection today={today} hour={hour} />
      <QuestSection today={today} />
    </VStack>
  );
}
