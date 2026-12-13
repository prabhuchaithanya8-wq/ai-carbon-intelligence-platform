/**
 * Single source of truth for chart colors.
 * Every chart resolves colors by NAME (not by index), so "Electricity" is the
 * same green in donuts, bars and rankings on every page, in both themes.
 */

export const BRAND_GREEN = '#16a34a'

/** Fixed color per activity category — one distinct color each, so every
 *  slice is instantly distinguishable in donuts, bars, maps and rankings. */
export const CATEGORY_COLORS = {
  Electricity: '#16a34a',
  Fuel: '#ef4444',
  Transportation: '#3b82f6',
  'College Bus': '#f59e0b',
  Water: '#06b6d4',
  Waste: '#a855f7',
  Food: '#ec4899',
  Flights: '#f97316',
}

/** Fixed color per emission scope. */
export const SCOPE_COLORS = {
  'Scope 1': '#047857',
  'Scope 2': '#16a34a',
  'Scope 3': '#86efac',
}

const FALLBACKS = ['#16a34a', '#ef4444', '#3b82f6', '#f59e0b', '#06b6d4', '#a855f7']

/** Resolve a color for a data name, falling back deterministically. */
export const colorFor = (map, name, index = 0) =>
  map[name] ?? FALLBACKS[index % FALLBACKS.length]

/** Theme-aware axis + grid colors (pine tones, never grey). */
export const chartTheme = (theme) => ({
  tick: theme === 'dark' ? '#a3c9ae' : '#4f8a63',
  grid: theme === 'dark' ? 'rgba(255,255,255,0.08)' : '#e3efe7',
})

export const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #cde3d4',
  fontWeight: 700,
}
