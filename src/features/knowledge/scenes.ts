import fitness from '../../assets/scenes/fitness.webp';
import games from '../../assets/scenes/games.webp';
import habits from '../../assets/scenes/habits.webp';
import nutrition from '../../assets/scenes/nutrition.webp';
import planner from '../../assets/scenes/planner.webp';
import status from '../../assets/scenes/status.webp';
import week from '../../assets/scenes/week.webp';
import weight from '../../assets/scenes/weight.webp';
import type { TopicId } from './lib';

/** Each topic borrows the background of another area. */
export const TOPIC_SCENE: Record<TopicId, string> = {
  psychology: weight,
  productivity: habits,
  fitness,
  money: planner,
  history: nutrition,
  science: status,
  philosophy: week,
  communication: games,
};
