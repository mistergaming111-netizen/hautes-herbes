import { useCallback, useEffect, useState } from 'react';
import { EXTRA_PAGES, MODES, type Route } from '../data/modes';

const ROUTES: Route[] = ['home', 'epreuve', 'ile', ...MODES.map((m) => m.route), ...EXTRA_PAGES.map((p) => p.route)];

export interface RouteState {
  route: Route;
  /** segment après la route : #/defi/<code> */
  param: string | null;
  /** paramètres de requête : #/classique?d=2026-12-01 */
  query: URLSearchParams;
}

export function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const [head, ...rest] = path.split('/');
  const route = (ROUTES as string[]).includes(head) ? (head as Route) : 'home';
  return { route, param: rest.length ? decodeURIComponent(rest.join('/')) : null, query: new URLSearchParams(qs) };
}

export function useRoute(): [RouteState, (r: Route, extra?: string) => void] {
  const [state, setState] = useState<RouteState>(parseHash);
  useEffect(() => {
    const on = () => {
      setState(parseHash());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: Route, extra = '') => {
    window.location.hash = r === 'home' ? '/' : `/${r}${extra}`;
  }, []);
  return [state, go];
}
