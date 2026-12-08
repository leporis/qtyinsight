/* Current QRO mock account: display the published QTY values without reconstructing trades. */
(()=>{'use strict';
function el(tag,text,css){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(css)n.style.cssText=css;return n}
const value=v=>v===null||v===undefined?'미확인':typeof v==='number'?v.toLocaleString('ko-KR'):String(v);
async function show(){
 const root=document.querySelector('main');if(!root)return;
 const box=el('div',undefined,'max-width:1200px;margin:auto;padding:24px 16px;display:grid;gap:16px');
 const heading=el('h1','큐로(QRO) 키움 모의계좌','font-size:24px;font-weight:700');
 const status=el('p','QTY 공개 발행 자료 조회 중','color:#64748b');
 const content=el('div',undefined,'display:grid;gap:12px');
 const refresh=el('button','새로고침','border:1px solid #cbd5e1;border-radius:8px;padding:6px 12px;justify-self:start;background:white');
 const links=el('div');for(const [href,label] of [['accounts.html#qro','계좌 현황'],['account-detail.html#qro','원장 상세']]){const a=el('a',label);a.href=href;a.style.cssText='display:inline-block;margin-right:18px;color:#334155;text-decoration:underline';links.append(a)}
 box.append(heading,status,refresh,links,content);root.replaceChildren(box);document.documentElement.removeAttribute('data-pending');
 async function load(){refresh.disabled=true;try{const p=await window.QTYInsightCurrent.read('qro');
 if(!p||p.schema!=='QRO_CONTINUOUS_VIEW_R17_5_V1'||p.owner!=='QRO'||p.environment!=='MOCK'||p.publication_approved!==true||p.ui_read_only!==true||p.ui_order_execution!==false){status.textContent='현재 큐로 공개 자료 연결 대기';return}
 const a=p.account||{};status.textContent='키움 모의투자 · 읽기 전용 · QTY 발행 '+value(p.published_at);
 const grid=el('div',undefined,'display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px');
 function card(title,section,key,suffix=''){const x=a[section]||{},c=el('section',undefined,'border:1px solid #dbe2e9;background:white;border-radius:10px;padding:14px');c.append(el('h2',title,'font-size:14px;color:#64748b'),el('p',value(x[key])+(x[key]==null?'':suffix),'font-size:22px;font-weight:700;overflow-wrap:anywhere'),el('p',value(x.status)+' · '+value(x.observed_at),'font-size:12px;color:#64748b;overflow-wrap:anywhere'));return c}
 for(const spec of [['예탁금','cash','deposit_krw','원'],['주문가능금액','cash','broker_orderable_krw','원'],['총자산 평가액','nav','nav_krw','원'],['평가손익','nav','pnl_krw','원'],['수익률','nav','return_pct','%'],['보유종목','holdings','total_count','종목'],['체결','fills','total_count','건'],['미체결 주문','open_orders','total_count','건']])grid.append(card(...spec));
 content.replaceChildren(grid);
 for(const [k,label] of [['holdings','보유종목'],['fills','체결'],['open_orders','미체결 주문']]){const x=a[k]||{},s=el('section',undefined,'border:1px solid #dbe2e9;background:white;border-radius:10px;padding:14px');s.append(el('h2',label,'font-weight:600'),el('p','관측 '+value(x.observed_at)),el('p',x.status==='EMPTY'&&x.total_count===0?'없음':x.total_count>0?'공개 상세 항목 연결 전 · '+value(x.total_count)+'건':value(x.status)));content.append(s)}
 }catch(e){status.textContent='공개 자료 조회 실패 · 새로고침으로 재조회';}finally{refresh.disabled=false}}
 refresh.onclick=load;await load();
}
window.QTYInsightQROCurrent=Object.freeze({show});
})();
