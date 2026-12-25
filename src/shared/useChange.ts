import { useState } from 'react';

interface Change {
  /** New minus old, per value; all 0 until something changes. */
  diffs: number[];
  /** Goes up with every change, for use as a React key. */
  id: number;
}

/**
 * How the values moved while the component was on screen. Nothing counts as a change when a screen opens
 * or when `scope` differs, e.g. because a new boss took over. Keep the number of values the same.
 */
export function useChange(values: number[] | undefined, scope = ''): Change {
  const [state, setState] = useState<Change & { values?: number[]; scope: string }>({ diffs: [], id: 0, scope });
  if (!values || (scope === state.scope && values.every((v, i) => v === state.values?.[i]))) return state;
  const isSame = scope === state.scope && state.values;
  const next = { values, scope, diffs: values.map((v, i) => (isSame ? v - state.values![i] : 0)), id: state.id + 1 };
  setState(next);
  return next;
}
