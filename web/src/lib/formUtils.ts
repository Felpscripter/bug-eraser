export const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());
