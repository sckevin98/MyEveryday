import { useNavigate } from 'react-router';
import { ChessKnight, ChevronRight, Grid3x3, type LucideIcon, SquarePen } from 'lucide-react';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useSolved } from '../chess/store';
import { CROSSWORD_KEY } from '../crossword/lib';
import { todayKey } from '../habits/lib';
import { SUDOKU_KEY } from '../sudoku/lib';
import { useSavedGame, useSolvedGames } from './store';

interface Entry {
  path: string;
  title: string;
  detail: string;
  icon: LucideIcon;
  solved: number;
  isRunning: boolean;
}

export function GamesScreen() {
  const navigate = useNavigate();
  const chess = useSolved();
  const games = useSolvedGames();
  const sudoku = useSavedGame<{ isDone: boolean }>(SUDOKU_KEY);
  const crossword = useSavedGame<{ isDone: boolean }>(CROSSWORD_KEY);
  if (!chess || !games || sudoku === undefined || crossword === undefined) return null;

  const count = (game: string) => games.filter((g) => g.game === game).length;
  const entries: Entry[] = [
    { path: '/games/chess', title: 'Schach', detail: 'Finde das Matt in 1 bis 5 Zügen', icon: ChessKnight, solved: chess.length, isRunning: false },
    { path: '/games/sudoku', title: 'Sudoku', detail: 'Vier Stufen von leicht bis Experte', icon: Grid3x3, solved: count('sudoku'), isRunning: !!sudoku && !sudoku.isDone },
    { path: '/games/crossword', title: 'Kreuzworträtsel', detail: 'Das Mini: 5 mal 5, jeden Tag neu', icon: SquarePen, solved: count('crossword'), isRunning: !!crossword && !crossword.isDone },
  ];
  const today = [...chess, ...games].filter((g) => g.date === todayKey()).length;

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <Heading level={1}>Spiele</Heading>
        <Text type="supporting" size="sm">{today} heute gelöst</Text>
      </HStack>
      {entries.map((e) => (
        <ClickableCard key={e.path} label={`${e.title} spielen`} padding={4} onClick={() => navigate(e.path)}>
          <HStack gap={3} align="center">
            <e.icon size={28} aria-hidden />
            <div className="card-title">
              <Text weight="semibold">{e.title}</Text>
              <Text type="supporting" size="sm">{e.detail}</Text>
              <Text type="supporting" size="sm">{e.isRunning ? 'Angefangen, tippe zum Weiterspielen' : `${e.solved} gelöst`}</Text>
            </div>
            <ChevronRight size={18} aria-hidden />
          </HStack>
        </ClickableCard>
      ))}
    </VStack>
  );
}
