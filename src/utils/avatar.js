const cache = new Map();

function normalizeSeed(seed) {
  return String(seed || 'visitor').trim().toLowerCase() || 'visitor';
}

function seedHash(seed) {
  // simple deterministic 32-bit hash for non-md5 seeds (nickname fallback)
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function buildSvg(seed) {
  const hex = /^[0-9a-f]{32}$/i.test(seed) ? seed.toLowerCase() : seedHash(seed);
  const hue = parseInt(hex.slice(0, 2), 16) % 360;
  const bg = `hsl(${hue}, 28%, 90%)`;
  const fg = `hsl(${hue}, 38%, 38%)`;
  const accent = `hsl(${(hue + 32) % 360}, 45%, 52%)`;

  const cells = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const code = parseInt(hex[(row * 3 + col) % hex.length], 16);
      if ((code + row + col) % 2 === 0) {
        const fill = (row + col) % 2 === 0 ? fg : accent;
        const x = 5 + col * 6;
        const y = 5 + row * 6;
        cells.push(`<rect x="${x}" y="${y}" width="6" height="6" fill="${fill}"/>`);
        const mirrorX = 5 + (4 - col) * 6;
        if (mirrorX !== x) {
          cells.push(`<rect x="${mirrorX}" y="${y}" width="6" height="6" fill="${fill}"/>`);
        }
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img">` +
    `<rect width="40" height="40" fill="${bg}"/>` +
    `${cells.join('')}` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function avatarDataUrl(seed) {
  const key = normalizeSeed(seed);
  if (!cache.has(key)) {
    cache.set(key, buildSvg(key));
  }
  return cache.get(key);
}
