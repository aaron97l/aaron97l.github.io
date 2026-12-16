import { escapeHtml, formatDate } from './utils.mjs';
import { icons } from './icons.mjs';

const NAV_ITEMS = [
  { key: 'home', label: '首页', path: '/' },
  { key: 'notes', label: '笔记', path: '/notes/' },
  { key: 'tags', label: '标签', path: '/tags/' },
  { key: 'about', label: '关于', path: '/about/' },
];

function navLinks(ctx, active) {
  return NAV_ITEMS.map((item) => {
    const isActive = item.key === active;
    return `<a class="nav-link${isActive ? ' is-active' : ''}" href="${ctx.href(
      item.path,
    )}"${isActive ? ' aria-current="page"' : ''}>${item.label}</a>`;
  }).join('');
}

function brand(ctx, { footer = false } = {}) {
  return `<a class="brand${footer ? ' brand-footer' : ''}" href="${ctx.href(
    '/',
  )}" aria-label="${escapeHtml(ctx.site.title)} 首页">
    <span class="brand-mark" aria-hidden="true">${icons.book}</span>
    <span class="brand-text">
      <span class="brand-name">${escapeHtml(ctx.site.shortTitle)}</span>
      <span class="brand-tagline">STUDY NOTES</span>
    </span>
  </a>`;
}

function githubLink(ctx) {
  if (!ctx.githubUrl) return '';
  return `<a class="icon-button github-link" href="${ctx.githubUrl}" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 上查看 ${escapeHtml(
    ctx.site.github,
  )}" title="GitHub">${icons.github}</a>`;
}

function themeToggle() {
  return `<button class="icon-button theme-toggle" id="theme-toggle" type="button" aria-label="切换深浅色主题" title="切换深浅色主题">
    ${icons.moon}${icons.sun}
  </button>`;
}

function mobileToggle() {
  return `<button class="icon-button nav-toggle" id="nav-toggle" type="button" aria-label="打开导航菜单" aria-expanded="false" aria-controls="site-nav">
    <span class="nav-toggle-open">${icons.menu}</span>
    <span class="nav-toggle-close">${icons.close}</span>
  </button>`;
}

/**
 * 页面通用外壳。
 */
