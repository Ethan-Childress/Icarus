---
title: Markdown reference
date: 2026-12-01
---

Every element a post can use, so you can see how each one is styled. Delete this post whenever you like, or add `draft: true` to its front matter to hide it.

## Headings

Use `##` for sections and `###` for subsections. The post title comes from the front matter, so don't add a `#` heading yourself.

### A subsection

#### A small label heading

## Text

Plain paragraphs, **bold**, *italic*, ~~strikethrough~~, `inline code`, and [links](https://github.com/Ethan-Childress) that warm up on hover.

> A blockquote, for quoting someone or setting an idea apart.

## Lists

- Unordered lists get a small square of sun
- like this
  - and they nest

1. Ordered lists
2. count normally

## Code

```js
const wings = { feathers: 600, wax: 'beeswax' };
if (altitude > safe) wings.wax = 'melting';
```

## Tables

| Material | Melting point | Verdict |
| -------- | ------------- | ------- |
| Beeswax  | ~63 °C        | Risky   |
| Feathers | n/a           | Fine    |

## Images

Put image files in `blog/images/` and reference them as `images/name.png`:

![The site's pixel sun](../assets/favicon.svg)

---

A horizontal rule (`---`) becomes three pixels, like the one above.
