import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { RefreshCw, Share2, X } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { mondayOf } from '../game/boss';
import { RankBadge } from '../game/StatusBar';
import { type GameState, useProgress } from '../game/store';
import { todayKey } from '../habits/lib';
import { shiftDay } from '../planner/lib';
import { type FriendGroup, formatCode, type Standing, standings, winners } from './lib';
import { createGroup, joinGroup, leaveGroup, removeMember, sync, useFriendGroup } from './store';

const inviteText = (group: FriendGroup) => {
  const url = `${location.origin}${location.pathname}`;
  return `Tritt meiner Gruppe „${group.name}“ in MyEveryday bei.\n1. App öffnen und zum Home-Bildschirm hinzufügen: ${url}\n2. In der App: Alle, Freunde, Code ${formatCode(group.code)}`;
};

function Start({ onError }: { onError: (message?: string) => void }) {
  const [params] = useSearchParams();
  const [mode, setMode] = useState('join');
  const [nick, setNick] = useState('');
  const [code, setCode] = useState(params.get('code') ?? '');
  const [name, setName] = useState('');
  const isJoin = mode === 'join';
  const isReady = !!nick.trim() && !!(isJoin ? code : name).trim();
  return (
    <>
      <Card padding={4}>
        <VStack gap={2}>
          <Text weight="semibold">Wer übertrifft sich am meisten?</Text>
          <Text type="supporting">
            Verglichen wird euer Schaden am Wochenboss in Prozent. Er wird mit dir stärker, deshalb haben alle die gleiche Chance, egal wie viele Habits sie haben.
          </Text>
        </VStack>
      </Card>
      <Card padding={4}>
        <VStack gap={4}>
          <SegmentedControl label="Gruppe" value={mode} onChange={setMode} layout="fill">
            <SegmentedControlItem value="join" label="Beitreten" />
            <SegmentedControlItem value="create" label="Neue Gruppe" />
          </SegmentedControl>
          {isJoin ? (
            <TextInput label="Code" placeholder="z. B. ABCD-2345" value={code} onChange={setCode} />
          ) : (
            <TextInput label="Name der Gruppe" value={name} onChange={(v) => setName(v.slice(0, 30))} />
          )}
          <TextInput label="Dein Spitzname" value={nick} onChange={(v) => setNick(v.slice(0, 20))} />
          <Button
            label={isJoin ? 'Beitreten' : 'Gruppe erstellen'}
            variant="primary"
            width="100%"
            isDisabled={!isReady}
            clickAction={async () => {
              onError();
              try {
                await (isJoin ? joinGroup(code, nick) : createGroup(name, nick));
              } catch (e) {
                onError((e as Error).message);
              }
            }}
          />
          <Text type="supporting" size="xsm">
            Deine Gruppe sieht nur Spitzname, Rang, Level, Wochenwert und ob der Boss besiegt ist. Gewicht, Essen, Habits und Termine bleiben auf deinem Gerät.
          </Text>
        </VStack>
      </Card>
    </>
  );
}

function Row({ standing: { member, place, score, beaten }, onRemove }: { standing: Standing; onRemove?: () => void }) {
  return (
    <div className="friend-row" data-me={member.isMe || undefined}>
      <Text weight="semibold" hasTabularNumbers>{place}</Text>
      <RankBadge rank={member.rank} size={40} />
      <div className="card-title">
        <Text weight="semibold" maxLines={1}>{member.nick}{member.isMe && ' (du)'}</Text>
        <Text type="supporting" size="xsm">Level {member.level}{beaten && ' · Boss besiegt'}</Text>
      </div>
      <Text weight="semibold" hasTabularNumbers>{score} %</Text>
      {onRemove && <IconButton label={`${member.nick} entfernen`} size="sm" variant="ghost" icon={<X size={14} />} onClick={onRemove} />}
    </div>
  );
}

function Leaderboard({ group, progress, onError }: { group: FriendGroup; progress: GameState; onError: (message?: string) => void }) {
  const toast = useToast();
  const [isManaging, setManaging] = useState(false);
  const week = mondayOf(todayKey());
  const best = winners(group.members, shiftDay(week, -7));

  const attempt = async (action: () => Promise<unknown>) => {
    onError();
    try {
      await action();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const invite = async () => {
    const text = inviteText(group);
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      await navigator.share({ text }).catch(() => undefined); // closed without sharing
    } else {
      await navigator.clipboard.writeText(text);
      toast({ body: 'Einladung kopiert' });
    }
  };

  // Shows the others' latest scores right away; the regular sync only runs when the own score changes.
  useEffect(() => {
    void sync(progress).catch((e: Error) => onError(e.message));
    // oxlint-disable-next-line react/exhaustive-deps
  }, []);

  return (
    <>
      <Card padding={4}>
        <VStack gap={3}>
          <HStack justify="between" align="center" gap={2}>
            <div className="card-title">
              <Heading level={2}>{group.name}</Heading>
              <Text type="supporting" size="sm">Diese Woche, bis Sonntag</Text>
            </div>
            <IconButton label="Aktualisieren" variant="ghost" icon={<RefreshCw size={18} />} clickAction={() => attempt(() => sync(progress))} />
          </HStack>
          <VStack gap={1}>
            {standings(group.members, week).map((s) => (
              <Row
                key={s.member.id}
                standing={s}
                onRemove={isManaging && !s.member.isMe ? () => {
                  if (confirm(`${s.member.nick} aus der Gruppe entfernen?`)) void attempt(() => removeMember(s.member.id));
                } : undefined}
              />
            ))}
          </VStack>
          {best.length > 0 && <Text type="supporting" size="sm">Letzte Woche vorn: {best.join(', ')}</Text>}
          <Text type="supporting" size="xsm">Schaden am eigenen Wochenboss in Prozent, ohne Ausrüstung. Mehr als 100 % ist möglich.</Text>
        </VStack>
      </Card>
      <Card padding={4}>
        <VStack gap={3}>
          <HStack justify="between" align="center" gap={2}>
            <Text weight="semibold">Freunde einladen</Text>
            <Text weight="semibold" hasTabularNumbers>{formatCode(group.code)}</Text>
          </HStack>
          <Button label="Einladung teilen" variant="primary" icon={<Share2 size={16} />} width="100%" onClick={() => void invite()} />
        </VStack>
      </Card>
      {group.isOwner && group.members.length > 1 && (
        <Button label={isManaging ? 'Fertig' : 'Mitglieder verwalten'} width="100%" onClick={() => setManaging(!isManaging)} />
      )}
      <Button
        label="Gruppe verlassen"
        variant="ghost"
        width="100%"
        onClick={() => confirm('Gruppe verlassen? Deine Werte werden vom Server gelöscht.') && void attempt(leaveGroup)}
      />
    </>
  );
}

export function FriendsScreen() {
  const group = useFriendGroup();
  const progress = useProgress();
  const [error, setError] = useState<string>();
  if (group === undefined || !progress) return null;
  return (
    <VStack gap={4}>
      <Heading level={1}>Freunde</Heading>
      {error && <Banner status="error" title={error} isDismissable onDismiss={() => setError(undefined)} />}
      {group ? <Leaderboard group={group} progress={progress} onError={setError} /> : <Start onError={setError} />}
    </VStack>
  );
}
