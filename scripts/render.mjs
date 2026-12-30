// Turns docs/stats.json into the animated SVGs, docs/site.json and the generated part of README.md.
// The SVGs animate with SMIL, so they also move for people whose system has UI animations switched off.
import { readFile, writeFile } from 'node:fs/promises';
import { LOGOS, PROJECTS, TOOLS } from './config.mjs';

const root = new URL('../', import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), 'utf8'));
const s = await read('docs/stats.json');
const name = await read('docs/name-points.json');
const PAGE = `https://${s.user.toLowerCase()}.github.io/${s.user}/`;

const THEMES = {
  light: { ink: '#1f2328', soft: '#59636e', faint: '#d1d9e0', accent: '#3350e0' },
  dark: { ink: '#f0f6fc', soft: '#9198a1', faint: '#3d444d', accent: '#8fa3ff' },
};
const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const r1 = (n) => Math.round(n * 10) / 10;
const r4 = (n) => Math.round(n * 1e4) / 1e4;
let seed = 1863;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());

const svg = (w, h, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${body}</svg>\n`;

const loop = (attr, dur, values, begin = 0) => `<animate attributeName="${attr}" dur="${r1(dur)}s" begin="-${r1(begin)}s" repeatCount="indefinite" values="${values}"/>`;

// The stream itself: three depths of stars that never stop drifting, and a shooting star every few seconds.
const stream = (() => {
  const layer = (n, W, H, dur) => ({ dur, d: Array.from({ length: n }, () => { const x = r1(rnd() * W), y = r1(rnd() * H); return `M${x} ${y}h.01M${r1(x + W)} ${y}h.01`; }).join('') });
  const make = (W, H) => [layer(70, W, H, 70), layer(36, W, H, 38), layer(16, W, H, 20)];
  const cache = {};
  return (t, W, H) => {
    const layers = (cache[`${W}x${H}`] ??= make(W, H));
    const shot = (x, y, dur, begin) => `<path d="M0 0l70 -22" stroke="url(#tail)" stroke-width="2" stroke-linecap="round" opacity="0"><animateTransform attributeName="transform" type="translate" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite" keyTimes="0;.16;1" values="${x} ${y};${x - 420} ${y + 132};${x - 420} ${y + 132}"/><animate attributeName="opacity" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite" keyTimes="0;.03;.11;.16;1" values="0;1;1;0;0"/></path>`;
    return `<defs><linearGradient id="tail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="70" y2="-22"><stop stop-color="${t.accent}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient></defs>
<g stroke="${t.soft}" stroke-linecap="round" fill="none">${layers.map((l, i) => `<path d="${l.d}" stroke-width="${[1.2, 1.8, 2.5][i]}" opacity="${[0.55, 0.6, 0.7][i]}"><animateTransform attributeName="transform" type="translate" dur="${l.dur}s" repeatCount="indefinite" values="0 0;-${W} 0"/></path>`).join('')}</g>
${shot(W * 0.98, H * 0.05, 9, 7)}${shot(W * 0.62, H * 0.02, 13, 5)}`;
  };
})();

// The name, gathering out of the Star Stream. It is cut into narrow strips so a wave can keep running through it.
const nameArt = (() => {
  const W = 840, H = 250, STRIP = 20, strips = {};
  for (let i = 0; i < name.length; i += 2) (strips[Math.floor(name[i] / STRIP) * 2 + (rnd() < 0.3 ? 1 : 0)] ??= []).push([name[i], name[i + 1], rnd() * W, rnd() * H]);
  const path = (pts) => pts.map(([x, y]) => `M${r1(x)} ${r1(y)}h.01`).join('');
  const parts = Object.entries(strips).map(([key, g]) => {
    const mix = (k, jitter) => path(g.map(([x, y, nx, ny]) => [x * k + nx * (1 - k) + gauss() * jitter, y * k + ny * (1 - k) + gauss() * jitter]));
    const home = mix(1, 0), noise = mix(0, 0);
    return { strip: key >> 1, twinkles: key % 2, home, frames: [noise, mix(0.45, 9), home, home, noise].join(';'), twinkle: 1.6 + rnd() * 2 };
  });
  return (t) => svg(W, H, 'Ghibran', `${stream(t, W, H)}<g stroke="${t.ink}" stroke-linecap="round" fill="none">${parts.map((p) => {
    const o = p.strip * 0.0016;
    return `<path d="${p.home}" stroke-width="${p.twinkles ? 3.4 : 2.6}"><animate attributeName="d" dur="24s" repeatCount="indefinite" calcMode="spline" keyTimes="0;${r4(0.05 + o)};${r4(0.12 + o)};${r4(0.86 + o)};1" keySplines="${Array(4).fill('.45 0 .2 1').join(';')}" values="${p.frames}"/><animateTransform attributeName="transform" type="translate" dur="4s" begin="-${r1(4 - ((p.strip * STRIP) / 420) * 4 + 8)}s" repeatCount="indefinite" calcMode="spline" keySplines=".37 0 .63 1;.37 0 .63 1" keyTimes="0;.5;1" values="0 -5;0 5;0 -5"/>${p.twinkles ? loop('opacity', p.twinkle, '1;.15;1', p.twinkle * rnd()) : ''}</path>`;
  }).join('')}</g>`);
})();

// Each star is a day of the last six months. Unbroken days are joined, and the constellations appear in order.
const skyArt = (() => {
  const W = 840, H = 330, L = 16, R = 824, T = 44, B = 272, LOOP = 24;
  const days = s.days.slice(-182), max = Math.max(1, ...days.map((d) => d.count));
  const X = (i) => r1(L + (i / (days.length - 1)) * (R - L)), Y = (c) => r1(B - Math.sqrt(c / max) * (B - T));
  const first = Math.max(0, days.findIndex((d) => d.count));
  const when = (i) => ((i - first) / (days.length - first)) * 0.25;
  const reveal = (attr, from, to, i) => {
    const t = when(i);
    return `<animate attributeName="${attr}" dur="${LOOP}s" repeatCount="indefinite" keyTimes="0;${r4(t + 0.001)};${r4(t + 0.05)};.95;1" values="${from};${from};${to};${to};${from}"/>`;
  };
  const star = (x, y, r) => `M${x} ${r1(y - r)}Q${x} ${y} ${r1(x + r)} ${y}Q${x} ${y} ${x} ${r1(y + r)}Q${x} ${y} ${r1(x - r)} ${y}Q${x} ${y} ${x} ${r1(y - r)}Z`;
  const pace = days.map(() => [1.4 + rnd() * 2.4, rnd() * 3]);
  const runs = [];
  days.forEach((d, i) => { if (d.count) (i && days[i - 1].count ? runs.at(-1) : runs[runs.push([]) - 1]).push(i); });
  const longest = runs.reduce((a, b) => (b.length >= a.length ? b : a), []);
  const peak = days.reduce((a, d, i) => (d.count > days[a].count ? i : a), 0);
  return (t) => svg(W, H, 'Contributions per day over six months. Unbroken days are joined into constellations.', `<style>text{font:15px ${FONT};fill:${t.soft}}</style>
${stream(t, W, B - 10)}
${days.map((d, i) => (d.date.endsWith('-01') ? `<text x="${X(i)}" y="${B + 38}" text-anchor="${i > 175 ? 'end' : 'start'}">${day(d.date, { month: 'short' })}</text>` : '')).join('')}
<g fill="${t.faint}">${days.map((d, i) => (d.count ? '' : `<circle cx="${X(i)}" cy="${B}" r="1.3"/>`)).join('')}</g>
<g fill="none" stroke-linejoin="round">${runs.filter((r) => r.length > 1).map((r) => `<path d="M${r.map((i) => `${X(i)} ${Y(days[i].count)}`).join('L')}" pathLength="1" stroke-dasharray="1 1" stroke="${r === longest ? t.accent : t.soft}" stroke-width="${r === longest ? 2.4 : 1.3}">${reveal('stroke-dashoffset', 1, 0, r[0])}</path>`).join('')}</g>
<g fill="${t.accent}">${runs.filter((r) => r.length > 1).map((r) => `<circle r="${r === longest ? 4.5 : 3}"><animateMotion dur="${r1(1.2 + r.length * 0.55)}s" repeatCount="indefinite" path="M${[...r, ...r.slice(0, -1).reverse()].map((i) => `${X(i)} ${Y(days[i].count)}`).join('L')}"/>${reveal('opacity', 0, 1, r.at(-1))}</circle>`).join('')}</g>
<g fill="${t.ink}">${days.map((d, i) => (d.count ? `<g>${reveal('opacity', 0.12, 1, i)}<path d="${star(X(i), Y(d.count), r1(4.5 + 8 * Math.sqrt(d.count / max)))}">${loop('opacity', pace[i][0], '1;.3;1', pace[i][1])}</path></g>` : '')).join('')}</g>
${days[peak].count ? `<text x="${X(peak) + (peak > 91 ? -16 : 16)}" y="${Y(days[peak].count) + 5}" text-anchor="${peak > 91 ? 'end' : 'start'}">${days[peak].count} on ${day(days[peak].date, { day: 'numeric', month: 'short' })}${reveal('opacity', 0, 1, peak)}</text>` : ''}`);
})();

// Messages from the Star Stream, one after another.
const messages = [
  '[ You have entered the Star Stream. ]',
  '[ Exclusive attribute: Machine Learning. ]',
  s.streak.current.days ? `[ The constellation ‘Keeper of Green Squares’ has noticed a ${s.streak.current.days}-day streak. ]` : '[ The constellation ‘Keeper of Green Squares’ awaits the next commit. ]',
  `[ ${s.totals.commits} commits have been added to the story. ]`,
];
const messageArt = (t) => svg(840, 56, messages.join(' '), `<style>text{font:italic 20px ${FONT};fill:${t.ink}}</style>${messages.map((m, i) => {
  const n = messages.length, a = i / n, b = (i + 1) / n, w = m.length * 9.6 + 24, x = r1(420 - w / 2);
  const type = [a, a + 0.42 / n, b - 0.1 / n, b].map(r4);
  const times = [...(i ? [0] : []), ...type, ...(i < n - 1 ? [1] : [])], fill = (v) => [...(i ? [v[0]] : []), ...v, ...(i < n - 1 ? [v[3]] : [])].join(';');
  const run = (attr, v) => `<animate attributeName="${attr}" dur="${n * 5}s" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${fill(v)}"/>`;
  return `<clipPath id="m${i}"><rect x="${x}" width="${i ? 0 : r1(w)}" height="56">${run('width', [0, r1(w), r1(w), 0])}</rect></clipPath><text x="420" y="35" text-anchor="middle" clip-path="url(#m${i})">${esc(m)}</text>`;
}).join('')}`);

const picture = (file, width, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="./assets/${file}-dark.svg"><img src="./assets/${file}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
const logo = (tool, size) => {
  const l = LOGOS[tool];
  if (!l) return '';
  const img = `<img src="${l.light}" width="${size}" height="${size}" alt="${esc(tool)}" title="${esc(tool)}">`;
  return l.dark === l.light ? img : `<picture><source media="(prefers-color-scheme: dark)" srcset="${l.dark}">${img}</picture>`;
};

const repoOf = Object.fromEntries(s.repos.map((r) => [r.name, r]));
const projects = PROJECTS.filter((p) => repoOf[p.repo]);

function generated() {
  const { current, longest } = s.streak;
  const grid = (items, note) => {
    const rows = [];
    for (let i = 0; i < items.length; i += 7) rows.push(`<tr>\n${items.slice(i, i + 7).map((t) => `<td align="center" width="112">${logo(t.name ?? t, 40)}<br><sub>${esc(t.name ?? t)}${note ? `<br>${note(t)}` : ''}</sub></td>`).join('\n')}\n</tr>`);
    return `<table>\n${rows.join('\n')}\n</table>`;
  };
  const months = {};
  const at = (m) => (months[m] ??= { contributions: 0, active: 0, commits: 0 });
  for (const d of s.days) if (d.count) { at(d.date.slice(0, 7)).contributions += d.count; at(d.date.slice(0, 7)).active++; }
  for (const c of s.commits) at(c.date.slice(0, 7)).commits++;
  const rows = Object.entries(months).sort().reverse().slice(0, 12).map(([m, v]) => `<tr><td>${day(m + '-01', { month: 'long', year: 'numeric' })}</td><td align="right">${v.commits}</td><td align="right">${v.contributions}</td><td align="right">${v.active}</td></tr>`).join('\n');
  const recent = s.commits.slice(0, 8).map((c) => `<li><a href="${esc(c.url)}">${esc(c.message.slice(0, 90))}</a><br><sub>${esc(c.repo)}, ${day(c.date)}</sub></li>`).join('\n');

  return `${picture('messages', 840, messages.join(' '))}

## Star Stream

Every star is a day of the last six months, higher when it was busier. Days without a break join into constellations, and the longest one is in blue.

<a href="${PAGE}">${picture('sky', 840, 'Star chart of daily contributions, with streaks drawn as constellations')}</a>

**${s.totals.commits}** commits. **${current.days}**-day streak, **${longest.days}** at my best. **${s.totals.contributionsLastYear}** contributions in the last year.<br>
[Open the Star Stream](${PAGE}) to read it day by day.

## Scenarios

${projects.filter((p) => p.ml).map((p) => `### [${p.title}](${repoOf[p.repo].url})

${p.text}

${p.tools.map((t) => logo(t, 24)).join('&nbsp;&nbsp;')}`).join('\n\n')}

Other scenarios: ${projects.filter((p) => !p.ml).map((p) => `[${p.title}](${repoOf[p.repo].url}), ${p.text[0].toLowerCase()}${p.text.slice(1).replace(/\.$/, '')}`).join('; ')}.

## Tools

${TOOLS.map(([title, items]) => `**${title}**\n\n${grid(items)}`).join('\n\n')}

**Languages I use most, by number of projects**

${grid(s.languages.filter((l) => LOGOS[l.name]).slice(0, 7), (l) => `${l.repos} ${l.repos === 1 ? 'project' : 'projects'}`)}

## Progress

<details>
<summary>Month by month</summary>
<br>
<table>
<tr><th align="left">Month</th><th>Commits</th><th>Contributions</th><th>Active days</th></tr>
${rows}
</table>
</details>
<details>
<summary>Latest commits</summary>
<br>
<ul>
${recent}
</ul>
</details>

<sub>Updated ${day(s.today)} from public activity.</sub>`;
}

const readmeUrl = new URL('README.md', root);
const readme = await readFile(readmeUrl, 'utf8');
const block = /(<!-- stats:start -->)[\s\S]*(<!-- stats:end -->)/;
if (!block.test(readme)) throw new Error('README.md is missing the stats:start / stats:end markers');

const text = generated();
await Promise.all([
  ...Object.entries(THEMES).flatMap(([mode, t]) => [
    writeFile(new URL(`assets/name-${mode}.svg`, root), nameArt(t)),
    writeFile(new URL(`assets/sky-${mode}.svg`, root), skyArt(t)),
    writeFile(new URL(`assets/messages-${mode}.svg`, root), messageArt(t)),
  ]),
  writeFile(new URL('docs/site.json', root), JSON.stringify({ projects, tools: TOOLS, logos: LOGOS }, null, 1) + '\n'),
  writeFile(readmeUrl, readme.replace(block, (_, a, b) => `${a}\n${text}\n${b}`)),
]);
console.log('Rendered SVGs, site.json and README.md');
