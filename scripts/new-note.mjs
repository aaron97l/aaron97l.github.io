import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify, todayInShanghai } from './utils.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const notesDir = path.join(root, 'notes');

const title = process.argv.slice(2).join(' ').trim();

if (!title) {
  console.error('用法：npm run new -- "笔记标题"');
  process.exit(1);
}

const date = todayInShanghai();
const slug = slugify(title) || 'note';
fs.mkdirSync(notesDir, { recursive: true });

let filename = `${date}-${slug}.md`;
let suffix = 2;
while (fs.existsSync(path.join(notesDir, filename))) {
  filename = `${date}-${slug}-${suffix}.md`;
  suffix += 1;
}

const content = `---
title: ${JSON.stringify(title)}
date: ${date}
tags: []
summary: ''
---

## 从哪里开始

在这里写下这篇笔记想回答的问题。

## 正文

- 补充例子、代码或引用；
- 写完以后，记得补上标签和摘要。
`;

fs.writeFileSync(path.join(notesDir, filename), content, 'utf8');
console.log(`✓ 已创建 notes/${filename}`);