export function layout(ctx, options) {
  const { site } = ctx;
  const {
    content = '',
    page = 'page',
    active = '',
    title = '',
    fullTitle = '',
    description = site.description,
    path = '',
    ogType = 'website',
    structuredData = null,
    noindex = false,
  } = options;

  const metaTitle = fullTitle || (title ? `${title} · ${site.title}` : site.title);
  const metaDescription = description || site.description;
  const canonical = ctx.absoluteUrl(path);
  const ogImage = ctx.absoluteUrl('og-image.png');
  const jsonLd = structuredData
    ? `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`
    : '';
  const noindexMeta = noindex ? '\n  <meta name="robots" content="noindex, follow">' : '';

  return `<!doctype html>
<html lang="${escapeHtml(site.locale)}" data-theme="light" data-base="${escapeHtml(
    ctx.base,
  )}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(metaTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  <meta name="author" content="${escapeHtml(site.author)}">
  ${noindexMeta}
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="${ctx.href('favicon.svg')}" type="image/svg+xml">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(
    site.title,
  )}" href="${ctx.href('rss.xml')}">
  <meta name="theme-color" content="#f7f5ef" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0b1110" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${escapeHtml(metaTitle)}">
  <meta property="og:description" content="${escapeHtml(metaDescription)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="${escapeHtml(site.title)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="zh_CN">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(metaTitle)}">
  <meta name="twitter:description" content="${escapeHtml(metaDescription)}">
  <meta name="twitter:image" content="${ogImage}">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('theme');
        var theme = saved === 'dark' || saved === 'light'
          ? saved
          : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        document.documentElement.dataset.theme = theme;
      } catch (error) {}
    })();
  </script>
  <link rel="stylesheet" href="${ctx.href('assets/main.css')}">
  <link rel="stylesheet" href="${ctx.href('assets/hljs.css')}">
  ${jsonLd}
</head>
<body data-page="${escapeHtml(page)}">
  <a class="skip-link" href="#main">跳到正文</a>
  <div class="reading-progress" aria-hidden="true"><span id="reading-progress-bar"></span></div>

  <header class="site-header" id="site-header">
    <div class="container header-inner">
      ${brand(ctx)}
      <nav class="site-nav" id="site-nav" aria-label="主导航">
        ${navLinks(ctx, active)}
      </nav>
      <div class="header-actions">
        ${githubLink(ctx)}
        ${themeToggle()}
        ${mobileToggle()}
      </div>
    </div>
  </header>

  <main id="main">
${content}
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        ${brand(ctx, { footer: true })}
        <p>${escapeHtml(site.footerNote || site.description)}</p>
      </div>
      <nav class="footer-col" aria-label="页脚导航">
        <h2 class="footer-title">探索</h2>
        <a href="${ctx.href('/')}">首页</a>
        <a href="${ctx.href('notes/')}">全部笔记</a>
        <a href="${ctx.href('tags/')}">标签</a>
        <a href="${ctx.href('about/')}">关于</a>
      </nav>
      <div class="footer-col">
        <h2 class="footer-title">连接</h2>
        ${ctx.githubUrl ? `<a href="${ctx.githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}
        <a href="${ctx.href('rss.xml')}">RSS 订阅</a>
        <a href="${ctx.href('sitemap.xml')}">站点地图</a>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${ctx.year} ${escapeHtml(site.author)} · 保留所有权利</span>
      <span>用 Markdown 记录 · 自动部署于 GitHub Pages</span>
    </div>
  </footer>

  <button class="back-to-top" id="back-to-top" type="button" aria-label="回到顶部" title="回到顶部">
    ${icons.arrowUp}
  </button>
  <script defer src="${ctx.href('assets/main.js')}"></script>
</body>
</html>
`;
}

function tagLinks(ctx, tags) {
  return tags
    .map(
      (tag) =>
        `<a class="tag" href="${ctx.tagHref(tag)}">#${escapeHtml(tag)}</a>`,
    )
    .join('');
}

export function noteCard(ctx, note) {
  return `
    <article class="note-card reveal" data-slug="${escapeHtml(
      note.slug,
    )}" data-tags="${escapeHtml(JSON.stringify(note.tags))}">
      <div class="note-card-top">
        <time datetime="${note.date}">${formatDate(note.date, 'short')}</time>
        ${note.pinned ? '<span class="pin-badge">置顶</span>' : ''}
      </div>
      <h3 class="note-card-title"><a href="${ctx.noteHref(note)}">${escapeHtml(
        note.title,
      )}</a></h3>
      <p class="note-card-excerpt">${escapeHtml(note.summary)}</p>
      <div class="note-card-footer">
        <div class="tag-list">${tagLinks(ctx, note.tags)}</div>
        <span class="read-time">${note.readingTime} 分钟</span>
      </div>
    </article>`;
}

function emptyState(title, text) {
  return `<div class="empty-state">
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(text)}</span>
  </div>`;
}

function listing(ctx, notes, { showFilters = false, initialLabel = '' } = {}) {
  if (!notes.length) {
    return `<section class="container listing">
      ${emptyState('这里还没有笔记', '写下一段 Markdown，提交到 notes/ 目录后，它就会出现在这里。')}
    </section>`;
  }

  const filters = showFilters
    ? `<div class="tag-filters" role="group" aria-label="按标签筛选">
        <button class="chip is-active" type="button" data-tag="all" aria-pressed="true">全部 <span>${notes.length}</span></button>
        ${ctx.tagsByCount
          .map(
            (tag) =>
              `<button class="chip" type="button" data-tag="${escapeHtml(
                tag.name,
              )}" aria-pressed="false">${escapeHtml(tag.name)} <span>${
                tag.count
              }</span></button>`,
          )
          .join('')}
      </div>`
    : '';

  return `<section class="container listing">
    <div class="listing-toolbar">
      ${filters}
      <label class="search-box">
        ${icons.search}
        <input id="note-search" type="search" placeholder="搜索标题、内容或标签…" aria-label="搜索笔记" autocomplete="off" spellcheck="false">
        <kbd>/</kbd>
      </label>
    </div>
    <div class="listing-meta">
      <span id="note-count">${escapeHtml(
        initialLabel || `共 ${notes.length} 篇笔记`,
      )}</span>
      <span class="listing-hint">按标题、正文或标签搜索</span>
    </div>
    <h2 class="sr-only">笔记列表</h2>
    <div class="notes-grid" id="notes-grid">
      ${notes.map((note) => noteCard(ctx, note)).join('')}
    </div>
    <div class="empty-state" id="empty-state" hidden>
      <strong>没有找到相关笔记</strong>
      <span>换个关键词，或者清除标签筛选再试试。</span>
    </div>
  </section>`;
}

