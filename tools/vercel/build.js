// Vercel serves only this static output. New downloads need explicit review.
const fs = require('node:fs');
const path = require('node:path');
const { publicPage } = require('./filter');

const assets = [
  'avatar.webp', 'deadpool-cover.png', 'noel-remix.mp3', 'rum-and-coke.mp3',
  'ui-sfx.mp3', 'Get More Ram.ipa', 'db-sparking-zero-save-100.zip'
];

function build(root, output) {
  for (const file of ['index.html', ...assets]) {
    if (!fs.lstatSync(path.join(root, file)).isFile()) throw Error('Expected regular file: ' + file);
  }
  const html = publicPage(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
  // Refuse to merge with a stale output directory containing unreviewed files.
  fs.mkdirSync(output);
  fs.writeFileSync(path.join(output, 'index.html'), html);
  for (const file of assets) fs.copyFileSync(path.join(root, file), path.join(output, file));
}

if (require.main === module) {
  const root = path.resolve(__dirname, '../..');
  build(root, path.join(root, 'dist'));
}
module.exports = { build };
