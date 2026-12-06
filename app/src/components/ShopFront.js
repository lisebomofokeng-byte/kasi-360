import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

const GLYPH = {
  basket: '<path d="M4 10h16l-2 9H6zM8 10l3-6M16 10l-3-6M9 14v2M12 14v2M15 14v2"/>',
  bread: '<path d="M5 11a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v8H5z"/><path d="M9 8v3M12 8v3M15 8v3"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M12 7c0-2 2-2 2-4"/>',
  scissors: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M8 15L18 4M16 15L6 4"/>',
  car: '<path d="M3 16v-4l2-5h14l2 5v4z"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/><path d="M5 12h14"/>',
  shirt: '<path d="M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9L6 10 3 7z"/>',
  leaf: '<path d="M5 19C5 9 11 5 20 4c0 9-4 15-14 15zM5 19l8-8"/>',
  fire: '<path d="M12 21a6 6 0 0 1-6-6c0-4 4-6 4-11 3 2 8 6 8 11a6 6 0 0 1-6 6z"/>',
  phone: '<path d="M7 2h10v20H7zM11 18h2"/>',
};

const darken = (hex, f = 0.7) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
};

// Painted shopfront: the shop's colour, an awning, a window with its glyph and a door.
function ShopFront({ shop, height = 118, id = '' }) {
  const g = `g${shop.id}${id}`;
  const dots = Array.from({ length: 12 }, (_, i) => `<circle cx="${i * 36 + 10}" cy="18" r="3"/><circle cx="${i * 36 + 28}" cy="34" r="2"/>`).join('');
  const awning = Array.from({ length: 7 }, (_, i) => `<path d="M${236 + i * 20} 62h20v18a10 10 0 0 1-20 0z" fill="${i % 2 ? '#fff' : shop.awn}"/>`).join('');
  const xml = `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shop.col}"/><stop offset="1" stop-color="${darken(shop.col)}"/></linearGradient></defs>
  <rect width="400" height="200" fill="url(#${g})"/>
  <g opacity=".14" fill="#fff">${dots}</g>
  <rect x="230" y="56" width="150" height="144" fill="#000" opacity=".18"/>
  <rect x="236" y="62" width="140" height="138" fill="${shop.wall}"/>
  <g>${awning}</g>
  <rect x="248" y="100" width="56" height="44" rx="3" fill="#1b1d33" opacity=".85"/>
  <rect x="318" y="104" width="44" height="96" rx="3" fill="#1b1d33" opacity=".85"/>
  <circle cx="354" cy="152" r="2.5" fill="${shop.awn}"/>
  <g transform="translate(262,106) scale(1.25)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[shop.k] || GLYPH.basket}</g>
  <rect x="0" y="188" width="400" height="12" fill="#000" opacity=".22"/>
</svg>`;
  return <SvgXml xml={xml} width="100%" height={height} />;
}

export default memo(ShopFront);
