/* Public QRO account: one shared renderer, one existing approved-publication reader. */
(() => {
  'use strict';
  let active = null;
  function el(tag, text, css) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (css) n.style.cssText = css; return n; }
  async function show() {
    const root = document.querySelector('main');
    if (!root) return;
    if (active && active.root === root && active.box.isConnected) return active.load();
    if (active) active.destroy();
    const box = el('div', undefined, 'max-width:1220px;width:100%;box-sizing:border-box;margin:auto;padding:22px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0');
    const header = el('div', undefined, 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0;max-width:100%');
    const title = el('h1', '큐로(QRO) 키움 모의계좌', 'font-size:24px;line-height:1.35;font-weight:750;margin:0;letter-spacing:-.03em');
    const refresh = el('button', '새로고침', 'border:1px solid #cbd5e1;border-radius:6px;padding:7px 12px;background:white;font-size:13px;cursor:pointer'); refresh.type = 'button';
    const links = el('nav', undefined, 'display:flex;flex-wrap:wrap;gap:7px 17px;font-size:13px'); links.setAttribute('aria-label', '큐로 계좌 화면');
    const detail = /(?:^|\/)account-detail\.html$/.test(location.pathname);
    for (const [href, label, selected] of [['accounts.html#qro', '계좌 현황', !detail], ['account-detail.html#qro', '거래 내역', detail]]) { const a = el('a', label, 'color:#40566f;text-decoration:none;padding-bottom:4px'); a.href = href; if (selected) { a.setAttribute('aria-current', 'page'); a.style.borderBottom = '2px solid #426783'; a.style.fontWeight = '650'; } links.append(a); }
    const monitor = el('a', '엔진 모니터 · 이 PC', 'color:#40566f;text-decoration:none;padding-bottom:4px'); monitor.href = 'http://127.0.0.1:8765/#qd'; monitor.target = '_blank'; monitor.rel = 'noopener noreferrer'; monitor.title = 'QTY가 실행 중인 PC에서 열립니다'; links.append(monitor);
    const status = el('p', '공개 계좌 자료 확인 중', 'font-size:12px;color:#64748b;margin:0'); status.setAttribute('role', 'status');
    const content = el('div', undefined, 'min-width:0;max-width:100%'); header.append(title, refresh); box.append(header, links, status, content); root.replaceChildren(box); document.documentElement.removeAttribute('data-pending');
    if (!window.QTYQROAccountView || !window.QTYInsightCurrent) { status.textContent = '계좌 화면 구성요소를 불러오지 못했습니다. 새로고침해 주세요.'; refresh.onclick = () => location.reload(); return; }
    const view = window.QTYQROAccountView.mount(content, { mode: 'public', initialTab: 'trades' });
    let busy = false, destroyed = false, generation = 0;
    async function load() {
      if (busy || destroyed) return;
      busy = true; const ownGeneration = ++generation; refresh.disabled = true; status.textContent = 'QTY 공개 발행 자료 조회 중';
      try {
        const snapshot = await window.QTYInsightCurrent.read('qro');
        if (destroyed || ownGeneration !== generation) return;
        if (!snapshot || snapshot.schema !== 'QRO_CONTINUOUS_VIEW_R17_5_V1' || snapshot.owner !== 'QRO' || snapshot.environment !== 'MOCK' || snapshot.publication_approved !== true || snapshot.ui_read_only !== true || snapshot.ui_order_execution !== false) {
          view.update(null, { error: '현재 큐로 공개 발행 자료를 확인하지 못했습니다.' }); status.textContent = '공개 자료 연결 대기 · 이전 자료 표시 중단';
        } else if (view.update(snapshot)) { status.textContent = '조회 전용 · 엔진 모니터는 QTY가 실행 중인 PC에서 열립니다.'; }
        else { status.textContent = '공개 자료 형식 확인 필요 · 이전 자료 표시 중단'; }
      } catch (_) {
        if (!destroyed && ownGeneration === generation) { view.update(null, { error: '공개 계좌 자료 조회에 실패했습니다. 새로고침으로 다시 조회해 주세요.' }); status.textContent = '공개 자료 조회 실패 · 이전 자료 표시 중단'; }
      } finally { if (!destroyed && ownGeneration === generation) { busy = false; refresh.disabled = false; } }
    }
    function destroy() { destroyed = true; ++generation; refresh.onclick = null; view.destroy(); }
    active = { root, box, load, destroy }; refresh.onclick = load; await load();
  }
  window.QTYInsightQROCurrent = Object.freeze({ show });
})();
