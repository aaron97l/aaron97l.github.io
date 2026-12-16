import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import config from '../site.config.mjs';
import { createMarkdown } from './markdown.mjs';
import * as U from './utils.mjs';
import * as T from './templates.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const notesDir = path.join(root, 'notes');
const contentDir = path.join(root, 'content');
const publicDir = path.join(root, 'public');
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

function resolveSite() {
  let base = U.normalizeBase(config.base || '/');
  let siteUrl = U.normalizeSiteUrl(config.url || '');
  const repository = process.env.GITHUB_REPOSITORY || '';
  const [owner, repo] = repository.split('/');

  if (owner && repo) {
    if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      base = '/';
      siteUrl = `https://${owner}.github.io`;
    } else {
      base = `/${repo}/`;
      siteUrl = `https://${owner}.github.io/${repo}`;
    }
  }

  if (process.env.SITE_BASE) base = U.normalizeBase(process.env.SITE_BASE);
  if (process.env.SITE_URL) siteUrl = U.normalizeSiteUrl(process.env.SITE_URL);

  return { base, siteUrl };
}

function asBoolean(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function normalizeDate(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const match = String(value).match(/(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

function parseTags(value) {
  const list = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[,，]/)
      : [];
  return [...new Set(list.map((tag) => String(tag).trim()).filter(Boolean))];
}

function dateFromFileStat(stat) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(stat.mtime);
}

function loadNotes(md, { includeDrafts = false } = {}) {
  if (!fs.existsSync(notesDir)) return [];

  const files = fs
    .readdirSync(notesDir)
    .filter(
      (file) =>
        file.toLowerCase().endsWith('.md') &&
        !file.startsWith('_') &&
        !file.startsWith('.'),
    )
    .sort();

  const notes = [];

  for (const filename of files) {
    const filePath = path.join(notesDir, filename);
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    let parsed;

    try {
      parsed = matter(raw);
    } catch (error) {
      throw new Error(`解析 front matter 失败：notes/${filename}\n${error.message}`);
    }

    const fm = parsed.data || {};
    if (asBoolean(fm.draft) && !includeDrafts) continue;

    // A rawHtml note is served as its own complete HTML document instead of
    // going through the Markdown renderer and the blog layout. This preserves
    // interactive charts, animations, MathJax output, and the page's own TOC.
    const declaredRawHtml = typeof fm.rawHtml === 'string' ? fm.rawHtml.trim() : '';
    let rawHtml = '';
    if (declaredRawHtml) {
      const rawPath = path.resolve(root, declaredRawHtml);
      const rootPrefix = `${root}${path.sep}`;
      if (!rawPath.startsWith(rootPrefix)) {
        throw new Error(
          `rawHtml 路径必须位于项目目录内：notes/${filename} → ${declaredRawHtml}`,
        );
      }
      if (!fs.existsSync(rawPath) || !fs.statSync(rawPath).isFile()) {
        throw new Error(
          `找不到 notes/${filename} 指定的 rawHtml 文件：${declaredRawHtml}`,
        );
      }
      rawHtml = fs.readFileSync(rawPath, 'utf8');
    }

    let body = String(parsed.content || '').trim();
    const leadingH1 = body.match(/^#\s+(.+?)\s*(?:\r?\n|$)/);
    const h1Title = leadingH1 ? leadingH1[1].trim() : '';
    if (leadingH1) body = body.slice(leadingH1[0].length).trimStart();

    const baseName = filename.replace(/\.md$/i, '');
    const rawSlug = fm.slug ? String(fm.slug) : baseName.replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const slug = U.slugify(rawSlug) || U.slugify(baseName);
    if (!slug) {
      throw new Error(
        `无法为 notes/${filename} 生成 URL 名称。请在 front matter 中设置 slug，或重命名文件。`,
      );
    }

    const filenameDate = (baseName.match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || '';
    const stat = fs.statSync(filePath);
    const date =
      normalizeDate(fm.date) || filenameDate || dateFromFileStat(stat);
    const rawTitleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const rawTitle = rawTitleMatch
      ? rawTitleMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      : '';
    const title = String(fm.title || h1Title || rawTitle || rawSlug || baseName).trim();
    const tags = parseTags(fm.tags);
    const mdEnv = {};
    const html = rawHtml ? '' : md.render(body, mdEnv);
    const plain = U.stripHtml(rawHtml || html);
    const summary = fm.summary
      ? String(fm.summary).trim()
      : U.truncate(plain, 150);
    const declaredReadingTime = Number(fm.readingTime);
    const readingTime =
      Number.isFinite(declaredReadingTime) && declaredReadingTime > 0
        ? Math.ceil(declaredReadingTime)
        : U.readingTime(plain);

    notes.push({
      slug,
      title,
      date,
      tags,
      summary,
      pinned: asBoolean(fm.pinned),
      draft: asBoolean(fm.draft),
      readingTime,
      html,
      toc: mdEnv.toc || [],
      plain,
      body,
      filename,
      rawHtml,
    });
  }

  const seenSlugs = new Map();
  for (const note of notes) {
    if (seenSlugs.has(note.slug)) {
      throw new Error(
        `笔记 URL 名称重复：「${note.slug}」同时出现在 notes/${seenSlugs.get(
          note.slug,
        )} 和 notes/${note.filename}。请修改其中一个文件名或 slug。`,
      );
    }
    seenSlugs.set(note.slug, note.filename);
  }

  return notes;
}

function sortNotes(notes) {
  const chronological = [...notes].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.title.localeCompare(b.title, 'zh-CN'),
  );

  chronological.forEach((note, index) => {
    note.prev = chronological[index - 1] || null;
    note.next = chronological[index + 1] || null;
  });

  return [...notes].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      b.date.localeCompare(a.date) ||
      a.slug.localeCompare(b.slug),
  );
}

function buildTagIndex(notes, orderedNotes) {
  const grouped = new Map();

  for (const note of notes) {
    for (const tag of note.tags) {
      if (!grouped.has(tag)) grouped.set(tag, []);
      grouped.get(tag).push(note);
    }
  }

  const names = [...grouped.keys()].sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  );
  const usedSlugs = new Set();
  const tagsByName = names.map((name) => {
    const baseSlug = U.slugify(name) || 'tag';
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(slug);

    return {
      name,
      slug,
      count: grouped.get(name).length,
      notes: orderedNotes.filter((note) => note.tags.includes(name)),
    };
  });

  const tagsByCount = [...tagsByName].sort(
    (a, b) =>
      b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'),
  );

  return {
    tagsByName,
    tagsByCount,
    tagInfo: new Map(tagsByName.map((tag) => [tag.name, tag])),
  };
}

function copyDirectory(source, destination) {
  if (!fs.existsSync(source)) return;
  U.ensureDir(destination);

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

function escapeXml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;',
    }[char];
  });
}

