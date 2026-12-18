// Upload page: turn dropped .md files into blog posts.
//
// • On localhost (node tools/build-posts.mjs --serve) files are written
//   straight into blog/posts/ by the dev server. No token needed.
// • On the live site, each post is committed to the repo through the
//   GitHub API; the Pages workflow then rebuilds and deploys it.
import { marked } from './vendor/marked.esm.js';

const $ = (id) => document.getElementById(id);
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const store = {
  get: (k, d = '') => localStorage.getItem('icarus.' + k) ?? d,
  set: (k, v) => localStorage.setItem('icarus.' + k, v),
  del: (k) => localStorage.removeItem('icarus.' + k),
};

/* ── settings ── */
$('repo').value = store.get('repo', 'Ethan-Childress/Icarus');
$('branch').value = store.get('branch', 'main');
$('token').value = store.get('token');
$('save').onclick = () => {
  store.set('repo', $('repo').value.trim());
  store.set('branch', $('branch').value.trim() || 'main');
  store.set('token', $('token').value.trim());
  showMode();
};
$('forget').onclick = () => { store.del('token'); $('token').value = ''; showMode(); };

function showMode() {
  $('mode').innerHTML = LOCAL
    ? '<b>Local mode.</b> Posts are saved to blog/posts/ on this computer.'
    : store.get('token')
      ? `<b>GitHub mode.</b> Posts are committed to ${store.get('repo', 'Ethan-Childress/Icarus')}.`
      : '<b>Add a GitHub token</b> in the settings below to publish from here.';
  if (!LOCAL && !store.get('token')) $('settings').open = true;
}
showMode();

/* ── parsing ── */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const slugify = (name) =>
  name.replace(/\.(md|markdown)$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'post';

function parse(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const data = {};
  if (m) for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return { data, body: (m ? src.slice(m[0].length) : src).replace(/^\s+/, '') };
}

const plain = (md) => md
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/`([^`]+)`/g, '$1').replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
  .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const firstParagraph = (body) => {
  const blocks = body.replace(/```[\s\S]*?```/g, '').split(/\r?\n\s*\r?\n/).map((b) => b.trim());
  return plain(blocks.find((b) => b && !/^(#|>|!\[|<|\||-{3,}|\*{3,}|[-*+] |\d+\. )/.test(b)) || '');
};

// Rebuild the file with clean front matter: title + date first, other keys kept.
function compose(post) {
  const extra = Object.entries(post.data).filter(([k]) => !['title', 'date'].includes(k));
  const fm = [`title: ${post.title.replace(/\n/g, ' ')}`, `date: ${post.date}`, ...extra.map(([k, v]) => `${k}: ${v}`)];
  return `---\n${fm.join('\n')}\n---\n\n${post.body.trimEnd()}\n`;
}

/* ── publishing ── */
const b64 = (str) => {
  let bin = '';
  new TextEncoder().encode(str).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};

async function publishLocal(slug, content, overwrite) {
  const res = await fetch('/api/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug, content, overwrite }),
  });
  const out = await res.json().catch(() => ({}));
  if (res.status === 409) return { exists: true };
  if (!res.ok) throw new Error(out.error || `dev server said ${res.status}. Is it running with --serve?`);
  return { ok: true };
}

async function publishGitHub(slug, content, overwrite, title) {
  const repo = store.get('repo', 'Ethan-Childress/Icarus'), branch = store.get('branch', 'main'), token = store.get('token');
  if (!token) throw new Error('Add a GitHub token in the settings first.');
  const url = `https://api.github.com/repos/${repo}/contents/blog/posts/${slug}.md`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };

  const head = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers, cache: 'no-store' });
  let sha;
  if (head.ok) {
    if (!overwrite) return { exists: true };
    sha = (await head.json()).sha;
  } else if (head.status !== 404) {
    throw new Error(head.status === 401 ? 'GitHub rejected the token.' : `GitHub said ${head.status}.`);
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ message: `${sha ? 'Update' : 'Add'} post: ${title}`, content: b64(content), branch, ...(sha && { sha }) }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub said ${res.status}.`);
  }
  return { ok: true };
}

/* ── queue UI ── */
const esc = (s = '') => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function addFile(file) {
  const src = await file.text();
  const { data, body } = parse(src);
  const heading = body.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const post = {
    data, body,
    slug: slugify(file.name),
    title: data.title || heading || slugify(file.name).replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
    date: /^\d{4}-\d{2}-\d{2}/.test(data.date || '') ? data.date.slice(0, 10) : today(),
  };

  const li = document.createElement('li');
  li.className = 'card';
  li.innerHTML = `
    <div class="row">
      <label class="field"><span>Title</span><input name="title" value="${esc(post.title)}"></label>
      <label class="field"><span>URL slug</span><input name="slug" value="${esc(post.slug)}" spellcheck="false"></label>
      <label class="field"><span>Date</span><input name="date" type="date" value="${post.date}"></label>
    </div>
    <p class="excerpt">${esc(firstParagraph(body)) || '<em>No opening paragraph found; the preview will be empty.</em>'}</p>
    <details><summary>Preview the full post</summary><div class="preview prose">${marked.parse(body)}</div></details>
    <div class="actions">
      <button class="btn" name="publish" type="button">Publish</button>
      <button class="btn ghost" name="remove" type="button">Remove</button>
      <span class="status"></span>
    </div>`;
  $('queue').prepend(li);

  const q = (n) => li.querySelector(`[name="${n}"]`);
  const status = li.querySelector('.status');
  const say = (msg, cls = '') => { status.className = 'status ' + cls; status.innerHTML = msg; };

  q('remove').onclick = () => li.remove();
  q('publish').onclick = async () => {
    post.title = q('title').value.trim() || post.title;
    post.slug = slugify(q('slug').value);
    q('slug').value = post.slug;
    post.date = q('date').value || today();
    const content = compose(post);
    const send = (overwrite) => (LOCAL ? publishLocal(post.slug, content, overwrite) : publishGitHub(post.slug, content, overwrite, post.title));

    q('publish').disabled = true;
    say('Publishing…');
    try {
      let r = await send(false);
      if (r.exists) {
        if (!confirm(`A post called "${post.slug}" already exists. Replace it?`)) { say('Not published: that slug is taken. Change it and try again.', 'err'); return; }
        r = await send(true);
      }
      const link = `<a href="post.html?p=${encodeURIComponent(post.slug)}">view it</a>`;
      say(LOCAL ? `Saved to blog/posts/${post.slug}.md. ${link}` : `Committed. It will be live in about a minute: ${link}`, 'ok');
    } catch (err) {
      say(esc(err.message), 'err');
    } finally {
      q('publish').disabled = false;
    }
  };
}

const take = (list) => [...list].filter((f) => /\.(md|markdown)$/i.test(f.name)).forEach(addFile);
$('files').onchange = (e) => { take(e.target.files); e.target.value = ''; };
const drop = $('drop');
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', (e) => take(e.dataTransfer.files));
