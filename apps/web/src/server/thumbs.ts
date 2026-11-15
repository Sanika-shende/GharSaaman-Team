/**
 * Product thumbnails drawn as SVG from the product's shape and colour, so the demo
 * catalogue has consistent images without any binary assets. Sellers' uploaded photos
 * take precedence when present.
 */
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

export function productThumbSvg(p: { shape: string; color: string; finishType?: string | null; material?: string | null; title: string }) {
  const c = p.color;
  const d = shade(c, -0.18);
  const l = shade(c, 0.12);
  const floor = '<ellipse cx="200" cy="262" rx="150" ry="14" fill="#000" opacity="0.08"/>';
  let art = '';
  switch (p.shape) {
    case 'sofa':
      art = `${floor}<rect x="60" y="120" width="280" height="80" rx="22" fill="${d}"/><rect x="48" y="150" width="304" height="80" rx="20" fill="${c}"/><rect x="40" y="140" width="40" height="95" rx="18" fill="${d}"/><rect x="320" y="140" width="40" height="95" rx="18" fill="${d}"/><rect x="88" y="168" width="108" height="34" rx="12" fill="${l}"/><rect x="204" y="168" width="108" height="34" rx="12" fill="${l}"/><rect x="70" y="232" width="8" height="24" fill="#3b2a1e"/><rect x="322" y="232" width="8" height="24" fill="#3b2a1e"/>`;
      break;
    case 'armchair':
    case 'chair':
      art = `${floor}<rect x="125" y="90" width="150" height="110" rx="26" fill="${d}"/><rect x="110" y="160" width="180" height="62" rx="18" fill="${c}"/><rect x="132" y="170" width="136" height="28" rx="10" fill="${l}"/><rect x="128" y="222" width="8" height="36" fill="#3b2a1e"/><rect x="264" y="222" width="8" height="36" fill="#3b2a1e"/>`;
      break;
    case 'coffee_table':
    case 'side_table':
    case 'dining_table':
    case 'study_desk':
      art = `${floor}<rect x="70" y="140" width="260" height="22" rx="8" fill="${c}"/><rect x="70" y="158" width="260" height="8" fill="${d}"/><rect x="92" y="166" width="12" height="90" fill="${d}"/><rect x="296" y="166" width="12" height="90" fill="${d}"/>`;
      break;
    case 'tv_unit':
    case 'cabinet':
    case 'pooja_unit':
    case 'wardrobe': {
      const tall = p.shape === 'wardrobe' || p.shape === 'pooja_unit';
      const y = tall ? 50 : 150;
      const h = tall ? 205 : 80;
      let flutes = '';
      for (let x = 72; x < 328; x += 12) flutes += `<rect x="${x}" y="${y + 8}" width="6" height="${h - 16}" fill="${l}" opacity="0.35"/>`;
      art = `${floor}<rect x="60" y="${y}" width="280" height="${h}" rx="6" fill="${c}"/>${flutes}<rect x="198" y="${y + 6}" width="4" height="${h - 12}" fill="${d}"/>${p.shape === 'pooja_unit' ? `<path d="M120 ${y + 40} q80 -50 160 0" stroke="#C9A36A" stroke-width="6" fill="none"/>` : ''}`;
      break;
    }
    case 'bed':
      art = `${floor}<rect x="60" y="80" width="280" height="90" rx="14" fill="${d}"/><rect x="50" y="160" width="300" height="70" rx="12" fill="${c}"/><rect x="62" y="150" width="276" height="34" rx="12" fill="#F4F1EB"/><rect x="80" y="135" width="100" height="30" rx="12" fill="${l}"/><rect x="220" y="135" width="100" height="30" rx="12" fill="${l}"/>`;
      break;
    case 'rug':
      art = `<g transform="translate(200 175) scale(1 0.55) rotate(45)"><rect x="-120" y="-120" width="240" height="240" rx="6" fill="${c}"/><rect x="-100" y="-100" width="200" height="200" fill="none" stroke="${d}" stroke-width="6"/><rect x="-70" y="-70" width="140" height="140" fill="none" stroke="${l}" stroke-width="4"/></g>`;
      break;
    case 'plant':
      art = `${floor}<path d="M165 200 h70 l-8 58 h-54z" fill="#D9CFC2"/><g fill="${c}"><ellipse cx="200" cy="100" rx="28" ry="56"/><ellipse cx="160" cy="130" rx="22" ry="48" transform="rotate(-30 160 130)"/><ellipse cx="240" cy="130" rx="22" ry="48" transform="rotate(30 240 130)"/></g><g fill="${d}"><ellipse cx="178" cy="160" rx="16" ry="36" transform="rotate(-50 178 160)"/><ellipse cx="222" cy="160" rx="16" ry="36" transform="rotate(50 222 160)"/></g>`;
      break;
    case 'floor_lamp':
      art = `${floor}<rect x="196" y="100" width="8" height="150" fill="#2b2b2b"/><ellipse cx="200" cy="256" rx="40" ry="8" fill="#2b2b2b"/><path d="M150 100 h100 l-18 -62 h-64z" fill="${c}" stroke="${d}" stroke-width="2"/><circle cx="200" cy="104" r="40" fill="#FFD79A" opacity="0.25"/>`;
      break;
    case 'pendant':
      art = `<rect x="198" y="20" width="4" height="90" fill="#333"/><path d="M130 180 q70 -100 140 0z" fill="${c}"/><ellipse cx="200" cy="180" rx="70" ry="8" fill="${d}"/><ellipse cx="200" cy="200" rx="60" ry="22" fill="#FFD79A" opacity="0.35"/>`;
      break;
    case 'wall_art':
      art = `<rect x="70" y="60" width="120" height="160" fill="#fff" stroke="#8a6a4a" stroke-width="8"/><circle cx="130" cy="120" r="34" fill="${c}"/><rect x="90" y="160" width="80" height="40" fill="${d}" opacity="0.6"/><rect x="210" y="60" width="120" height="160" fill="#fff" stroke="#8a6a4a" stroke-width="8"/><path d="M220 200 q50 -110 100 0z" fill="${l}"/>`;
      break;
    case 'mirror':
      art = `<circle cx="200" cy="140" r="100" fill="${c}"/><circle cx="200" cy="140" r="86" fill="#DDE6EA"/><path d="M150 90 l40 -20 M140 120 l70 -40" stroke="#fff" stroke-width="6" opacity="0.7"/>`;
      break;
    case 'finish':
    default:
      art = finishSwatch(p.finishType ?? '', p.material ?? '', c, d, l);
  }
  const title = p.title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600" role="img" aria-label="${title}"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F5F2"/><stop offset="1" stop-color="#ECE8E2"/></linearGradient></defs><rect width="400" height="300" fill="url(#bg)"/>${art}</svg>`;
}

function finishSwatch(ft: string, mat: string, c: string, d: string, l: string) {
  let s = `<rect x="40" y="30" width="320" height="240" rx="10" fill="${c}"/>`;
  if (ft === 'louver') {
    for (let x = 40; x < 360; x += 20) s += `<rect x="${x}" y="30" width="14" height="240" fill="${l}" opacity="0.5"/><rect x="${x + 14}" y="30" width="6" height="240" fill="${d}"/>`;
  } else if (ft === 'panel') {
    for (let x = 40; x < 360; x += 10) s += `<rect x="${x}" y="30" width="5" height="240" fill="${d}" opacity="0.25"/>`;
    if (mat === 'panel' && c.toLowerCase() > '#e') s += `<rect x="70" y="60" width="110" height="180" fill="none" stroke="${d}" stroke-width="4"/><rect x="220" y="60" width="110" height="180" fill="none" stroke="${d}" stroke-width="4"/>`;
  } else if (ft === 'tile' || ft === 'stone') {
    for (let x = 40; x <= 360; x += 80) s += `<rect x="${x}" y="30" width="1.5" height="240" fill="${d}" opacity="0.5"/>`;
    s += `<rect x="40" y="150" width="320" height="1.5" fill="${d}" opacity="0.5"/>`;
    if (mat === 'marble') s += `<path d="M40 90 C120 70 160 140 240 110 S330 60 360 80" stroke="#9a9590" stroke-width="2" fill="none" opacity="0.6"/><path d="M40 210 C110 190 190 240 260 200 S340 170 360 190" stroke="#9a9590" stroke-width="1.5" fill="none" opacity="0.5"/>`;
  } else if (ft === 'wood' || ft === 'laminate') {
    if (mat === 'herringbone') {
      for (let y = 10; y < 300; y += 30) for (let x = 20; x < 380; x += 60) s += `<path d="M${x} ${y} l30 30 l30 -30" stroke="${d}" stroke-width="3" fill="none" opacity="0.6"/>`;
    } else {
      for (let y = 30; y < 270; y += 24) s += `<rect x="40" y="${y}" width="320" height="1.5" fill="${d}" opacity="0.6"/><rect x="${60 + ((y * 7) % 200)}" y="${y}" width="1.5" height="24" fill="${d}" opacity="0.6"/>`;
    }
  } else if (ft === 'false_ceiling') {
    s += `<rect x="80" y="70" width="240" height="160" fill="${l}"/><rect x="80" y="70" width="240" height="160" fill="none" stroke="#FFD79A" stroke-width="6" opacity="0.8"/>`;
    if (mat === 'slat') for (let x = 90; x < 320; x += 14) s += `<rect x="${x}" y="80" width="8" height="140" fill="${d}"/>`;
  } else if (ft === 'wallpaper') {
    for (let y = 50; y < 270; y += 50) for (let x = 60; x < 360; x += 60) s += `<ellipse cx="${x + ((y / 50) % 2) * 30}" cy="${y}" rx="10" ry="22" fill="${l}" transform="rotate(30 ${x} ${y})"/>`;
  } else if (ft === 'paint') {
    s = `<rect x="40" y="30" width="320" height="240" rx="10" fill="${c}"/><rect x="250" y="190" width="90" height="60" rx="8" fill="#fff" opacity="0.8"/><text x="295" y="226" font-family="Inter, sans-serif" font-size="16" text-anchor="middle" fill="#333">${c.toUpperCase()}</text>`;
  }
  return s;
}
