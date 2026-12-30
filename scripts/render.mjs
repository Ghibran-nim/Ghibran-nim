// Turns docs/stats.json into the animated SVGs and the generated part of README.md.
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const s = JSON.parse(await readFile(new URL('docs/stats.json', root), 'utf8'));
const PAGE = `https://${s.user.toLowerCase()}.github.io/${s.user}/`;

const C = { night: '#0B1030', panel: '#131A45', line: '#7FA8FF', text: '#E9EDFF', muted: '#A3AEDC', dim: '#39437A', gold: '#F5C451' };
const SERIF = `'Gowun Batang','Palatino Linotype',Palatino,Georgia,serif`;
const SANS = `'Segoe UI',system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif`;

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const repos = (n) => `${n} ${n === 1 ? 'repository' : 'repositories'}`;
const day = (d) => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = (m, o = { month: 'long', year: 'numeric' }) => new Date(m + '-01T00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r1 = (n) => Math.round(n * 10) / 10;

const CSS = `
.serif{font-family:${SERIF}}.sans{font-family:${SANS}}
.tw{animation:tw 5s ease-in-out infinite}
@keyframes tw{50%{opacity:.2}}
.flow{stroke-linecap:round;fill:none;animation:flow 9s linear infinite}
@keyframes flow{to{stroke-dashoffset:-240}}`;
const CALM = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const svg = (w, h, label, body, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><style>${CSS}${css}${CALM}</style>${body}</svg>\n`;

const dust = (w, h, n) => Array.from({ length: n }, (_, i) =>
  `<circle cx="${r1(rnd() * w)}" cy="${r1(rnd() * h)}" r="${r1(0.5 + rnd() * 1.3)}" fill="${i % 6 ? C.muted : C.gold}" opacity="${r1(0.3 + rnd() * 0.6)}"${i % 4 ? '' : ` class="tw" style="animation-delay:-${r1(rnd() * 5)}s"`}/>`).join('');

// The system window: a frame with an inner line and a star on each corner.
const spark = (x, y, r, fill = C.gold) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${fill}"/>`;
const frame = (w, h) =>
  `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="${C.panel}" stroke="${C.line}" stroke-width="1.5"/>
<rect x="16" y="16" width="${w - 32}" height="${h - 32}" fill="none" stroke="${C.line}" stroke-opacity=".3"/>
${[[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]].map(([x, y]) => spark(x, y, 9)).join('')}`;
const text = (x, y, size, t, { fill = C.text, font = 'sans', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" class="${font}" ${extra}>${esc(t)}</text>`;

function banner() {
  const streams = [
    'M880 292C850 210 960 170 900 110S640 90 560 40S300 30 -20 60',
    'M880 292C905 215 820 180 850 120S1010 60 1220 50',
    'M880 292C870 220 930 180 880 130S700 50 720 -20',
  ];
  const lines = (side) => [0, 1, 2, 3].map((i) =>
    `<path d="M${880 + side * 22} ${298 + i * 11}Q${880 + side * 90} ${272 + i * 11} ${880 + side * (158 + i * 5)} ${284 + i * 11}"/>`).join('');
  const page = (side) => `M880 290Q${880 + side * 80} 252 ${880 + side * 172} 272L${880 + side * 200} 338Q${880 + side * 90} 316 880 352Z`;
  const body = `
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#060A22"/><stop offset="1" stop-color="#1C2560"/></linearGradient>
<radialGradient id="glow"><stop stop-color="${C.gold}" stop-opacity=".5"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="400" fill="url(#sky)"/>${dust(1200, 400, 150)}
<ellipse cx="880" cy="280" rx="290" ry="150" fill="url(#glow)"/>
${streams.map((d, i) => `<path d="${d}" stroke="${C.gold}" stroke-opacity=".16" stroke-width="${16 - i * 4}" fill="none"/>
<path d="${d}" class="flow" stroke="${C.gold}" stroke-width="3.4" stroke-dasharray="0 24" style="animation-duration:${9 + i * 3}s"/>
<path d="${d}" class="flow" stroke="${C.text}" stroke-width="2" stroke-dasharray="0 40" style="animation-duration:${14 - i * 2}s" transform="translate(${7 - i * 6} ${5 - i * 3})"/>`).join('')}
<path d="M880 364Q970 328 1086 350L1056 270H704L674 350Q790 328 880 364Z" fill="#2A3680"/>
<path d="${page(-1)}" fill="#F4EBD2"/><path d="${page(1)}" fill="#FFF8E4"/>
<g fill="none" stroke="#8D7B55" stroke-opacity=".55" stroke-width="2">${lines(-1)}${lines(1)}</g>
<path d="M880 290V352" stroke="#8D7B55" stroke-width="2"/>
${text(70, 218, 104, 'Ghibran', { font: 'serif' })}
${text(76, 270, 27, 'Reading data, writing code,', { fill: C.muted })}
${text(76, 306, 27, 'one scenario at a time.', { fill: C.muted })}`;
  return svg(1200, 400, 'Ghibran. An open book releasing a stream of stars.', body);
}

function system() {
  const top = s.languages[0];
  const last = s.repos.find((r) => !r.fork && r.name !== s.user);
  const n = s.streak.current.days;
  const msgs = [
    ['Star Stream broadcast', `The channel of ${s.user} is now open.`],
    ['A constellation is watching', n ? `"Keeper of Green Squares" counts a ${n}-day streak.` : '"Keeper of Green Squares" awaits the next commit.'],
    top && ['Skill window', `${top.name} has reached Lv. ${top.repos}.`],
    last && ['Latest scenario', `${cut(last.name, 30)} moved on ${day(last.pushed)}.`],
  ].filter(Boolean);
  const total = msgs.length * 5;
  const p = 100 / msgs.length;
  const css = `
.m{opacity:0;animation:show ${total}s step-end infinite}
.t{animation:type ${total}s infinite}
@keyframes show{0%{opacity:1}${p}%{opacity:0}}
@keyframes type{0%{clip-path:inset(-20% 100% -20% 0);animation-timing-function:steps(36)}${r1(p * 0.4)}%,100%{clip-path:inset(-20% 0 -20% 0)}}
.c{animation:blink 1s step-end infinite}@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.m0{opacity:1}}`;
  const body = frame(840, 150) + msgs.map(([who, what], i) =>
    `<g class="m m${i}" style="animation-delay:${i * 5}s">${text(48, 62, 21, who, { fill: C.gold, font: 'serif' })}<g class="t" style="animation-delay:${i * 5}s">${text(48, 104, 27, what)}</g></g>`).join('')
    + `<path class="c" d="M786 112h16l-8 10z" fill="${C.line}"/>`;
  return svg(840, 150, msgs.map((m) => m.join(': ')).join(' '), body, css);
}

function status() {
  const cells = [
    [s.totals.commits, 'commits', `in ${repos(s.repos.filter((r) => r.commits).length)}`],
    [s.streak.current.days, 'current streak', s.streak.current.start ? `days, since ${day(s.streak.current.start)}` : 'ready to restart'],
    [s.streak.longest.days, 'longest streak', s.streak.longest.end ? `days, to ${day(s.streak.longest.end)}` : 'no streak yet'],
    [s.totals.contributionsLastYear, 'contributions', 'in the last year'],
  ];
  const body = frame(840, 200) + cells.map(([n, label, note], i) => {
    const x = 42 + i * 196;
    return (i ? `<path d="M${x - 16} 48V152" stroke="${C.dim}"/>` : '')
      + text(x, 98, 60, n, { fill: C.gold, font: 'serif' }) + text(x, 130, 22, label) + text(x, 156, 16, note.replace(/ \d{4}$/, ''), { fill: C.muted });
  }).join('');
  return svg(840, 200, cells.map((c) => c.join(' ')).join('. '), body);
}

// Each star is a day: further right is later, higher is busier. Unbroken days join into a constellation.
function constellation() {
  const W = 840, H = 330, L = 44, R = 26, top = 78, base = 272;
  const days = s.days.slice(-182);
  const max = Math.max(1, ...days.map((d) => d.count));
  const x = (i) => r1(L + (i * (W - L - R)) / (days.length - 1));
  const y = (c) => r1(base - Math.sqrt(c / max) * (base - top));
  let out = `<rect width="${W}" height="${H}" fill="${C.night}"/>${dust(W, 250, 50)}`
    + text(L - 14, 40, 24, 'Constellations of the last six months', { font: 'serif' });
  days.forEach((d, i) => {
    if (d.date.endsWith('-01')) out += `<path d="M${x(i)} ${base + 10}v8" stroke="${C.muted}"/>` + text(x(i), 312, 18, month(d.date.slice(0, 7), { month: 'short' }), { fill: C.muted });
  });
  let run = [];
  const flush = () => {
    if (run.length > 1) out += `<polyline points="${run.join(' ')}" fill="none" stroke="${C.line}" stroke-width="1.6" stroke-opacity=".8" pathLength="1" class="draw"/>`;
    run = [];
  };
  days.forEach((d, i) => (d.count ? run.push(`${x(i)},${y(d.count)}`) : flush()));
  flush();
  days.forEach((d, i) => {
    out += d.count
      ? `<g${i % 3 ? '' : ` class="tw" style="animation-delay:-${i % 5}s"`}>${spark(x(i), y(d.count), r1(5 + 8 * Math.sqrt(d.count / max)))}</g>`
      : `<circle cx="${x(i)}" cy="${base}" r="1.2" fill="${C.dim}"/>`;
  });
  const peak = days.reduce((a, b) => (b.count > a.count ? b : a));
  const pi = days.indexOf(peak);
  if (peak.count) out += text(x(pi) + (pi > 91 ? -14 : 14), y(peak.count) - 4, 18, `${peak.count} on ${day(peak.date).slice(0, -5)}`, { extra: pi > 91 ? 'text-anchor="end"' : '' });
  return svg(W, H, `Contributions per day over six months. Busiest day: ${plural(peak.count, 'contribution')} on ${day(peak.date)}.`, out,
    '.draw{stroke-dasharray:1;animation:draw 3s ease-out backwards}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}');
}

function skills() {
  const list = s.languages.slice(0, 6);
  const max = list[0]?.repos ?? 1;
  const H = 106 + list.length * 42;
  const body = frame(840, H) + text(48, 60, 24, 'Skill window', { font: 'serif' })
    + text(792, 60, 17, 'Level = projects using it', { fill: C.muted, extra: 'text-anchor="end"' })
    + list.map((l, i) => {
      const y = 110 + i * 42;
      return text(48, y, 22, l.name) + text(210, y, 22, `Lv. ${l.repos}`, { fill: C.gold })
        + `<rect x="300" y="${y - 13}" width="492" height="10" rx="4" fill="${C.dim}" opacity=".45"/>`
        + `<rect x="300" y="${y - 13}" width="${r1((492 * l.repos) / max)}" height="10" rx="4" fill="${C.line}" class="grow" style="animation-delay:${i * 0.12}s"/>`;
    }).join('');
  return svg(840, H, list.map((l) => `${l.name} level ${l.repos}`).join(', '), body,
    '.grow{transform-box:fill-box;transform-origin:left;animation:grow 1.2s ease-out backwards}@keyframes grow{from{transform:scaleX(0)}}');
}

function gate() {
  const body = `<rect x="6" y="6" width="428" height="68" fill="${C.gold}"/><rect x="11" y="11" width="418" height="58" fill="none" stroke="${C.night}" stroke-opacity=".5"/>
${spark(48, 40, 13, C.night)}${spark(392, 40, 13, C.night)}
${text(220, 49, 26, 'Enter the Star Stream', { fill: C.night, font: 'serif', extra: 'text-anchor="middle" font-weight="700"' })}`;
  return svg(440, 80, 'Enter the Star Stream', body);
}

function generated() {
  const langs = (r) => Object.keys(r.languages).slice(0, 3).join(', ') || 'No code detected';
  const scenarios = s.repos.filter((r) => !r.fork && r.name !== s.user).slice(0, 6).map((r) => `<details>
<summary><b>${esc(r.name)}</b></summary>
<br>
${r.description ? `<p>${esc(r.description)}</p>\n` : ''}<table>
<tr><td>Built with</td><td>${esc(langs(r))}</td></tr>
<tr><td>Commits</td><td>${r.commits}</td></tr>
<tr><td>Last push</td><td>${day(r.pushed)}</td></tr>
</table>
<p><a href="${esc(r.url)}">Open the repository</a></p>
</details>`).join('\n');

  const months = {};
  const at = (m) => (months[m] ??= { contributions: 0, active: 0, commits: 0 });
  for (const d of s.days) if (d.count) { at(d.date.slice(0, 7)).contributions += d.count; at(d.date.slice(0, 7)).active++; }
  for (const c of s.commits) at(c.date.slice(0, 7)).commits++;
  const rows = Object.entries(months).sort().reverse().slice(0, 12).map(([m, v]) =>
    `<tr><td>${month(m)}</td><td align="right">${v.commits}</td><td align="right">${v.contributions}</td><td align="right">${v.active}</td></tr>`).join('\n');
  const recent = s.commits.slice(0, 8).map((c) =>
    `<li><a href="${esc(c.url)}">${esc(cut(c.message, 80))}</a><br><sub>${esc(c.repo)}, ${day(c.date)}</sub></li>`).join('\n');
  const L = s.streak.longest, T = s.totals;

  return `<p align="center"><img src="./assets/system.svg" width="840" alt="System messages from the Star Stream"></p>

<p align="center"><img src="./assets/status.svg" width="840" alt="${T.commits} commits, ${s.streak.current.days}-day current streak, ${L.days}-day longest streak, ${T.contributionsLastYear} contributions in the last year"></p>

<p align="center"><a href="${PAGE}"><img src="./assets/constellation.svg" width="840" alt="Contributions per day over the last six months, drawn as stars"></a></p>

<p align="center"><a href="${PAGE}"><img src="./assets/gate.svg" width="380" alt="Enter the Star Stream: explore every day, project and commit"></a></p>

<p align="center"><img src="./assets/skills.svg" width="840" alt="Most used languages: ${esc(s.languages.slice(0, 6).map((l) => `${l.name} in ${repos(l.repos)}`).join(', '))}"></p>

## Scenarios

Open one to see how it was built.

${scenarios}

## Progress log

<details>
<summary><b>Month by month</b></summary>
<br>
<table>
<tr><th align="left">Month</th><th>Commits</th><th>Contributions</th><th>Active days</th></tr>
${rows}
</table>
</details>
<details>
<summary><b>Latest commits</b></summary>
<br>
<ul>
${recent}
</ul>
</details>

<sub>Last updated ${day(s.today)}. Public activity only.</sub>`;
}

const readmeUrl = new URL('README.md', root);
const readme = await readFile(readmeUrl, 'utf8');
const block = /(<!-- stats:start -->)[\s\S]*(<!-- stats:end -->)/;
if (!block.test(readme)) throw new Error('README.md is missing the stats:start / stats:end markers');

const art = { banner, system, status, constellation, skills, gate };
await Promise.all([
  ...Object.entries(art).map(([name, draw]) => writeFile(new URL(`assets/${name}.svg`, root), draw())),
  writeFile(readmeUrl, readme.replace(block, (_, a, b) => `${a}\n${generated()}\n${b}`)),
]);
console.log(`Rendered ${Object.keys(art).length} SVGs and README.md`);
