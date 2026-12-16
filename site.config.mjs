/**
 * 站点配置。
 *
 * 新笔记放在 notes/ 目录下，图片放在 public/images/ 目录下。
 * 修改这里可以调整站点标题、简介、首页文案等。
 */
export default {
  title: 'Aaron 的学习笔记',
  shortTitle: 'Aaron 的学习笔记',
  description:
    '把学过的东西，认真写下来。这里记录我的学习笔记、读书思考与技术总结。',
  author: 'Aaron',
  github: 'aaron97l',
  email: '',
  locale: 'zh-CN',
  // 本地构建时使用；部署到 GitHub Pages 后会自动读取仓库信息。
  url: 'https://aaron97l.github.io',
  base: '/',
  hero: {
    eyebrow: 'STUDY NOTES · 个人学习笔记',
    title: '把学过的东西，',
    titleAccent: '认真写下来。',
    lead:
      '这里是我的个人学习笔记。记录读过的书、写过的代码、想明白的问题，也记录那些还在路上的思考。',
    primaryCta: { label: '浏览全部笔记', href: '/notes/' },
    secondaryCta: { label: '关于这个博客', href: '/about/' },
    quote: ['学而不思则罔，', '思而不学则殆。'],
    quoteSource: '《论语·为政》',
  },
  footerNote: '用 Markdown 记录，用好奇心探索。',
};
