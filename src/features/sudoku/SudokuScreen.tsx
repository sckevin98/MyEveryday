import { useEffect, useState } from 'react';
import { Eraser, Lightbulb, PencilLine, Undo2 } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { newId } from '../fitness/lib';
import { GameHeader } from '../games/GameHeader';
import { saveGame, saveSolvedGame, updateGame, useSavedGame, useSolvedGames } from '../games/store';
import { conflicts, createSudoku, hintCell, PEERS, setValue, SUDOKU_KEY, SUDOKU_LEVELS, type SudokuGame, type SudokuLevel, toggleNote } from './lib';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const label = (level: SudokuLevel) => SUDOKU_LEVELS.find((l) => l.id === level)!.label;

function Play({ game }: { game: SudokuGame }) {
  const [selected, setSelected] = useState<number>();
  const [isNoting, setNoting] = useState(false);
  const [past, setPast] = useState<Pick<SudokuGame, 'values' | 'notes'>[]>([]);
  const wrong = conflicts(game.values);
  const active = selected === undefined ? 0 : game.values[selected];
  const isFull = game.values.every(Boolean);

  const change = (fn: (g: SudokuGame) => SudokuGame) => {
    const next = fn(game);
    if (next === game) return;
    setPast((p) => [...p, { values: game.values, notes: game.notes }]);
    if (next.isDone) void saveSolvedGame({ id: game.id, game: 'sudoku', level: game.level });
    void updateGame<SudokuGame>(SUDOKU_KEY, fn);
  };
  const enter = (digit: number) => {
    if (selected !== undefined) change((g) => (isNoting ? toggleNote(g, selected, digit) : setValue(g, selected, digit)));
  };
  const erase = () => {
    if (selected === undefined) return;
    const i = selected;
    if (game.values[i]) change((g) => setValue(g, i, g.values[i]));
    else if (game.notes[i]) change((g) => ({ ...g, notes: g.notes.with(i, 0) }));
  };
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setPast(past.slice(0, -1));
    void updateGame<SudokuGame>(SUDOKU_KEY, (g) => ({ ...g, ...last }));
  };
  const hint = () => {
    const i = hintCell(game, selected);
    if (i === undefined) return;
    setSelected(i);
    change((g) => setValue({ ...g, values: g.values.with(i, 0) }, i, g.solution[i]));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
      if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') erase();
      else if (move) setSelected((s) => (s === undefined ? 0 : (s + move + 81) % 81));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <VStack gap={3}>
      <div className="sudoku-board">
        {game.values.map((value, i) => {
          const classes = [
            game.givens[i] ? 'given' : '',
            i === selected ? 'selected' : selected !== undefined && PEERS[selected].includes(i) ? 'peer' : '',
            active && value === active && i !== selected ? 'same' : '',
            wrong.has(i) ? 'wrong' : '',
          ];
          return (
            <button
              key={i}
              type="button"
              className={classes.filter(Boolean).join(' ')}
              aria-label={`Zeile ${Math.floor(i / 9) + 1}, Spalte ${(i % 9) + 1}, ${value || 'leer'}`}
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
            >
              {value || (game.notes[i] > 0 && (
                <span className="sudoku-notes">{DIGITS.map((d) => <span key={d}>{game.notes[i] & (1 << d) ? d : ''}</span>)}</span>
              ))}
            </button>
          );
        })}
      </div>
      {game.isDone ? (
        <div role="status"><Text weight="semibold">Gelöst! Stark gemacht.</Text></div>
      ) : (
        <>
          <div className="digit-pad">
            {DIGITS.map((d) => (
              <button key={d} type="button" className="game-key" disabled={game.values.filter((v) => v === d).length >= 9 && !wrong.size} onClick={() => enter(d)}>{d}</button>
            ))}
          </div>
          <div className="game-tools">
            <Button label="Zurück" size="sm" icon={<Undo2 size={16} />} isDisabled={!past.length} onClick={undo} />
            <Button label="Löschen" size="sm" icon={<Eraser size={16} />} onClick={erase} />
            <Button label="Notiz" size="sm" variant={isNoting ? 'primary' : 'secondary'} icon={<PencilLine size={16} />} aria-pressed={isNoting} onClick={() => setNoting(!isNoting)} />
            <Button label="Tipp" size="sm" icon={<Lightbulb size={16} />} onClick={hint} />
          </div>
          <div role="status">
            <Text type="supporting" size="sm">
              {isFull && wrong.size ? 'Rot markierte Zahlen kommen doppelt vor.' : selected === undefined ? 'Tippe ein Feld an, dann eine Zahl.' : isNoting ? 'Notizen sind an: Zahlen werden klein eingetragen.' : ''}
            </Text>
          </div>
        </>
      )}
    </VStack>
  );
}

export default function SudokuScreen() {
  const game = useSavedGame<SudokuGame>(SUDOKU_KEY);
  const solved = useSolvedGames();
  const [picked, setLevel] = useState<SudokuLevel>();
  if (game === undefined || !solved) return null;
  const level = picked ?? game?.level ?? 'easy';
  const start = () => {
    const isStarted = game && !game.isDone && game.values.some((v, i) => v !== game.givens[i]);
    if (isStarted && !confirm('Das angefangene Sudoku verwerfen?')) return;
    void saveGame(SUDOKU_KEY, createSudoku(level, newId('s')));
  };
  return (
    <VStack gap={4}>
      <GameHeader title="Sudoku" detail={`${solved.filter((s) => s.game === 'sudoku').length} gelöst`} />
      {game && (
        <Card padding={3}>
          <VStack gap={2}>
            <Text type="supporting" size="sm">{label(game.level)}</Text>
            <Play key={game.id} game={game} />
          </VStack>
        </Card>
      )}
      <Card padding={3}>
        <VStack gap={3}>
          <Text weight="semibold" size="sm">Neues Sudoku</Text>
          <SegmentedControl label="Schwierigkeit" value={level} onChange={(v) => setLevel(v as SudokuLevel)} layout="fill" size="sm">
            {SUDOKU_LEVELS.map((l) => <SegmentedControlItem key={l.id} value={l.id} label={l.label} />)}
          </SegmentedControl>
          <HStack><Button label="Starten" width="100%" variant={game && !game.isDone ? 'secondary' : 'primary'} onClick={start} /></HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