function renderAbout(md) {
  const aboutFile = path.join(contentDir, 'about.md');
  if (!fs.existsSync(aboutFile)) {
    return '<p>这里还没有写下关于页的内容。</p>';
  }

  let raw = fs.readFileSync(aboutFile, 'utf8').replace(/^\uFEFF/, '').trim();
  raw = raw.replace(/^#\s+.+?\s*(?:\r?\n|$)/, '').trimStart();
  return md.render(raw, {});
}

function buildRss(ctx, byDateDesc) {
  const items = byDateDesc
    .slice(0, 20)
    .map((note) => {
      const link = ctx.absoluteUrl(`notes/${encodeURIComponent(note.slug)}/`);
      return `    <item>
      <title>${escapeXml(note.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${U.toRssDate(note.date)}</pubDate>
      <description>${escapeXml(note.summary)}</description>
      ${note.tags
        .map((tag) => `<category>${escapeXml(tag)}</category>`)
        .join('\n      ')}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(ctx.site.title)}</title>
    <link>${escapeXml(ctx.absoluteUrl(''))}</link>
    <description>${escapeXml(ctx.site.description)}</description>
    <language>${escapeXml(ctx.site.locale)}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(ctx.absoluteUrl('rss.xml'))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

function buildSitemap(ctx, byDateDesc, tagsByName) {
  const latestDate = byDateDesc[0]?.date || ctx.today;
  const entries = [
    { loc: ctx.absoluteUrl(''), lastmod: latestDate },
    { loc: ctx.absoluteUrl('notes/'), lastmod: latestDate },
    { loc: ctx.absoluteUrl('tags/'), lastmod: latestDate },
    { loc: ctx.absoluteUrl('about/'), lastmod: ctx.today },
  ];

  for (const note of byDateDesc) {
    entries.push({
      loc: ctx.absoluteUrl(`notes/${encodeURIComponent(note.slug)}/`),
      lastmod: note.date,
    });
  }

  for (const tag of tagsByName) {
    entries.push({
      loc: ctx.absoluteUrl(`tags/${encodeURIComponent(tag.slug)}/`),
      lastmod: tag.notes[0]?.date || latestDate,
    });
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n  </url>`,
  )
  .join('\n')}
</urlset>
`;
}

export function build() {
  const { base, siteUrl } = resolveSite();
  const includeDrafts = process.env.SHOW_DRAFTS === '1';
  const md = createMarkdown({ base });
  const notes = loadNotes(md, { includeDrafts });
  const orderedNotes = sortNotes(notes);
  const byDateDesc = [...notes].sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
  const { tagsByName, tagsByCount, tagInfo } = buildTagIndex(
    notes,
    orderedNotes,
  );

  const site = { ...config };
  const githubUrl = site.github
    ? `https://github.com/${encodeURIComponent(site.github)}`
    : '';

  const ctx = {
    site,
    base,
    siteUrl,
    githubUrl,
    year: new Date().getFullYear(),
    today: U.todayInShanghai(),
    notes: orderedNotes,
    byDateDesc,
    tagsByName,
    tagsByCount,
    tagInfo,
    href(target = '') {
      const value = String(target);
      if (
        value.startsWith('#') ||
        /^[a-z][a-z0-9+.-]*:/i.test(value) ||
        value.startsWith('//')
      ) {
        return value;
      }
      return `${base}${value.replace(/^\/+/, '')}`;
    },
    absoluteUrl(target = '') {
      return `${siteUrl}/${String(target).replace(/^\/+/, '')}`;
    },
    noteHref(note) {
      return `${base}notes/${encodeURIComponent(note.slug)}/`;
    },
    tagHref(tagName) {
      const info = tagInfo.get(tagName);
      return info
        ? `${base}tags/${encodeURIComponent(info.slug)}/`
        : `${base}tags/`;
    },
  };

  fs.rmSync(distDir, { recursive: true, force: true });
  U.ensureDir(distDir);

  const writePage = (relativePath, options) => {
    const html = T.layout(ctx, options);
    U.writeFile(path.join(distDir, relativePath), html);
  };

  writePage('index.html', {
    content: T.homeContent(ctx),
    page: 'home',
    active: 'home',
    fullTitle: site.title,
    description: site.description,
    path: '',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.title,
      description: site.description,
      url: ctx.absoluteUrl(''),
      author: { '@type': 'Person', name: site.author },
      inLanguage: site.locale,
    },
  });

  writePage(path.join('notes', 'index.html'), {
    content: T.notesContent(ctx),
    title: '全部笔记',
    description: '所有学习笔记。按标签筛选，或者直接搜索标题、正文和标签。',
    page: 'notes',
    active: 'notes',
    path: 'notes/',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `全部笔记 · ${site.title}`,
      description: '所有学习笔记。按标签筛选，或者直接搜索标题、正文和标签。',
      url: ctx.absoluteUrl('notes/'),
      inLanguage: site.locale,
    },
  });

  for (const note of orderedNotes) {
    const notePath = `notes/${encodeURIComponent(note.slug)}/`;
    if (note.rawHtml) {
      const faviconLink = `<link rel="icon" href="${ctx.href('favicon.svg')}" type="image/svg+xml">`;
      const rawHtml = /<link[^>]+rel=["'](?:icon|shortcut icon)["']/i.test(
        note.rawHtml,
      )
        ? note.rawHtml
        : note.rawHtml.replace(/<\/head>/i, `  ${faviconLink}\n</head>`);
      U.writeFile(
        path.join(distDir, 'notes', note.slug, 'index.html'),
        rawHtml,
      );
      continue;
    }
    writePage(path.join('notes', note.slug, 'index.html'), {
      content: T.postContent(ctx, note),
      title: note.title,
      description: note.summary,
      page: 'post',
      active: 'notes',
      path: notePath,
      ogType: 'article',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: note.title,
        description: note.summary,
        datePublished: note.date,
        dateModified: note.date,
        author: { '@type': 'Person', name: site.author },
        mainEntityOfPage: ctx.absoluteUrl(notePath),
        image: ctx.absoluteUrl('og-image.png'),
        keywords: note.tags.join(', '),
        inLanguage: site.locale,
      },
    });
  }

  writePage(path.join('tags', 'index.html'), {
    content: T.tagsContent(ctx),
    title: '标签',
    description: '按主题浏览所有学习笔记。',
    page: 'tags',
    active: 'tags',
    path: 'tags/',
  });

  for (const tag of tagsByName) {
    const tagPath = `tags/${encodeURIComponent(tag.slug)}/`;
    writePage(path.join('tags', tag.slug, 'index.html'), {
      content: T.tagContent(ctx, tag),
      title: `#${tag.name}`,
      description: `标签「${tag.name}」下的全部学习笔记，共 ${tag.count} 篇。`,
      page: 'tag',
      active: 'tags',
      path: tagPath,
    });
  }

  const aboutHtml = renderAbout(md);
  writePage(path.join('about', 'index.html'), {
    content: T.aboutContent(ctx, aboutHtml),
    title: '关于',
    description: '关于这个学习笔记博客，以及为什么写下这些笔记。',
    page: 'about',
    active: 'about',
    path: 'about/',
  });

  writePage('404.html', {
    content: T.notFoundContent(ctx),
    title: '页面未找到',
    description: '你访问的页面不存在，或者已经被移动。',
    page: '404',
    path: '404.html',
    noindex: true,
  });

  U.writeFile(path.join(distDir, 'rss.xml'), buildRss(ctx, byDateDesc));
  U.writeFile(
    path.join(distDir, 'sitemap.xml'),
    buildSitemap(ctx, byDateDesc, tagsByName),
  );
  U.writeFile(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${ctx.absoluteUrl('sitemap.xml')}\n`,
  );
  U.writeFile(
    path.join(distDir, 'search.json'),
    JSON.stringify(
      orderedNotes.map((note) => ({
        slug: note.slug,
        title: note.title,
        url: ctx.noteHref(note),
        date: note.date,
        tags: note.tags,
        summary: note.summary,
        content: U.truncate(note.plain, 6000),
      })),
    ),
  );
  U.writeFile(path.join(distDir, '.nojekyll'), '');

  U.ensureDir(path.join(distDir, 'assets'));
  fs.copyFileSync(
    path.join(srcDir, 'styles', 'main.css'),
    path.join(distDir, 'assets', 'main.css'),
  );
  fs.copyFileSync(
    path.join(srcDir, 'client', 'main.js'),
    path.join(distDir, 'assets', 'main.js'),
  );
  fs.copyFileSync(
    path.join(
      root,
      'node_modules',
      'highlight.js',
      'styles',
      'github-dark-dimmed.css',
    ),
    path.join(distDir, 'assets', 'hljs.css'),
  );
  copyDirectory(publicDir, distDir);

  const baseLabel = base === '/' ? '/' : base;
  console.log(
    `✓ 构建完成：${orderedNotes.length} 篇笔记，${tagsByName.length} 个标签，${baseLabel}`,
  );
  console.log(`  → ${path.relative(process.cwd(), distDir) || '.'}`);

  return ctx;
}

if (path.resolve(process.argv[1]) === __filename) {
  try {
    build();
  } catch (error) {
    console.error(`\n✗ 构建失败：${error.message}`);
    if (process.env.DEBUG) console.error(error);
    process.exitCode = 1;
  }
}
