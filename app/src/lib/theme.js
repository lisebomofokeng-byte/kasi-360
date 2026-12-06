// Kasi360 design tokens. Mirrors the Figma variables and the accessibility fixes
// from the design review (darker red and amber for contrast).
export const C = {
  indigo: '#23308f',
  indigoDeep: '#1a2470',
  indigoTint: '#e8eafa',
  sun: '#ffc93c',
  sunTint: '#fff4d1',
  sunInk: '#7a5500',
  coral: '#e5482f',
  red: '#c2381f', // 5.4:1 with white text
  redInk: '#b02f18',
  redTint: '#fde6e1',
  green: '#1b7a3a',
  greenTint: '#e3f4e8',
  star: '#855a00', // 5.6:1 on surface
  ink: '#14162b',
  mute: '#5b5f7a',
  line: '#e3e5f0',
  surface: '#f4f5fb',
  surface2: '#eceefa',
  bg: '#ffffff',
};

export const F = {
  display: 'Sora_700Bold',
  displaySemi: 'Sora_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { sm: 10, md: 12, lg: 16, xl: 20, pill: 999 };
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

// Minimum touch target from the design review.
export const TAP = 44;

export const money = (n) => 'R' + Number(n || 0).toFixed(2).replace('.', ',');

export const dateLabel = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(Date.now() - 864e5);
  const t = d.toTimeString().slice(0, 5);
  if (d.toDateString() === today.toDateString()) return `Today, ${t}`;
  if (d.toDateString() === y.toDateString()) return `Yesterday, ${t}`;
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
  return `${d.getDate()} ${m}, ${t}`;
};
