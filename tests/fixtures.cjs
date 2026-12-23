// Generate lossless assets locally so CI does not depend on third-party media.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
function fixtures(dir) {
  fs.mkdirSync(dir, { recursive: true });
  function create(...args) {
    const destination = args.at(-1);
    if (fs.existsSync(path.join(dir, destination)))
      throw new Error('Refusing to replace ' + destination);
    execFileSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-n', ...args], {
      cwd: dir,
      timeout: 30000,
      stdio: ['ignore', 'ignore', 'pipe'],
    });
  }
  create(
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=320x180:rate=25:duration=3',
    '-f',
    'lavfi',
    '-i',
    'sine=f=440:d=3:r=48000',
    '-c:v',
    'ffv1',
    '-c:a',
    'pcm_s16le',
    'original.mkv',
  );
  function variant(name, ...args) {
    create('-i', 'original.mkv', ...args, name + '.mkv');
  }
  variant(
    'glitch',
    '-vf',
    "drawbox=color=red:x=30:y=26:w=64:h=45:t=fill:enable='eq(n,3)'",
    '-c:v',
    'ffv1',
    '-c:a',
    'copy',
  );
  variant('lost', '-an', '-c:v', 'copy');
  variant('quiet', '-c:v', 'copy', '-af', "volume=0:enable='between(t,1,2)'", '-c:a', 'pcm_s16le');
  variant(
    'two',
    '-vf',
    'drawbox=color=white:x=8:y=10:w=18:h=16:t=fill,drawbox=color=white:x=267:y=138:w=20:h=14:t=fill',
    '-c:v',
    'ffv1',
    '-c:a',
    'copy',
  );
  variant(
    'delayed',
    '-vf',
    'tpad=start=5:start_mode=clone',
    '-af',
    'adelay=200:all=1',
    '-c:v',
    'ffv1',
    '-c:a',
    'pcm_s16le',
  );
  variant('vfr', '-vf', "select='not(eq(n,1))'", '-fps_mode', 'vfr', '-c:v', 'ffv1', '-c:a', 'copy');
}
if (require.main === module) fixtures(path.resolve(process.argv[2] || 'local/fixtures'));
module.exports = fixtures;
