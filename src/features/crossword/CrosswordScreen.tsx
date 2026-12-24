import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Delete } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { newId } from '../fitness/lib';
import { GameHeader } from '../games/GameHeader';
import { saveGame, saveSolvedGame, updateGame, useSavedGame, useSolvedGames } from '../games/store';
import { createCrossword, CROSSWORD_KEY, CROSSWORD_SIZES, type CrosswordGame, type CrosswordSize, parseWords, type PlacedWord, setLetter, solutionOf, wordAt } from './lib';
import databaseList from './kwdb.txt?raw';
import wordList from './words.txt?raw';

const KEYS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];

function Play({ game }: { game: CrosswordGame }) {
  const [cell, setCell] = useState(game.words[0].cells[0]);
  const [isAcross, setAcross] = useState(game.words[0].isAcross);
  const [isChecked, setChecked] = useState(false);
  const solution = useMemo(() => solutionOf(game), [game]);
  const numbers = new Map(game.words.map((w) => [w.cells[0], w.number]));
  const word = wordAt(game, cell, isAcross)!;
  const wrong = [...solution].filter(([c, l]) => game.letters[c] && game.letters[c] !== l).length;
  const isFull = [...solution.keys()].every((c) => game.letters[c]);

  const goTo = (w: PlacedWord) => {
    setAcross(w.isAcross);
    setCell(w.cells.find((c) => !game.letters[c]) ?? w.cells[0]);
  };
  const step = (by: number) => goTo(game.words[(game.words.indexOf(word) + by + game.words.length) % game.words.length]);
  const tap = (c: number) => {
    // A second tap on a crossing switches the direction.
    const next = wordAt(game, c, c === cell ? !word.isAcross : word.isAcross)!;
    setCell(c);
    setAcross(next.isAcross);
  };
  const put = (c: number, letter: string) => {
    if (setLetter(game, c, letter).isDone && !game.isDone) void saveSolvedGame({ id: game.id, game: 'crossword', level: game.size });
    setChecked(false);
    void updateGame<CrosswordGame>(CROSSWORD_KEY, (g) => setLetter(g, c, letter));
  };
  const type = (letter: string) => {
    if (game.isDone) return;
    put(cell, letter);
    const rest = word.cells.slice(word.cells.indexOf(cell) + 1);
    setCell(rest.find((c) => !game.letters[c]) ?? rest[0] ?? cell);
  };
  const back = () => {
    if (game.isDone) return;
    const before = word.cells[word.cells.indexOf(cell) - 1];
    if (game.letters[cell] || before === undefined) put(cell, '');
    else {
      put(before, '');
      setCell(before);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -game.width, ArrowDown: game.width }[e.key];
      if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase());
      else if (e.key === 'Backspace') back();
      else if (move) {
        if (solution.has(cell + move)) {
          setCell(cell + move);
          setAcross(wordAt(game, cell + move, Math.abs(move) === 1)!.isAcross);
        }
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <VStack gap={3}>
      <div className="crossword-board" style={{ gridTemplateColumns: `repeat(${game.width}, 1fr)`, maxWidth: game.width * 44 }}>
        {Array.from({ length: game.width * game.height }, (_, c) => {
          if (!solution.has(c)) return <span key={c} />;
          const letter = game.letters[c];
          const classes = [
            c === cell && !game.isDone ? 'selected' : word.cells.includes(c) && !game.isDone ? 'word' : '',
            isChecked && letter && letter !== solution.get(c) ? 'wrong' : '',
          ];
          return (
            <button key={c} type="button" className={classes.filter(Boolean).join(' ')} aria-label={`Zeile ${Math.floor(c / game.width) + 1}, Spalte ${(c % game.width) + 1}, ${letter ?? 'leer'}`} onClick={() => tap(c)}>
              {numbers.has(c) && <span className="crossword-number" aria-hidden>{numbers.get(c)}</span>}
              {letter}
            </button>
          );
        })}
      </div>
      {game.isDone ? (
        <div role="status"><Text weight="semibold">Gelöst! Alle Wörter stimmen.</Text></div>
      ) : (
        <>
          <HStack align="center" gap={1}>
            <IconButton label="Voriges Wort" variant="ghost" size="sm" icon={<ChevronLeft size={18} />} onClick={() => step(-1)} />
            <div className="card-title crossword-clue" aria-live="polite">
              <Text type="supporting" size="xsm">{word.number} {word.isAcross ? 'waagerecht' : 'senkrecht'} · {word.answer.length} Buchstaben</Text>
              <Text size="sm" weight="semibold">{word.clue}</Text>
            </div>
            <IconButton label="Nächstes Wort" variant="ghost" size="sm" icon={<ChevronRight size={18} />} onClick={() => step(1)} />
          </HStack>
          <div className="letter-pad">
            {KEYS.map((row, r) => (
              <div key={row}>
                {[...row].map((l) => <button key={l} type="button" className="game-key" onClick={() => type(l)}>{l}</button>)}
                {r === 2 && <button type="button" className="game-key wide" aria-label="Löschen" onClick={back}><Delete size={18} /></button>}
              </div>
            ))}
          </div>
          <div className="game-tools">
            <Button label="Prüfen" size="sm" onClick={() => setChecked(true)} />
            <Button label="Buchstabe zeigen" size="sm" onClick={() => type(solution.get(cell)!)} />
          </div>
          <div role="status">
            <Text type="supporting" size="sm">
              {isChecked ? (wrong ? `${wrong} ${wrong === 1 ? 'Buchstabe stimmt' : 'Buchstaben stimmen'} noch nicht.` : 'Bis hierhin stimmt alles.') : isFull ? 'Alles ausgefüllt, aber etwas stimmt noch nicht. Tippe auf Prüfen.' : 'Ä, Ö, Ü und ß schreibst du als AE, OE, UE und SS.'}
            </Text>
          </div>
        </>
      )}
      <VStack gap={3}>
        {[true, false].map((across) => (
          <VStack key={String(across)} gap={1}>
            <Text weight="semibold" size="sm">{across ? 'Waagerecht' : 'Senkrecht'}</Text>
            {game.words.filter((w) => w.isAcross === across).map((w) => (
              <button key={w.answer} type="button" className="clue-row" onClick={() => goTo(w)}>
                <Text size="sm" type={w.cells.every((c) => game.letters[c]) ? 'supporting' : 'body'}>{w.number}. {w.clue} ({w.answer.length}){game.isDone && `: ${w.answer}`}</Text>
              </button>
            ))}
          </VStack>
        ))}
      </VStack>
    </VStack>
  );
}

