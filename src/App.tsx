import { type CSSProperties, lazy, Suspense } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router';
import { LayoutGrid, Settings, Sun } from 'lucide-react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HabitsScreen } from './features/habits/HabitsScreen';
import { HabitDetailScreen } from './features/habits/HabitDetailScreen';
import { FitnessScreen } from './features/fitness/FitnessScreen';
import { ActiveWorkoutScreen } from './features/fitness/ActiveWorkoutScreen';
import { ExerciseDetailScreen, WorkoutDetailScreen } from './features/fitness/DetailScreens';
import { NutritionScreen } from './features/nutrition/NutritionScreen';
import { QuickAdd } from './features/quickadd/QuickAdd';
import { PlannerScreen } from './features/planner/PlannerScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { StatusBar } from './features/game/StatusBar';
import { StatusScreen } from './features/game/StatusScreen';
import { AreasScreen } from './features/areas/AreasScreen';
import { FriendsScreen } from './features/friends/FriendsScreen';
import { GamesScreen } from './features/games/GamesScreen';
import { TodayScreen } from './features/today/TodayScreen';
import { WeekScreen } from './features/week/WeekScreen';
import { WeightScreen } from './features/weight/WeightScreen';
import { areaOf, sceneFor } from './shared/areas';
import { Scene } from './shared/Scene';
import { useFavorites } from './shared/favorites';

// Games and knowledge cards bring a lot of content, so each loads on demand.
const ChessScreen = lazy(() => import('./features/chess/ChessScreen'));
const SudokuScreen = lazy(() => import('./features/sudoku/SudokuScreen'));
const CrosswordScreen = lazy(() => import('./features/crossword/CrosswordScreen'));
const KnowledgeScreen = lazy(() => import('./features/knowledge/KnowledgeScreen'));

export default function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Only a tap inside the app fades the next screen in; opening the app or going back does not.
  const isPush = useNavigationType() === 'PUSH';
  const favorites = useFavorites() ?? [];
  const area = areaOf(pathname);
  // An open area without its own tab belongs to "Alle".
  const isInAll = pathname === '/areas' || (!!area && !favorites.includes(area));
  const tabs = favorites.map(({ path, label, icon: Icon }) => (
    <NavLink key={path} to={path}>
      <Icon size={20} aria-hidden />
      {label}
    </NavLink>
  ));
  const scene = { '--scene': `url("${sceneFor(pathname)}")` } as CSSProperties;
  return (
    <div className="app-frame" style={scene}>
      <div className="app">
        <Scene />
        {/* Level and rank are global, so they sit above every module. */}
        <header className="app-header">
          <StatusBar />
          <IconButton label="Einstellungen" variant="ghost" icon={<Settings size={20} />} onClick={() => navigate('/settings')} />
        </header>
        <main key={pathname} className={`app-content${isPush ? ' page-enter' : ''}`}>
          <Routes>
            <Route path="/" element={<Navigate to="/today" replace />} />
            <Route path="/today" element={<TodayScreen />} />
            <Route path="/areas" element={<AreasScreen />} />
            <Route path="/weight" element={<WeightScreen />} />
            <Route path="/games" element={<GamesScreen />} />
            <Route path="/games/chess" element={<Suspense><ChessScreen /></Suspense>} />
            <Route path="/games/sudoku" element={<Suspense><SudokuScreen /></Suspense>} />
            <Route path="/games/crossword" element={<Suspense><CrosswordScreen /></Suspense>} />
            <Route path="/chess" element={<Navigate to="/games/chess" replace />} />
            <Route path="/knowledge" element={<Suspense><KnowledgeScreen /></Suspense>} />
            <Route path="/friends" element={<FriendsScreen />} />
            <Route path="/week" element={<WeekScreen />} />
            <Route path="/habits" element={<HabitsScreen />} />
            <Route path="/habits/:id" element={<HabitDetailScreen />} />
            <Route path="/planner" element={<PlannerScreen />} />
            <Route path="/fitness" element={<FitnessScreen />} />
            <Route path="/fitness/training" element={<ActiveWorkoutScreen />} />
            <Route path="/fitness/workouts/:id" element={<WorkoutDetailScreen />} />
            <Route path="/fitness/exercises/:id" element={<ExerciseDetailScreen />} />
            <Route path="/nutrition" element={<NutritionScreen />} />
            <Route path="/status" element={<StatusScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/today" replace />} />
          </Routes>
        </main>
        <nav className="bottom-nav" aria-label="Hauptnavigation">
          <NavLink to="/today">
            <Sun size={20} aria-hidden />
            Heute
          </NavLink>
          {tabs[0]}
          <QuickAdd />
          {tabs[1]}
          <NavLink to="/areas" className={isInAll ? 'active' : ''}>
            <LayoutGrid size={20} aria-hidden />
            Alle
          </NavLink>
        </nav>
      </div>
    </div>
  );
}
