// Reads public GitHub data and writes docs/stats.json.
// Nothing is written unless every request succeeds, so a bad run keeps the old data.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { HIDDEN } from './config.mjs';

const USER = process.env.PROFILE_USER || 'Ghibran-nim';
const TOKEN = process.env.GITHUB_TOKEN;
// The API reports commit times in UTC; the contribution calendar uses the author's local day.
const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.PROFILE_TZ || 'Asia/Jakarta', dateStyle: 'short' });

async function get(url, { json = true, allow = [] } = {}) {
  const headers = { 'User-Agent': 'profile-stats' };
  if (json) headers.Accept = 'application/vnd.github+json';
  if (json && TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    } catch (err) {
      if (attempt < 3) continue;
      throw new Error(`${url}: ${err.message}`);
    }
    if (res.ok) return json ? res.json() : res.text();
    if (allow.includes(res.status)) return null;
    if (res.status >= 500 && attempt < 3) continue;
    throw new Error(`${url}: HTTP ${res.status}`);
  }
}

async function pages(url) {
  const all = [];
  for (let page = 1; ; page++) {
    // 409 is GitHub's answer for a repository with no commits yet.
    const batch = await get(`${url}&per_page=100&page=${page}`, { allow: [409] });
    if (!batch) return all;
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

// Search sometimes times out on GitHub's side and returns part of the answer; asking again usually completes it.
async function search(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await get(url);
    if (!res.incomplete_results) return res;
    await new Promise((done) => setTimeout(done, attempt * 3000));
  }
  throw new Error('GitHub search kept returning incomplete results');
}

// Public repositories owned by other people that contain this user's commits.
// GitHub search returns at most 1,000 commits, newest first.
async function collaborations() {
  const found = new Map();
  for (let page = 1; page <= 10; page++) {
    const res = await search(`https://api.github.com/search/commits?q=author:${USER}&sort=author-date&per_page=100&page=${page}`);
    for (const { repository: r } of res.items)
      if (!r.fork && r.owner.login !== USER) found.set(r.full_name, r);
    if (res.items.length < 100) break;
  }
  return Promise.all([...found.keys()].map((name) => get(`https://api.github.com/repos/${name}`)));
}

export function parseCalendar(html) {
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+|No) contributions?/g))
    counts.set(m[1], m[2] === 'No' ? 0 : Number(m[2].replaceAll(',', '')));
  const days = [];
  for (const [cell] of html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="([^"]+)"/)[1];
    const id = cell.match(/\bid="([^"]+)"/)?.[1];
    if (!counts.has(id)) throw new Error(`No contribution count for ${date}: GitHub's page layout may have changed`);
    days.push({ date, count: counts.get(id) });
  }
  return days;
}

// A streak survives until the end of today, so an empty "today" does not break it.
export function streaks(days) {
  const runs = [];
  let run = null;
  for (const d of days) {
    if (d.count > 0) {
      if (!run) runs.push((run = { days: 0, start: d.date, end: d.date }));
      run.days++;
      run.end = d.date;
    } else run = null;
  }
  const none = { days: 0, start: null, end: null };
  const last = runs.at(-1);
  const alive = last && days.slice(-2).some((d) => d.date === last.end);
  return {
    current: alive ? last : none,
    longest: runs.reduce((a, b) => (b.days >= a.days ? b : a), none),
  };
}

export function rankLanguages(repos) {
  const langs = {};
  for (const r of repos.filter((r) => !r.fork))
    for (const [name, bytes] of Object.entries(r.languages)) {
      const l = (langs[name] ??= { name, repos: 0, bytes: 0 });
      l.repos++;
      l.bytes += bytes;
    }
  return Object.values(langs).sort((a, b) => b.repos - a.repos || b.bytes - a.bytes);
}

async function main() {
  const calendar = `https://github.com/users/${USER}/contributions`;
  const [user, ownRepos, teamRepos, recentHtml] = await Promise.all([
    get(`https://api.github.com/users/${USER}`),
    pages(`https://api.github.com/users/${USER}/repos?type=owner`),
    collaborations(),
    get(calendar, { json: false }),
  ]);

  const recent = parseCalendar(recentHtml).sort((a, b) => a.date.localeCompare(b.date));
  if (recent.length < 360) throw new Error(`Only ${recent.length} calendar days parsed`);
  const today = recent.at(-1).date;
  const born = user.created_at.slice(0, 10);

  const years = [];
  for (let y = Number(born.slice(0, 4)); y <= Number(today.slice(0, 4)); y++) years.push(y);
  const [yearHtml, repos] = await Promise.all([
    Promise.all(years.map((y) => get(`${calendar}?from=${y}-01-01&to=${y}-12-31`, { json: false }))),
    Promise.all([...ownRepos, ...teamRepos].filter((r) => !HIDDEN.includes(r.name)).map(async (r) => {
      const name = r.owner.login === USER ? r.name : r.full_name;
      const [languages, commits] = await Promise.all([
        get(r.languages_url),
        pages(`https://api.github.com/repos/${r.full_name}/commits?author=${USER}`),
      ]);
      return {
        name, url: r.html_url, description: r.description, fork: r.fork,
        pushed: r.pushed_at.slice(0, 10), languages,
        log: commits.map((c) => ({
          sha: c.sha, repo: name, url: c.html_url,
          at: c.commit.author.date, date: localDay.format(new Date(c.commit.author.date)), message: c.commit.message.split('\n')[0],
        })),
      };
    })),
  ]);

  const byDate = new Map([...yearHtml.flatMap(parseCalendar), ...recent].map((d) => [d.date, d]));
  const days = [...byDate.values()]
    .filter((d) => d.date >= born && d.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Forks and copies can share history: count each commit once.
  const commits = [...new Map(repos.flatMap((r) => r.log).map((c) => [c.sha, c])).values()]
    .sort((a, b) => b.at.localeCompare(a.at));

  const stats = {
    user: USER, today, since: born,
    totals: {
      commits: commits.length,
      contributionsLastYear: recent.reduce((n, d) => n + d.count, 0),
      activeDays: days.filter((d) => d.count).length,
    },
    streak: streaks(days),
    languages: rankLanguages(repos),
    repos: repos.map(({ log, ...r }) => ({ ...r, commits: log.length }))
      .sort((a, b) => b.pushed.localeCompare(a.pushed)),
    days, commits,
  };
  await writeFile(new URL('../docs/stats.json', import.meta.url), JSON.stringify(stats, null, 1) + '\n');
  console.log(today, JSON.stringify(stats.totals), JSON.stringify(stats.streak));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
