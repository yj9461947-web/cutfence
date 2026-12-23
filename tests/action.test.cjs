const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const opts = {
  skip: ['ffmpeg', 'ffprobe'].some((name) => spawnSync(name, ['-version']).status !== 0)
    ? 'FFmpeg required'
    : false,
};
function run(extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cutfence-action-'));
  const outputs = path.join(dir, 'outputs'),
    summary = path.join(dir, 'summary');
  try {
    const p = spawnSync(process.execPath, ['bin/action.cjs'], {
      cwd: path.join(__dirname, '..'),
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_OUTPUT: outputs,
        GITHUB_STEP_SUMMARY: summary,
        INPUT_ORIGINAL: 'examples/baseline.webm',
        INPUT_REVISION: 'examples/revision.webm',
        INPUT_RULES: 'examples/rules.json',
        INPUT_AUDIO: 'false',
        INPUT_EVERY_FRAME: 'false',
        INPUT_FAIL_ON_REVIEW: 'true',
        ...extra,
      },
    });
    return {
      code: p.status,
      output: fs.readFileSync(outputs, 'utf8'),
      summary: fs.existsSync(summary) ? fs.readFileSync(summary, 'utf8') : '',
    };
  } finally {
    fs.rmSync(dir, { force: true, recursive: true });
  }
}
test('action returns the review code, counts and an anonymous summary', opts, () => {
  const r = run({});
  assert.equal(r.code, 1);
  assert.match(r.output, /status=review/);
  assert.match(r.output, /intervals=2/);
  assert.match(r.summary, /00:05\.500/);
  assert.doesNotMatch(r.summary, /baseline.webm/);
});
test('advisory mode still exposes review status', opts, () => {
  const r = run({ INPUT_FAIL_ON_REVIEW: 'false', INPUT_EVERY_FRAME: 'true' });
  assert.equal(r.code, 0);
  assert.match(r.output, /status=review/);
  assert.match(r.summary, /96 visual/);
});
test('input errors always fail the action', () => {
  const r = run({ INPUT_FAIL_ON_REVIEW: 'false', INPUT_ORIGINAL: '' });
  assert.equal(r.code, 2);
  assert.match(r.output, /status=error/);
});
test('self comparison passes when no region requires a change', opts, () => {
  const r = run({ INPUT_REVISION: 'examples/baseline.webm', INPUT_RULES: '' });
  assert.equal(r.code, 0);
  assert.match(r.output, /status=clear/);
});
