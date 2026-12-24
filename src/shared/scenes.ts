import fitness from '../assets/scenes/fitness.webp';
import habits from '../assets/scenes/habits.webp';
import nutrition from '../assets/scenes/nutrition.webp';
import planner from '../assets/scenes/planner.webp';
import status from '../assets/scenes/status.webp';

const SCENES: Record<string, string> = { fitness, habits, nutrition, planner, status, settings: status };

/** Background image for a route, picked by its first path segment. */
export function sceneFor(pathname: string): string {
  return SCENES[pathname.split('/')[1]] ?? habits;
}
