import type { View } from '../components/Header';

export function viewFromPath(pathname: string): View {
  if (pathname === '/board') return 'board';
  if (pathname === '/settings') return 'settings';
  return 'home';
}

export function pathForView(view: View): string {
  return `/${view}`;
}
