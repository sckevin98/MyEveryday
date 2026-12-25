import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Delete } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useChange } from '../../shared/useChange';
import { newId } from '../fitness/lib';
import { GameHeader } from '../games/GameHeader';
import type { SolvedGame } from '../games/lib';
import { saveGame, saveSolvedGame, updateGame, useSavedGame, useSolvedGames } from '../games/store';
import { todayKey } from '../habits/lib';
import { afterTyping, createCrossword, createDaily, CROSSWORD_KEY, type CrosswordGame, dailyId, formatTime, GRID, parseWords, type PlacedWord, setLetter, solutionOf, wordAt } from './lib';
import wordList from './words.txt?raw';

const KEYS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];

const update = (id: string, change: (g: CrosswordGame) => CrosswordGame) =>
  updateGame<CrosswordGame>(CROSSWORD_KEY, (g) => (g.id === id && !g.isDone ? change(g) : g));

/** Counts while the puzzle is on screen, and keeps the time when it is left. */
function useClock(game: CrosswordGame) {
  const [seconds, setSeconds] = useState(game.seconds);
  const latest = useRef(seconds);
  const { id, isDone } = game;
  useEffect(() => {
    if (isDone) return;
    const timer = setInterval(() => {
      if (!document.hidden) setSeconds(++latest.current);
    }, 1000);
    const keep = () => void update(id, (g) => ({ ...g, seconds: latest.current }));
    document.addEventListener('visibilitychange', keep);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', keep);
      keep();
    };
  }, [id, isDone]);
  return isDone ? game.seconds : seconds;
}

function Play({ game }: { game: CrosswordGame }) {
  const [{ cell, isAcross }, setCursor] = useState({ cell: game.words[0].cells[0], isAcross: true });
  const [isChecked, setChecked] = useState(false);
  const seconds = useClock(game);
  const { diffs } = useChange([Number(game.isDone)]);
  const solution = useMemo(() => solutionOf(game), [game]);
  const numbers = new Map(game.words.map((w) => [w.cells[0], w.number]));
  const word = wordAt(game, cell, isAcross);
  const wrong = [...solution].filter(([c, l]) => game.letters[c] && game.letters[c] !== l).length;
  const isFull = [...solution.keys()].every((c) => game.letters[c]);

  const goTo = (w: PlacedWord) => setCursor({ cell: w.cells.find((c) => !game.letters[c]) ?? w.cells[0], isAcross: w.isAcross });
  const step = (by: number) => goTo(game.words[(game.words.indexOf(word) + by + game.words.length) % game.words.length]);
  // A second tap on a cell switches the direction.
  const tap = (c: number) => setCursor({ cell: c, isAcross: c === cell ? !isAcross : isAcross });
  const put = (c: number, letter: string, isHelp = false) => {
    const isHelped = game.isHelped || isHelp;
    if (setLetter(game, c, letter).isDone && !game.isDone) {
      void saveSolvedGame({ id: game.id, game: 'crossword', level: 'mini', ...(!isHelped && { seconds }) });
    }
    setChecked(false);
    void update(game.id, (g) => ({ ...setLetter(g, c, letter), seconds, isHelped }));
  };
  const type = (letter: string, isHelp = false) => {
    if (game.isDone) return;
    put(cell, letter, isHelp);
    setCursor(afterTyping(game, cell, isAcross));
  };
  const back = () => {
    if (game.isDone) return;
    const before = word.cells[word.cells.indexOf(cell) - 1];
    if (game.letters[cell] || before === undefined) put(cell, '');
    else {
      put(before, '');
      setCursor({ cell: before, isAcross });
    }
  };
  const check = () => {
    setChecked(true);
    void update(game.id, (g) => ({ ...g, isHelped: true }));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -GRID, ArrowDown: GRID }[e.key];
      if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase());
      else if (e.key === 'Backspace') back();
      else if (move) {
        const isRow = Math.abs(move) === 1;
        const isInside = !isRow || Math.floor((cell + move) / GRID) === Math.floor(cell / GRID);
        // Like in the paper: the first press turns, the next one moves.
        if (isRow !== isAcross) setCursor({ cell, isAcross: isRow });
        else if (isInside && solution.has(cell + move)) setCursor({ cell: cell + move, isAcross });
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <VStack gap={3}>
      <HStack justify="between" align="center" gap={2}>
        <Text weight="semibold">{game.day ? `Rätsel vom ${game.day.slice(8)}.${game.day.slice(5, 7)}.` : 'Freies Rätsel'}</Text>
        <Text hasTabularNumbers weight="semibold">{formatTime(seconds)}</Text>
      </HStack>
      <div className="crossword-board" data-solved={diffs[0] > 0 || undefined}>
        {Array.from({ length: GRID * GRID }, (_, c) => {
          if (!solution.has(c)) return <span key={c} />;
          const letter = game.letters[c];
          const classes = [
            game.isDone ? '' : c === cell ? 'selected' : word.cells.includes(c) ? 'word' : '',
            isChecked && letter && letter !== solution.get(c) ? 'wrong' : '',
          ];
          return (
            <button
              key={c}
              type="button"
              className={classes.filter(Boolean).join(' ')}
              style={{ '--order': (c % GRID) + Math.floor(c / GRID) } as React.CSSProperties}
              aria-label={`Zeile ${Math.floor(c / GRID) + 1}, Spalte ${(c % GRID) + 1}, ${letter ?? 'leer'}`}
              onClick={() => tap(c)}
            >
              {numbers.has(c) && <span className="crossword-number" aria-hidden>{numbers.get(c)}</span>}
              {letter}
            </button>
          );
        })}
      </div>
      {game.isDone ? (
        <div role="status">
          <Text weight="semibold">{game.isHelped ? 'Gelöst, mit Hilfe.' : `Gelöst in ${formatTime(game.seconds)}!`}</Text>
        </div>
      ) : (
        <>
          <div className="crossword-clue">
            <IconButton label="Voriges Wort" variant="ghost" size="sm" icon={<ChevronLeft size={18} />} onClick={() => step(-1)} />
            <button type="button" className="clue-row card-title" aria-live="polite" onClick={() => tap(cell)}>
              <Text size="sm"><strong>{word.number} {word.isAcross ? 'waagerecht' : 'senkrecht'}</strong> · {word.clue}</Text>
            </button>
            <IconButton label="Nächstes Wort" variant="ghost" size="sm" icon={<ChevronRight size={18} />} onClick={() => step(1)} />
          </div>
          <div className="letter-pad">
            {KEYS.map((row, r) => (
              <div key={row}>
                {[...row].map((l) => <button key={l} type="button" className="game-key" onClick={() => type(l)}>{l}</button>)}
                {r === 2 && <button type="button" className="game-key wide" aria-label="Löschen" onClick={back}><Delete size={18} /></button>}
              </div>
            ))}
          </div>
          <div className="game-tools">
            <Button label="Prüfen" size="sm" onClick={check} />
            <Button label="Buchstabe zeigen" size="sm" onClick={() => type(solution.get(cell)!, true)} />
          </div>
          <div role="status">
            <Text type="supporting" size="sm">
              {isChecked ? (wrong ? `${wrong} ${wrong === 1 ? 'Buchstabe stimmt' : 'Buchstaben stimmen'} noch nicht.` : 'Bis hierhin stimmt alles.') : isFull ? 'Alles ausgefüllt, aber etwas stimmt noch nicht.' : 'Ä, Ö, Ü und ß schreibst du als AE, OE, UE und SS. Mit Hilfe zählt die Zeit nicht.'}
            </Text>
          </div>
        </>
      )}
      <div className="clue-columns">
        {[true, false].map((across) => (
          <VStack key={String(across)} gap={1}>
            <Text weight="semibold" size="sm">{across ? 'Waagerecht' : 'Senkrecht'}</Text>
            {game.words.filter((w) => w.isAcross === across).map((w) => (
              <button key={w.answer} type="button" className="clue-row" onClick={() => goTo(w)}>
                <Text size="sm" type={!game.isDone && w.cells.every((c) => game.letters[c]) ? 'supporting' : 'body'}>
                  <strong>{w.number}</strong> {w.clue}{game.isDone && `: ${w.answer}`}
                </Text>
              </button>
            ))}
          </VStack>
        ))}
      </div>
    </VStack>
  );
}

