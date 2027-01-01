import type { Stool } from './stools';

export const HISTORY_LIMIT = 10;

export interface History {
  past: Stool[][];
  stools: Stool[];
  future: Stool[][];
}

export type HistoryAction =
  /** One finished edit, which undo can take back */
  | { type: 'edit'; stools: Stool[] }
  /** A drag is one edit: save the state before it, then move without adding history */
  | { type: 'startDrag' }
  | { type: 'drag'; move: (stool: Stool) => Stool }
  | { type: 'undo' }
  | { type: 'redo' };

export function historyReducer(state: History, action: HistoryAction): History {
  const { past, stools, future } = state;

  switch (action.type) {
    case 'edit':
      return { past: [...past, stools].slice(-HISTORY_LIMIT), stools: action.stools, future: [] };
    case 'startDrag':
      return { past: [...past, stools].slice(-HISTORY_LIMIT), stools, future: [] };
    case 'drag':
      return { ...state, stools: stools.map(action.move) };
    case 'undo':
      if (past.length === 0) return state;
      return { past: past.slice(0, -1), stools: past[past.length - 1], future: [stools, ...future] };
    case 'redo':
      if (future.length === 0) return state;
      return { past: [...past, stools], stools: future[0], future: future.slice(1) };
  }
}
