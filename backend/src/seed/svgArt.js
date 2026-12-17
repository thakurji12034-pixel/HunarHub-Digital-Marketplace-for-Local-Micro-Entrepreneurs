/**
 * Generate crisp, lightweight (<3 KB) SVG artwork buffers stored inside MongoDB Image collection
 * so every seeded artisan avatar and product card renders reliably via /api/images/:id.
 */

const PALETTES = {
  cobbler: { bg: '#FEF3C7', accent: '#92400E', dark: '#451A03', badge: '#D97706' },
  'potter-kumhar': { bg: '#FFEDD5', accent: '#C2410C', dark: '#7C2D12', badge: '#EA580C' },
  tailor: { bg: '#DCFCE7', accent: '#15803D', dark: '#14532D', badge: '#16A34A' },
  artisan: { bg: '#FCE7F3', accent: '#9D174D', dark: '#500724', badge: '#BE185D' },
  'small-vendor': { bg: '#ECFCCB', accent: '#3F6212', dark: '#1A2E05', badge: '#65A30D' },
};

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildProductSvgBuffer(categorySlug, title, subtitle) {
  const p = PALETTES[categorySlug] || PALETTES.artisan;
  const label = escXml(title.slice(0, 28));
  const sub = escXml((subtitle || categorySlug).slice(0, 32));

  const motifMap = {
    'potter-kumhar': `<ellipse cx="200" cy="170" rx="56" ry="20" fill="${p.dark}" opacity="0.16"/>
      <path d="M168 95 C150 120 148 165 200 165 C252 165 250 120 232 95 L238 82 L162 82 Z" fill="${p.accent}"/>
      <ellipse cx="200" cy="82" rx="38" ry="10" fill="${p.dark}"/>
      <path d="M162 122 Q200 136 238 122" stroke="#FDE68A" stroke-width="4" fill="none"/>`,
    cobbler: `<rect x="135" y="146" width="130" height="18" rx="6" fill="${p.dark}"/>
      <path d="M142 146 L152 104 Q180 112 204 128 L254 134 Q264 140 258 148 Z" fill="${p.accent}"/>
      <circle cx="176" cy="122" r="3" fill="#FEF3C7"/><circle cx="190" cy="128" r="3" fill="#FEF3C7"/>`,
    tailor: `<path d="M158 84 L182 84 Q200 102 218 84 L242 84 L256 122 L236 130 L232 108 L232 168 L168 168 L168 108 L164 130 L144 122 Z" fill="${p.accent}"/>
      <line x1="200" y1="98" x2="200" y2="166" stroke="#FEF9C3" stroke-width="2.5" stroke-dasharray="5 4"/>`,
    artisan: `<circle cx="200" cy="125" r="46" fill="none" stroke="${p.accent}" stroke-width="6"/>
      <circle cx="200" cy="125" r="30" fill="${p.badge}" opacity="0.22"/>
      <polygon points="200,88 212,115 240,125 212,135 200,162 188,135 160,125 188,115" fill="${p.accent}"/>`,
    'small-vendor': `<rect x="148" y="100" width="104" height="68" rx="14" fill="${p.accent}"/>
      <path d="M168 100 Q200 66 232 100" stroke="${p.dark}" stroke-width="6" fill="none"/>
      <rect x="166" y="122" width="68" height="24" rx="6" fill="#FEF9C3"/>`,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.bg}"/>
        <stop offset="100%" stop-color="#FFFFFF"/>
      </linearGradient>
    </defs>
    <rect width="400" height="260" fill="url(#g)" rx="16"/>
    <circle cx="54" cy="44" r="32" fill="${p.badge}" opacity="0.12"/>
    <circle cx="352" cy="216" r="42" fill="${p.accent}" opacity="0.1"/>
    ${motifMap[categorySlug] || motifMap.artisan}
    <rect x="24" y="188" width="352" height="52" rx="10" fill="#FFFFFF" fill-opacity="0.9"/>
    <text x="200" y="210" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="${p.dark}">${label}</text>
    <text x="200" y="229" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" fill="${p.accent}">${sub}</text>
  </svg>`;

  return Buffer.from(svg, 'utf8');
}

export function buildAvatarSvgBuffer(categorySlug, name, city) {
  const p = PALETTES[categorySlug] || PALETTES.artisan;
  const initials = escXml(
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('')
  );
  const safeName = escXml(name.slice(0, 22));
  const safeCity = escXml(city.slice(0, 22));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <rect width="240" height="240" rx="28" fill="${p.bg}"/>
    <circle cx="120" cy="96" r="48" fill="${p.accent}"/>
    <text x="120" y="110" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="800" fill="#FFFFFF">${initials}</text>
    <text x="120" y="176" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="${p.dark}">${safeName}</text>
    <text x="120" y="198" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="${p.accent}">${safeCity}</text>
  </svg>`;

  return Buffer.from(svg, 'utf8');
}