function bestTime(solved: SolvedGame[]): string {
  const times = solved.flatMap((s) => s.seconds ?? []);
  return times.length ? ` Deine Bestzeit: ${formatTime(Math.min(...times))}.` : '';
}

export default function CrosswordScreen() {
  const game = useSavedGame<CrosswordGame>(CROSSWORD_KEY);
  const games = useSolvedGames();
  const entries = useMemo(() => parseWords(wordList), []);
  if (game === undefined || !games) return null;
  const solved = games.filter((s) => s.game === 'crossword');
  const today = todayKey();
  const daily = solved.find((s) => s.id === dailyId(today));
  const isDailyOpen = game?.day === today;
  const start = (create: () => CrosswordGame) => {
    if (game && !game.isDone && Object.keys(game.letters).length && !confirm('Das angefangene Rätsel verwerfen?')) return;
    void saveGame(CROSSWORD_KEY, create());
    document.querySelector('.app-content')?.scrollTo({ top: 0 });
  };
  const isPlaying = !!game && !game.isDone;
  return (
    <VStack gap={4}>
      <GameHeader title="Kreuzworträtsel" detail={`${solved.length} gelöst`} />
      {game && <Card padding={3}><Play key={game.id} game={game} /></Card>}
      <Card padding={3}>
        <VStack gap={3}>
          <VStack gap={0.5}>
            <Text weight="semibold">Rätsel des Tages</Text>
            <Text type="supporting" size="sm">
              {daily ? `Heute gelöst${daily.seconds === undefined ? '' : ` in ${formatTime(daily.seconds)}`}.` : 'Für alle dasselbe, jeden Tag neu.'}{bestTime(solved)}
            </Text>
          </VStack>
          {!daily && !isDailyOpen && <Button label="Rätsel des Tages starten" variant={isPlaying ? 'secondary' : 'primary'} width="100%" onClick={() => start(() => createDaily(entries, today, game))} />}
          <Button label="Freies Rätsel starten" variant={daily && !isPlaying ? 'primary' : 'secondary'} width="100%" onClick={() => start(() => createCrossword(entries, newId('k'), { last: game }))} />
        </VStack>
      </Card>
    </VStack>
  );
}
