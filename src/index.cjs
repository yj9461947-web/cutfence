'use strict';
module.exports = {
  ...require('./core.js'),
  ...require('./media.cjs'),
  markdown: require('./report.js').markdown,
  html: require('./report.js').html,
};