export default function CrosswordScreen() {
  const game = useSavedGame<CrosswordGame>(CROSSWORD_KEY);
  const solved = useSolvedGames();
  const [picked, setSize] = useState<CrosswordSize>();
  if (game === undefined || !solved) return null;
  const size = picked ?? game?.size ?? 'small';
  const start = () => {
    if (game && !game.isDone && Object.keys(game.letters).length && !confirm('Das angefangene Rätsel verwerfen?')) return;
    void saveGame(CROSSWORD_KEY, createCrossword([...parseWords(wordList), ...parseWords(databaseList)], size, newId('k'), game));
  };
  return (
    <VStack gap={4}>
      <GameHeader title="Kreuzworträtsel" detail={`${solved.filter((s) => s.game === 'crossword').length} gelöst`} />
      {game && <Card padding={3}><Play key={game.id} game={game} /></Card>}
      <Card padding={3}>
        <VStack gap={3}>
          <Text weight="semibold" size="sm">Neues Rätsel</Text>
          <SegmentedControl label="Größe" value={size} onChange={(v) => setSize(v as CrosswordSize)} layout="fill" size="sm">
            {CROSSWORD_SIZES.map((s) => <SegmentedControlItem key={s.id} value={s.id} label={s.label} />)}
          </SegmentedControl>
          <Button label="Starten" width="100%" variant={game && !game.isDone ? 'secondary' : 'primary'} onClick={start} />
        </VStack>
      </Card>
      <Text type="supporting" size="xsm">
        Lange Wörter: «5'000 verifizierte Lösungen», CC BY-NC 4.0, gekürzt und in Großbuchstaben. Quelle:{' '}
        <Link href="https://www.kwdb.ch/opendata" type="supporting" size="xsm" hasUnderline isExternalLink>Kreuzworträtsel Datenbank (KWDB)</Link>
      </Text>
    </VStack>
  );
}
