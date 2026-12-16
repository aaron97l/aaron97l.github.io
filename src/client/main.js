(function () {
  'use strict';

  var root = document.documentElement;
  var base = root.dataset.base || '/';
  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 主题切换 ---------- */
  var themeToggle = document.getElementById('theme-toggle');

  function syncThemeLabel() {
    if (!themeToggle) return;
    var isDark = root.dataset.theme === 'dark';
    var label = isDark ? '切换到浅色主题' : '切换到深色主题';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  function setTheme(theme) {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    syncThemeLabel();
  }

  if (themeToggle) {
    syncThemeLabel();
    themeToggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next);
      try {
        localStorage.setItem('theme', next);
      } catch (error) {
        /* 浏览器禁用存储时忽略 */
      }
    });

    if (window.matchMedia) {
      var colorSchemeQuery = window.matchMedia(
        '(prefers-color-scheme: dark)',
      );
      var handleSystemTheme = function (event) {
        try {
          if (localStorage.getItem('theme')) return;
        } catch (error) {
          return;
        }
        setTheme(event.matches ? 'dark' : 'light');
      };
      if (colorSchemeQuery.addEventListener) {
        colorSchemeQuery.addEventListener('change', handleSystemTheme);
      }
    }
  }

  /* ---------- 移动端导航 ---------- */
  var header = document.getElementById('site-header');
  var navToggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');

  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '打开导航菜单');
  }

  if (header && navToggle) {
    navToggle.addEventListener('click', function () {
      var willOpen = !header.classList.contains('nav-open');
      header.classList.toggle('nav-open', willOpen);
      navToggle.setAttribute('aria-expanded', String(willOpen));
      navToggle.setAttribute(
        'aria-label',
        willOpen ? '关闭导航菜单' : '打开导航菜单',
      );
    });

    document.addEventListener('click', function (event) {
      if (
        header.classList.contains('nav-open') &&
        !header.contains(event.target)
      ) {
        closeNav();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeNav();
    });

    if (nav) {
      nav.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeNav);
      });
    }

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) closeNav();
    });
  }

  /* ---------- 阅读进度、顶部阴影、回到顶部 ---------- */
  var progressBar = document.getElementById('reading-progress-bar');
  var backToTop = document.getElementById('back-to-top');
  var scrollScheduled = false;

  function updateOnScroll() {
    scrollScheduled = false;

    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }

    if (backToTop) {
      backToTop.classList.toggle('is-visible', window.scrollY > 560);
    }

    if (progressBar && document.body.dataset.page === 'post') {
      var maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      var ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      progressBar.style.width =
        String(Math.min(100, Math.max(0, ratio * 100))) + '%';
    }
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!scrollScheduled) {
        scrollScheduled = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true },
  );
  updateOnScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }

  /* ---------- 代码块：语言标签与复制按钮 ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise(function (resolve, reject) {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        var success = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (success) resolve();
        else reject(new Error('copy failed'));
      } catch (error) {
        document.body.removeChild(textarea);
        reject(error);
      }
    });
  }

  document.querySelectorAll('.prose pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (!code) return;

    var languageClass = Array.prototype.find.call(
      code.classList,
      function (className) {
        return className.indexOf('language-') === 0;
      },
    );
    var language = languageClass
      ? languageClass.slice('language-'.length)
      : '';

    if (language) {
      var languageLabel = document.createElement('span');
      languageLabel.className = 'code-lang';
      languageLabel.textContent = language;
      pre.appendChild(languageLabel);
    }

    var copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'copy-btn';
    copyButton.textContent = '复制';
    copyButton.setAttribute('aria-label', '复制代码');
    pre.appendChild(copyButton);

    var resetTimer;
    copyButton.addEventListener('click', function () {
      copyText(code.innerText)
        .then(function () {
          copyButton.textContent = '已复制';
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            copyButton.textContent = '复制';
          }, 1800);
        })
        .catch(function () {
          copyButton.textContent = '复制失败';
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            copyButton.textContent = '复制';
          }, 1800);
        });
    });
  });

  /* ---------- 文章目录高亮 ---------- */
  var tocLinks = Array.prototype.slice.call(
    document.querySelectorAll('.toc-link'),
  );

  if (tocLinks.length) {
    var headingLinks = new Map();

    tocLinks.forEach(function (link) {
      var id;
      try {
        id = decodeURIComponent(link.hash.slice(1));
      } catch (error) {
        id = link.hash.slice(1);
      }
      if (!headingLinks.has(id)) headingLinks.set(id, []);
      headingLinks.get(id).push(link);
    });

    var setActiveHeading = function (id) {
      tocLinks.forEach(function (link) {
        link.classList.remove('is-active');
      });
      (headingLinks.get(id) || []).forEach(function (link) {
        link.classList.add('is-active');
      });
    };

    var headings = Array.prototype.slice.call(
      document.querySelectorAll('.prose h2[id], .prose h3[id]'),
    );

    if (headings.length && 'IntersectionObserver' in window) {
      var headingObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) setActiveHeading(entry.target.id);
          });
        },
        {
          rootMargin: '-100px 0px -62% 0px',
          threshold: 0,
        },
      );
      headings.forEach(function (heading) {
        headingObserver.observe(heading);
      });
    }

    tocLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        try {
          var id = decodeURIComponent(link.hash.slice(1));
          setActiveHeading(id);
        } catch (error) {
          /* 忽略无效链接 */
        }
      });
    });
  }

  /* ---------- 笔记搜索与标签筛选 ---------- */
  var notesGrid = document.getElementById('notes-grid');

  if (notesGrid) {
    var searchInput = document.getElementById('note-search');
    var noteCount = document.getElementById('note-count');
    var emptyState = document.getElementById('empty-state');
    var filterChips = Array.prototype.slice.call(
      document.querySelectorAll('.chip'),
    );
    var noteCards = Array.prototype.slice.call(
      notesGrid.querySelectorAll('.note-card'),
    );
    var searchIndex = new Map();
    var activeTag = 'all';

    function getCardTags(card) {
      try {
        return JSON.parse(card.dataset.tags || '[]');
      } catch (error) {
        return [];
      }
    }

    function getSearchText(card) {
      var item = searchIndex.get(card.dataset.slug);
      if (item) {
        return [item.title, item.summary, (item.tags || []).join(' '), item.content]
          .join(' ')
          .toLowerCase();
      }
      return (card.textContent || '').toLowerCase();
    }

    function applyFilters() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var terms = query.split(/\s+/).filter(Boolean);
      var visibleCount = 0;

      noteCards.forEach(function (card) {
        var tags = getCardTags(card);
        var matchesTag =
          activeTag === 'all' || tags.indexOf(activeTag) !== -1;
        var haystack = getSearchText(card);
        var matchesQuery =
          terms.length === 0 ||
          terms.every(function (term) {
            return haystack.indexOf(term) !== -1;
          });
        var show = matchesTag && matchesQuery;

        card.hidden = !show;
        if (show) visibleCount += 1;
      });

      if (noteCount) {
        noteCount.textContent = query
          ? '找到 ' + visibleCount + ' 篇笔记'
          : '共 ' + visibleCount + ' 篇笔记';
      }

      if (emptyState) {
        emptyState.hidden = visibleCount !== 0;
      }
    }

    filterChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeTag = chip.dataset.tag || 'all';
        filterChips.forEach(function (item) {
          var isActive = item === chip;
          item.classList.toggle('is-active', isActive);
          item.setAttribute('aria-pressed', String(isActive));
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilters);
      document.addEventListener('keydown', function (event) {
        if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }
        var target = event.target;
        var tagName = target && target.tagName ? target.tagName : '';
        if (
          tagName === 'INPUT' ||
          tagName === 'TEXTAREA' ||
          tagName === 'SELECT' ||
          (target && target.isContentEditable)
        ) {
          return;
        }
        event.preventDefault();
        searchInput.focus();
      });
    }

    fetch(base + 'search.json', { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error('search index unavailable');
        return response.json();
      })
      .then(function (items) {
        searchIndex = new Map(
          (items || []).map(function (item) {
            return [item.slug, item];
          }),
        );
        applyFilters();
      })
      .catch(function () {
        applyFilters();
      });

    applyFilters();
  }

  /* ---------- 卡片入场动画 ---------- */
  var revealItems = Array.prototype.slice.call(
    document.querySelectorAll('.reveal'),
  );

  if (revealItems.length) {
    if (
      prefersReducedMotion ||
      !('IntersectionObserver' in window)
    ) {
      revealItems.forEach(function (item) {
        item.classList.add('is-visible');
      });
    } else {
      root.classList.add('reveal-ready');

      var revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -36px 0px',
        },
      );

      revealItems.forEach(function (item) {
        revealObserver.observe(item);
      });

      // 保险机制：即使观察器没有触发，也不让内容一直隐藏。
      window.setTimeout(function () {
        revealItems.forEach(function (item) {
          item.classList.add('is-visible');
        });
      }, 1800);
    }
  }
})();
