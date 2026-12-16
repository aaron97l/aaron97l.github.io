import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import taskLists from 'markdown-it-task-lists';
import { slugify } from './utils.mjs';

/**
 * 创建站点统一使用的 Markdown 渲染器。
 * - 自动收集 h2/h3 生成文章目录
 * - 给标题添加锚点
 * - 将站内绝对链接（/notes/...）改写为带部署前缀的路径
 * - 代码块使用 highlight.js 高亮
 */
export function createMarkdown({ base = '/' } = {}) {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: false,
    highlight(code, language) {
      if (language && hljs.getLanguage(language)) {
        try {
          return hljs.highlight(code, {
            language,
            ignoreIllegals: true,
          }).value;
        } catch {
          // 语言解析失败时回退为普通代码块
        }
      }
      return '';
    },
  });

  md.use(taskLists, { enabled: false, label: true, labelAfter: true });

  md.core.ruler.push('collect_heading_anchors', (state) => {
    const used = new Map();
    state.env.toc = [];

    for (let i = 0; i < state.tokens.length; i += 1) {
      const token = state.tokens[i];
      if (
        token.type !== 'heading_open' ||
        (token.tag !== 'h2' && token.tag !== 'h3')
      ) {
        continue;
      }

      const inline = state.tokens[i + 1];
      const text = (inline?.content || '').trim();
      const baseSlug = slugify(text) || `section-${i}`;
      const seen = used.get(baseSlug) || 0;
      used.set(baseSlug, seen + 1);
      const id = seen === 0 ? baseSlug : `${baseSlug}-${seen + 1}`;

      token.attrSet('id', id);
      state.env.toc.push({
        level: Number(token.tag.slice(1)),
        text,
        id,
      });
    }
  });

  const fallbackRenderToken = (tokens, idx, options, env, self) =>
    self.renderToken(tokens, idx, options);

  const defaultLinkOpen = md.renderer.rules.link_open || fallbackRenderToken;
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const href = token.attrGet('href') || '';

    if (href.startsWith('/') && !href.startsWith('//')) {
      token.attrSet('href', `${base}${href.slice(1)}`);
    }

    if (/^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    }

    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  const defaultImage = md.renderer.rules.image || fallbackRenderToken;
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const src = token.attrGet('src') || '';

    if (src.startsWith('/') && !src.startsWith('//')) {
      token.attrSet('src', `${base}${src.slice(1)}`);
    }

    token.attrSet('loading', 'lazy');
    token.attrSet('decoding', 'async');
    return defaultImage(tokens, idx, options, env, self);
  };

  const defaultHeadingClose =
    md.renderer.rules.heading_close || fallbackRenderToken;
  md.renderer.rules.heading_close = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    if (idx >= 2 && (token.tag === 'h2' || token.tag === 'h3')) {
      const id = tokens[idx - 2]?.attrGet('id');
      if (id) {
        return `<a class="heading-anchor" href="#${encodeURIComponent(
          id,
        )}" aria-label="本节链接">#</a></${token.tag}>`;
      }
    }
    return defaultHeadingClose(tokens, idx, options, env, self);
  };

  const defaultTableOpen = md.renderer.rules.table_open || fallbackRenderToken;
  md.renderer.rules.table_open = (tokens, idx, options, env, self) => {
    return `<div class="table-wrap">${defaultTableOpen(
      tokens,
      idx,
      options,
      env,
      self,
    )}`;
  };

  const defaultTableClose =
    md.renderer.rules.table_close || fallbackRenderToken;
  md.renderer.rules.table_close = (tokens, idx, options, env, self) => {
    return `${defaultTableClose(
      tokens,
      idx,
      options,
      env,
      self,
    )}</div>`;
  };

  return md;
}
