// The only place that uses the rules engine.
import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './lib.ts';

export type { Square };

export function play(fen: string, uci: string): string {
  const chess = new Chess(fen);
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return chess.fen();
}

export interface Position {
  turn: 'w' | 'b';
  isMate: boolean;
  /** Square of the king in check. */
  checkedKing?: Square;
  pieces: Map<Square, { type: string; color: 'w' | 'b' }>;
}

export function readPosition(fen: string): Position {
  const chess = new Chess(fen);
  const pieces: Position['pieces'] = new Map();
  for (const p of chess.board().flat()) if (p) pieces.set(p.square, { type: p.type, color: p.color });
  const turn = chess.turn();
  const king = [...pieces].find(([, p]) => p.type === 'k' && p.color === turn);
  return { turn, isMate: chess.isCheckmate(), checkedKing: chess.inCheck() ? king?.[0] : undefined, pieces };
}

/** Legal target squares of a piece; true marks a pawn promotion. */
export function targets(fen: string, from: Square): Map<Square, boolean> {
  return new Map(new Chess(fen).moves({ square: from, verbose: true }).map((m) => [m.to, !!m.promotion]));
}

/** Any mate counts, even if the puzzle lists another one; before that only the listed move forces it. */
export const isRightMove = (puzzle: Puzzle, ply: number, fen: string, uci: string) =>
  uci === puzzle.moves[ply] || readPosition(play(fen, uci)).isMate;
