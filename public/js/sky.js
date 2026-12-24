// The sky on Today follows the city's own sun: its colour, and how far the sun or moon has travelled.
// Every colour is dark enough for white text.
const SKY_COLORS = { night: '#14305c', dawn: '#4a4a7c', morning: '#1c5f78', noon: '#17665f', gold: '#74561f', sunset: '#8f412c' };
function skyAt(now, t, before, after) {
  const c = SKY_COLORS, m = 6e4;
  const stops = [[t.sahari - 60 * m, c.night], [t.sahari + 20 * m, c.dawn], [t.sunrise + 40 * m, c.morning], [t.dhuhr, c.noon], [t.asr, c.noon], [t.iftar - 45 * m, c.gold], [t.iftar, c.sunset], [t.iftar + 60 * m, c.night]];
  const i = stops.findIndex(([at]) => at > now), a = stops[i - 1], b = stops[i];
  const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const mix = (x, y, f) => '#' + rgb(x).map((v, k) => Math.round(v + (rgb(y)[k] - v) * f).toString(16).padStart(2, '0')).join('');
  const color = i < 1 ? c.night : b[0] > a[0] ? mix(a[1], b[1], (now - a[0]) / (b[0] - a[0])) : b[1];
  const day = now >= t.sahari && now < t.iftar;
  const [from, to] = day ? [t.sahari, t.iftar] : now < t.sahari ? [before.iftar, t.sahari] : [t.iftar, after.sahari];
  return { color, day, f: Math.min(1, Math.max(0, (now - from) / (to - from))) || 0 };
}
// A quiet arc with the sun or moon on it
function skyArc({ day, f }) {
  const x = 20 + 280 * f, y = 78 - 4 * 62 * f * (1 - f);
  return `<svg class="path" viewBox="0 0 320 92" aria-hidden="true"><path d="M20 78Q160 -46 300 78"/><path class="gone" pathLength="1" stroke-dasharray="${f.toFixed(3)} 1" d="M20 78Q160 -46 300 78"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="glow" r="13"/>${day ? '<circle class="orb" r="8"/>' : '<path class="orb" d="M3-8.500A9 9 0 1 0 8.500 3 7 7 0 0 1 3-8.500z"/>'}</g></svg>`;
}
