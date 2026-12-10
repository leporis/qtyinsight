/* QRO account presentation shared by QTY Insight and the local QRO monitor.
 * Consumes one existing QRO snapshot. No fetch, broker access, polling or storage.
 */
(() => {
  'use strict';
  const VERSION = 'QRO_ACCOUNT_VIEW_20261210_1';
  if (window.QTYQROAccountView) return;
  const SCHEMA = 'QRO_CONTINUOUS_VIEW_R17_5_V1';
  const ROW_LIMIT = 200;
  const known = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const integer = x => Number.isSafeInteger(x);
  const count = x => integer(x) && x >= 0;
  const plain = (x, max = 120) => typeof x === 'string' && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x) ? x : '';
  const unknown = '미확인';
  function node(tag, text, className) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (className) n.className = className;
    return n;
  }
  function number(x) { return integer(x) ? x.toLocaleString('ko-KR').replace(/^-/, '−') : unknown; }
  function money(x) { return integer(x) ? number(x) + '원' : unknown; }
  function percentage(x) {
    const s = typeof x === 'number' && Number.isFinite(x) ? String(x) : x;
    if (typeof s !== 'string' || s.length > 40 || !/^[+-]?[0-9]+(?:\.[0-9]+)?$/.test(s)) return unknown;
    const sign = s[0] === '-' ? '−' : s[0] === '+' ? '+' : '';
    const bits = s.replace(/^[+-]/, '').split('.');
    const whole = bits[0].replace(/^0+(?=[0-9])/, '');
    const decimal = bits.length === 2 ? '.' + bits[1] : '';
    const zero = !/[1-9]/.test(whole + (bits[1] || ''));
    return (zero ? '' : sign) + whole + decimal + '%';
  }
  function timeValue(x) {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(x)) return null;
    const t = Date.parse(x);
    return Number.isFinite(t) ? t : null;
  }
  const kst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function parts(x) {
    const t = timeValue(x);
    if (t === null) return null;
    return Object.fromEntries(kst.formatToParts(t).filter(x => x.type !== 'literal').map(x => [x.type, x.value]));
  }
  function stamp(x) { const p = parts(x); return p ? `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}:${p.second}` : unknown; }
  function clock(x) { const p = parts(x); return p ? `${p.hour}:${p.minute}:${p.second}` : unknown; }
  function day(x) { const p = parts(x); return p ? `${p.year}-${p.month}-${p.day}` : ''; }
  function tradeAmount(row) {
    if (!count(row.quantity) || row.quantity <= 0 || !count(row.price_krw) || row.price_krw <= 0) return null;
    const amount = row.quantity * row.price_krw;
    return integer(amount) ? amount : null;
  }
  const BUCKET = Object.freeze({ LONG_STOCK: '장기 종목', LONG_SHORT_ETF: '롱·숏 ETF', MID: '중기', SHORT: '단기' });
  const ORDER = Object.freeze({ PLANNED: '계획', SENDING: '제출 중', SUBMIT_UNKNOWN: '제출 확인 중', ACCEPTED: '접수', PARTIAL: '부분 체결', FILLED: '체결', CANCELLED: '취소', REJECTED: '거절' });
  const TAB = Object.freeze({ trades: { section: 'fills', title: '거래 내역', count: '해당일 체결' }, holdings: { section: 'holdings', title: '보유종목', count: '보유' }, open_orders: { section: 'open_orders', title: '미체결 주문', count: '미체결' } });
  const CSS = `
.qroacct{--qa-ink:#172334;--qa-muted:#63748a;--qa-line:#dfe6ed;--qa-bg:#fff;--qa-soft:#f5f8fb;--qa-up:#b83442;--qa-down:#2766ad;color:var(--qa-ink);font-family:inherit;font-size:14px;line-height:1.5;width:100%;min-width:0;box-sizing:border-box;text-align:left;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.qroacct *{box-sizing:border-box}.qroacct h2,.qroacct h3,.qroacct p{margin:0}.qroacct button,.qroacct input,.qroacct select{font:inherit;color:inherit}.qroacct button{cursor:pointer}.qroacct button:focus-visible,.qroacct input:focus-visible,.qroacct select:focus-visible,.qroacct summary:focus-visible{outline:2px solid #527ca2;outline-offset:2px}.qroacct [hidden]{display:none!important}
.qroacct-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}.qroacct-title{font-size:18px;font-weight:750;letter-spacing:-.02em}.qroacct-note{color:var(--qa-muted);font-size:12px;line-height:1.55;overflow-wrap:anywhere}.qroacct-status{display:inline-flex;align-items:center;gap:5px;color:#486278;border:1px solid #d9e3ec;background:#f7fafc;border-radius:5px;padding:3px 7px;font-size:11px;font-weight:600;white-space:nowrap}.qroacct-status[data-state=STALE],.qroacct-status[data-state=UNKNOWN]{color:#886024;border-color:#e6d6ba;background:#fffaf0}
.qroacct-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.qroacct-card{background:var(--qa-bg);border:1px solid var(--qa-line);border-radius:8px;padding:12px 13px;min-width:0}.qroacct-label{font-size:12px;color:var(--qa-muted);font-weight:600;margin-bottom:5px}.qroacct-value{font-size:21px;font-weight:750;font-variant-numeric:tabular-nums;letter-spacing:-.035em;line-height:1.25;overflow-wrap:anywhere}.qroacct-card .qroacct-note{font-size:11px;margin-top:6px}.qroacct-up{color:var(--qa-up)}.qroacct-down{color:var(--qa-down)}
.qroacct-summary{display:flex;flex-wrap:wrap;gap:5px 20px;padding:10px 2px}.qroacct-summary-item{display:flex;gap:7px;align-items:baseline;font-size:12px;color:var(--qa-muted)}.qroacct-summary-item strong{color:var(--qa-ink);font-size:14px;font-variant-numeric:tabular-nums}.qroacct-summary-item .qroacct-down{color:var(--qa-down)}.qroacct-summary-item .qroacct-up{color:var(--qa-up)}
.qroacct-reconcile{font-size:11px;color:var(--qa-muted);margin:0 2px 10px}.qroacct-surface{margin:0;padding:0;border:1px solid var(--qa-line);border-radius:8px;background:var(--qa-bg);overflow:hidden}.qroacct-tabs{display:flex;border-bottom:1px solid var(--qa-line);padding:0 12px;gap:18px;background:#fff}.qroacct-tab{border:0;border-bottom:2px solid transparent;background:transparent;padding:11px 1px 9px;font-size:13px!important;font-weight:600;color:var(--qa-muted)!important;white-space:nowrap}.qroacct-tab[aria-selected=true]{color:var(--qa-ink)!important;border-color:#355f7b}.qroacct-tab-count{display:inline-block;margin-left:5px;font-size:11px;font-weight:500;color:#738197}
.qroacct-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:12px}.qroacct-caption{font-size:12px;color:var(--qa-muted)}.qroacct-scope{font-size:12px;font-weight:600;color:#35465b}.qroacct-controls{display:flex;gap:7px;flex-wrap:wrap}.qroacct-search{width:170px;border:1px solid var(--qa-line);border-radius:5px;padding:6px 8px;background:#fff;font-size:12px!important}.qroacct-select{max-width:110px;border:1px solid var(--qa-line);border-radius:5px;padding:6px;background:#fff;font-size:12px!important}.qroacct-controls label{display:flex;gap:5px;align-items:center;font-size:11px;color:var(--qa-muted)}
.qroacct-scroll{overflow-x:auto;max-width:100%;scrollbar-width:thin}.qroacct-table{border-collapse:collapse;width:100%;font-size:12px;line-height:1.45;min-width:720px;table-layout:auto}.qroacct-table[data-qro-account-table=holdings]{min-width:850px}.qroacct-table th{font-size:11px;color:#62738a;background:var(--qa-soft);font-weight:600}.qroacct-table td,.qroacct-table th{padding:10px 9px;border-top:1px solid #e7edf2;text-align:left;vertical-align:middle;white-space:nowrap}.qroacct-table th.qa-num,.qroacct-table td.qa-num{text-align:right;font-variant-numeric:tabular-nums}.qroacct-table th:first-child,.qroacct-table td:first-child{padding-left:12px}.qroacct-stock{font-size:12px;font-weight:650}.qroacct-sub{display:block;font-size:10px;color:#7b8898;font-weight:400;margin-top:1px}.qroacct-side{display:inline-block;font-size:11px;font-weight:650;padding:2px 6px;border-radius:4px;background:#f0f5fa;color:#415b71}.qroacct-side[data-side=BUY]{color:#ac3440;background:#fdf1f2}.qroacct-side[data-side=SELL]{color:#275c9b;background:#eff5fc}.qroacct-fee{color:#80622c;font-size:11px}
.qroacct-detail{font-size:11px;white-space:normal;max-width:130px;min-width:44px}.qroacct .qroacct-detail{margin:0;padding:0;border:0;background:transparent}.qroacct-detail summary{cursor:pointer;color:#62738a;white-space:nowrap}.qroacct-detail div{margin-top:6px;overflow-wrap:anywhere;word-break:break-word;min-width:130px}.qroacct-empty{padding:24px 14px;color:var(--qa-muted);font-size:13px;text-align:center;border-top:1px solid #e7edf2}.qroacct-foot{border-top:1px solid var(--qa-line);padding:9px 12px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:11px;color:var(--qa-muted)}.qroacct-foot strong{font-weight:600;color:#5c6e82}.qroacct-warning{padding:8px 12px;background:#fffaf0;color:#87612b;font-size:11px;border-top:1px solid #eee3cd}.qroacct-disclaimer{font-size:11px;color:#758395;padding:8px 2px 0;line-height:1.55}.qroacct-loading{opacity:.7}
@media(max-width:650px){.qroacct-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.qroacct-value{font-size:20px}.qroacct-summary{gap:5px 14px}.qroacct-head{flex-direction:column;gap:6px}.qroacct-toolbar{align-items:flex-start}.qroacct-tabs{gap:15px}.qroacct-search{width:150px}}
`;
  function style() {
    if (document.getElementById('qro-account-view-style')) return;
    const s = node('style', CSS); s.id = 'qro-account-view-style'; document.head.append(s);
  }
  function mount(root, options = {}) {
    if (!root || typeof root.append !== 'function') throw new TypeError('QRO_ACCOUNT_ROOT_REQUIRED');
    if (!['public', 'local'].includes(options.mode)) throw new TypeError('QRO_ACCOUNT_MODE_REQUIRED');
    const publicMode = options.mode === 'public';
    let selected = Object.hasOwn(TAB, options.initialTab) ? options.initialTab : 'trades';
    let snapshot = null, context = {}, disposed = false;
    let detailOwner = '';
    const detailNodes = new Map();
    const unique = 'qroacct-' + (++mount.serial);
    style();
    const host = node('section', undefined, 'qroacct'); host.dataset.qroAccountView = VERSION; host.setAttribute('aria-label', '키움 모의계좌 현황');
    const head = node('div', undefined, 'qroacct-head'), heading = node('div');
    heading.append(node('h2', '계좌 현황', 'qroacct-title'));
    const meta = node('p', '', 'qroacct-note'); heading.append(meta);
    const badge = node('span', '자료 확인 중', 'qroacct-status'); badge.setAttribute('role', 'status');
    head.append(heading, badge);
    const cards = node('div', undefined, 'qroacct-cards'), summary = node('div', undefined, 'qroacct-summary'), reconciliation = node('p', '', 'qroacct-reconcile');
    const surface = node('section', undefined, 'qroacct-surface'), tabs = node('div', undefined, 'qroacct-tabs');
    tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '계좌 조회 항목');
    const buttons = new Map();
    for (const [key, spec] of Object.entries(TAB)) {
      const b = node('button', undefined, 'qroacct-tab'); b.type = 'button'; b.id = unique + '-' + key; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', unique + '-panel');
      b.append(node('span', spec.title)); const n = node('span', '', 'qroacct-tab-count'); b.append(n); buttons.set(key, { button: b, count: n });
      b.onclick = () => { selected = key; renderTable(); };
      b.onkeydown = e => {
        const keys = Object.keys(TAB), at = keys.indexOf(key);
        const next = e.key === 'ArrowRight' ? keys[(at + 1) % keys.length] : e.key === 'ArrowLeft' ? keys[(at + keys.length - 1) % keys.length] : e.key === 'Home' ? keys[0] : e.key === 'End' ? keys[keys.length - 1] : null;
        if (next) { e.preventDefault(); selected = next; renderTable(); buttons.get(next).button.focus(); }
      };
      tabs.append(b);
    }
    const panel = node('div'); panel.id = unique + '-panel'; panel.setAttribute('role', 'tabpanel'); panel.tabIndex = 0;
    const toolbar = node('div', undefined, 'qroacct-toolbar'), source = node('div');
    const scope = node('p', '', 'qroacct-scope'), caption = node('p', '', 'qroacct-caption'); source.append(scope, caption);
    const controls = node('div', undefined, 'qroacct-controls'), searchLabel = node('label', '종목'), sideLabel = node('label', '구분');
    const search = node('input', undefined, 'qroacct-search'); search.type = 'search'; search.placeholder = '종목명 · 코드'; search.maxLength = 100; search.setAttribute('aria-label', '표시된 내역에서 종목 검색');
    const side = node('select', undefined, 'qroacct-select'); side.setAttribute('aria-label', '표시된 내역의 매수·매도 구분');
    for (const [value, label] of [['', '전체'], ['BUY', '매수'], ['SELL', '매도']]) { const o = node('option', label); o.value = value; side.append(o); }
    search.oninput = renderTable; side.onchange = renderTable; searchLabel.append(search); sideLabel.append(side); controls.append(searchLabel, sideLabel); toolbar.append(source, controls);
    const scroll = node('div', undefined, 'qroacct-scroll'), warning = node('p', '', 'qroacct-warning'), footer = node('div', undefined, 'qroacct-foot'); warning.hidden = true;
    panel.append(toolbar, warning, scroll, footer); surface.append(tabs, panel);
    const disclaimer = node('p', '증권사 항목은 각 관측시각의 값입니다. 체결대금은 수량 × 체결가이며 비용을 포함하지 않습니다. 확정되지 않은 비용은 미확정으로 표시합니다.', 'qroacct-disclaimer');
    host.append(head, cards, summary, reconciliation, surface, disclaimer); root.append(host);

    function valid(x) {
      return known(x) && x.schema === SCHEMA && x.owner === 'QRO' && x.environment === 'MOCK' && x.ui_read_only === true && x.ui_order_execution === false && known(x.account) && timeValue(x.published_at) !== null && (!publicMode || x.publication_approved === true);
    }
    function section(key) { const s = snapshot && snapshot.account[key]; return known(s) ? s : null; }
    function observed(s) { return !!s && ['OBSERVED', 'EMPTY'].includes(s.status) && timeValue(s.observed_at) !== null; }
    function currentTime() { const t = typeof context.now === 'number' && Number.isFinite(context.now) ? context.now : timeValue(context.now); return t === null ? Date.now() : t; }
    function fresh(s) {
      if (!snapshot || !observed(s)) return 'UNKNOWN';
      if (publicMode) return 'PUBLISHED';
      const n = currentTime(), pub = n - timeValue(snapshot.published_at), own = n - timeValue(s.observed_at);
      return context.connection === 'CONNECTED' && pub >= -2000 && pub <= 30000 && own >= -2000 && own <= 30000 ? 'CURRENT' : 'STALE';
    }
    function field(s, name) { return observed(s) ? s[name] : null; }
    function tone(n, value) { if (integer(value) || typeof value === 'string' && /^[+-]?\d+(?:\.\d+)?$/.test(value)) { const v = Number(value); if (v < 0) n.classList.add('qroacct-down'); else if (v > 0) n.classList.add('qroacct-up'); } }
    function metric(label, s, key, pnl = false) {
      const c = node('div', undefined, 'qroacct-card'), v = field(s, key), main = node('p', money(v), 'qroacct-value');
      c.dataset.state = fresh(s); if (pnl) tone(main, v);
      const note = node('p', observed(s) ? clock(s.observed_at) + ' 관측' + (fresh(s) === 'STALE' ? ' · 이전 관측' : '') : '원천 미확인', 'qroacct-note'); note.title = observed(s) ? stamp(s.observed_at) + ' KST' : '';
      c.append(node('h3', label, 'qroacct-label'), main, note); return c;
    }
    function summaryItem(label, value, pnl) { const n = node('span', undefined, 'qroacct-summary-item'), strong = node('strong', value); if (pnl !== undefined) tone(strong, pnl); n.append(node('span', label), strong); summary.append(n); }
    function render() {
      if (disposed) return;
      const cash = section('cash'), nav = section('nav');
      const state = !snapshot ? 'UNKNOWN' : publicMode ? 'PUBLISHED' : fresh(nav);
      badge.dataset.state = state;
      badge.textContent = state === 'PUBLISHED' ? '공개 발행본 · 실시간 아님' : state === 'CURRENT' ? '최근 계좌 관측' : state === 'STALE' ? '이전 관측 · 최신 확인 필요' : '계좌 자료 미확인';
      meta.textContent = snapshot ? '키움 모의투자 · 조회 전용 · ' + (publicMode ? 'QTY 발행 ' : '화면 발행 ') + stamp(snapshot.published_at) + ' KST' : plain(context.error, 200) || '현재 모의계좌 자료를 확인하지 못했습니다.';
      cards.replaceChildren(metric('추정예탁자산', nav, 'nav_krw'), metric('예수금', cash, 'deposit_krw'), metric('주문가능금액', cash, 'broker_orderable_krw'), metric('증권사 평가손익', nav, 'pnl_krw', true));
      summary.replaceChildren();
      for (const [key, label, suffix] of [['holdings', '보유종목', '종목'], ['fills', '해당일 체결', '건'], ['open_orders', '미체결 주문', '건']]) { const s = section(key); summaryItem(label, observed(s) && count(s.total_count) ? number(s.total_count) + suffix : unknown); }
      summaryItem('증권사 평가수익률', percentage(field(nav, 'return_pct')), field(nav, 'return_pct'));
      const r = section('reconciliation');
      reconciliation.textContent = observed(r) ? '계좌 대사 ' + (r.matched === true ? '일치' : r.matched === false ? '불일치' : unknown) + ' · 미해결 ' + (count(r.unresolved_count) ? number(r.unresolved_count) + '건' : unknown) + ' · ' + stamp(r.observed_at) + ' KST 관측' : '계좌 대사 미확인';
      renderTable();
    }
    function stock(row) {
      const n = node('div'), code = typeof row.code === 'string' && /^[0-9A-Z]{6}$/.test(row.code) ? row.code : '';
      n.append(node('span', plain(row.name, 100) || '종목명 미확인', 'qroacct-stock'));
      if (code) n.append(node('span', code, 'qroacct-sub'));
      return n;
    }
    function direction(row) { const n = node('span', row.side === 'BUY' ? '매수' : row.side === 'SELL' ? '매도' : unknown, 'qroacct-side'); if (['BUY', 'SELL'].includes(row.side)) n.dataset.side = row.side; return n; }
    function ownerKey() {
      if (publicMode || !snapshot || !known(snapshot.identity)) return '';
      const i = snapshot.identity;
      return integer(i.pid) && i.pid > 0 && timeValue(i.started_at) !== null && typeof i.package_sha256 === 'string' && /^[a-f0-9]{64}$/.test(i.package_sha256) ? i.pid + '|' + i.started_at + '|' + i.package_sha256 : '';
    }
    function rowKey(row) {
      if (publicMode) return '';
      const keys = selected === 'trades' ? ['fill_id', 'order_id'] : ['order_id', 'broker_order'];
      const values = keys.map(key => plain(row[key], 200));
      return values.some(Boolean) ? selected + '|' + values.map(v => v.length + ':' + v).join('|') : '';
    }
    function detail(row, key, opened) {
      const d = node('details', undefined, 'qroacct-detail'); d.append(node('summary', '상세'));
      let any = false;
      for (const [key, label] of [['order_id', '내부 주문'], ['fill_id', '체결'], ['broker_order', '증권사 주문']]) { const v = plain(row[key], 200); if (v) { d.append(node('div', label + ' · ' + v)); any = true; } }
      if (!any) return node('span', '—');
      if (key) { d.open = opened.has(key); detailNodes.set(key, d); }
      return d;
    }
    function cell(tr, value, numeric = false, pnl) { const td = document.createElement('td'); if (numeric) td.className = 'qa-num'; if (value && typeof value === 'object' && value.nodeType) td.append(value); else td.textContent = value; if (pnl !== undefined) tone(td, pnl); tr.append(td); }
    function renderTable() {
      if (disposed) return;
      const owner = ownerKey(), opened = new Set();
      let focusKey = '';
      if (owner && owner === detailOwner) for (const [key, d] of detailNodes) { if (d.open) opened.add(key); if (d.querySelector('summary') === document.activeElement) focusKey = key; }
      detailNodes.clear(); detailOwner = owner;
      const spec = TAB[selected], s = section(spec.section), isObserved = observed(s), state = fresh(s), rawRows = isObserved && Array.isArray(s.rows) ? s.rows : null;
      for (const [key, item] of buttons) { const active = selected === key, x = section(TAB[key].section); item.button.setAttribute('aria-selected', String(active)); item.button.tabIndex = active ? 0 : -1; item.count.textContent = observed(x) && count(x.total_count) ? number(x.total_count) : '—'; }
      panel.setAttribute('aria-labelledby', unique + '-' + selected); panel.dataset.state = state;
      sideLabel.hidden = selected === 'holdings';
      scope.textContent = selected === 'trades' ? '증권사 확인 체결 · ' + (s && /^\d{4}-\d{2}-\d{2}$/.test(s.day) ? s.day : '거래일 미확인') : spec.title;
      caption.textContent = isObserved ? stamp(s.observed_at) + ' KST 관측' + (state === 'STALE' ? ' · 이전 관측' : '') : '원천 관측 미확인';
      search.disabled = side.disabled = !rawRows;
      scroll.replaceChildren(); footer.replaceChildren(); warning.textContent = ''; warning.hidden = true;
      const total = isObserved && count(s.total_count) ? s.total_count : null;
      const declared = isObserved && count(s.shown_count) ? s.shown_count : null;
      let reason = '';
      if (!isObserved) reason = '현재 ' + spec.title + ' 자료를 확인하지 못했습니다.';
      else if (!rawRows) reason = '상세 자료 미수신' + (total !== null ? ' · 원천 집계 ' + number(total) + '건' : '');
      else if (s.status === 'EMPTY' && total === 0 && rawRows.length === 0) reason = selected === 'trades' ? '조회일에 확인된 체결이 없습니다.' : selected === 'holdings' ? '확인된 보유종목이 없습니다.' : '확인된 미체결 주문이 없습니다.';
      else if (!rawRows.length) reason = '상세 행을 확인하지 못했습니다.';
      const rows = rawRows ? rawRows.slice(0, ROW_LIMIT).filter(known) : [];
      const needle = search.value.trim().toLocaleLowerCase('ko-KR');
      const filtered = rows.filter(r => (!needle || (plain(r.name, 100) + ' ' + plain(r.code, 12)).toLocaleLowerCase('ko-KR').includes(needle)) && (selected === 'holdings' || !side.value || r.side === side.value));
      const keyCounts = new Map();
      if (!publicMode && selected !== 'holdings') for (const row of filtered) { const key = rowKey(row); if (key) keyCounts.set(key, (keyCounts.get(key) || 0) + 1); }
      if (!reason && !filtered.length) reason = rows.length ? '현재 표시 범위에서 검색 조건에 맞는 내역이 없습니다.' : '유효한 상세 행을 확인하지 못했습니다.';
      if (reason) scroll.append(node('p', reason, 'qroacct-empty'));
      else {
        let columns = selected === 'trades' ? [['체결시각'], ['종목'], ['투자유형'], ['구분'], ['수량', true], ['체결가', true], ['체결대금', true], ['확정 비용', true]] : selected === 'holdings' ? [['종목'], ['보유수량', true], ['매매가능', true], ['매입가', true], ['현재가', true], ['매입금액', true], ['평가금액', true], ['평가손익', true], ['평가수익률', true]] : [['종목'], ['투자유형'], ['구분'], ['미체결 수량', true], ['확인 상태']];
        if (!publicMode && selected !== 'holdings') columns = [...columns, ['기록']];
        const table = node('table', undefined, 'qroacct-table'); table.setAttribute('aria-label', scope.textContent); table.dataset.qroAccountTable = selected;
        const tr = table.createTHead().insertRow(); for (const [label, numeric] of columns) { const th = node('th', label); th.scope = 'col'; if (numeric) th.className = 'qa-num'; tr.append(th); }
        const body = table.createTBody();
        for (const row of filtered) {
          const tr = body.insertRow();
          if (selected === 'trades') {
            const t = node('div', clock(row.filled_at)); t.append(node('span', day(row.filled_at) || '일자 미확인', 'qroacct-sub'));
            cell(tr, t); cell(tr, stock(row)); cell(tr, BUCKET[row.bucket] || unknown); cell(tr, direction(row)); cell(tr, number(row.quantity), true); cell(tr, money(row.price_krw), true); cell(tr, money(tradeAmount(row)), true);
            cell(tr, row.cost_krw === null || row.cost_krw === undefined ? node('span', '미확정', 'qroacct-fee') : money(row.cost_krw), true);
          } else if (selected === 'holdings') {
            cell(tr, stock(row)); cell(tr, number(row.quantity), true); cell(tr, number(row.available_quantity), true); cell(tr, money(row.cost_price_krw), true); cell(tr, money(row.current_price_krw), true); cell(tr, money(row.purchase_amount_krw), true); cell(tr, money(row.valuation_amount_krw), true); cell(tr, money(row.pnl_krw), true, row.pnl_krw); cell(tr, percentage(row.return_pct), true, row.return_pct);
          } else {
            cell(tr, stock(row)); cell(tr, BUCKET[row.bucket] || unknown); cell(tr, direction(row)); cell(tr, number(row.remaining), true); cell(tr, ORDER[row.state] || '상태 미확인');
          }
          if (!publicMode && selected !== 'holdings') { const key = rowKey(row); cell(tr, detail(row, keyCounts.get(key) === 1 ? key : '', opened)); }
        }
        scroll.append(table);
      }
      const countLabel = rawRows ? '표시 ' + number(filtered.length) + '건 / 수신 ' + number(rows.length) + '건' + (total !== null ? ' · 원천 전체 ' + number(total) + '건' : '') : '상세 행 미수신' + (total !== null ? ' · 원천 전체 ' + number(total) + '건' : '');
      footer.append(node('strong', countLabel), node('span', selected === 'trades' ? '해당 거래일 조회 범위 · 전체 기간 이력 아님' : publicMode ? 'QTY 공개 발행 자료' : '증권사 계좌 관측'));
      const warnings = [];
      if (s && s.truncated === true) warnings.push('원천에서 일부 행을 생략했습니다.');
      if (rawRows && rawRows.length > ROW_LIMIT) warnings.push('화면은 수신한 내역 중 200행까지 표시합니다.');
      if (rawRows && (declared !== null && declared !== rawRows.length || total !== null && total < rawRows.length || rows.length !== Math.min(rawRows.length, ROW_LIMIT))) warnings.push('원천 건수와 상세 행을 대조해야 합니다.');
      if (selected === 'trades' && s && s.scope !== 'REQUESTED_DAY_CONFIRMED_FILLS') warnings.push('체결 조회 범위 확인이 필요합니다.');
      if (warnings.length) { warning.hidden = false; warning.textContent = warnings.join(' '); }
      if (focusKey && detailNodes.has(focusKey)) detailNodes.get(focusKey).querySelector('summary').focus({ preventScroll: true });
    }
    function update(value, nextContext = {}) { if (disposed) return false; context = known(nextContext) ? nextContext : {}; snapshot = valid(value) ? value : null; render(); return snapshot !== null; }
    function destroy() { if (disposed) return; disposed = true; search.oninput = side.onchange = null; for (const { button } of buttons.values()) button.onclick = button.onkeydown = null; host.remove(); snapshot = null; detailNodes.clear(); detailOwner = ''; }
    render();
    return Object.freeze({ update, destroy, element: host });
  }
  mount.serial = 0;
  window.QTYQROAccountView = Object.freeze({ version: VERSION, mount, format: Object.freeze({ number, money, percentage, stamp, tradeAmount }) });
})();
