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
    /<link\s+rel="stylesheet"\s+href="src\/app\.css\?v=[\w.+-]+"\s*\/?>/,
    () => '<style>\n' + read('src/app.css') + '\n</style>',
  )
  .replace(
    /<script src="([a-zA-Z/]+\.js)\?v=[\w.+-]+"><\/script>/g,
    (_, file) => '<script>\n' + read(file) + '\n</script>',
  );
if (
  html.includes('<script src=') ||
  html.includes('rel="stylesheet"') ||
  !html.includes('<style>') ||
  !html.includes('CutFenceReport')
)
  throw new Error('Incomplete bundle');
if (process.argv.includes('--hosted')) {
  // Embed an immutable copy of the offline build. No second network request or
  // serialization of the live page, which may contain private notes and frames.
  const version = require('../package.json').version;
  const payload = Buffer.from(html).toString('base64');
  const link =
    '<a id="offline" download="CutFence-v' +
    version +
    '.html" data-t="downloadOffline" href="data:text/html;base64,' +
    payload +
    '"></a>';
  const page = html.replace(/<a\s+id="offline"[^>]*>[\s\S]*?<\/a>/, () => link);
  if (page === html) throw new Error('Missing offline link in the template');
  process.stdout.write(page);
} else {
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/CutFence.html'), html);
  console.log('dist/CutFence.html');
}
