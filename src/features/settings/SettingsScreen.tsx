import { useRef, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Selector } from '@astryxdesign/core/Selector';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { db, restoreBackup, wipeAll } from '../../db';
import { isNativeBackup, mergeCsvImport, parseCsv, parseHabitKit } from '../habits/lib';
import { appendHabits, replaceAllHabits } from '../habits/store';
import { formatTime } from '../planner/lib';
import { setPlannerHours, usePlannerHours } from '../planner/store';
import { canShareBackup, downloadBackup, saveBackup, useBackupState } from '../../shared/backup';
import { formatDay } from '../fitness/lib';
import { type ColorMode, setColorMode, useColorMode } from '../../shared/colorMode';

type Msg = { status: 'success' | 'error'; text: string } | null;

/** Accepts our own backups, old MyHabits backups, HabitKit exports and CSV. */
async function importFile(file: File): Promise<string | null> {
  const text = await file.text();
  if (!text.trim().startsWith('{')) {
    const parsed = parseCsv(text);
    if (!parsed.columns.length) throw new Error('Keine Habit-Daten in der CSV gefunden');
    if (!confirm(`${parsed.columns.length} Habits aus CSV importieren (${parsed.earliest} bis ${parsed.latest})? Gleichnamige Habits werden zusammengeführt.`)) return null;
    await replaceAllHabits(mergeCsvImport(await db.habits.orderBy('order').toArray(), parsed));
    return `${parsed.columns.length} Habit-Spalten importiert.`;
  }

  const json = JSON.parse(text);
  if (isNativeBackup(json)) {
    if (!confirm('Alle aktuellen Daten durch dieses Backup ersetzen?')) return null;
    await restoreBackup(json);
    return 'Backup wiederhergestellt.';
  }
  const imported = parseHabitKit(json);
  if (!confirm(`${imported.length} Habits aus HabitKit zu deinen bestehenden hinzufügen?`)) return null;
  await appendHabits(imported);
  return `${imported.length} Habits aus HabitKit importiert.`;
}

const hourOptions = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ value: String(from + i), label: formatTime((from + i) * 60) }));

function PlannerSettings() {
  const hours = usePlannerHours();
  if (!hours) return null;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Text weight="semibold">Planer</Text>
        <HStack gap={3}>
          <Selector label="Tag beginnt um" width="100%" options={hourOptions(0, hours.to - 1)} value={String(hours.from)} onChange={(v) => void setPlannerHours(Number(v), hours.to)} />
          <Selector label="Tag endet um" width="100%" options={hourOptions(hours.from + 1, 24)} value={String(hours.to)} onChange={(v) => void setPlannerHours(hours.from, Number(v))} />
        </HStack>
      </VStack>
    </Card>
  );
}

export function SettingsScreen() {
  const mode = useColorMode();
  const backup = useBackupState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<Msg>(null);

  return (
    <VStack gap={4}>
      <Heading level={1}>Einstellungen</Heading>

      <Card padding={4}>
        <VStack gap={3}>
          <Text weight="semibold">Darstellung</Text>
          <SegmentedControl label="Farbmodus" value={mode} onChange={(v) => setColorMode(v as ColorMode)} layout="fill">
            <SegmentedControlItem value="system" label="System" />
            <SegmentedControlItem value="light" label="Hell" />
            <SegmentedControlItem value="dark" label="Dunkel" />
          </SegmentedControl>
        </VStack>
      </Card>

      <PlannerSettings />

      <Card padding={4}>
        <VStack gap={3}>
          <Text weight="semibold">Daten</Text>
          <Text type="supporting">
            Alle Daten liegen nur auf diesem Gerät. Exportiere regelmäßig ein Backup, besonders vor dem Wechsel auf ein neues Gerät.
          </Text>
          <Text type="supporting" size="sm">Letztes Backup: {backup?.last ? formatDay(backup.last) : 'noch keins'}</Text>
          {canShareBackup() && <Button label="Backup teilen (Cloud, Mail, ...)" variant="primary" clickAction={saveBackup} width="100%" />}
          <Button label="Backup herunterladen" variant={canShareBackup() ? 'secondary' : 'primary'} clickAction={downloadBackup} width="100%" />
          <Button label="Daten importieren (.json, .txt oder .csv)" onClick={() => fileRef.current?.click()} width="100%" />
          <input
            ref={fileRef}
            type="file"
            accept=".json,.txt,.csv,application/json,text/csv,text/plain"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const result = await importFile(file);
                if (result) setMsg({ status: 'success', text: result });
              } catch (err) {
                setMsg({ status: 'error', text: `Import fehlgeschlagen: ${(err as Error).message}` });
              }
            }}
          />
          {msg && <Banner status={msg.status} title={msg.text} isDismissable onDismiss={() => setMsg(null)} />}
          <Text type="supporting" size="xsm">
            Unterstützt: MyEveryday- und alte MyHabits-Backups (ersetzen alles), HabitKit-Exporte (werden hinzugefügt) und CSV
            (erste Spalte Datum im Format JJJJ-MM-TT, weitere Spalten sind Habit-Namen).
          </Text>
          <Button
            label="Alles löschen"
            variant="destructive"
            width="100%"
            clickAction={async () => {
              if (confirm('Wirklich ALLE Daten löschen? Das kann nicht rückgängig gemacht werden.')) await wipeAll();
            }}
          />
        </VStack>
      </Card>

      <Text type="supporting" size="xsm" justify="center">MyEveryday · Daten nur auf diesem Gerät</Text>
    </VStack>
  );
}
