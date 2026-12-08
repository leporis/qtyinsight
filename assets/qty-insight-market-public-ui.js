/* Public presentation only. QTY shared renderer and source data are unchanged. */
(function(){
'use strict';
const attached=new WeakSet();
const rename=(n,from,to)=>{if(n&&n.textContent===from)n.textContent=to;};
function compactQuoteCards(o){
 for(const b of o.querySelectorAll('.qty-quote-grid > button[data-key]')){
   if(b.querySelector(':scope > .qty-quote-head'))continue;
   const label=b.querySelector(':scope > .qty-quote-label');if(!label)continue;
   const notes=Array.from(b.querySelectorAll(':scope > small'));
   const date=notes.find(n=>/^\d{4}-\d{2}-\d{2}(?:\s|$)/.test(n.textContent));
   const head=document.createElement('div');head.className='qty-quote-head';
   label.before(head);head.append(label);
   const dateBox=document.createElement('div');dateBox.className='qty-quote-datebox';head.append(dateBox);
   if(date){const stamp=document.createElement('time');stamp.className='qty-quote-date';stamp.dateTime=date.textContent.slice(0,10);stamp.textContent=stamp.dateTime;dateBox.append(stamp);}
   const source=notes.find(n=>n.classList.contains('qty-us-quote-source'));
   if(source){const warnings=[];if(source.textContent.includes('잠정'))warnings.push('잠정');if(b.dataset.freshness!=='CURRENT_OBSERVED_SESSION'||source.textContent.includes('실패'))warnings.push('확인 필요');if(warnings.length){const flag=document.createElement('span');flag.className='qty-quote-warning';flag.textContent=warnings.join(' · ');dateBox.append(flag);}}
   if(notes.length){const detail=notes.map(n=>n.textContent).filter(Boolean).join(' · ');b.title=detail;b.setAttribute('aria-description',detail);}
   notes.forEach(n=>n.remove());
 }
}
function cleanMarket(host,ctx){
 const o=host.querySelector('#qtyFourAxisOverviewV1');if(!o)return;
 compactQuoteCards(o);
 const d=ctx?.domains?.market_four_axis_descriptive;
 const state=o.querySelector('.qty-r07-status');
 if(state){
   if(o.dataset.r07State==='OBSERVATION_AVAILABLE'&&d?.source_proof?.funds?.latest_date&&ctx.domains.market_funds_source?.status==='SOURCE_OBSERVATION_AVAILABLE')state.hidden=true;
   else if(o.dataset.r07State==='PARTIAL'){state.hidden=false;state.textContent='일부 지표 자료 제한';}
   else if(o.dataset.r07State==='UNAVAILABLE'){state.hidden=false;state.textContent='시장 4축 상세 자료 미확인';}
 }
 o.querySelectorAll('.qty-r07-tools').forEach(n=>n.remove());
 for(const n of o.querySelectorAll('.qty-r10-sub')){
   const t=n.textContent;
   if(t==='일별 종합 이력이 없어 10일 점수 차트는 표시하지 않음'){n.remove();continue;}
   const next=t.replace('기존 R6 경계 재계산','재계산 이력 (당시 발표값 아님)').replace('미국 VIX 기반 기존 온도계','미국 VIX 기반').replace('종합 점수 미산정 · 월간/주간 관측 주기 유지','월간·주간 지표 · 종합점수 없음').replace(' · 노면 종합점수 아님','').replace(' · 투자심리 종합점수 아님','').replace('운영 계산 Reader 미확인','자료 미확인').replace('마지막 관측 이후 보간 없음 · 최근 ','최근 ').replace('세션 중 ','거래일 중 ');
   if(next!==t)n.textContent=next;
 }
 for(const n of o.querySelectorAll('.qty-r07-evidence > p')){
   const t=n.textContent;
   const next=t.replaceAll(' · 설치된 원천 Reader','').replace('금융위원회 API','금융위원회').replace('기존 R6 경계 재계산 10 한국 판정일 · 과거 발행 이력 아님','최근 10일 재계산 이력 · 당시 발표값 아님').replace('국내 장기 단계는 연구 후보, 기존 미국 R6와 별도.','국내 장기 단계는 연구용이며 미국 온도와 별도.').replace('생산자 선언 단위, 응답일·단위 독립검증 전','응답일·단위 미검증').replace('생산자 선언 단위 · 실제 원천 날짜/금액 단위 독립 확인 전','원천 날짜·금액 단위 미검증');
   if(next!==t)n.textContent=next;
 }
 for(const n of o.querySelectorAll('.qty-quotes:not(#qtyMarketFundsObservationR05) .qty-quote-body > div:first-child > small')){
   const t=n.textContent;
   const next=t.replace(/ · 검증 일봉 (\d+)\/(\d+)일/g,(m,a,b)=>a===b&&a!=='0'?'':a==='0'?'':m).replace(' · 운영 원천 ',' · 출처: ').replace('QTY DB 지수 · 최신 관측 KIWOOM_KA20006','키움증권 지수').replace('원 → 조원 (공식 동일 일자 금액 대조)','단위: 조원').replace('코스피 + 코스닥 · 원 → 조원','코스피 + 코스닥 · 조원');
   if(next!==t)n.textContent=next;
 }
 const box=o.querySelector('#qtyMarketFundsObservationR05');if(!box)return;
 rename(box.querySelector(':scope > strong'),'증시 자금 흐름 · 원천 관측','증시 자금 흐름');
 const select=box.querySelector(':scope > select');
 if(select){
   const sources=ctx?.domains?.market_funds_source?.sources||{};
   const options=Array.from(select.options);const available=options.filter(op=>sources[op.value]?.latest);
   for(const op of options){op.hidden=available.length>0&&!available.includes(op);op.disabled=op.hidden;}
   if(available.length&&!available.some(op=>op.value===select.value)){select.value=available[0].value;select.onchange?.();}
   select.hidden=available.length===1;
 }
 const p=box.querySelector(':scope > div > p');if(p){const t=p.textContent;const next=t.replace('금융위원회 공식 API','금융위원회').replace(/ · [\d,]+일 · 공식 원천 관측$/,'');if(next!==t)p.textContent=next;}
 for(const n of box.querySelectorAll(':scope > small'))if(n.textContent==='6개 원천 관측 지표 · 시장 4축 점수 및 자동매매에 사용하지 않음')n.remove();
}
function cleanClock(host,ctx){
 const root=host.querySelector('#qty-clock-public-panel');if(!root)return;
 const pair=root.querySelector('.clocks');if(pair){for(const [i,card] of Array.from(pair.children).entries()){
   const x=ctx?.crisis_clock_public?.[i===0?'kr':'global'];
   if(x?.status==='verified'){card.querySelector(':scope > .status')?.remove();const m=card.querySelector(':scope > p.meta');if(m)m.textContent=m.textContent.replace(/ · QTY 공개 발행 자료$/,'');}
 }}
 const range=root.querySelector('#range');if(range?.options.length===1)range.hidden=true;
 const intro=root.querySelector('.history-block > p.meta');if(intro){const next=intro.textContent.replace(/^공개 범위: /,'').replace('한국은행 원자료·이력은 공개하지 않습니다.','한국은행 원자료·이력은 미제공.');if(next!==intro.textContent)intro.textContent=next;}
 for(const p of root.querySelectorAll(':scope > p.meta'))rename(p,'금융위기 발생 시각·확률 또는 매매 신호가 아닙니다. 한국은행 원자료와 미승인 이력은 재배포하지 않습니다.','위기 발생 시각이나 확률을 예측하는 지표가 아닙니다.');
}
let latest=null;
function apply(ctx){
 latest=ctx;
 const market=document.getElementById('qty-shared-market'),clock=document.getElementById('qtyi-crisis-clock');
 if(market){cleanMarket(market,ctx);if(!attached.has(market)){for(const event of ['click','change'])market.addEventListener(event,()=>cleanMarket(market,latest));attached.add(market);}}
 if(clock)cleanClock(clock,ctx);
}
window.QTYInsightMarketPublicUI=Object.freeze({apply});
})();
