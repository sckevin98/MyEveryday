import type { CSSProperties } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { CalendarDays, Dumbbell, ListChecks, Settings, Utensils, type LucideIcon } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HabitsScreen } from './features/habits/HabitsScreen';
import { HabitDetailScreen } from './features/habits/HabitDetailScreen';
import { FitnessScreen } from './features/fitness/FitnessScreen';
import { ActiveWorkoutScreen } from './features/fitness/ActiveWorkoutScreen';
import { ExerciseDetailScreen, WorkoutDetailScreen } from './features/fitness/DetailScreens';
import { PlannerScreen } from './features/planner/PlannerScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { StatusBar } from './features/game/StatusBar';
import { StatusScreen } from './features/game/StatusScreen';
import { sceneFor } from './shared/scenes';

interface Module {
  path: string;
  label: string;
  icon: LucideIcon;
}

// One entry per tool. A new module gets a route below and an entry here.
const MODULES: Module[] = [
  { path: '/habits', label: 'Habits', icon: ListChecks },
  { path: '/planner', label: 'Planer', icon: CalendarDays },
  { path: '/fitness', label: 'Fitness', icon: Dumbbell },
  { path: '/nutrition', label: 'Kalorien', icon: Utensils },
  { path: '/settings', label: 'Einstellungen', icon: Settings },
];

function ComingSoon({ title }: { title: string }) {
  return <EmptyState title={title} description="Dieses Modul kommt als Nächstes." />;
}

export default function App() {
  const { pathname } = useLocation();
  const scene = { '--scene': `url("${sceneFor(pathname)}")` } as CSSProperties;
  return (
    <div className="app-frame" style={scene}>
      <div className="app">
        {/* Level and rank are global, so they sit above every module. */}
        <header className="app-header">
          <StatusBar />
        </header>
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Navigate to="/habits" replace />} />
            <Route path="/habits" element={<HabitsScreen />} />
            <Route path="/habits/:id" element={<HabitDetailScreen />} />
            <Route path="/planner" element={<PlannerScreen />} />
            <Route path="/fitness" element={<FitnessScreen />} />
            <Route path="/fitness/training" element={<ActiveWorkoutScreen />} />
            <Route path="/fitness/workouts/:id" element={<WorkoutDetailScreen />} />
            <Route path="/fitness/exercises/:id" element={<ExerciseDetailScreen />} />
            <Route path="/nutrition" element={<ComingSoon title="Kalorien Tracker" />} />
            <Route path="/status" element={<StatusScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/habits" replace />} />
          </Routes>
        </main>
        <nav className="bottom-nav" aria-label="Module">
          {MODULES.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path}>
              <Icon size={20} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
