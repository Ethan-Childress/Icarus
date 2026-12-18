# Icarus

Static personal site: HTML, CSS, a little JS. Blog posts are Markdown.

```
index.html                 landing page (engraved plate; links live on it)
about/index.html           about page
blog/index.html            table of posts (date, title, first paragraph)
blog/post.html             renders one post: post.html?p=<slug>
blog/upload.html           drop .md files here to publish them
blog/posts/*.md            ← your posts
blog/images/               ← images for posts
blog/posts.json            generated index (don't edit by hand)
tools/build-posts.mjs      builds posts.json; --serve for local preview
assets/css/style.css       all styles; theme variables at the top
assets/js/home.js          draws the plate's ticks, rays and corner figures
assets/js/main.js          Greek-glyph decode on inner pages
assets/js/upload.js        upload page
assets/js/blog.js          blog table + post rendering
assets/js/vendor/          marked (Markdown parser, MIT)
assets/fonts/              Instrument Serif (SIL Open Font License)
.github/workflows/         builds + deploys to GitHub Pages on push
```

## Writing a post

**Easiest:** open `/blog/upload.html` (linked as "+ new post" in the blog footer),
drop in one or more `.md` files, check the title/slug/date and preview, and press Publish.

- Front matter is optional. Missing title → taken from the first `# heading`
  (or the filename); missing date → today.
- **Locally** (`node tools/build-posts.mjs --serve`) it writes straight into `blog/posts/`.
- **On the live site** it commits the file to GitHub, and the deploy workflow
  publishes it in about a minute. This needs a token, entered once under
  "GitHub settings" and stored only in your browser:
  GitHub → Settings → Developer settings → Fine-grained tokens → Generate;
  Repository access: only `Icarus`; Permissions: Contents → Read and write.

You can also add files by hand: create `blog/posts/my-post.md` (the filename becomes the URL, so use letters, numbers and dashes):

```markdown
---
title: My post
date: 2026-12-18
---

First paragraph. This is what shows in the blog table.

## A section

More text…
```

- Add `draft: true` to the front matter to hide a post.
- Images: put them in `blog/images/` and write `![alt](images/photo.jpg)`.
- See `blog/posts/markdown-reference.md` for every supported element.

Push to `main` and GitHub Actions rebuilds the index and deploys.

## Preview locally

```sh
node tools/build-posts.mjs --serve
```

Then open http://localhost:8000. The post index rebuilds on every page load, so new posts show up when you refresh.

## Fonts

Instrument Serif is under the SIL Open Font License, which allows any use,
including commercial use.
