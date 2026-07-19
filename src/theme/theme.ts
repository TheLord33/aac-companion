// Calm, high-contrast palette tuned for AAC use: large touch targets,
// low visual noise, and colors distinct enough to be a wayfinding cue
// per category (a common AAC convention - e.g. Fitzgerald key coloring).
export const colors = {
  background: '#F7F7FA',
  surface: '#FFFFFF',
  text: '#1C1C28',
  textMuted: '#6B6B7A',
  border: '#E1E1E8',
  primary: '#3B6EF6',
  primaryPressed: '#2E56C4',
  danger: '#E0453F',
  success: '#2FA86A',
  categories: {
    needs: '#F6A93B',
    feelings: '#B060E0',
    food: '#2FA86A',
    actions: '#3B6EF6',
    people: '#E0577B',
    core: '#4BB8C9',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
} as const;

export type CategoryKey = keyof typeof colors.categories;

export function withOpacity(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.substring(0, 2), 16);
  const g = parseInt(value.substring(2, 4), 16);
  const b = parseInt(value.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
