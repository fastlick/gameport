const { Script } = require('node:vm');

// Filter at build time. Match structural boundaries, not line
// numbers, because the issue workflow inserts games at the start of ITEMS.
function publicPage(source) {
  let html = source.replaceAll('\r\n', '\n');
  if (!html.startsWith('<!doctype html>') || !html.includes('const ITEMS = [') ||
      !html.includes('</html>')) throw Error('Incomplete page');

  function strip(start, end, marker, replacement = '') {
    const from = html.indexOf(start);
    const to = html.indexOf(end, from + start.length);
    if (from < 0 || to < 0 || !html.slice(from, to).includes(marker)) {
      throw Error('Unrecognized support section');
    }
    html = html.slice(0, from) + replacement + html.slice(to);
  }
  if (/id=["']support-|supporter-list-title|ly-cafe-qr/i.test(html)) {
    strip('      <div class="panel" style="text-align:center;">', '    </section>', 'footer-supporter-list-title');
    strip('  <!-- MODAL ỦNG HỘ -->', '  <script>', 'id="support-modal"', '\n');
    strip('    // Support Modal', "    document.addEventListener('keydown'", 'supportModal', '\n');
    strip('        if (panels[1])', '        const footerLinks', 'supporter-list');
    html = html.replace('class="footer-grid" id="lien-he"', 'class="footer-grid" id="lien-he" style="grid-template-columns:1fr"')
      // The storefront sets up keyboard shortcuts and a MutationObserver per dialog.
      // The support dialog has been removed from this static build.
      .replace(/,\s*byId\(['"]support-modal['"]\)(?=\s*\])/g, '')
      .replace(" || control.id === 'support-btn'", '')
      .replace(/, support:'☕ (?:Support|Ủng hộ)'/g, '')
      .split('\n').filter(line => !/<!-- LIÊN HỆ & ỦNG HỘ -->|id="support-btn"|supportModal|document\..*['"]#?\.?support-(btn|modal)/.test(line)).join('\n');
  }
  if (html.includes('db-sparking-zero-game.zip')) {
    html = html.replace(/^.*href: 'db-sparking-zero-game\.zip'.*\n/m, '')
      .replace(/^ +info: '.*Hướng dẫn dùng file Save và file Game.*$/m, "        info: '<strong>File Save:</strong> Giải nén rồi chép vào thư mục Save. Tệp Game bổ sung hiện không khả dụng.',")
      .replace(/^ +if \(item.id === 'db-sparking-zero'\) copy.info = .*$/m, "      if (item.id === 'db-sparking-zero') copy.info = '<strong>Save file:</strong> Extract it into the Save folder. The additional game file is unavailable.';");
  }
  html = html.replace(', kèm cấu hình DNS', '').replace(", 'DNS 2,3 KB'", '')
    .replace(' with a DNS profile', '')
    .replace(/^.*(?:Tải thêm DNS bên dưới|Cách chơi:<\/strong> Tải DNS|href: 'dnsantibandelta\.mobileconfig').*\n/gm, '')
    .replace(/^ +warning: '.*DNS không đảm bảo.*$/m, "        warning: 'Đây là bản chỉnh sửa không chính thức. Tài khoản có thể bị khóa. Trang này không cung cấp cấu hình DNS.',")
    .replace(/^ +if \(item.id === 'delta-phot-alpha'\).*$/m, "      if (item.id === 'delta-phot-alpha') { copy.list = ['Tap with three fingers to open the menu.']; copy.warning = 'This unofficial build may put your account at risk of suspension. No DNS profile is provided.'; }");

  if (/ly-cafe-qr|techcombank|ủng hộ|supporter-list-title|class="supporter-list|id="support-|supportModal|\.mobileconfig|db-sparking-zero-game\.zip|PayloadRemovalPassword/i.test(html)) {
    throw Error('Private content or unsupported download');
  }
  // Parse only. Never execute repository scripts on the server.
  for (const [, js] of html.matchAll(/<script(?:\s+id="[^"]+")?>([\s\S]*?)<\/script>/gi)) new Script(js);
  return html;
}
module.exports = { publicPage };
