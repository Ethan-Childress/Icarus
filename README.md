# Icarus

Static personal site: HTML, CSS, a little JS. Blog posts are Markdown.

```
index.html                 landing page (engraved plate; links live on it)
about/index.html           about page
blog/index.html            table of posts (date, title, first paragraph)
blog/post.html             renders one post: post.html?p=<slug>
blog/posts/*.md            ← your posts
blog/images/               ← images for posts
blog/posts.json            generated index (don't edit by hand)
tools/build-posts.mjs      builds posts.json; --serve for local preview
assets/css/style.css       all styles; theme variables at the top
assets/js/home.js          draws the plate's ticks, rays and corner figures
assets/js/main.js          Greek-glyph decode on inner pages
assets/js/blog.js          blog table + post rendering
assets/js/vendor/          marked (Markdown parser, MIT)
assets/fonts/              Instrument Serif (SIL Open Font License)
.github/workflows/         builds + deploys to GitHub Pages on push
```

## Writing a post

Add a file to `blog/posts/` (on GitHub: open the folder → **Add file** → **Upload files** or **Create new file**), named `blog/posts/my-post.md` (the filename becomes the URL, so use letters, numbers and dashes):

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

Commit to `main` and GitHub Actions rebuilds the index and deploys, usually within a minute.
To edit or delete a post, change or delete its file in the same folder.

The site itself is read-only: visitors can't add or change posts.

## Preview locally

```sh
node tools/build-posts.mjs --serve
```

Then open http://localhost:8000. The post index rebuilds on every page load, so new posts show up when you refresh.

## Fonts

Instrument Serif is under the SIL Open Font License, which allows any use,
including commercial use.
