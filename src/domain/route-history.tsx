/**
 * The route immediately before this one, scoped to one mounted app.
 *
 * The catalogue and the record are separate lazy views, so the reader's
 * previous address has to survive the switch between them. A React context
 * does that without keeping either view's data, and it resets when the app
 * itself unmounts (a reload or a new tab).
 */
import { createContext, useContext } from 'react';
import type { Route } from './route';

export const RouteHistoryContext = createContext<Route | null>(null);

export function usePreviousRoute(): Route | null {
  return useContext(RouteHistoryContext);
}
