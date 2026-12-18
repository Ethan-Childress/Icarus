#!/usr/bin/env node
// Builds blog/posts.json from the Markdown files in blog/posts/.
//
//   node tools/build-posts.mjs           rebuild the index once
//   node tools/build-posts.mjs --serve   preview at http://localhost:8000 (upload posts at /blog/upload.html),
//                                        rebuilding the index on every page load
//
// Each post is blog/posts/<slug>.md and starts with front matter:
//
//   ---
//   title: My post
//   date: 2026-12-18
//   draft: true          (optional: hides it from the list)
//   ---
//
// The table preview is the post's first paragraph.
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const POSTS = join(ROOT, 'blog', 'posts');
const OUT = join(ROOT, 'blog', 'posts.json');

const parseFrontMatter = (src) => {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return { data, body: src.slice(m[0].length) };
};

// Markdown → plain text, good enough for a preview line
const plain = (md) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')          // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')        // links
    .replace(/`([^`]+)`/g, '$1')                    // inline code
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')     // emphasis
    .replace(/<[^>]+>/g, '')                        // html
    .replace(/\s+/g, ' ')
    .trim();

const firstParagraph = (body) => {
  const blocks = body.replace(/```[\s\S]*?```/g, '').split(/\r?\n\s*\r?\n/);
  const para = blocks.map((b) => b.trim()).find((b) => b && !/^(#|>|!\[|<|\||-{3,}|\*{3,}|[-*+] |\d+\. )/.test(b));
  const text = plain(para || '');
  return text.length > 300 ? text.slice(0, 300).replace(/\s+\S*$/, '') + '…' : text;
};

export async function build() {
  const files = (await readdir(POSTS)).filter((f) => f.endsWith('.md'));
  const posts = [];
  for (const file of files) {
    const src = await readFile(join(POSTS, file), 'utf8');
    const { data, body } = parseFrontMatter(src);
    if (String(data.draft) === 'true') continue;
    const slug = file.slice(0, -3);
    if (!/^[\w-]+$/.test(slug)) {
      console.warn(`skipped ${file}: use letters, numbers, - and _ in post filenames`);
      continue;
    }
    const heading = body.match(/^#\s+(.+)$/m)?.[1];
    const date = data.date || (await stat(join(POSTS, file))).mtime.toISOString().slice(0, 10);
    const words = plain(body).split(' ').filter(Boolean).length;
    posts.push({
      slug,
      title: data.title || heading || slug.replace(/-/g, ' '),
      date: String(date).slice(0, 10),
      excerpt: data.excerpt || firstParagraph(body),
      minutes: Math.max(1, Math.round(words / 220)),
    });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  await writeFile(OUT, JSON.stringify(posts, null, 2) + '\n');
  return posts;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function serve(port = 8000) {
  createServer(async (req, res) => {
    // blog/upload.html saves posts here when running locally
    if (req.method === 'POST' && req.url === '/api/posts') {
      const reply = (code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 5e6) throw new Error('file too large');
        }
        const { slug, content, overwrite } = JSON.parse(raw);
        if (!/^[\w-]+$/.test(slug || '')) return reply(400, { error: 'bad slug' });
        if (typeof content !== 'string') return reply(400, { error: 'no content' });
        const file = join(POSTS, slug + '.md');
        const exists = await stat(file).then(() => true, () => false);
        if (exists && !overwrite) return reply(409, { error: 'exists' });
        await writeFile(file, content);
        await build();
        console.log(`saved blog/posts/${slug}.md`);
        return reply(200, { ok: true });
      } catch (err) {
        return reply(500, { error: err.message });
      }
    }
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path === '/blog/posts.json') await build();
      let file = resolve(ROOT, '.' + path);
      if (file !== ROOT && !file.startsWith(ROOT + sep)) throw new Error('outside root');
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith('/')) { res.writeHead(301, { Location: path + '/' }).end(); return; }
        file = join(file, 'index.html');
      }
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404');
    }
  }).listen(port, '127.0.0.1', () => console.log(`Icarus → http://localhost:${port}  (new posts: /blog/upload.html)`));
}

const posts = await build();
console.log(`blog/posts.json: ${posts.length} post${posts.length === 1 ? '' : 's'}`);
if (process.argv.includes('--serve')) serve(Number(process.env.PORT) || 8000);
