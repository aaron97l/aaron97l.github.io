import fs from 'node:fs';
import path from 'node:path';

export const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * 生成适合作为 URL 片段/文件名的 slug。
 * 保留中文、英文、数字、下划线和连字符，其余字符转为连字符。
 */
export function slugify(value = '') {
  return String(value)
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]+/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function stripHtml(html = '') {
  return String(html)
    .replace(/<pre\b[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text = '', max = 140) {
  const chars = Array.from(String(text));
  if (chars.length <= max) return String(text);
  return `${chars.slice(0, max).join('').replace(/[，。；、：,.;:\s]+$/u, '')}…`;
}

export function readingTime(text = '', wordsPerMinute = 300) {
  const cjk =
    (String(text).match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) || [])
      .length;
  const latin =
    (String(text)
      .replace(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, ' ')
      .match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
  return Math.max(1, Math.ceil(cjk / 400 + latin / wordsPerMinute));
}

export function formatDate(date, style = 'long') {
  if (!date) return '';
  const [year, month, day] = String(date).split('-');
  if (!year || !month || !day) return String(date);
  if (style === 'short') return `${year}.${month}.${day}`;
  if (style === 'compact') return `${year}-${month}-${day}`;
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

export function toRssDate(date) {
  if (!date) return new Date().toUTCString();
  const parsed = new Date(`${date}T00:00:00+08:00`);
  return Number.isNaN(parsed.getTime())
    ? new Date().toUTCString()
    : parsed.toUTCString();
}

export function todayInShanghai() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function writeFile(file, content) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content, 'utf8');
}

export function isExternalUrl(url = '') {
  return /^https?:\/\//i.test(url) || /^mailto:/i.test(url);
}

export function normalizeBase(base = '/') {
  if (!base) return '/';
  let normalized = String(base).trim();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (!normalized.endsWith('/')) normalized = `${normalized}/`;
  return normalized.replace(/\/{2,}/g, '/');
}

export function normalizeSiteUrl(url = '') {
  return String(url).trim().replace(/\/+$/g, '');
}
