import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Eye, Lightbulb } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { todayKey } from '../habits/lib';
import { Board } from './Board';
import { type Level, LEVELS, MATES, movesLeft, ofLevel, pickPuzzle, type Puzzle } from './lib';
import { loadPuzzles } from './puzzles';
import { isRightMove, play, readPosition } from './rules';
import { type ChessSettings, saveChessSettings, saveSolved, useChessSettings, useSolved } from './store';

const OPPONENT_DELAY = 600;
const SOLUTION_DELAY = 1000;

/** One puzzle from the opponent's first move to mate. Mount with a key per puzzle. */
function PuzzleView({ puzzle, onNext }: { puzzle: Puzzle; onNext: () => void }) {
  const [{ fen, ply, last }, setGame] = useState<{ fen: string; ply: number; last?: string }>({ fen: puzzle.fen, ply: 0 });
  const [isWrong, setWrong] = useState(false);
  const [isClean, setClean] = useState(true);
  const [hasHint, setHint] = useState(false);
  const [isShowing, setShowing] = useState(false);

  const { turn, isMate } = readPosition(fen);
  const isOwnTurn = ply % 2 === 1;
  const side = isOwnTurn ? turn : turn === 'w' ? 'b' : 'w';
  const left = movesLeft(puzzle, ply);

  const advance = useCallback((uci: string) => {
    setGame((g) => ({ fen: play(g.fen, uci), ply: g.ply + 1, last: uci }));
    setHint(false);
    setWrong(false);
  }, []);

  // The opponent answers by itself; after "Lösung" both sides do.
  useEffect(() => {
    if (isMate || (isOwnTurn && !isShowing)) return;
    const timer = setTimeout(() => advance(puzzle.moves[ply]), isShowing ? SOLUTION_DELAY : OPPONENT_DELAY);
    return () => clearTimeout(timer);
  }, [advance, isMate, isOwnTurn, isShowing, ply, puzzle]);

  const move = (uci: string) => {
    if (!isRightMove(puzzle, ply, fen, uci)) {
      setWrong(true);
      setClean(false);
      return;
    }
    if (readPosition(play(fen, uci)).isMate) void saveSolved(puzzle, isClean);
    advance(uci);
  };

  const message = () => {
    if (isMate) return isShowing ? 'So geht es. Schau dir die Stellung in Ruhe an.' : isClean ? 'Matt! Ohne Fehler gelöst.' : 'Matt! Gelöst.';
    if (isShowing) return 'Die Lösung läuft.';
    if (isWrong) return 'Das führt nicht zum schnellsten Matt. Versuch es noch mal.';
    if (hasHint) return 'Zieh mit der markierten Figur.';
    return ply > 1 ? 'Richtig, weiter so.' : 'Tippe eine Figur an, dann ihr Zielfeld.';
  };

  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        <Heading level={2}>{isMate ? 'Schachmatt' : `Matt in ${left} ${left === 1 ? 'Zug' : 'Zügen'}`}</Heading>
        <Text type="supporting" size="sm">Du spielst {side === 'w' ? 'Weiß' : 'Schwarz'} · Wertung {puzzle.rating}</Text>
      </VStack>
      <Board
        key={ply}
        fen={fen}
        side={side}
        last={last}
        hint={hasHint ? puzzle.moves[ply].slice(0, 2) : undefined}
        isLocked={isMate || !isOwnTurn || isShowing}
        onMove={move}
      />
      <div role="status"><Text>{message()}</Text></div>
      <HStack gap={2}>
        {!isMate && (
          <>
            <Button
              label="Tipp"
              icon={<Lightbulb size={16} />}
              isDisabled={!isOwnTurn || isShowing}
              onClick={() => {
                setHint(true);
                setWrong(false);
                setClean(false);
              }}
            />
            <Button label="Lösung" icon={<Eye size={16} />} isDisabled={isShowing} onClick={() => setShowing(true)} />
          </>
        )}
        <Button label={isMate ? 'Nächste Aufgabe' : 'Überspringen'} variant={isMate ? 'primary' : 'ghost'} width={isMate ? '100%' : undefined} icon={<ArrowRight size={16} />} onClick={onNext} />
      </HStack>
    </VStack>
  );
}

export default function ChessScreen() {
  const settings = useChessSettings();
  const solved = useSolved();
  const [puzzle, setPuzzle] = useState<Puzzle>();
  const [hasFailed, setFailed] = useState(false);

  const next = async ({ mateIn, level }: ChessSettings) => {
    try {
      const list = await loadPuzzles(mateIn || MATES[Math.floor(Math.random() * MATES.length)]);
      const ids = new Set(solved?.map((s) => s.id));
      setPuzzle((current) => pickPuzzle(ofLevel(list, level), ids, current?.id));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const isReady = !!settings && !!solved;
  useEffect(() => {
    if (isReady) void next(settings);
    // Only the first puzzle comes by itself; later ones on tap or when the settings change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady]);
  if (!isReady) return null;

  const change = (patch: Partial<ChessSettings>) => {
    const changed = { ...settings, ...patch };
    void saveChessSettings(changed);
    void next(changed);
  };
  const today = solved.filter((s) => s.date === todayKey()).length;

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <Heading level={1}>Schach</Heading>
        <Text type="supporting" size="sm">{today} heute · {solved.length} insgesamt</Text>
      </HStack>
      {hasFailed && (
        <Card padding={3}>
          <HStack justify="between" align="center" gap={2}>
            <Text>Die Aufgaben ließen sich nicht laden.</Text>
            <Button label="Noch mal" size="sm" onClick={() => void next(settings)} />
          </HStack>
        </Card>
      )}
      {puzzle && (
        <Card padding={3}>
          <PuzzleView key={puzzle.id} puzzle={puzzle} onNext={() => void next(settings)} />
        </Card>
      )}
      <Card padding={3}>
        <VStack gap={3}>
          <VStack gap={1}>
            <Text weight="semibold" size="sm">Matt in</Text>
            <SegmentedControl label="Matt in" value={String(settings.mateIn)} onChange={(v) => change({ mateIn: Number(v) })} layout="fill" size="sm">
              <SegmentedControlItem value="0" label="Alle" />
              {MATES.map((n) => <SegmentedControlItem key={n} value={String(n)} label={String(n)} />)}
            </SegmentedControl>
          </VStack>
          <VStack gap={1}>
            <Text weight="semibold" size="sm">Schwierigkeit</Text>
            <SegmentedControl label="Schwierigkeit" value={settings.level} onChange={(v) => change({ level: v as Level })} layout="fill" size="sm">
              {LEVELS.map((l) => <SegmentedControlItem key={l.id} value={l.id} label={l.label} />)}
            </SegmentedControl>
          </VStack>
        </VStack>
      </Card>
      <Text type="supporting" size="xsm">Aufgaben: Lichess (CC0). Figuren: Colin M.L. Burnett (BSD).</Text>
    </VStack>
  );
}