function pageHead(ctx, { eyebrow, title, lead, backHref = '', backLabel = '' }) {
  return `<section class="page-head container">
    <p class="eyebrow">${escapeHtml(eyebrow)}</p>
    <h1>${escapeHtml(title)}</h1>
    ${lead ? `<p class="page-lead">${escapeHtml(lead)}</p>` : ''}
    ${
      backHref
        ? `<a class="back-link page-back" href="${backHref}">← ${escapeHtml(
            backLabel,
          )}</a>`
        : ''
    }
  </section>`;
}

export function homeContent(ctx) {
  const { site, notes, tagsByCount } = ctx;
  const hero = site.hero;
  const latest = notes.slice(0, 3);
  const topTags = tagsByCount.slice(0, 7);
  const lastUpdated = notes[0]?.date;
  const tagCount = tagsByCount.length;
  const quoteLines = hero.quote
    .map((line) => escapeHtml(line))
    .join('<br>');

  const latestCards = latest.map((note) => noteCard(ctx, note)).join('');
  const tagCloud = topTags
    .map(
      (tag) =>
        `<a class="tag-cloud-link" href="${ctx.tagHref(tag.name)}"><span class="tag-cloud-hash">#</span>${escapeHtml(
          tag.name,
        )}<span class="tag-cloud-count">${tag.count}</span></a>`,
    )
    .join('');

  return `
    <section class="hero container">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${escapeHtml(
          hero.eyebrow,
        )}</p>
        <h1>${escapeHtml(hero.title)}<br><span class="accent-underline">${escapeHtml(
          hero.titleAccent,
        )}</span></h1>
        <p class="hero-lead">${escapeHtml(hero.lead)}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${ctx.href(hero.primaryCta.href)}">${escapeHtml(
            hero.primaryCta.label,
          )}${icons.arrowRight}</a>
          <a class="btn btn-ghost" href="${ctx.href(hero.secondaryCta.href)}">${escapeHtml(
            hero.secondaryCta.label,
          )}</a>
        </div>
        <dl class="hero-stats">
          <div class="stat">
            <dt>已写笔记</dt>
            <dd><strong>${notes.length}</strong><span>篇</span></dd>
          </div>
          <div class="stat">
            <dt>主题标签</dt>
            <dd><strong>${tagCount}</strong><span>个</span></dd>
          </div>
          <div class="stat">
            <dt>最近更新</dt>
            <dd class="stat-date">${lastUpdated ? formatDate(lastUpdated, 'short') : '—'}</dd>
          </div>
        </dl>
      </div>

      <div class="hero-visual" aria-hidden="true">
        <div class="paper-stack">
          <div class="paper paper-back"></div>
          <div class="paper paper-mid"></div>
          <div class="paper paper-front">
            <div class="paper-top">
              <span>NOTE / 001</span>
              <span class="paper-dots">•••</span>
            </div>
            <p class="paper-kicker">今日摘录</p>
            <blockquote>${quoteLines}</blockquote>
            <p class="paper-source">${escapeHtml(hero.quoteSource)}</p>
            <div class="paper-lines">
              <span></span><span></span><span></span>
            </div>
            <div class="paper-footer">
              <span class="paper-tag"># 学习</span>
              <span>READ · THINK · WRITE</span>
            </div>
          </div>
          <div class="paper-badge"><span class="pulse-dot"></span>持续学习中</div>
        </div>
      </div>
    </section>

    <section class="section container" aria-labelledby="recent-title">
      <div class="section-head">
        <div>
          <p class="eyebrow">RECENT NOTES</p>
          <h2 id="recent-title">最近在写</h2>
        </div>
        <a class="text-link" href="${ctx.href('notes/')}">全部笔记${icons.arrowRight}</a>
      </div>
      ${
        latest.length
          ? `<div class="notes-grid">${latestCards}</div>`
          : emptyState('还没有笔记', '在 notes/ 目录添加第一篇 Markdown 笔记吧。')
      }
    </section>

    ${
      topTags.length
        ? `<section class="topics-section">
      <div class="container topics-inner">
        <div class="topics-copy">
          <p class="eyebrow">TOPICS</p>
          <h2>按主题浏览</h2>
          <p>从一个关键词出发，找到相关的笔记与思考。</p>
          <a class="text-link" href="${ctx.href('tags/')}">查看全部标签${icons.arrowRight}</a>
        </div>
        <div class="tag-cloud">${tagCloud}</div>
      </div>
    </section>`
        : ''
    }

    <section class="section container">
      <div class="about-cta-card">
        <div class="about-cta-copy">
          <p class="eyebrow eyebrow-light">ABOUT</p>
          <h2>关于这个博客</h2>
          <p>这里记录我的学习、阅读与思考。写作让零散的知识重新变得清晰，也让每一次学习都有迹可循。</p>
        </div>
        <a class="btn btn-light" href="${ctx.href('about/')}">认识一下${icons.arrowRight}</a>
      </div>
    </section>`;
}

