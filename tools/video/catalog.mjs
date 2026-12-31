import JSON5 from 'json5';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function catalog(html) {
  // Parse only literals. Never execute scripts from the website or from an issue.
  const block = html.match(/\bconst\s+ITEMS\s*=\s*(\[[\s\S]*?\])\s*;\s*(?=let\s+activeType\b)/);
  if (!block) throw Error('Cannot locate ITEMS. Review the index.html format.');
  const list = JSON5.parse(block[1]);
  const games = new Map();
  for (const game of list) {
    if (!['games', 'online'].includes(game.category)) continue;
    if (typeof game.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,149}$/.test(game.id)
        || typeof game.title !== 'string' || !game.title.trim() || games.has(game.id))
      throw Error('Missing, unsafe or duplicate game ID, or missing title');
    games.set(game.id, game);
  }
  return games;
}

export function select(now, old, requested) {
  if (requested) {
    if (!now.has(requested)) throw Error('Unknown game ID. Use the value after # on the detail page.');
    return [requested];
  }
  if (!old) throw Error('Missing baseline. Refusing to render the entire catalogue.');
  return [...now.keys()].filter(id => !old.has(id));
}

export function copy(game) {
  const tidy = v => typeof v === 'string' ? v.replace(/\s+/gu,' ').trim() : '';
  const shorten = (s,n) => s.length <= n ? s : s.slice(0,n-1).replace(/\s+\S*$/u,'')+'…';
  const summary = tidy(game.summary);
  const sentence = summary.match(/^.{34,138}?[.!?](?=\s|$)/u)?.[0];
  const size = tidy(game.size);
  const labels = (game.actions || []).map(a=>tidy(a.label)).join(' ');
  const types = ['IPA','Data','DLC','ISO','DNS'].filter(t=>new RegExp('\\b'+t+'\\b','i').test(labels));
  if (!types.includes('IPA') && /tải game\b/i.test(labels)) types.unshift('Game');
  const sizes = (game.actions || []).map(a => tidy(a.label).match(
    /tải (?:game )?(IPA|game|data|ISO|DLC)\s*\((\d+(?:[.,]\d+)?\s*[KMGT]B)\)/i
  )).filter(Boolean).map(m => m[1].replace(/^game$/i,'Game').replace(/^data$/i,'Data')+' '+m[2]);
  const info = [
    ['Thể loại',tidy(game.genre)],
    ['Nền tảng gốc',tidy(game.sourcePlatforms)],
    ['Dung lượng',sizes.length>1 ? sizes.join(' · ') : (/\d/.test(size) ? size : '')],
    ['Tệp tải',sizes.length>1 && sizes.length===types.length ? '' : types.join(' + ')]
  ].filter(row=>row[1]).map(([k,v])=>[k,shorten(v,60)]);
  return {
    title:shorten(tidy(game.title),125),
    genre:shorten(tidy(game.genre) || 'Game iOS',38),
    summary:sentence || shorten(summary,138) || 'Mở trang game để xem thông tin và các tệp tải hiện có.',
    info:info.length ? info : [['Danh mục',game.category==='online'?'Online':'Game Port']],
    url:'https://fastlick.github.io/gameport/#'+game.id
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = catalog(readFileSync('../../index.html','utf8'));
  const before = process.env.BASELINE;
  const ids = select(current,before ? catalog(readFileSync(before,'utf8')) : null,process.env.GAME_ID);
  console.log(JSON.stringify(ids));
}
