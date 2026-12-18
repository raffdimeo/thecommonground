// Turns the design canvas's .dc.html pages into standalone pages for the site.
// Usage: node tools/build-from-canvas.mjs <folder with the .dc.html files and canvas.json>
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src) {
  console.error("Usage: node tools/build-from-canvas.mjs <canvas folder>");
  process.exit(1);
}
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const pages = {
  "Outside.dc.html": { file: "index.html", title: "The Common Ground" },
  "Main.dc.html": { file: "inside.html", title: "Inside · The Common Ground" },
  "Bar.dc.html": { file: "bar.html", title: "The Bar · The Common Ground" },
  "Tables.dc.html": { file: "tables.html", title: "The Tables · The Common Ground" },
  "Garden.dc.html": { file: "garden.html", title: "The Beer Garden · The Common Ground" },
  "Landlord.dc.html": { file: "landlord.html", title: "The Landlord · The Common Ground" }
};
const assets = {
  "/_blob/e57580cada47a65c73ead3486dd42293": "assets/raff-landlord.jpg"
};

const canvas = JSON.parse(fs.readFileSync(path.join(src, "canvas.json"), "utf8"));

function between(s, a, b) {
  const i = s.indexOf(a);
  const j = s.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error(`Missing ${a} … ${b}`);
  return s.slice(i + a.length, j);
}

for (const [name, info] of Object.entries(pages)) {
  let s = fs.readFileSync(path.join(src, name), "utf8");
  for (const [from, to] of Object.entries(assets)) s = s.split(from).join(to);
  for (const [n, p] of Object.entries(pages)) s = s.split(`href="${n}"`).join(`href="${p.file}"`);

  const xdc = between(s, "<x-dc>", "</x-dc>");
  const helmet = between(xdc, "<helmet>", "</helmet>").trim();
  const body = xdc.slice(xdc.indexOf("</helmet>") + "</helmet>".length).trim();
  const script = between(s, "data-dc-script", "</script>");
  const code = script.slice(script.indexOf(">") + 1).trim();

  const board = canvas.boards[name] || {};
  const fluid = board.expand === "fill";
  const w = board.w || 390;

  const fixedStyle = fluid
    ? ""
    : `<style>
html,body{background:#0E0A08}
.frame{width:${w}px;margin:0 auto}
</style>`;
  const fixedScript = fluid
    ? ""
    : `<script>
(function(){function fit(){var f=document.querySelector('.frame');if(!f)return;var z=Math.min(1,window.innerWidth/${w});f.style.zoom=z;}
window.addEventListener('resize',fit);document.addEventListener('DOMContentLoaded',fit);})();
</script>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${info.title}</title>
<meta name="description" content="The Common Ground: a pub where you can check what you heard about migration against the evidence, see how past migrations turned out, and hear people's own stories.">
<meta name="theme-color" content="#16352A">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${helmet}
${fixedStyle}
</head>
<body>
<template id="page-template">
${body}
</template>
${fluid ? '<div id="page"></div>' : '<div class="frame"><div id="page"></div></div>'}
<script src="js/morphdom-umd.min.js"></script>
<script src="js/runtime.js"></script>
<script>
${code}
window.Component = Component;
</script>
${fixedScript}
</body>
</html>
`;
  fs.writeFileSync(path.join(out, info.file), html);
  console.log(`${name} -> ${info.file}${fluid ? " (scrolling page)" : " (fixed scene)"}`);
}
