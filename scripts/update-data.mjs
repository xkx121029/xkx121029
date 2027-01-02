import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'data.js');
const INDEX_FILE = path.join(ROOT, 'index.html');
const USERNAME = process.env.GITHUB_USER || 'xkx121029';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const API_BASE = process.env.GITHUB_API_BASE || 'https://api.github.com';
const FALLBACK_COLOR = '#8B7F89';
const FALLBACK_DESC = '还没写简介的新坑，先占个位。';

const LANG_COLORS = {
  Python: '#3776AB',
  Kotlin: '#A97BFF',
  Rust: '#DEA584',
  Go: '#00ADD8',
  'C++': '#F34B7D',
  'C#': '#178600',
  Dart: '#00B4AB',
  JavaScript: '#E8C547',
  TypeScript: '#3178C6',
  HTML: '#E34C26',
  Vue: '#41B883',
  Java: '#B07219',
  C: '#555555',
  Shell: '#89E051',
  CSS: '#663399',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Lua: '#000080',
  Zig: '#EC915C',
  Svelte: '#FF3E00',
  Astro: '#FF5A03',
  'Jupyter Notebook': '#DA5B0B'
};

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${USERNAME}-homepage-data-bot`,
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  return headers;
}

async function github(pathname) {
  const response = await fetch(`${API_BASE}${pathname}`, { headers: buildHeaders() });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`GitHub API ${response.status} for ${pathname}${body ? `: ${body.slice(0, 200)}` : ''}`);
  }
  return response.json();
}

async function fetchUser() {
  return github(`/users/${encodeURIComponent(USERNAME)}`);
}

async function fetchRepos() {
  const all = [];
  for (let page = 1; page <= 20; page += 1) {
    const batch = await github(`/users/${encodeURIComponent(USERNAME)}/repos?per_page=100&page=${page}&sort=updated&type=owner`);
    if (!Array.isArray(batch)) throw new Error('Unexpected repositories response');
    all.push(...batch);
    if (batch.length < 100) break;
  }
  const ownRepos = all.filter(repo => !repo.fork);
  return { ownRepos, forkCount: all.length - ownRepos.length };
}

function beijingDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const value = type => parts.find(part => part.type === type)?.value || '';
  return `${value('year')}.${value('month')}.${value('day')}`;
}

function normalizeLanguage(language) {
  return language || 'Web';
}

function colorFor(language) {
  return LANG_COLORS[language] || FALLBACK_COLOR;
}

function guessCategory(repo) {
  const text = `${repo.name || ''} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  const language = (repo.language || '').toLowerCase();
  if (/(agent|agentic|llm|mcp|acp|claw|gpt|chatbot|智能体|大模型|模型|(^|[^a-z])ai([^a-z]|$))/.test(text)) return 'ai';
  if (/(android|安卓|kotlin|compose)/.test(text) || language === 'kotlin') return 'android';
  if (/(game|gaming|three\.js|threejs|unity|godot|3d|游戏|农场|割草)/.test(text)) return 'games';
  if (/(docker|self-hosted|selfhosted|self hosted|server|cloud|sync|relay|proxy|nas|infra|oidc|webrtc|自托管|云盘|同步|中转|服务|托管|网关|部署)/.test(text)) return 'infra';
  if (/(desktop|windows|winforms|wpf|tauri|electron|flutter|dart|输入法|白板|播放器|清理|打铃)/.test(text) || ['rust', 'c#', 'c++', 'dart'].includes(language)) return 'desktop';
  return 'web';
}