export function notesContent(ctx) {
  return `
    ${pageHead(ctx, {
      eyebrow: 'ALL NOTES',
      title: '全部笔记',
      lead: '所有学习笔记都在这里。按标签筛选，或者直接搜索标题、正文和标签。',
    })}
    ${listing(ctx, ctx.notes, { showFilters: true })}
  `;
}

export function tagContent(ctx, tag) {
  return `
    ${pageHead(ctx, {
      eyebrow: `TAG · ${tag.count} NOTES`,
      title: `#${tag.name}`,
      lead: `这个标签下共有 ${tag.count} 篇笔记。`,
      backHref: ctx.href('notes/'),
      backLabel: '返回全部笔记',
    })}
    ${listing(ctx, tag.notes, {
      showFilters: false,
      initialLabel: `共 ${tag.count} 篇笔记`,
    })}
  `;
}

export function tagsContent(ctx) {
  return `
    ${pageHead(ctx, {
      eyebrow: 'TAGS',
      title: '标签',
      lead: '按主题漫游。每一个标签，都是一条进入笔记的路径。',
    })}
    ${
      ctx.tagsByCount.length
        ? `<section class="container tags-index">
      ${ctx.tagsByCount
        .map(
          (tag) => `<a class="tag-index-card reveal" href="${ctx.tagHref(tag.name)}">
        <span class="tag-index-name"><span class="tag-index-hash">#</span>${escapeHtml(
          tag.name,
        )}</span>
        <span class="tag-index-meta">${tag.count} 篇笔记</span>
        <span class="tag-index-latest">最近更新 · ${formatDate(
          tag.notes[0]?.date || '',
          'short',
        )}</span>
      </a>`,
        )
        .join('')}
    </section>`
        : `<section class="container listing">${emptyState(
            '还没有标签',
            '给笔记加上标签，它们就会出现在这里。',
          )}</section>`
    }
  `;
}

export function aboutContent(ctx, aboutHtml) {
  const { site } = ctx;
  return `
    ${pageHead(ctx, {
      eyebrow: 'ABOUT',
      title: '关于',
      lead: '关于这个博客，以及为什么写下这些笔记。',
    })}
    <section class="container about-section">
      <div class="about-wrap">
        <div class="about-card prose">
          ${aboutHtml}
        </div>
        <div class="about-links">
          ${
            ctx.githubUrl
              ? `<a class="btn btn-primary" href="${ctx.githubUrl}" target="_blank" rel="noopener noreferrer">${icons.github}在 GitHub 上找到 ${escapeHtml(
                  site.github,
                )}</a>`
              : ''
          }
          <a class="btn btn-ghost" href="${ctx.href('rss.xml')}">${icons.rss}RSS 订阅</a>
        </div>
      </div>
    </section>
  `;
}

function tocHtml(toc, className, open) {
  if (!toc.length) return '';
  return `<details class="${className}"${open ? ' open' : ''}>
    <summary>目录</summary>
    <nav aria-label="文章目录">
      ${toc
        .map(
          (item) =>
            `<a class="toc-link toc-level-${item.level}" href="#${encodeURIComponent(
              item.id,
            )}">${escapeHtml(item.text)}</a>`,
        )
        .join('')}
    </nav>
  </details>`;
}

function postNav(ctx, note) {
  if (!note.prev && !note.next) return '';
  const prev = note.prev
    ? `<a class="post-nav-link" href="${ctx.noteHref(note.prev)}">
        <span class="post-nav-label">← 上一篇</span>
        <span class="post-nav-title">${escapeHtml(note.prev.title)}</span>
      </a>`
    : '<span class="post-nav-spacer" aria-hidden="true"></span>';
  const next = note.next
    ? `<a class="post-nav-link post-nav-next" href="${ctx.noteHref(note.next)}">
        <span class="post-nav-label">下一篇 →</span>
        <span class="post-nav-title">${escapeHtml(note.next.title)}</span>
      </a>`
    : '<span class="post-nav-spacer" aria-hidden="true"></span>';

  return `<nav class="post-nav" aria-label="继续阅读">
    ${prev}
    ${next}
  </nav>`;
}

export function postContent(ctx, note) {
  const { site } = ctx;
  return `
    <article class="post">
      <header class="post-header">
        <div class="container">
          <div class="post-header-inner">
            <a class="back-link" href="${ctx.href('notes/')}">← 全部笔记</a>
            <div class="post-meta">
              <time datetime="${note.date}">${formatDate(note.date, 'long')}</time>
              <span class="meta-dot" aria-hidden="true"></span>
              <span>${note.readingTime} 分钟阅读</span>
              ${note.pinned ? '<span class="pin-badge">置顶</span>' : ''}
            </div>
            <h1 class="post-title">${escapeHtml(note.title)}</h1>
            <p class="post-summary">${escapeHtml(note.summary)}</p>
            <div class="post-tags tag-list">${tagLinks(ctx, note.tags)}</div>
          </div>
        </div>
      </header>
      <div class="container post-layout">
        <div class="post-body">
          ${tocHtml(note.toc, 'toc toc-mobile', false)}
          <div class="prose">
            ${note.html}
          </div>
          ${postNav(ctx, note)}
        </div>
        <aside class="post-aside" aria-label="文章辅助信息">
          ${tocHtml(note.toc, 'toc toc-desktop', true)}
          ${
            ctx.githubUrl
              ? `<div class="aside-card">
            <p class="aside-kicker">GITHUB</p>
            <p class="aside-text">所有笔记都公开在 GitHub，欢迎交流与指正。</p>
            <a class="text-link" href="${ctx.githubUrl}" target="_blank" rel="noopener noreferrer">@${escapeHtml(
                site.github,
              )}${icons.external}</a>
          </div>`
              : ''
          }
        </aside>
      </div>
    </article>
  `;
}

export function notFoundContent(ctx) {
  return `
    <section class="error-page container">
      <p class="eyebrow">404 · NOT FOUND</p>
      <h1>这一页走丢了。</h1>
      <p>你访问的页面不存在，或者已经被移动。</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${ctx.href('/')}">回到首页${icons.arrowRight}</a>
        <a class="btn btn-ghost" href="${ctx.href('notes/')}">浏览全部笔记</a>
      </div>
    </section>
  `;
}
