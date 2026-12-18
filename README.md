# The Common Ground

A pub where you can check what you heard about migration against the evidence, see how past migrations turned out, and hear people's own stories.

Walk in through the front door, then:

- **The Bar**: myths and facts, with sources
- **The Tables**: past migrations and how they turned out
- **The Beer Garden**: people's own stories
- **The Landlord**: who runs this place

## How it's built

It's a plain static site. There's no build step, and Vercel serves the files as they are.

| File | Page |
| --- | --- |
| `index.html` | Outside the pub (the front door) |
| `inside.html` | Inside the pub |
| `bar.html` | The Bar |
| `tables.html` | The Tables |
| `garden.html` | The Beer Garden |
| `landlord.html` | The Landlord |

Each page keeps its markup in a `<template>` and its content in a small `Component` script at the bottom. `js/runtime.js` fills the template and redraws when something changes, such as a dropdown opening, with help from [morphdom](https://github.com/patrick-steele-idem/morphdom) (MIT).

Most of the words live in the `Component` script of each page. The Bar's claims, the Tables' timelines and the Beer Garden's stories are all lists you can edit there.

## Running it locally

From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Rebuilding from the design canvas

The pages started life on a design canvas. If you export the canvas's source files, you can rebuild the pages from them:

```
node tools/build-from-canvas.mjs path/to/exported/project
```

This overwrites the six HTML pages, so commit any hand edits first.

## Deploying

Vercel deploys every push to `main`. `vercel.json` turns on clean URLs, so `/bar` serves `bar.html`.