function uniqueTags(repo) {
  const language = normalizeLanguage(repo.language);
  const topics = Array.isArray(repo.topics) ? repo.topics.map(String) : [];
  const tags = [];
  for (const tag of [language, ...topics]) {
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  if (tags.length === 1) tags.push('New');
  return tags.slice(0, 3);
}

function normalizeExisting(item, repo) {
  const language = normalizeLanguage(repo.language);
  return {
    id: Number(repo.id),
    name: repo.name,
    desc: item.desc,
    category: item.category,
    rank: Number(item.rank) || 0,
    language,
    langColor: colorFor(language),
    stars: Number(repo.stargazers_count) || 0,
    pushed: String(repo.pushed_at || '').slice(0, 10),
    created: String(repo.created_at || '').slice(0, 10),
    url: repo.html_url,
    homepage: repo.homepage || '',
    tags: Array.isArray(item.tags) ? item.tags : [],
    badge: item.badge || ''
  };
}

function makeNewRepo(repo, rank) {
  const language = normalizeLanguage(repo.language);
  return {
    id: Number(repo.id),
    name: repo.name,
    desc: String(repo.description || '').trim() || FALLBACK_DESC,
    category: guessCategory(repo),
    rank,
    language,
    langColor: colorFor(language),
    stars: Number(repo.stargazers_count) || 0,
    pushed: String(repo.pushed_at || '').slice(0, 10),
    created: String(repo.created_at || '').slice(0, 10),
    url: repo.html_url,
    homepage: repo.homepage || '',
    tags: uniqueTags(repo),
    badge: '新坑'
  };
}

function parseData(raw) {
  const match = raw.match(/window\.HAPPY_DATA\s*=\s*([\s\S]*);\s*$/);
  if (!match) throw new Error('data.js does not contain window.HAPPY_DATA');
  return JSON.parse(match[1]);
}

function buildNextData(current, user, ownRepos, forkCount) {
  const existing = Array.isArray(current.repos) ? current.repos : [];
  const apiById = new Map();
  const apiByName = new Map();
  for (const repo of ownRepos) {
    apiById.set(Number(repo.id), repo);
    apiByName.set(repo.name, repo);
  }

  const used = new Set();
  const keptOriginals = new Set();
  const nextRepos = [];

  for (const item of existing) {
    const repo = (item.id != null ? apiById.get(Number(item.id)) : null) || apiByName.get(item.name);
    if (!repo || used.has(Number(repo.id))) continue;
    used.add(Number(repo.id));
    keptOriginals.add(item);
    nextRepos.push(normalizeExisting(item, repo));
  }

  const fresh = ownRepos
    .filter(repo => !used.has(Number(repo.id)))
    .sort((a, b) => (Number(b.stargazers_count) || 0) - (Number(a.stargazers_count) || 0)
      || String(b.pushed_at || '').localeCompare(String(a.pushed_at || ''))
      || String(a.name).localeCompare(String(b.name)));

  let maxRank = nextRepos.reduce((max, repo) => Math.max(max, Number(repo.rank) || 0), 0);
  for (const repo of fresh) {
    maxRank += 1;
    nextRepos.push(makeNewRepo(repo, maxRank));
  }

  const stars = nextRepos.reduce((sum, repo) => sum + (Number(repo.stars) || 0), 0);
  const profile = {
    ...current.profile,
    repos: nextRepos.length,
    stars,
    forks: forkCount,
    followers: Number(user.followers) || 0,
    asOf: beijingDate()
  };

  const categories = Array.isArray(current.categories) ? current.categories : [];
  const removed = existing.filter(item => !keptOriginals.has(item)).map(item => item.name);

  return {
    data: { profile, categories, repos: nextRepos },
    added: fresh.map(repo => repo.name),
    removed
  };
}

function replaceInner(html, id, value) {
  const re = new RegExp(`(id="${id}"[^>]*>)[^<]*(<)`);
  return re.test(html) ? html.replace(re, `$1${value}$2`) : html;
}

function replaceStat(html, stat, value) {
  const re = new RegExp(`(data-stat="${stat}" data-count=")\\d+(">)\\d+(</span>)`);
  return re.test(html) ? html.replace(re, `$1${value}$2${value}$3`) : html;
}

function syncHtml(html, data) {
  const { repos, stars, forks, asOf } = data.profile;
  let next = html;
  next = replaceStat(next, 'repos', repos);
  next = replaceStat(next, 'stars', stars);
  next = replaceInner(next, 'ctaRepoCount', repos);
  next = replaceInner(next, 'projectsRepoCount', repos);
  next = replaceInner(next, 'aboutRepoCount', repos);
  next = replaceInner(next, 'factRepoCount', repos);
  next = replaceInner(next, 'factForkCount', forks);
  next = replaceInner(next, 'statsAsOf', asOf);
  return next;
}

async function main() {
  const raw = await readFile(DATA_FILE, 'utf8');
  const current = parseData(raw);
  const [user, repoInfo] = await Promise.all([fetchUser(), fetchRepos()]);
  const { data, added, removed } = buildNextData(current, user, repoInfo.ownRepos, repoInfo.forkCount);
  const output = `window.HAPPY_DATA = ${JSON.stringify(data, null, 2)};\n`;
  const htmlRaw = await readFile(INDEX_FILE, 'utf8');
  const htmlOutput = syncHtml(htmlRaw, data);

  let changed = false;
  if (output !== raw) {
    await writeFile(DATA_FILE, output, 'utf8');
    changed = true;
  }
  if (htmlOutput !== htmlRaw) {
    await writeFile(INDEX_FILE, htmlOutput, 'utf8');
    changed = true;
  }

  console.log(`[update-data] ${data.profile.asOf}: ${data.profile.repos} repos, ${data.profile.stars} stars, ${data.profile.forks} forks, ${data.profile.followers} followers`);
  if (added.length) console.log(`[update-data] added: ${added.join(', ')}`);
  if (removed.length) console.log(`[update-data] removed: ${removed.join(', ')}`);
  console.log(changed ? '[update-data] files updated' : '[update-data] data is already up to date');
}

main().catch(error => {
  console.error(`[update-data] failed: ${error.message}`);
  process.exitCode = 1;
});
