# Contributing to CutFence

We welcome bug reports, tests, translations and examples in English or Chinese. 欢迎用中文提问题、提交复现用例、改进文档或代码。请用模拟素材代替客户视频。

## Reproduce before changing code

Start with the [bundled demonstration and fixture recipes](docs/verification.md). For an unexpected result, share the smallest example you can generate, your rules, expected timestamps and actual findings. Include the operating system, browser or FFmpeg version and whether you used sampled or frame mode. Remove source names, customer details and private imagery. See [security reporting](SECURITY.md) for sensitive issues.

## Set up a checkout

Opening `index.html` from disk requires no build. The terminal tools and engine tests need Node.js 20+ with FFmpeg and ffprobe on PATH. For the full test suite use a recent FFmpeg with FFV1, VP9 decoding, libx264, AAC, Opus and lavfi. If media tests are skipped, check these dependencies before interpreting the result.

```sh
node --version
ffmpeg -version
ffprobe -version
npm test
npm run demo
npm run bundle
```

For a web page with a built-in download of the clean single-file app, run `node bin/standalone.cjs --hosted > dist/index.html` after `npm run bundle`. The hosted variant includes the offline bytes, so the download works after the network disconnects. Serve it as UTF-8 HTML.

The optional development dependencies are locked in `package-lock.json`. They provide TypeScript and Playwright. Install Chromium once, or set `CHROMIUM_PATH` to an existing compatible executable and omit the browser download.

```sh
npm ci --ignore-scripts
npx --no-install playwright install chromium
npm run verify
```

On a new Linux worker the Playwright install command may also need `--with-deps`. The verification script runs the engine and integration tests, type checking, and the interactive scenario against both the source page and rebuilt standalone page. Run `npm run test:types` or `npm run test:browser` independently for faster iteration.

If a managed browser blocks `file://` navigation, run the same scenarios using local Playwright routes. For example, on Linux with system Chromium installed, run

```sh
CUTFENCE_TEST_HTTP=1 CHROMIUM_PATH=/usr/bin/chromium npm run verify
```

Playwright serves the expected static files from disk at a simulated localhost origin. No server is needed. Unexpected HTTP requests fail the check. This mode exercises the interface and downloads but cannot verify opening a file directly from disk. Keep the default mode for release checks.

## Where to work

| Files | Responsibility |
| --- | --- |
| `src/core.js` | Rule validation, timeline, masks, components and aggregation shared by browser and Node |
| `src/media.cjs` and `src/audio.js` | FFmpeg input, timestamps, audio level analysis and the browser audio adapter |
| `src/app.js`, `src/app.css` and `index.html` | Review interface and session state |
| `src/inspector.js` | Linked peak-frame crops, zoom and keyboard or pointer panning |
| `src/card.js` and `src/report.js` | PNG, HTML, SRT, Markdown and safe rendering of notes |
| `src/index.cjs` and `src/index.d.ts` | Node entry point and public type contract |
| `bin/` and `action.yml` | CLI, action adapter, sample verification and standalone build |
| `examples/` and `tests/` | Original synthetic animation, encoded examples and regression cases |

Run `npm run preview` with the browser test dependencies and FFmpeg to regenerate the short README animation. The script only captures the built-in demo. Font rendering and palette selection may vary by operating system.

## Pull requests

Keep each change focused. For a detection change include a failing example, a passing control, and a test showing what should happen. Document changes to units, defaults, warning behavior or exit codes. Test both languages at narrow and wide viewports after interface changes. Share the checks you ran and any skipped cases. Leave generated local media, customer files and `dist/` out of commits.

Useful areas for contributions include browser-specific seeking with variable frame rates, short reproducible codec failures and compression calibration across different renderers.

## Release checklist

1. Update the package metadata, lockfile, visible build number and asset query strings in both HTML entry points. The browser tests check that the script and stylesheet versions match the package. Document changes and migration steps in [the changelog](CHANGELOG.md).
2. Run `npm run verify`, `npm run demo` and `npm pack --dry-run`. Check the two demo intervals and open an illustrated export offline. Refresh the examples if the demo or report changed.
3. Run the **Test CutFence** workflow manually on the intended commit. Inspect the build, source archive and checksums produced by the package job. It does not publish a release.
4. Extract the source archive into a fresh directory and repeat the checks. Compare the rebuilt page with the candidate HTML. Confirm the license and synthetic fixtures are present.
5. Tag the verified commit, attach the standalone page and checksums, and describe remaining platform or codec limitations.
