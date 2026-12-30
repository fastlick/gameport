const assert = require('node:assert/strict');
const {publicPage} = require('./filter');
const fs = require('node:fs');
const source = fs.readFileSync(__dirname+'/../../index.html','utf8');
const clean = publicPage(source);
assert(!clean.includes("byId('support-modal')"));
assert(clean.includes("byId('detail-modal')"));
assert.throws(() => publicPage(source.replace('<script id="gameport-controls">', '<script id="gameport-controls">)')), SyntaxError);
assert(!/ly-cafe-qr|id="support-|mobileconfig|db-sparking-zero-game.zip/.test(clean));
assert(publicPage(source.replace('const ITEMS = [','const ITEMS = [\n {title:"Added game"},')).includes('Added game'));
assert.throws(()=>publicPage(source.replaceAll('footer-supporter-list-title','oops')));
assert.throws(()=>publicPage(source.replace('</body>','<img src="ly-cafe-qr.jpeg"></body>')));
assert.throws(()=>publicPage(source.replace('const ITEMS = [','const ITEMS = [ oops )')));
console.log('Filter, simulated insert and fail-closed tests passed');

const os = require('node:os');
const path = require('node:path');
const { build } = require('./build');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gameport-build-'));
const dist = path.join(temp, 'dist');
try {
  build(path.resolve(__dirname, '../..'), dist);
  assert.deepEqual(fs.readdirSync(dist).sort(), [
    'Get More Ram.ipa', 'avatar.webp', 'db-sparking-zero-save-100.zip',
    'deadpool-cover.png', 'index.html', 'noel-remix.mp3', 'rum-and-coke.mp3', 'ui-sfx.mp3'
  ]);
  assert.equal(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'), clean);
  assert.throws(() => build(path.resolve(__dirname, '../..'), dist), {code: 'EEXIST'});
  console.log('Static output tests passed');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
