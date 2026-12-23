'use strict';
// Package the static UI without a bundler. Use replacer callbacks to preserve
// dollar signs and other replacement patterns in JS literal strings.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html')
  .replace('<head>', () => '<head>\n<!--\n' + read('LICENSE') + '-->')
  .replace(
    /<link\s+rel="stylesheet"\s+href="src\/app\.css"\s*\/?>/,
    () => '<style>\n' + read('src/app.css') + '\n</style>',
  )
  .replace(
    /<script src="([a-zA-Z/]+\.js)"><\/script>/g,
    (_, file) => '<script>\n' + read(file) + '\n</script>',
  );
if (
  html.includes('<script src=') ||
  html.includes('rel="stylesheet"') ||
  !html.includes('<style>') ||
  !html.includes('CutFenceReport')
)
  throw new Error('Incomplete bundle');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/CutFence.html'), html);
console.log('dist/CutFence.html');
