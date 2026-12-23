'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { compareFiles, markdown } = require('..');
const sample = (name) => path.join(__dirname, '../examples', name + '.webm');
compareFiles(sample('baseline'), sample('revision'), { rules: require('../examples/rules.json') })
  .then((r) => {
    console.log(markdown(r, true, true));
    assert.equal(r.total, 32);
    assert.equal(r.flagged, 10);
    assert.equal(r.coverage[0].status, 'ok');
    assert.deepEqual(
      r.spans.map((s) => [s.start, s.end]),
      [[2, 3.5], [5.5, 6.5]],
    );
    console.log('Matched both expected intervals.');
  })
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
