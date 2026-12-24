import { useState } from 'react';
import { readPosition, type Square, targets } from './rules';

const images = import.meta.glob<string>('../../assets/chess/*.svg', { eager: true, query: '?url', import: 'default' });
const pieceImage = (type: string, color: string) => images[`../../assets/chess/${color === 'w' ? 'l' : 'd'}${type}.svg`];

const NAMES: Record<string, string> = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];

interface Props {
  fen: string;
  side: 'w' | 'b';
  /** Last move, like `e2e4`. */
  last?: string;
  hint?: string;
  isLocked: boolean;
  onMove: (uci: string) => void;
}

/** Tap a piece, then its target. Mount with a key per position so a selection never outlives a move. */
export function Board({ fen, side, last, hint, isLocked, onMove }: Props) {
  const [from, setFrom] = useState<Square>();
  const [promotion, setPromotion] = useState<string>();
  const position = readPosition(fen);
  const goals = from && !isLocked ? targets(fen, from) : undefined;
  const ranks = side === 'w' ? RANKS : [...RANKS].reverse();
  const files = side === 'w' ? FILES : [...FILES].reverse();

  // Offset in squares from where the moved piece came, seen from this side of the board.
  const slide = last ? ({
    '--dx': files.indexOf(last[0]) - files.indexOf(last[2]),
    '--dy': ranks.indexOf(Number(last[1])) - ranks.indexOf(Number(last[3])),
  } as React.CSSProperties) : undefined;

  const tap = (square: Square) => {
    if (isLocked) return;
    if (from && goals?.has(square)) {
      if (goals.get(square)) setPromotion(from + square);
      else {
        setFrom(undefined);
        onMove(from + square);
      }
      return;
    }
    setFrom(square !== from && position.pieces.get(square)?.color === side ? square : undefined);
  };

  return (
    <div className="chess-board">
      {ranks.flatMap((rank, y) => files.map((file, x) => {
        const square = `${file}${rank}` as Square;
        const piece = position.pieces.get(square);
        const classes = [
          (x + y) % 2 ? 'dark' : 'light',
          (last?.startsWith(square) || last?.slice(2, 4) === square) && 'last',
          (square === from || square === hint) && 'selected',
          square === position.checkedKing && 'check',
          goals?.has(square) && (piece ? 'capture' : 'target'),
        ];
        return (
          <button
            key={square}
            type="button"
            className={classes.filter(Boolean).join(' ')}
            aria-label={`${square}${piece ? ` ${NAMES[piece.type]} ${piece.color === 'w' ? 'Weiß' : 'Schwarz'}` : ''}${goals?.has(square) ? ', möglicher Zug' : ''}`}
            onClick={() => tap(square)}
          >
            {piece && (
              <img
                src={pieceImage(piece.type, piece.color)}
                alt=""
                draggable={false}
                className={last?.slice(2, 4) === square ? 'moved' : undefined}
                style={last?.slice(2, 4) === square ? slide : undefined}
              />
            )}
            {x === 0 && <span className="rank" aria-hidden>{rank}</span>}
            {y === 7 && <span className="file" aria-hidden>{file}</span>}
          </button>
        );
      }))}
      {promotion && (
        <div className="chess-promotion" role="group" aria-label="Umwandeln in" onClick={(e) => e.target === e.currentTarget && setPromotion(undefined)}>
          {['q', 'r', 'b', 'n'].map((type) => (
            <button
              key={type}
              type="button"
              aria-label={NAMES[type]}
              onClick={() => {
                setPromotion(undefined);
                setFrom(undefined);
                onMove(promotion + type);
              }}
            >
              <img src={pieceImage(type, side)} alt="" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
