export type PaletteId = 'clubm' | 'emerald' | 'midnight' | 'crimson' | 'palma';

export const PALETTES: { id: PaletteId; name: string; vibe: string; colors: string[] }[] = [
  { id: 'clubm', name: 'ClubM Classic', vibe: 'Deep teal, burgundy accents, warm cream', colors: ['#F5DABF', '#0F3D3A', '#6C151E'] },
  { id: 'emerald', name: 'Emerald Felt', vibe: 'Racing green with vintage brass', colors: ['#EFE6C8', '#0E4A33', '#B08A2E'] },
  { id: 'midnight', name: 'Midnight', vibe: 'Royal navy with glowing amber', colors: ['#E7E9F5', '#1B2550', '#C9852B'] },
  { id: 'crimson', name: 'Crimson Room', vibe: 'Mahogany and wine with verdigris', colors: ['#F3DCD2', '#5E1A1A', '#1F5A57'] },
  { id: 'palma', name: 'Palma Brown', vibe: 'Original deep brown and cream', colors: ['#ECE7DF', '#2B1700', '#B8862E'] },
];

export const PALETTE_KEY = 'palma-palette';
export const DEFAULT_PALETTE: PaletteId = 'clubm';

export function isPalette(v: unknown): v is PaletteId {
  return PALETTES.some((p) => p.id === v);
}

export function applyPalette(id: PaletteId) {
  if (id === DEFAULT_PALETTE) document.documentElement.removeAttribute('data-palette');
  else document.documentElement.setAttribute('data-palette', id);
  localStorage.setItem(PALETTE_KEY, id);
}

export function getStoredPalette(): PaletteId {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem(PALETTE_KEY) : null;
  return isPalette(v) ? v : DEFAULT_PALETTE;
}
