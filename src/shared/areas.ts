import {
  CalendarDays, ChartNoAxesColumn, Dumbbell, Gamepad2, Lightbulb, ListChecks, type LucideIcon, Scale, Trophy, Users, Utensils,
} from 'lucide-react';
import fitness from '../assets/scenes/fitness.webp';
import games from '../assets/scenes/games.webp';
import habits from '../assets/scenes/habits.webp';
import nutrition from '../assets/scenes/nutrition.webp';
import planner from '../assets/scenes/planner.webp';
import status from '../assets/scenes/status.webp';
import week from '../assets/scenes/week.webp';
import weight from '../assets/scenes/weight.webp';

export interface Area {
  path: string;
  label: string;
  icon: LucideIcon;
  group: string;
  /** Background of the screen and of the tile. */
  scene: string;
}

// Every tool of the app. A new one needs an entry here and its routes in App.tsx.
export const AREAS: Area[] = [
  { path: '/fitness', label: 'Fitness', icon: Dumbbell, group: 'Körper', scene: fitness },
  { path: '/nutrition', label: 'Kalorien', icon: Utensils, group: 'Körper', scene: nutrition },
  { path: '/weight', label: 'Gewicht', icon: Scale, group: 'Körper', scene: weight },
  { path: '/habits', label: 'Habits', icon: ListChecks, group: 'Alltag', scene: habits },
  { path: '/planner', label: 'Planer', icon: CalendarDays, group: 'Alltag', scene: planner },
  { path: '/knowledge', label: 'Wissen', icon: Lightbulb, group: 'Kopf', scene: week },
  { path: '/games', label: 'Spiele', icon: Gamepad2, group: 'Kopf', scene: games },
  { path: '/friends', label: 'Freunde', icon: Users, group: 'Gemeinsam', scene: status },
  { path: '/week', label: 'Woche', icon: ChartNoAxesColumn, group: 'Rückblick', scene: week },
  { path: '/status', label: 'Status', icon: Trophy, group: 'Rückblick', scene: status },
];

const firstSegment = (pathname: string) => `/${pathname.split('/')[1]}`;

export const areaOf = (pathname: string) => AREAS.find((a) => a.path === firstSegment(pathname));

/** Screens that are no area (Heute, Alle, Einstellungen) share the rooftop. */
export const sceneFor = (pathname: string) => areaOf(pathname)?.scene ?? status;
