export type Wallpaper = 'solid' | 'dots' | 'bugs' | 'waves' | 'checks';

export const WALLPAPERS: Wallpaper[] = ['solid', 'dots', 'bugs', 'waves', 'checks'];

export function isWallpaper(value: string | null): value is Wallpaper {
  return WALLPAPERS.includes(value as Wallpaper);
}
