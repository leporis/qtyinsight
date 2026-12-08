/* QTY display source SHA256 1b534c81e43b99060ddd7a0e75d111a7c3d105fd1d892301bd34a67b5f57d381; extracted existing functions, no new analytics. */
(function(){
  'use strict';
  const ID='qtyFourAxisOverviewV1';
  const AXES=[
    {key:'temperature',title:'시장 온도',icon:'🌡️',tab:'temperature'},
    {key:'weather',title:'매크로 날씨',icon:'🌤️',tab:'weather'},
    {key:'road',title:'노면 상태',icon:'🛣️',tab:'road'},
    {key:'sentiment',title:'투자심리',icon:'👥',tab:null}
  ];
  const KO_D=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1});
  const date=v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v)?v:null;
  const dateLabel=v=>date(v)?v.replace(/-/g,'.'):'미확인';
  const finite=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
  const count=v=>finite(v)===null?'미확인':Math.round(v).toLocaleString('ko-KR');
  const el=(tag,klass,txt)=>{const n=document.createElement(tag);if(klass)n.className=klass;if(txt!==undefined)n.textContent=txt;return n;};
  const find=()=>document.querySelector('#page-market > .qty-page-panel[data-panel="summary"]');
  const money=v=>{
    if(finite(v)===null)return '확인 불가';
    const e=Math.round(Math.abs(v)*10); // KRW_BILLION to 100 million KRW (억원)
    if(e>=10000){const jo=Math.floor(e/10000);const rem=e%10000;return `${jo.toLocaleString('ko-KR')}조${rem?' '+rem.toLocaleString('ko-KR')+'억':''} 원`;}
    return e.toLocaleString('ko-KR')+'억 원';
  };
  // Reader-owned domain states only: the macro contract explicitly rejects a common score.
  function macroPresentation(m) {
    const valid=m?.schema==='QTY_MACRO_WEATHER_V1'&&m.source_role==='MACRO_WEATHER_INFORMATION_SUPPORT'&&
      m.boundaries?.single_macro_score===false&&m.boundaries?.universal_hot_warm_neutral_cool_cold_scale===false&&
      ['READY','DEGRADED'].includes(m.status)&&validDay(m.as_of);
    const specs=[['growth','성장'],['employment','고용'],['inflation','물가'],['financial_conditions','금융여건']];
    const statusText={READY:'관측 확인',DEGRADED_STALE:'최신성 조건 미충족',DEGRADED_OFFICIAL_NONPUBLICATION:'공식 미공표 자료 있음'};
    const directionText={
      growth:{STRENGTHENING_BIAS:'성장 강화 쪽',WEAKENING_BIAS:'성장 약화 쪽',MIXED:'방향 혼재'},
      employment:{STRENGTHENING_BIAS:'고용 개선 쪽',SOFTENING_BIAS:'고용 둔화 쪽',MIXED:'방향 혼재'},
      inflation:{HEATING:'물가 압력 상승',COOLING:'물가 압력 완화',MIXED:'방향 혼재'},
      financial_conditions:{TIGHTENING:'긴축 방향',EASING:'완화 방향',MIXED:'방향 혼재'}
    };
    const names={INDPRO:'생산',PCEC96:'소비',W875RX1:'실질소득',UNRATE:'실업률',JTSJOL:'구인',PAYEMS:'고용',ICSA:'실업수당',CPIAUCSL:'소비자물가',PCEPILFE:'근원물가',T10YIE:'기대물가'};
    const fmt=(v,n=1)=>finite(v)===null?null:v.toFixed(n);
    const period=(v,weekly=false)=>validDay(v)?(weekly?v.replace(/-/g,'.'):v.slice(0,7).replace('-','.')):null;
    const rows=specs.map(([key,title])=>{
      const d=valid?m.domains?.[key]:null,known=Object.prototype.hasOwnProperty.call(statusText,d?.status||'');
      const s=known?(d.state||{}):{},gap=known?(d.source_gap||{}):{};
      let state='상태 미확인';
      if(key==='growth'&&s.label==='EXPANSION_BREADTH'&&Number.isInteger(s.member_count)&&s.member_count>0&&
         Number.isInteger(s.positive_yoy_count)&&s.positive_yoy_count>=0&&s.positive_yoy_count<=s.member_count)
        state='전년보다 증가한 지표 '+s.positive_yoy_count+'/'+s.member_count+'개';
      if(key==='employment'&&s.label==='MEMBER_VECTOR'&&fmt(s.unrate)!==null)
        state='실업률 '+fmt(s.unrate)+'% · 개별 고용지표';
      if(key==='inflation'&&['RELATIVE_STATE','PARTIAL_MEMBER_VECTOR'].includes(s.label)){
        const cpi=gap.current_yoy_status==='NOT_COMPUTABLE'?null:fmt(s.cpi_yoy);
        const core=fmt(s.core_pce_yoy);
        state='소비자물가 전년비 '+(cpi===null?'산출 불가':cpi+'%')+
          (core===null?' · 근원물가 미확인':' · 근원물가 전년비 '+core+'%');
      }
      if(key==='financial_conditions'&&fmt(s.nfci)!==null){
        const labels={LOOSER_THAN_LONG_RUN_AVERAGE:'장기평균보다 완화',TIGHTER_THAN_LONG_RUN_AVERAGE:'장기평균보다 긴축',AT_LONG_RUN_AVERAGE:'장기평균 수준'};
        state=labels[s.label]?labels[s.label]+' · NFCI '+fmt(s.nfci,3):'상태 미확인';
      }
      const direction=known?(directionText[key][d.direction?.label]||'방향 미확인'):'방향 미확인';
      const explicitPeriods={};
      if(known)for(const [k,v] of Object.entries(d.freshness||{}))if(validDay(v?.period))explicitPeriods[k]=v.period;
      for(const [k,v] of Object.entries(s.periods||{}))if(validDay(v))explicitPeriods[k]=v;
      const periods=Object.entries(explicitPeriods).filter(([k,v])=>names[k]&&validDay(v))
        .map(([k,v])=>names[k]+' '+period(v,k==='ICSA'));
      if(key==='financial_conditions'&&period(s.period,true))periods.push(period(s.period,true));
      if(key==='inflation'&&period(gap.latest_source_period)&&!periods.some(x=>x.startsWith('소비자물가 ')))
        periods.push('소비자물가 원천 '+period(gap.latest_source_period));
      const quality=known&&d.confidence?.meaning==='EVIDENCE_QUALITY_NOT_FORECAST_PROBABILITY'?
        ({HIGH:'높음',MEDIUM:'보통',LOW:'제한'})[d.confidence.label]:null;
      return {key,title,state,direction,status:known?statusText[d.status]:'자료 확인 불가',
        period:periods.length?periods.join(' · '):'미확인',quality:quality||'미확인',
        available:known,nativeStatus:d?.status||'UNAVAILABLE'};
    });
    const inflationAvailable=valid&&rows.find(x=>x.key==='inflation').available;
    const gap=inflationAvailable?m.domains?.inflation?.source_gap||{}:{},notes=[];
    if(period(gap.latest_source_period))notes.push('소비자물가 원천 관측기간은 '+period(gap.latest_source_period)+'입니다.');
    const officialGap=gap.series_id==='CPIAUCSL'&&gap.status==='OFFICIAL_NONPUBLICATION_DEPENDENCY'&&
      gap.evidence_schema==='QTY_OFFICIAL_NONPUBLICATION_EVIDENCE_V1'&&gap.evidence_origin==='FG0035_VERIFIED_MEMBER'&&gap.no_imputation===true;
    if(inflationAvailable&&(gap.current_yoy_status==='NOT_COMPUTABLE'||finite(m.domains?.inflation?.state?.cpi_yoy)===null))
      notes.push(officialGap?'필요한 기간의 공식 미공표 자료가 있어 소비자물가 상승률은 산출 불가입니다.':
        '소비자물가 상승률의 산출 근거를 확인할 수 없습니다.');
    if(period(gap.last_valid_yoy_period))notes.push('과거 완전 비교기간 '+period(gap.last_valid_yoy_period)+'은 참고 이력입니다.');
    return {valid,rows,date:valid?m.as_of:null,
      status:!valid?'자료 확인 필요':rows.some(x=>!x.available||x.state==='상태 미확인'||x.direction==='방향 미확인')?
        '일부 판정 미확인':rows.some(x=>x.nativeStatus!=='READY')?'영역별 자료 제한 확인':'4영역 관측 확인',
      brief:valid?(notes.join(' ')||'성장·고용·물가·금융여건을 각각의 상태와 방향으로 확인합니다.'):
        '매크로 날씨의 자료 형식 또는 현재 관측 상태를 확인할 수 없습니다.'};
  }
  function interpret(ctx){
    const domains=ctx?.contract==='QTY_MARKET_CONTEXT_READ_ONLY_V1'?ctx.domains||{}:{};
    const t=domains.market_temperature||{},w=domains.macro_weather||{},r=domains.market_wide||{};
    const ta=finite(t.temperature?.level);const td=date(t.decision_date);
    const tOk=(t.status==='READY'||t.status==='DEGRADED')&&ta!==null&&Number.isInteger(ta)&&ta>=1&&ta<=5&&td;
    const tLabel=String(t.temperature?.label_ko||'단계 설명 미확인');
    const tDir=t.direction?.code==='PRESSURE_UP'?'변동성 압력이 높아지는 방향':t.direction?.code==='PRESSURE_DOWN'?'변동성 압력이 완화되는 방향':t.direction?.code==='NEUTRAL'?'큰 변화가 없는 방향':'';
    const temperature={
      score:tOk?`${ta}/5`:'미산정',scoreType:tOk?'기존 시장 온도 단계':'운영 점수 없음',
      brief:tOk?`시장의 긴장 수준은 ${tLabel}입니다.${tDir?' '+tDir+'입니다.':''}`:'현재 시장 온도 판정값을 확인할 수 없습니다.',
      date:tOk?td:null,dateKind:'판정 기준일',status:tOk?(t.status==='DEGRADED'?'일부 자료 제한':'관측 확인'):'자료 확인 필요',
      detail:'VIX·원/달러·20거래일 온도 변화와 판정 근거를 기존 상세 탭에서 확인합니다.'
    };
    const macro=macroPresentation(w);
    const weather={
      score:macro.valid?'4영역':'자료 미확인',scoreType:'성장·고용·물가·금융여건의 고유 상태와 방향',
      brief:macro.brief,date:macro.date,dateKind:'영역별 계산 요약 기준일',status:macro.status,
      detail:'영역별 관측기간·자료 제한·근거 수준을 확인합니다. 공표시각과 미래 전망은 별도 정보입니다.'
    };
    const rd=date(r.as_of),rOk=r.status==='VALUE'&&r.source_role==='SOURCE_OBSERVATION_NOT_LEGACY_MODEL_INPUT'&&rd;
    const riseK=finite(r.latest?.kospi_up),fallK=finite(r.latest?.kospi_down),riseQ=finite(r.latest?.kosdaq_up),fallQ=finite(r.latest?.kosdaq_down);
    const road={
      score:'미산정',scoreType:'시장폭 관측 · 공식 노면 점수 아님',
      brief:rOk&&riseK!==null&&fallK!==null&&riseQ!==null&&fallQ!==null?
        `코스피는 상승 ${count(riseK)}개·하락 ${count(fallK)}개, 코스닥은 상승 ${count(riseQ)}개·하락 ${count(fallQ)}개입니다. ${fallK>riseK&&fallQ>riseQ?'양 시장 모두 하락 종목이 더 많습니다.': '시장별 참여 폭을 구분해 볼 필요가 있습니다.'}`:
        '현재 시장폭을 판단할 상승·하락 종목 수를 확인할 수 없습니다.',
      date:rOk?rd:null,dateKind:'관측 기준일',status:rOk?'관측 전용':'자료 확인 필요',
      detail:'시장별 상승·보합·하락 종목 수와 표본·원천 정보를 확인합니다. 투자 권고나 공식 위험등급이 아닙니다.'
    };
    const unitOK=r.units?.investor_net==='KRW_BILLION';
    const fk=finite(r.latest?.kospi_forgn_net),fq=finite(r.latest?.kosdaq_forgn_net);
    const sentOk=rOk&&unitOK&&fk!==null&&fq!==null;
    function flow(x){return x>0?'순매수 '+money(x):x<0?'순매도 '+money(x):'순매수·순매도 균형';}
    const sentiment={
      score:'미산정',scoreType:'수급 관측 · 종합 투자심리 점수 아님',
      brief:sentOk?`외국인은 코스피에서 ${flow(fk)}, 코스닥에서 ${flow(fq)}를 기록했습니다. ${fk*fq<0?'두 시장의 매매 방향이 엇갈립니다.':'이것만으로 전체 투자심리를 단정할 수 없습니다.'}`:
        '외국인·기관·개인의 현재 수급을 확인할 수 없어 투자심리를 단정할 수 없습니다.',
      date:sentOk?rd:null,dateKind:'수급 관측 기준일',status:sentOk?'관측 전용':'자료 확인 필요',
      detail:'개인·기관·외국인 현물 수급, 거래대금과 관측 기준일을 확인합니다. 종합 심리등급은 미승인입니다.'
    };
    return {temperature,weather,road,sentiment};
  }
  function mount(){
    const summary=find();if(!summary)return null;
    let overview=document.getElementById(ID);
    if(overview&&overview.parentNode===summary)return overview;
    overview=el('section','qty-four-axis-overview');overview.id=ID;
    overview.dataset.testid='qty-four-axis-overview-v1';
    const heading=el('div','qty-four-axis-top');
    heading.append(el('h2','', '오늘의 시장 · 4축 한눈에 보기'));
    heading.append(el('div','qty-four-axis-sub','점수 · 쉬운 브리핑 · 자세히 보기 · 각 축의 기준일 분리'));
    overview.append(heading);
    const freshness=el('div','qty-four-axis-date-banner');freshness.dataset.field='freshness-banner';
    const freshnessLabel=el('span','qty-four-axis-date-banner-label','4축 중 가장 최근 판정·관측 기준일');
    const freshnessValue=el('strong','qty-four-axis-date-banner-value','확인 중');freshnessValue.dataset.field='latest-date';
    const freshnessNote=el('span','qty-four-axis-date-banner-note','각 축별 기준일은 카드에 별도로 표시합니다.');freshnessNote.dataset.field='date-note';
    freshness.append(freshnessLabel,freshnessValue,freshnessNote);overview.append(freshness);
    const grid=el('div','qty-four-axis-grid');overview.append(grid);
    for(const axis of AXES){
      const card=el('article','qty-four-axis-card');card.dataset.axis=axis.key;
      const top=el('div','qty-four-axis-card-top');const name=el('h3','',axis.icon+' '+axis.title);
      const score=el('strong','qty-four-axis-score','확인 중');score.dataset.field='score';
      top.append(name,score);card.append(top);
      const scoreType=el('div','qty-four-axis-score-type','');scoreType.dataset.field='score-type';card.append(scoreType);
      const dateRow=el('div','qty-four-axis-date-row');dateRow.dataset.field='date-row';
      const kind=el('span','qty-four-axis-date-kind','데이터 기준일');kind.dataset.field='date-kind';
      const dateValue=el('strong','qty-four-axis-date-value','확인 중');dateValue.dataset.field='date';
      dateRow.append(kind,dateValue);card.append(dateRow);
      const brief=el('p','qty-four-axis-brief','운영 자료를 확인하고 있습니다.');brief.dataset.field='brief';card.append(brief);
      const foot=el('div','qty-four-axis-foot');
      const metadata=el('small','qty-four-axis-meta','');metadata.dataset.field='meta';
      const btn=el('button','qty-four-axis-more','자세히');btn.type='button';
      btn.dataset.action='detail';btn.dataset.axis=axis.key;
      btn.setAttribute('aria-label',axis.title+' 자세히 보기');
      foot.append(metadata,btn);card.append(foot);grid.append(card);
    }
    const research=el('p','qty-four-axis-boundary','각 축의 점수와 관측 기준일은 서로 다릅니다. 미승인 점수는 만들지 않으며, 과거 경험적 베이즈 연구 결과를 실시간 시장점수로 사용하지 않습니다.');overview.append(research);
    const allBtn=el('button','qty-four-axis-legacy-toggle','기존 시장 요약 상세 항목 보기');allBtn.type='button';allBtn.dataset.action='legacy';allBtn.setAttribute('aria-expanded','false');overview.append(allBtn);
    const status=el('div','qty-four-axis-load-status','');status.dataset.field='load-status';overview.append(status);
    overview.addEventListener('click',ev=>{
      const btn=ev.target.closest('button[data-action]');if(!btn)return;
      if(btn.dataset.action==='legacy'){
        const opened=summary.classList.toggle('qty-four-axis-show-legacy');
        summary.classList.toggle('qty-four-axis-condensed',!opened);
        btn.setAttribute('aria-expanded',opened?'true':'false');btn.textContent=opened?'기존 시장 요약 상세 항목 접기':'기존 시장 요약 상세 항목 보기';return;
      }
      const axis=btn.dataset.axis;
      if(axis==='sentiment'){
        summary.classList.add('qty-four-axis-show-legacy');
        summary.classList.remove('qty-four-axis-condensed');
        allBtn.textContent='기존 시장 요약 상세 항목 접기';allBtn.setAttribute('aria-expanded','true');
        const detail=document.getElementById('qtyTodaySentimentObservation');
        if(detail){detail.scrollIntoView({behavior:'smooth',block:'start'});detail.setAttribute('tabindex','-1');detail.focus({preventScroll:true});}
        else{const s=overview.querySelector('[data-field="load-status"]');s.textContent='투자심리 상세 자료를 준비하지 못했습니다. 현재 표시된 원천 상태를 확인하세요.';}
      }else{
        const next=document.querySelector('#page-market > .qty-page-tabs .qty-page-tab[data-tab="'+axis+'"]');
        if(next){next.click();next.focus({preventScroll:true});}
        else{const s=overview.querySelector('[data-field="load-status"]');s.textContent='상세 탭을 확인할 수 없습니다. 기존 시장 메뉴 구성을 확인하세요.';}
      }
    });
    // Preserve every original summary node, API binding, and unique function. Hide only
    // the old verbose summary until the user explicitly requests it; do not delete.
    const styleId='qtyFourAxisOverviewV1Style';
    if(!document.getElementById(styleId)){
      const css=el('style');css.id=styleId;css.textContent=`
      #${ID}{padding:9px 4px 4px;margin:0 0 8px;color:inherit;min-width:0}
      #${ID} .qty-four-axis-top{display:flex;align-items:baseline;flex-wrap:wrap;gap:7px 12px;margin:0 0 10px}
      #${ID} h2{font-size:17px;line-height:1.35;margin:0;font-weight:750}
      #${ID} .qty-four-axis-sub{font-size:12px;opacity:.75}
      #${ID} .qty-four-axis-date-banner{display:flex;align-items:center;flex-wrap:wrap;gap:5px 12px;padding:11px 12px;margin:0 0 10px;border:1px solid rgba(100,110,125,.26);border-radius:8px}
      #${ID} .qty-four-axis-date-banner-label{font-size:12px;opacity:.85}
      #${ID} .qty-four-axis-date-banner-value{font-size:19px;font-variant-numeric:tabular-nums;white-space:nowrap}
      #${ID} .qty-four-axis-date-banner-note{font-size:11px;opacity:.8;line-height:1.5}
      #${ID} .qty-four-axis-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      #${ID} .qty-four-axis-card{border:1px solid rgba(100,110,125,.16);border-radius:8px;padding:10px 12px;min-width:0;background:transparent}
      #${ID} .qty-four-axis-card-top{display:flex;justify-content:space-between;gap:8px;align-items:center}
      #${ID} .qty-four-axis-card h3{font-size:14px;font-weight:700;margin:0}
      #${ID} .qty-four-axis-score{font-size:16px;white-space:nowrap;font-variant-numeric:tabular-nums}
      #${ID} .qty-four-axis-score-type{font-size:11px;opacity:.7;margin-top:3px}
      #${ID} .qty-four-axis-date-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 9px;margin-top:9px;padding:6px 8px;background:rgba(110,120,140,.07);border-radius:5px}
      #${ID} .qty-four-axis-date-kind{font-size:11px;opacity:.85}
      #${ID} .qty-four-axis-date-value{font-size:14px;font-variant-numeric:tabular-nums;letter-spacing:.1px}
      #${ID} .qty-four-axis-card[data-delay="true"] .qty-four-axis-meta{font-weight:700;opacity:1}
      #${ID} .qty-four-axis-brief{font-size:13px;line-height:1.57;margin:8px 0 10px;min-height:38px;overflow-wrap:anywhere}
      #${ID} .qty-four-axis-foot{display:flex;align-items:center;justify-content:space-between;gap:7px}
      #${ID} .qty-four-axis-meta{opacity:.75;font-size:11px;line-height:1.35}
      #${ID} button{cursor:pointer;border:1px solid rgba(100,110,125,.28);background:transparent;color:inherit;border-radius:6px;padding:5px 9px;font-size:12px;white-space:nowrap}
      #${ID} button:focus-visible{outline:2px solid #3678c7;outline-offset:2px}
      #${ID} .qty-four-axis-boundary{font-size:11px;opacity:.7;line-height:1.5;margin:10px 1px 6px}
      #${ID} .qty-four-axis-legacy-toggle{margin:0 0 5px}
      #${ID} .qty-four-axis-load-status{font-size:11px;opacity:.8;margin:4px 0}
      #page-market>.qty-page-panel[data-panel="summary"].qty-four-axis-condensed>:not(#${ID}){display:none!important}
      @media(max-width:700px){#${ID} .qty-four-axis-grid{grid-template-columns:1fr}#${ID} .qty-four-axis-card{padding:9px 10px}#${ID} .qty-four-axis-brief{min-height:0}}
      `;document.head.append(css);
    }
    summary.prepend(overview);
    summary.classList.add('qty-four-axis-condensed');
    return overview;
  }
  function paint(overview,axes,sourceOK){
    if(!overview)return;
    for(const [key,data] of Object.entries(axes)){
      const card=overview.querySelector('.qty-four-axis-card[data-axis="'+key+'"]');if(!card)continue;
      card.querySelector('[data-field="score"]').textContent=data.score;
      card.querySelector('[data-field="score-type"]').textContent=data.scoreType;
      card.querySelector('[data-field="brief"]').textContent=data.brief;
      card.querySelector('[data-field="date-kind"]').textContent=data.dateKind||'관측 기준일';
      card.querySelector('[data-field="date"]').textContent=dateLabel(data.date);
      card.querySelector('[data-field="meta"]').textContent=data.status;
      card.dataset.delay=String(/지연|제한/.test(data.status));
      card.dataset.observationDate=data.date||'';
      card.dataset.scoreAuthority=key==='temperature'&&data.score!=='미산정'?'NATIVE_TEMPERATURE':'NONE';
    }
    const validDates=Object.values(axes).map(x=>date(x.date)).filter(Boolean).sort();
    const latest=validDates.length?validDates[validDates.length-1]:null;
    const count=validDates.length;
    const allEqual=count===4&&validDates[0]===latest;
    const limited=Object.values(axes).some(x=>/제한|결측/.test(x.status));
    overview.querySelector('[data-field="latest-date"]').textContent=dateLabel(latest);
    overview.querySelector('[data-field="date-note"]').textContent=!sourceOK?'자료를 읽지 못해 최신 기준일을 확인할 수 없습니다.':
      !count?'사용 가능한 기준일이 없습니다.':
      allEqual?(limited?'4축 요약 기준일은 같습니다. 원천 지표의 관측기간·계산기간은 개별 확인이 필요합니다.':'4축 기준일이 같습니다. 원천 지표의 관측기간은 서로 다를 수 있습니다.'):
      `${count}/4축 기준일 확인 · 축마다 다를 수 있으므로 각 카드 날짜를 확인하세요.`;
    overview.querySelector('[data-field="load-status"]').textContent=sourceOK?'운영 Market Context Reader의 기준일입니다. 화면 조회 시각이나 모든 원천 지표의 최신 관측일을 뜻하지 않습니다.':'운영 자료를 불러오지 못했습니다. 이전 점수로 대체하지 않습니다.';
  }
  function validDay(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  }
  const indexNames={KOSPI:'코스피',KOSDAQ:'코스닥',SP500:'S&P 500',NASDAQCOM:'나스닥 종합',DJIA:'다우존스'};
  const krKeys=['KOSPI','KOSDAQ'],usKeys=['SP500','NASDAQCOM','DJIA'];
  const percent=v=>(v>0?'+':'')+v.toFixed(2)+'%';
  function indexRows(rows){
    return Array.isArray(rows)&&rows.length>0&&rows.length<40000&&rows.every((r,i)=>
      Array.isArray(r)&&validDay(r[0])&&Number.isFinite(r[1])&&r[1]>0&&(!i||rows[i-1][0]<r[0]));
  }
  const quoteGroups=[{label:'🇰🇷 국내',keys:['KOSPI','KOSDAQ','KOSPI200_FUTURES','CREDIT_FINANCING','MARKET_TURNOVER']},{label:'🇺🇸 미국',keys:['SP500','NASDAQCOM','DJIA','NASDAQSOX']}];
  const quoteLabels={...indexNames,KOSPI200_FUTURES:'코스피200 선물',CREDIT_FINANCING:'신용융자 잔고',MARKET_TURNOVER:'증시 거래대금',NASDAQSOX:'필라델피아 반도체(SOX)'};
  const quoteRoles={KOSPI200_FUTURES:'OPERATIONAL_BASIS_HISTORY',CREDIT_FINANCING:'OPERATIONAL_CREDIT_BALANCE',MARKET_TURNOVER:'OPERATIONAL_MARKET_AMOUNT',NASDAQSOX:'CANONICAL_FG0035'};
  function quoteRows(rows,key){return Array.isArray(rows)&&rows.length>0&&rows.length<40000&&rows.every((r,i)=>Array.isArray(r)&&validDay(r[0])&&Number.isFinite(r[1])&&(key==='CREDIT_FINANCING'||key==='MARKET_TURNOVER'?r[1]>=0:r[1]>0)&&(!i||rows[i-1][0]<r[0]));}
  function quoteValue(key,v){if(key==='MARKET_TURNOVER'||key==='CREDIT_FINANCING')return (v/1e12).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2})+'조원';return v.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2});}
  function quoteReason(key,meta){if(['SP500','NASDAQCOM','DJIA','NASDAQSOX'].includes(key))return '미국 지수 원천 응답 확인 필요';if(key==='NASDAQSOX'&&['OPERATING_FRED_SERIES_NOT_REGISTERED','SOX_DISPLAY_SOURCE_NOT_VERIFIED'].includes(meta?.reason))return 'SOX 원천 수집 미확인';if(key==='CREDIT_FINANCING'&&['CREDIT_UNIT_REFERENCE_MISSING','CREDIT_OFFICIAL_VALUE_PARITY_NOT_PROVEN'].includes(meta?.reason))return '공식 금액 단위 대조 필요';return '운영 정본 미확인';}
  function quoteSegments(rows,key,meta){const months=new Map((meta?.rows||[]).map(r=>[r.date,r.contract_month]));const result=[];let part=[];for(let i=0;i<rows.length;i++){if(i&&key==='KOSPI200_FUTURES'&&months.get(rows[i][0])!==months.get(rows[i-1][0])){if(part.length)result.push(part);part=[];}part.push([i,rows[i][1]]);}if(part.length)result.push(part);return result;}
  function quoteBarKind(key){return key==='MARKET_TURNOVER'||key==='CREDIT_FINANCING';}
  function quoteCandleData(rows,meta){const m=new Map((meta?.rows||[]).map(r=>[r.date,r.ohlc]));return rows.map(([d,c])=>{const b=m.get(d);return Array.isArray(b)&&b.length===4&&b.every(v=>Number.isFinite(v)&&v>0)&&b[2]<=Math.min(b[0],b[3])&&b[1]>=Math.max(b[0],b[3])&&b[3]===c?b:null;});}
  function quoteMode(rows,key,meta){if(quoteBarKind(key))return 'BAR';const n=quoteCandleData(rows,meta).filter(Boolean).length;return n===0?'CLOSE_ONLY':n===rows.length?'OHLC':'OHLC_PARTIAL';}
  function quoteSpark(rows,key,meta){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),mode=quoteMode(rows,key,meta),candles=quoteCandleData(rows,meta),known=candles.filter(Boolean),hasCandles=known.length>0&&!quoteBarKind(key);
    svg.setAttribute('viewBox','0 0 160 38');svg.setAttribute('role','img');svg.setAttribute('aria-label',quoteLabels[key]+' 최근 '+rows.length+'개 '+(hasCandles?'실제 일봉 '+known.length+'/'+rows.length:mode==='BAR'?'막대':'종가선 · OHLC 미확인'));svg.classList.add('qty-quote-spark');svg.dataset.plotMode=mode;
    const add=(kind,attrs,tip)=>{const n=document.createElementNS(ns,kind);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(tip){const title=document.createElementNS(ns,'title');title.textContent=tip;n.append(title);}svg.append(n);return n;};
    const vs=rows.map(r=>r[1]),w=154/Math.max(1,rows.length),x=i=>3+(i+.5)*w,lo=hasCandles?Math.min(...known.map(b=>b[2])):mode==='BAR'?0:Math.min(...vs),hi=hasCandles?Math.max(...known.map(b=>b[1])):Math.max(...vs),y=v=>3+(hi===lo?(mode==='BAR'?1:.5):(hi-v)/(hi-lo))*32;
    if(hasCandles){candles.forEach((b,i)=>{if(!b){add('line',{'data-qty-mini-missing':rows[i][0],x1:x(i),x2:x(i),y1:34,y2:36,stroke:'#a5a5a5'},rows[i][0]+' · OHLC 미검증');return;}const color=b[3]>b[0]?'#c83e49':b[3]<b[0]?'#295fba':'#707885',bw=Math.max(1,w*.63);add('line',{x1:x(i),x2:x(i),y1:y(b[1]),y2:y(b[2]),stroke:color,'stroke-width':.8});add('rect',{'data-qty-mini-candle':rows[i][0],x:x(i)-bw/2,y:Math.min(y(b[0]),y(b[3])),width:bw,height:Math.max(1,Math.abs(y(b[0])-y(b[3]))),fill:color},rows[i][0]+' 시 '+b[0]+' 고 '+b[1]+' 저 '+b[2]+' 종 '+b[3]);});}
    else if(mode==='BAR'){vs.forEach((v,i)=>{const bw=Math.max(1,w*.72);add('rect',{'data-qty-observation-bar':rows[i][0],x:x(i)-bw/2,y:y(v),width:bw,height:Math.max(0,35-y(v)),fill:i&&v<vs[i-1]?'#295fba':'#c83e49'},rows[i][0]+' '+quoteValue(key,v));});}
    else{for(const seg of quoteSegments(rows,key,meta)){if(seg.length>1)add('polyline',{points:seg.map(([i,v])=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'#667588','stroke-width':1.5});else add('circle',{cx:x(seg[0][0]),cy:y(seg[0][1]),r:2,fill:'#667588'});}}
    return svg;
  }
  const operationalUsSymbols={SP500:'^GSPC',NASDAQCOM:'^IXIC',DJIA:'^DJI',NASDAQSOX:'^SOX'};
  function usQuoteFreshness(meta){
    const f=meta?.freshness||{},target=validDay(f.target)?' · 기준 '+f.target:'';
    if(f.selected_value_state==='YAHOO_PROVISIONAL'&&f.yahoo_last_attempt_status==='FAILED_RETAINED')return 'Yahoo 재확인 실패 · 기존 잠정 자료'+target;
    if(f.status==='CURRENT_OBSERVED_SESSION')return f.selected_value_state==='FRED_REFERENCE'?'최근 거래일 · FRED 기준값':'최근 거래일 · Yahoo 잠정값';
    if(f.status==='TARGET_SESSION_PENDING')return '최근 거래일 자료 대기'+target;
    return '최근 거래일 확인 필요';
  }
  function validSelectedUS(q,key){
    const src=q?.source,rows=q?.rows;
    return q?.contract==='QTY_US_INDEX_SOURCE_SELECTION_V1'&&q.automatic_action===false&&q.order_execution===false&&
      ['CLOSE_ONLY','OHLC_COMPLETE'].includes(q.status)&&src?.role==='OPERATIONAL_US_INDEX_SELECTED'&&src.series_id===key&&src.symbol===operationalUsSymbols[key]&&
      ['FRED','YAHOO_FINANCE'].includes(src.provider)&&src.policy==='SAME_SESSION_FRED_FIRST_YAHOO_PROVISIONAL'&&/^[a-f0-9]{64}$/.test(src.sha256||'')&&/^[a-f0-9]{64}$/.test(src.selection_sha256||'')&&
      validDay(q.as_of)&&Array.isArray(rows)&&rows.length>0&&rows.at(-1).date===q.as_of&&rows.at(-1).close_source?.provider===src.provider&&
      rows.every(r=>['FRED','YAHOO_FINANCE'].includes(r.close_source?.provider)&&r.value_state===(r.close_source.provider==='FRED'?'FRED_REFERENCE':'YAHOO_PROVISIONAL'));
  }
  function selectedUSLabel(q){return q?.source?.provider==='FRED'?'FRED 기준값':q?.source?.provider==='YAHOO_FINANCE'?'Yahoo Finance 잠정값':'원천 미확인';}
  function operationalQuoteData(ctx){const result=operationalIndexData(ctx,true),d=ctx?.domains?.market_index_quotes;if(d?.contract!=='QTY_MARKET_INDEX_QUOTES_READ_ONLY_V1'||d.automatic_action!==false||d.order_execution!==false)return result;for(const [key,role] of Object.entries(quoteRoles)){const q=d.indices?.[key];if(!q)continue;result.meta[key]=q;if(!['CLOSE_ONLY','OHLC_COMPLETE'].includes(q.status)||(q.source?.role!==role&&!(key==='NASDAQSOX'&&q.source?.role==='OPERATIONAL_FRED_DISPLAY_HISTORY'&&q.source?.scope==='DISPLAY_ONLY_NOT_MACRO_MODEL'))||!validDay(q.as_of)||!Array.isArray(q.rows))continue;if(key==='NASDAQSOX'&&q.source.series_id!=='FRED:NASDAQSOX')continue;if(key==='MARKET_TURNOVER'&&(q.unit!=='KRW'||q.source.sha256!==ctx?.domains?.market_amount?.source?.sha256))continue;if(key==='CREDIT_FINANCING'&&(q.series_kind!=='CREDIT_FINANCING'||q.source.field!=='total_financing'||q.unit!=='KRW'||!['EXACT_SAME_DATE_OFFICIAL_AMOUNT_PARITY','UNIQUE_UNIT_MATCH_AT_OFFICIAL_DISPLAY_PRECISION'].includes(q.source.unit_evidence?.proof)))continue;if(key==='KOSPI200_FUTURES'&&(q.series_kind!=='NEAR_FUTURES'||q.source.adjusted!==false||!q.rows.every(r=>typeof r.contract_month==='string'&&/^\d{6}$/.test(r.contract_month))))continue;const a=q.rows.map(r=>[r.date,r.close]);if(!quoteRows(a,key)||a.at(-1)[0]!==q.as_of)continue;result.series[key]=a;result.history[key]={};for(const r of q.rows)if(Array.isArray(r.ohlc))result.history[key][r.date]=r.ohlc;}for(const [key,symbol] of Object.entries(operationalUsSymbols)){
      const q=d.operational_us_indices?.[key];
      delete result.series[key];delete result.history[key];
      result.meta[key]=q||{status:'UNAVAILABLE',reason:'US_OPERATIONAL_SOURCE_UNAVAILABLE'};
      if(!validSelectedUS(q,key))continue;
      const rows=q.rows.map(r=>[r.date,r.close]);
      if(!quoteRows(rows,key)||rows.at(-1)[0]!==q.as_of)continue;
      result.series[key]=rows;result.history[key]={};
      for(const row of q.rows)if(Array.isArray(row.ohlc))result.history[key][row.date]=row.ohlc;
    }return result;}
  function quoteBoard(o,series,ctx,history,metadata){
    const heading=o.querySelector('.qty-four-axis-top');
    if(!heading)return;
    let board=o.querySelector('.qty-quotes');
    if(!board){board=el('section','qty-quotes');(o.querySelector('[data-testid="r673-market-amount-bottom"]')||o.querySelector('.qty-session-brief')||heading).before(board);}
    const labels=quoteLabels;
    const tabs=el('div','qty-quotes-tabs'),body=el('div','qty-quote-body');
    function select(key){
      board.dataset.selected=key;delete board.dataset.ohlcCount;delete board.dataset.plotMode;delete board.dataset.sourceDate;
      for(const b of tabs.querySelectorAll('button[data-key]'))b.setAttribute('aria-pressed',String(b.dataset.key===key));
      const meta=metadata[key]||{};
      if(!quoteRows(series[key],key)||series[key].length<2){
        const msg=el('p','','운영 시세 미확인 · '+quoteReason(key,meta));if(operationalUsSymbols[key]){const a=el('a','','Yahoo Finance · '+labels[key]);a.href='https://finance.yahoo.com/quote/'+encodeURIComponent(operationalUsSymbols[key])+'/history/';a.target='_blank';a.rel='noopener noreferrer';msg.append(el('br'),a);}body.replaceChildren(msg);return;
      }
      const rows=series[key].slice(-20),values=rows.map(r=>r[1]),lo=Math.min(...values),hi=Math.max(...values);
      const chart=el('div'),date=rows.at(-1)[0], ma=ctx?.domains?.market_amount;
      if(quoteBarKind(key)||(key==='KOSPI200_FUTURES'&&quoteMode(rows,key,meta)==='CLOSE_ONLY')){
        board.dataset.plotMode=quoteMode(rows,key,meta)==='BAR'?'OBSERVATION_BAR':'CLOSE_ONLY';board.dataset.sourceDate=date;
        const kind=key==='KOSPI200_FUTURES'?'근월물 종가 · 월물 변경 시 선 분리':key==='CREDIT_FINANCING'?'신용융자 잔고 · 원 → 조원 (공식 동일 일자 금액 대조)':'코스피 + 코스닥 · 원 → 조원';
        chart.append(el('strong','',labels[key]+' · 최근 '+rows.length+'개 '+(quoteBarKind(key)?'일별 막대':'종가 (OHLC 미확인)')),quoteSpark(rows,key,meta),el('small','',rows[0][0]+' — '+date+' · '+kind));
        const info=el('div','qty-quote-info');info.append(el('strong','',quoteValue(key,values.at(-1))),el('p','','최저 '+quoteValue(key,lo)+' · 최고 '+quoteValue(key,hi)),el('small','','원천: '+(key==='KOSPI200_FUTURES'?'KRX 근월물 ('+meta.rows.at(-1).contract_month+')':key==='CREDIT_FINANCING'?'금융투자협회 신용융자 잔고':'KRX 시장 거래대금')));body.replaceChildren(chart,info);return;
      }
      const amounts=new Map();
      if(krKeys.includes(key)&&ma?.status==='VALUE'&&ma.source_role==='OPERATIONAL_MARKET_AMOUNT'&&ma.units?.amt==='KRW'){
        for(const r of ma.recent_20||[]){const v=r[key.toLowerCase()+'_amt'];if(Number.isFinite(v)&&v>=0)amounts.set(r.date,v);}
      }
      const candles=quoteCandleData(rows,meta);
      const known=candles.filter(Boolean), useOHLC=known.length>0, partial=useOHLC&&known.length<rows.length;
      const high=useOHLC?Math.max(...known.map(b=>b[1])):hi,low=useOHLC?Math.min(...known.map(b=>b[2])):lo;
      board.dataset.ohlcCount=String(known.length);board.dataset.plotMode=partial?'OHLC_PARTIAL':useOHLC?'OHLC':'CLOSE_ONLY';board.dataset.sourceDate=date;
      chart.append(el('strong','',labels[key]+' · 최근 '+rows.length+'거래일 '+(partial?'일봉 '+known.length+'/'+rows.length+' · 미검증일 공백':useOHLC?'일봉':'종가 (일봉 미확인·종가선)')));
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 600 195');svg.setAttribute('role','img');svg.setAttribute('aria-label',labels[key]+' 일별 가격과 거래대금');
      const add=(type,attrs,txt)=>{const n=document.createElementNS(ns,type);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(txt!==undefined)n.textContent=txt;svg.append(n);return n;};
      const x=i=>12+i*488/(rows.length-1),y=v=>12+(high===low?.5:(high-v)/(high-low))*98;
      const money=rows.map(([d])=>amounts.get(d)),maxAmt=Math.max(0,...money.filter(Number.isFinite));
      for(const [v,pos] of [[high,12],[low,110]]){add('line',{x1:4,x2:510,y1:pos,y2:pos,stroke:'#ddd'});add('text',{x:516,y:pos+4,'font-size':11},v.toLocaleString('ko-KR'));}
      if(!useOHLC)add('polyline',{points:values.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'#667588','stroke-width':2});
      rows.forEach(([d],i)=>{
        const b=useOHLC?candles[i]:null,color=b?(b[3]>b[0]?'#c83e49':b[3]<b[0]?'#295fba':'#707885'):'#818995';
        const tip=(n,t)=>{const title=document.createElementNS(ns,'title');title.textContent=t;n.append(title);};
        if(b){add('line',{x1:x(i),x2:x(i),y1:y(b[1]),y2:y(b[2]),stroke:color});tip(add('rect',{'data-qty-candle':d,x:x(i)-5,y:Math.min(y(b[0]),y(b[3])),width:10,height:Math.max(1,Math.abs(y(b[0])-y(b[3]))),fill:color}),d+' 시 '+b[0]+' 고 '+b[1]+' 저 '+b[2]+' 종 '+b[3]);}
        else if(useOHLC){tip(add('line',{'data-qty-missing-candle':d,x1:x(i),x2:x(i),y1:112,y2:116,stroke:'#a5a5a5'}),d+' · OHLC 미검증');}
        const v=money[i];if(Number.isFinite(v)){const h=maxAmt?44*v/maxAmt:0;tip(add('rect',{x:x(i)-5,y:182-h,width:10,height:Math.max(1,h),fill:color}),d+' 거래대금 '+v.toLocaleString('ko-KR')+'원');}
      });
      add('text',{x:5,y:132,'font-size':11},money.some(Number.isFinite)?'시장 거래대금 · 조원':'');
      if(maxAmt)add('text',{x:516,y:146,'font-size':11},(maxAmt/1e12).toFixed(2));
      chart.append(svg,el('small','',rows[0][0]+' — '+date+(useOHLC?' · 양봉 빨강 / 음봉 파랑':' · 종가선')+' · 검증 일봉 '+known.length+'/'+rows.length+'일 · 운영 원천 '+(operationalUsSymbols[key]?selectedUSLabel(meta):meta.source?.ohlc?.role==='YAHOO_FINANCE_CLOSE_MATCHED_FRED_DISPLAY_ONLY'&&useOHLC?'Yahoo Finance OHLC · FRED 종가 대조':meta.source?.ohlc?.role==='KRX_OFFICIAL_FRONT_MONTH_OHLC'&&useOHLC?'KRX 정규장 근월물':meta.source?.role==='CANONICAL_FG0035'?'FG0035':meta.source?.role==='OPERATIONAL_FRED_DISPLAY_HISTORY'?'Nasdaq · FRED':meta.source?.role==='QTY_DB_MARKET_INDEX'?'QTY DB 지수 · 최신 관측 '+meta.source.latest_source:key==='KOSPI'&&useOHLC?'시장거래대금·코스피 OHLC':'시장거래대금')));
      if(partial)chart.append(el('small','','일봉 미검증: '+rows.filter((r,i)=>!candles[i]).map(r=>r[0]).join(', ')));
      const info=el('div','qty-quote-info');info.append(el('strong','','시장 현황'),el('p','','기간 최저 '+lo.toLocaleString('ko-KR')+' · 최고 '+hi.toLocaleString('ko-KR')));
      const wide=ctx?.domains?.market_wide;
      if(krKeys.includes(key)&&wide?.status==='VALUE'&&wide.as_of===date){
        const a=wide.latest||{},prefix=key.toLowerCase();
        for(const [suffix,label] of [['up','상승'],['stead','보합'],['down','하락']]){
          const v=a[prefix+'_'+suffix];if(Number.isFinite(v))info.append(el('span','',label+' '+v.toLocaleString('ko-KR')+'　'));
        }
      }
      body.replaceChildren(chart,info);
    }
    for(const group of quoteGroups){
      const section=el('div','qty-quote-region'),grid=el('div','qty-quote-grid');section.dataset.region=group.label.includes('국내')?'KR':'US';grid.style.setProperty('--qty-quote-columns',String(group.keys.length));section.append(el('div','qty-quote-region-label',group.label),grid);tabs.append(section);
      for(const key of group.keys){const label=labels[key],meta=metadata[key]||{},b=el('button');b.type='button';b.dataset.key=key;b.dataset.quoteStatus=meta.status||'UNAVAILABLE';b.onclick=()=>select(key);grid.append(b);
        const title=el('span','qty-quote-label',label);b.append(title);
        if(!quoteRows(series[key],key)||series[key].length<2){b.dataset.quoteStatus='UNAVAILABLE';b.append(el('strong','','미확인'),el('small','',quoteReason(key,meta)));continue;}
        const rows=series[key].slice(-20),[day,value]=rows.at(-1),prior=rows.at(-2)[1];const roll=key==='KOSPI200_FUTURES'&&meta.rows.at(-1).contract_month!==meta.rows.at(-2).contract_month;
        const change=el('span','',roll?'월물 변경':prior>0?percent((value/prior-1)*100):'변화율 미산출');change.style.color=roll?'#536579':value>=prior?'#a63140':'#2356a4';
        b.append(el('strong','',quoteValue(key,value)),change,quoteSpark(rows,key,meta),el('small','qty-r5-quote-period','최근 '+rows.length+'개 '+(quoteMode(rows,key,meta)==='OHLC'?'일봉':quoteMode(rows,key,meta)==='OHLC_PARTIAL'?'중 검증 일봉 '+quoteCandleData(rows,meta).filter(Boolean).length+'개':quoteBarKind(key)?'막대':'종가 · OHLC 미확인')));
        b.append(el('small','',day+' '+(key==='CREDIT_FINANCING'?'신용융자 잔고':key==='MARKET_TURNOVER'?'거래대금':key==='KOSPI200_FUTURES'?'근월물':'종가')));
        if(operationalUsSymbols[key]){b.dataset.quoteSource=meta.source?.role||'';b.dataset.freshness=meta.freshness?.status||'UNAVAILABLE';b.dataset.targetDate=meta.freshness?.target||'';b.append(el('small','qty-us-quote-source',selectedUSLabel(meta)+' · '+usQuoteFreshness(meta)));}
      }
    }
    board.replaceChildren(tabs,body);const buttons=[...tabs.querySelectorAll('button[data-key]')];select(buttons.some(b=>b.dataset.key===board.dataset.selected)?board.dataset.selected:'KOSPI');
    o.querySelector('.qty-market-close-strip')?.remove();
  }
function qtyDbIndexQuote(domain, key) {
  const quote = domain?.indices?.[key];
  if (key !== 'KOSPI' && key !== 'KOSDAQ') return null;
  if (domain?.contract !== 'QTY_MARKET_INDEX_QUOTES_READ_ONLY_V1' ||
      domain.automatic_action !== false || domain.order_execution !== false) return null;
  const source = quote?.source;
  if (source?.role !== 'QTY_DB_MARKET_INDEX' || source.unit !== 'index_points' ||
      typeof source.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(source.sha256) ||
      !['KIWOOM_KA20006', 'QTY_KRX_HISTORICAL_' + key].includes(source.latest_source)) return null;
  if (!['OHLC_COMPLETE', 'CLOSE_ONLY'].includes(quote.status) ||
      !Array.isArray(quote.rows) || quote.rows.length < 1 || quote.rows.length > 20) return null;
  let lastDay = '', candles = 0;
  for (const row of quote.rows) {
    const day = row?.date;
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day <= lastDay ||
        !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day ||
        !Number.isFinite(row.close) || row.close <= 0) return null;
    if (row.ohlc !== null) {
      const bar = row.ohlc;
      if (!Array.isArray(bar) || bar.length !== 4 || !bar.every(v => Number.isFinite(v) && v > 0) ||
          bar[2] > Math.min(bar[0], bar[3]) || bar[1] < Math.max(bar[0], bar[3]) || bar[3] !== row.close) return null;
      candles++;
    }
    lastDay = day;
  }
  if (lastDay !== quote.as_of || quote.ohlc_expected !== quote.rows.length || quote.ohlc_count !== candles ||
      (quote.status === 'OHLC_COMPLETE') !== (candles === quote.rows.length)) return null;
  return quote;
}

  function operationalIndexData(ctx, quoteDisplay = false){
    const domain=ctx?.domains?.market_index_quotes;
    const meta={},series={},history={};
    if(domain?.contract!=='QTY_MARKET_INDEX_QUOTES_READ_ONLY_V1'||domain.automatic_action!==false||domain.order_execution!==false)return {meta,series,history};
    for(const k of [...krKeys,...usKeys]){
      const isUS=usKeys.includes(k),q=isUS?domain.operational_us_indices?.[k]:domain.indices?.[k];if(q)meta[k]=q;if(!q||!['OHLC_COMPLETE','CLOSE_ONLY'].includes(q.status)||!validDay(q.as_of)||!Array.isArray(q.rows))continue;
      const source=q.source||{},role=krKeys.includes(k)?'OPERATIONAL_MARKET_AMOUNT':'CANONICAL_FG0035';
      const fromDb = quoteDisplay && krKeys.includes(k) && source.role === 'QTY_DB_MARKET_INDEX';
      if (fromDb && !qtyDbIndexQuote(domain,k)) continue;
      if (isUS ? !validSelectedUS(q,k) : (!fromDb && source.role!==role)) continue;
      const data=q.rows.map(r=>[r.date,r.close]);if(!indexRows(data)||data.at(-1)[0]!==q.as_of)continue;
      if(krKeys.includes(k) && !fromDb){
        const ma=ctx?.domains?.market_amount;
        if(ma?.status!=='VALUE'||ma.as_of!==q.as_of||source.sha256!==ma.source?.sha256||data.at(-1)[1]!==ma.latest?.[k.toLowerCase()+'_idx'])continue;
      }
      series[k]=data;meta[k]=q;history[k]={};
      for(const r of q.rows){if(Array.isArray(r.ohlc))history[k][r.date]=r.ohlc;}
    }
    return {meta,series,history};
  }
  function marketFundsObservation(o,view){
    let box=o.querySelector('#qtyMarketFundsObservationR05');
    if(!box){box=el('section','qty-quotes');box.id='qtyMarketFundsObservationR05';const q=o.querySelector('.qty-quotes:not(#qtyMarketFundsObservationR05)');if(!q)return;q.after(box);}
    const title=el('strong','','증시 자금 흐름 · 원천 관측');
    if(view?.contract!=='QTY_MARKET_FUNDS_SOURCE_READ_ONLY_V1'||view.status!=='SOURCE_OBSERVATION_AVAILABLE'){box.replaceChildren(title,el('p','','자료 상태 미확인 · 이전 값이나 0으로 대체하지 않음'));return;}
    const label={investor_deposit_krw:'투자자예탁금',derivatives_deposit_krw:'파생상품예수금',customer_rp_sale_balance_krw:'RP 매도잔고',brokerage_uncollected_balance_krw:'위탁매매 미수금',reported_forced_sale_krw:'반대매매 금액',reported_forced_sale_ratio_pct:'반대매매 비율'};
    const select=el('select');select.setAttribute('aria-label','증시자금 원천 선택');const names={FSC_KOFIA_API:'금융위원회 공식 API',FREESIS_EXPORT:'FreeSIS 보존 자료'};
    for(const [k,n] of Object.entries(names)){const opt=el('option','',n);opt.value=k;select.append(opt);}
    select.value=box.dataset.source||'FSC_KOFIA_API';
    const panel=el('div');const pub=view.publication||{};
    const fmt=(k,v)=>v==null?'미관측':k.endsWith('_pct')?String(v)+'%':typeof v==='number'&&Number.isFinite(v)?(v>=1e12?(v/1e12).toLocaleString('ko-KR',{maximumFractionDigits:2})+'조원':(v/1e8).toLocaleString('ko-KR',{maximumFractionDigits:2})+'억원'):'미확인';
    function show(){const k=select.value,s=view.sources?.[k];box.dataset.source=k;
      if(!s?.latest){panel.replaceChildren(el('p','','원천 자료 미확인'));return;}
      const p=el('p','',names[k]+' · 기준일 '+s.latest_date+' · '+s.count.toLocaleString('ko-KR')+'일 · '+(k==='FREESIS_EXPORT'?'보존 자료':'공식 원천 관측'));
      const table=el('table');table.style.width='100%';const tbody=el('tbody');table.append(tbody);
      for(const [f,n] of Object.entries(label)){const tr=el('tr');const th=el('th','',n);th.scope='row';th.style.textAlign='left';const td=el('td','',fmt(f,s.latest.values[f]));td.style.textAlign='right';tr.append(th,td);tbody.append(tr);}
      const dates=Array.isArray(pub.pending_observation_dates)?pub.pending_observation_dates:[];
      const state=pub.state==='COLLECTION_FAILED_PREVIOUS_OBSERVATIONS_RETAINED'?'수집 실패 · 마지막 확보값 보존':dates.length?'미관측 기준일 '+dates.join(', ')+' · 원천 공표시점 미확정':pub.state==='SEED_OBSERVATIONS_INSTALLED'?'초기 보존 자료 · 정규 증분 수집 전':'수집 관측 완료 · 최종 확정 여부 미확인';
      panel.replaceChildren(p,table,el('small','',k==='FSC_KOFIA_API'?state:'공식 API 시계열과 별도 보존. 동일 원천으로 병합하지 않음.'));
    }
    select.onchange=show;box.replaceChildren(title,select,panel,el('small','','6개 원천 관측 지표 · 시장 4축 점수 및 자동매매에 사용하지 않음'));show();
  }
  function operationalQuoteBoard(o,ctx){
    const {meta,series,history}=operationalQuoteData(ctx);
    quoteBoard(o,series,ctx,history,meta);
    marketFundsObservation(o,ctx?.domains?.market_funds_source);
  }
  function fourAxisDescriptive(o,domain){
    if(!document.getElementById('qtyFourAxisDescriptiveV1Style')){
      const css=el('style');css.id='qtyFourAxisDescriptiveV1Style';css.textContent=`
        #${ID}.qty-r07-descriptive .qty-four-axis-card:not(.qty-r07-show-legacy)>:not(.qty-four-axis-card-top):not(.qty-r07-metrics):not(.qty-r07-tools):not(.qty-r10-summary){display:none!important}
        #${ID}.qty-r07-descriptive .qty-four-axis-card:not(.qty-r07-show-legacy)>.qty-four-axis-card-top>:not(h3){display:none!important}
        #${ID} .qty-r07-metrics{display:block;min-width:0;order:1;font-size:13px;line-height:1.5}
        #${ID} .qty-r07-measure{border-top:1px solid rgba(100,110,125,.22);padding:8px 0;overflow-wrap:anywhere;min-width:0}
        #${ID} .qty-r07-heading{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;align-items:baseline}
        #${ID} .qty-r07-heading strong{font-size:14px;font-weight:700} #${ID} .qty-r07-date{font-size:11px;opacity:.78}
        #${ID} .qty-r07-value{font-size:16px;font-weight:700;margin:3px 0;font-variant-numeric:tabular-nums}
        #${ID} .qty-r07-trend{margin:3px 0;white-space:normal}
        #${ID} .qty-r07-evidence{font-size:12px;line-height:1.5;margin:4px 0}
        #${ID} .qty-r07-evidence summary{cursor:pointer;width:fit-content}
        #${ID} .qty-r07-evidence svg{display:block;width:100%;max-width:420px;height:46px;margin:6px 0;color:#327d9c}
        #${ID} .qty-r07-tools{display:flex;flex-wrap:wrap;gap:5px;order:2;padding-top:5px}
        #${ID} .qty-r07-tools button{font-size:12px;padding:5px 8px;max-width:100%;white-space:normal;cursor:pointer}
        #${ID} .qty-r07-status{font-size:12px;line-height:1.5;padding:7px 0;overflow-wrap:anywhere}

        #${ID} .qty-r10-summary{border:1px solid rgba(100,110,125,.22);border-radius:7px;padding:9px 10px;margin:9px 0 8px;min-width:0;line-height:1.45;font-size:12px;background:rgba(120,135,150,.045)}
        #${ID} .qty-r10-head{font-size:18px;font-weight:750;line-height:1.35;margin:2px 0 5px;overflow-wrap:anywhere}
        #${ID} .qty-r10-sub{font-size:12px;opacity:.85;margin:3px 0;overflow-wrap:anywhere}
        #${ID} .qty-r10-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px;align-items:start}
        #${ID} .qty-r10-cell{min-width:0;overflow-wrap:anywhere}
        #${ID} .qty-r10-cell strong{font-size:13px;display:block}
        #${ID} .qty-r10-mini{min-width:0;margin:6px 0 3px;overflow-wrap:anywhere}
        #${ID} .qty-r10-mini svg{display:block;width:100%;height:45px;color:#397e9d;overflow:visible}
        #${ID} .qty-r10-mini small{display:block;font-size:10px;opacity:.82;line-height:1.4}
        #${ID} .qty-r10-history{border-top:1px solid rgba(100,110,125,.18);padding-top:6px;margin-top:7px}
        #${ID} .qty-r10-warn{color:inherit;font-weight:650;opacity:.9}
        #${ID}.qty-r07-descriptive .qty-four-axis-card.qty-r07-show-legacy{border-style:dashed}
      `;document.head.append(css);
    }
    o.classList.add('qty-r07-descriptive');
    const axes=domain?.axes;
    const valid=domain?.contract==='QTY_MARKET_FOUR_AXIS_DESCRIPTIVE_READ_ONLY_V1'&&['OBSERVATION_AVAILABLE','PARTIAL'].includes(domain.status)&&domain.automatic_action===false&&domain.order_execution===false&&domain.model_input_approved===false&&domain.predictive_authority===false&&domain.common_score===false&&axes&&['weather','temperature','road','sentiment'].every(k=>Array.isArray(axes[k]))&&Object.values(axes).reduce((a,r)=>a+r.length,0)===27;
    const sub=o.querySelector('.qty-four-axis-sub');if(sub)sub.textContent='현재 수준 · 변화 방향 · 관측 기준일 · 원천 상태 (합산 점수 없음)';
    const banner=o.querySelector('.qty-four-axis-date-banner');if(banner){banner.hidden=true;banner.style.display='none';}
    const label=o.querySelector('.qty-four-axis-boundary');if(label)label.textContent='각 지표의 원천·시점은 서로 다릅니다. 4축 합산, 투자등급 및 자동매매 신호를 만들지 않습니다. 기존 연구와 운영 원문은 별도로 확인할 수 있습니다.';
    let state=o.querySelector('.qty-r07-status');if(!state){state=el('p','qty-r07-status');o.querySelector('.qty-four-axis-grid')?.before(state);}
    const proof=valid?domain.source_proof?.funds:null;
    state.textContent=valid?((domain.status==='PARTIAL'?'일부 원천 확인 제한 · ':'원천 관측 표시 · ')+(proof?.latest_date?'증시자금 금융위원회 API '+dateLabel(proof.latest_date)+' 기준 · 원천 최종성 및 공표 시차 미확정':'증시자금 API 원천 세대 미확인 · FreeSIS 자동 대체 없음')):'4축 상세 계산 Reader 미확인 · 아래 기존 운영 원문은 참고로만 열람할 수 있습니다.';
    const SVG='http://www.w3.org/2000/svg';
    function chart(points){
      if(!Array.isArray(points)||points.length<2||points.length>20||!points.every(p=>Array.isArray(p)&&p.length===2&&date(p[0])&&(p[1]===null||finite(p[1])!==null)))return null;
      const values=points.map(p=>p[1]).filter(v=>v!==null);if(values.length<2)return null;
      const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;
      const svg=document.createElementNS(SVG,'svg');svg.setAttribute('viewBox','0 0 240 46');svg.setAttribute('role','img');svg.setAttribute('aria-label','최근 관측 추이 · 누락값에서 선을 끊습니다');
      let d='',prev=false;points.forEach((p,i)=>{if(p[1]===null){prev=false;return;}const x=4+232*i/(points.length-1),y=hi===lo?23:42-38*(p[1]-lo)/span;d+=(prev?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)+' ';prev=true;});
      const line=document.createElementNS(SVG,'path');line.setAttribute('d',d);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','1.8');svg.append(line);return svg;
    }

    function headerSummary(axis, rows){
      const box=el('div','qty-r10-summary');box.dataset.summaryAxis=axis;
      const pick=name=>rows.find(r=>r.title===name)||{};
      const value=r=>r.date&&typeof r.value==='string'&& !/미확인|미산정|유보/.test(r.value)?r.value:'자료 미확인';
      const trend=(r,i=0)=>Array.isArray(r.trend)&&typeof r.trend[i]==='string'?r.trend[i]:'방향 유보';
      const heading=text=>box.append(el('div','qty-r10-head',text));
      const sub=(text,parent=box)=>parent.append(el('p','qty-r10-sub',text));
      const grid=()=>{const g=el('div','qty-r10-grid');box.append(g);return g;};
      const item=(g,label,text,detail)=>{const c=el('div','qty-r10-cell');c.append(el('strong','',label),el('div','',text));if(detail)sub(detail,c);g.append(c);return c;};
      const stamp=r=>r.date?dateLabel(r.date)+' 기준':'기준일 미확인';
      const validPts=r=>Array.isArray(r.points)&&r.points.length<=20&&r.points.every((p,i)=>Array.isArray(p)&&p.length===2&&date(p[0])&&(p[1]===null||finite(p[1])!==null)&&(!i||r.points[i-1][0]<p[0]))?r.points:[];
      const pointAt=r=>{const p=validPts(r).find(p=>p[0]===r.date);return p?finite(p[1]):null;};
      function mini(parent,r,label,range=null,anchor=false){
        const node=el('div','qty-r10-mini');node.dataset.metric=label;
        let all=validPts(r);if(anchor)all=all.filter(p=>r.date&&p[0]<=r.date);const pts=all.slice(-10);
        const vals=pts.filter(p=>finite(p[1])!==null);node.dataset.points=JSON.stringify(pts);
        node.append(el('small','',label));
        if(!pts.length||!vals.length){node.append(el('small','qty-r10-warn','최근 10일 유효 관측 없음 · 차트 유보'));parent.append(node);return;}
        const lo=range?range[0]:Math.min(...vals.map(p=>p[1])),hi=range?range[1]:Math.max(...vals.map(p=>p[1]));
        if(vals.some(p=>p[1]<lo||p[1]>hi)){node.append(el('small','qty-r10-warn','표시 범위 불일치 · 차트 유보'));parent.append(node);return;}
        const svg=document.createElementNS(SVG,'svg');svg.setAttribute('viewBox','0 0 220 45');svg.setAttribute('role','img');svg.setAttribute('aria-label',label+' '+pts[0][0]+'~'+pts.at(-1)[0]+' '+vals.length+'/'+pts.length+'개 관측');
        let d='',prev=false;
        pts.forEach((p,i)=>{if(p[1]===null){prev=false;return;}const x=4+212*i/Math.max(1,pts.length-1),y=hi===lo?22.5:41-37*(p[1]-lo)/(hi-lo);d+=(prev?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)+' ';prev=true;const dot=document.createElementNS(SVG,'circle');dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','1.9');dot.setAttribute('fill','currentColor');const tip=document.createElementNS(SVG,'title');tip.textContent=p[0]+' : '+p[1];dot.append(tip);svg.append(dot);});
        const line=document.createElementNS(SVG,'path');line.setAttribute('d',d);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','1.5');svg.prepend(line);node.append(svg);
        node.append(el('small','',pts[0][0].slice(5).replace('-','.')+' ~ '+pts.at(-1)[0].slice(5).replace('-','.')+' · '+vals.length+'/10 관측'+(range?' · '+range[0]+'~'+range[1]+' 고정축':'')));parent.append(node);
      }
      if(!valid){heading('판정 유보');sub('운영 계산 Reader 미확인');return box;}
      if(axis==='temperature'){
        const a=pick('미국 옵션시장 · QTY 온도'),b=pick('한국 코스피200 옵션 · VKOSPI');
        heading(value(a)==='자료 미확인'?'미국 온도 판정 유보':'미국 '+value(a)+' · '+trend(a));sub('미국 VIX 기반 기존 온도계 · '+stamp(a));
        const g=grid(),c=item(g,'미국 온도 단계','최근 10 판정일','기존 R6 경계 재계산');mini(c,a,'단계 (1~5)',[1,5]);
        const k=item(g,'한국 VKOSPI',value(b),stamp(b));mini(k,b,'VKOSPI · 최근 10거래일');
        if(b.trend?.[0])sub(b.trend[0]);
      }else if(axis==='weather'){
        heading('경제 여건별 방향');sub('종합 점수 미산정 · 월간/주간 관측 주기 유지');const g=grid();
        for(const name of ['성장','고용','물가','금융여건']){const r=pick(name);const t=trend(r).replace(/^3개월·주간 계열 13주 방향\s+/,'');item(g,name,t,stamp(r)+(r.note?.includes('자료 제한')?' · 자료 제한':''));}
        sub('일별 종합 이력이 없어 10일 점수 차트는 표시하지 않음');
      }else if(axis==='road'){
        const a=pick('코스피 순상승 참여율'),b=pick('코스닥 순상승 참여율');
        const signs=[a,b].map(r=>{const s=r.trend?.find(x=>x.startsWith('직전 5일 평균 대비 '))||'';return /^직전 5일 평균 대비 \+/.test(s)?1:/^직전 5일 평균 대비 [−-]/.test(s)?-1:/^직전 5일 평균 대비 0(?:\.0+)?%p$/.test(s)?0:null;});
        const same=a.date&&a.date===b.date&&signs.every(x=>x!==null);
        heading(!same?'시장별 참여 방향 확인':signs.every(x=>x===1)?'양 시장 상승 참여 확대':signs.every(x=>x===-1)?'양 시장 상승 참여 축소':signs.every(x=>x===0)?'양 시장 참여 변화 없음':'시장별 참여 방향 혼재');
        sub('최근 5일 평균과 직전 5일 평균 비교 · 노면 종합점수 아님');
        const g=grid();for(const [label,r] of [['코스피',a],['코스닥',b]]){const c=item(g,label+' 순상승 참여율',value(r),stamp(r));sub(trend(r),c);mini(c,r,'순상승 참여율 (%)',[-100,100]);}
        const f=pick('5관측 가중 반대매매율');if(f.date)sub('미수 관련 반대매매 '+value(f)+' · '+trend(f)+' · '+stamp(f));
      }else if(axis==='sentiment'){
        const mood=pick('한국형 공포·탐욕'),a=pick('코스피 외국인 수급 · 비중첩 비교'),b=pick('코스닥 외국인 수급 · 비중첩 비교');
        const x=pointAt(a),y=pointAt(b),same=a.date&&a.date===b.date&&x!==null&&y!==null;
        heading(!same?'시장별 수급 방향 확인':x>0&&y>0?'양 시장 외국인 순매수':x<0&&y<0?'양 시장 외국인 순매도':x===0&&y===0?'양 시장 수급 균형':'시장별 외국인 수급 혼재');sub('최근 5거래일 실제 순매수 · 투자심리 종합점수 아님');
        const g=grid();for(const [label,r] of [['코스피',a],['코스닥',b]]){const c=item(g,label,value(r),stamp(r));mini(c,r,'최근 5일 수급 (조원)');}
        const h=el('div','qty-r10-history');const recent=validPts(mood).slice(-10);const missing=recent.filter(p=>p[1]===null).length;const past=mood.date&&(recent.length===0||recent.at(-1)[0]>mood.date);
        h.append(el('strong','',past?'공포·탐욕 마지막 관측':'공포·탐욕 (제공사 원점수)'));sub(value(mood)+' · '+stamp(mood),h);
        if(past)sub('마지막 관측 이후 보간 없음 · 최근 '+recent.length+'세션 중 '+missing+'개 공백',h);
        mini(h,mood,past?'과거 10세션 추이 (0~100)':'최근 10세션 추이 (0~100)',[0,100],true);box.append(h);
      }
      return box;
    }
    for(const axis of AXES){
      const card=o.querySelector('.qty-four-axis-card[data-axis="'+axis.key+'"]');if(!card)continue;
      card.querySelector('.qty-r10-summary')?.remove();
      card.querySelector('.qty-four-axis-card-top').after(headerSummary(axis.key,valid?axes[axis.key]:[]));
      let list=card.querySelector('.qty-r07-metrics');if(!list){list=el('div','qty-r07-metrics');card.append(list);}list.replaceChildren();
      if(valid){for(const row of axes[axis.key]){
        const box=el('section','qty-r07-measure');box.dataset.metric=row.title;
        const heading=el('div','qty-r07-heading');heading.append(el('strong','',row.title),el('span','qty-r07-date',row.date?dateLabel(row.date):'기준일 미확인'));box.append(heading,el('p','qty-r07-value',row.value));
        for(const line of row.trend||[])box.append(el('p','qty-r07-trend',line));
        const details=el('details','qty-r07-evidence');details.append(el('summary','','원천 · 최근 관측'));if(row.note)details.append(el('p','',row.note));const spark=chart(row.points);if(spark){details.append(spark,el('small','',dateLabel(row.points[0][0])+' ~ '+dateLabel(row.points.at(-1)[0])));}else if(!row.note)details.append(el('p','','추가 시계열 미확인'));box.append(details);list.append(box);
      }}else list.append(el('p','qty-r07-value','자료 미확인'));
      let tools=card.querySelector('.qty-r07-tools');if(!tools){
        tools=el('div','qty-r07-tools');const more=el('button','qty-four-axis-more','상세 화면');more.type='button';more.dataset.action='detail';more.dataset.axis=axis.key;
        const legacy=el('button','','기존 원문·연구 참고');legacy.type='button';legacy.setAttribute('aria-expanded','false');legacy.addEventListener('click',()=>{const open=card.classList.toggle('qty-r07-show-legacy');legacy.setAttribute('aria-expanded',String(open));legacy.textContent=open?'기존 원문·연구 접기':'기존 원문·연구 참고';});tools.append(more,legacy);card.append(tools);
      }
    }
    o.dataset.r07State=valid?domain.status:'UNAVAILABLE';
  }

  function sharedStyle(){
    const styleId='qtyMarketSummaryLayout5';
    if(!document.getElementById(styleId)){
      const style=el('style');style.id=styleId;
      style.textContent=`
      #page-market:has(> .qty-page-panel[data-panel="summary"]:not([hidden]).qty-four-axis-condensed > #qtyFourAxisOverviewV1) > :not(.page-title-row,.qty-page-tabs,.qty-page-panel,#qtyMarketRiskReadOnlyStatus,[role="alert"],[aria-live="assertive"]):not(:has([role="alert"],[aria-live="assertive"],#qtyMarketRiskReadOnlyStatus)){display:none!important}
      #page-market:has(> .qty-page-panel[data-panel="summary"]:not([hidden]) > #qtyFourAxisOverviewV1) > .qty-page-panel[hidden]{display:none!important}
      #page-market > .qty-page-panel[data-panel="summary"].qty-four-axis-condensed:has(> #qtyFourAxisOverviewV1) > :not(#qtyFourAxisOverviewV1,[role="alert"],[aria-live="assertive"],#qtyMarketRiskReadOnlyStatus):not(:has([role="alert"],[aria-live="assertive"],#qtyMarketRiskReadOnlyStatus)){display:none!important}
      #page-market:has(> .qty-page-panel[data-panel="summary"][hidden]) :is(#r7DailyBriefingCard,#qtyMvR3ResearchContext,[data-testid="r411-qcal-official"]){display:none!important}
      #qtyTodayRoadPanel[data-road-compact="1"]:has([data-qty-road-market]) #qtyFcNarrativeRoad{display:none}
      .qty-road-source{padding:10px 0;margin-top:10px;border-top:1px solid #dce2e8}.qty-road-source>summary{cursor:pointer;font-weight:650}
      #qtyFourAxisOverviewV1 .qty-four-axis-sub,#qtyFourAxisOverviewV1 .qty-four-axis-boundary,#qtyFourAxisOverviewV1 .qty-four-axis-date-banner{display:none}
      #qtyFourAxisOverviewV1 .qty-four-axis-load-status{font-size:12px}
      #qtyFourAxisOverviewV1 .qty-four-axis-top{margin:4px 0 10px}
      #qtyFourAxisOverviewV1 .qty-four-axis-grid{gap:12px}
      #qtyFourAxisOverviewV1 .qty-four-axis-card{padding:12px 14px}
      #qtyFourAxisOverviewV1 .qty-four-axis-date-row{margin:3px 0;background:none;padding:0}
      #qtyFourAxisOverviewV1 .qty-axis-mini{border-top:0!important}
      #qtyFourAxisOverviewV1 .qty-compact-detail{margin-top:auto}
      .qty-quotes,.qty-session-brief{padding:14px;border:1px solid #dce2e8;border-radius:10px;margin:0 0 16px}.qty-quotes-tabs,.qty-brief-tabs{display:flex;gap:6px;overflow-x:auto}.qty-quotes-tabs button{flex:1 0 96px;text-align:left}.qty-quotes-tabs button>*{display:block}.qty-quotes-tabs strong{font-size:20px}.qty-quotes button,.qty-session-brief button{background:#f5f7fa;color:#263749;border:1px solid transparent;border-radius:7px;padding:7px 10px}.qty-quotes button[aria-pressed=true],.qty-session-brief button[aria-pressed=true]{border-color:#294c65;background:white}.qty-quote-body{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-top:14px}.qty-quote-body svg{display:block;width:100%;height:auto}.qty-session-brief h3{margin:0 0 8px}.qty-session-brief small{display:block;margin-top:10px}.qty-session-brief p{margin:5px 0}.qty-quotes small,.qty-session-brief small{color:#536579}@media(max-width:640px){.qty-quote-body{grid-template-columns:1fr}}
      #page-market:has(> .qty-page-panel[data-panel="summary"]:not([hidden])) [data-qty-mini-chart-replaced="1"]{display:none!important}
      #qtyFourAxisOverviewV1 .qty-quotes-tabs{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;overflow:visible}
      .qty-quote-region{min-width:0}.qty-quote-region-label{font-size:15px;font-weight:700;margin:0 0 5px;color:#33485a}
      .qty-quote-grid{display:grid;grid-template-columns:repeat(var(--qty-quote-columns),minmax(120px,1fr));gap:6px;overflow-x:auto;min-width:0;padding-bottom:2px}
      .qty-quote-grid button{min-width:0;width:100%;padding:8px;text-align:left;line-height:1.45}.qty-quote-grid .qty-quote-label{font-size:15px;font-weight:650;overflow-wrap:anywhere}.qty-quote-grid strong{font-size:18px;overflow-wrap:anywhere}.qty-quote-grid small{font-size:13px;overflow-wrap:anywhere}.qty-quote-spark{width:100%;height:38px;display:block}.qty-quote-body .qty-quote-spark{height:112px}
      #qtyFourAxisOverviewV1 .qty-market-close-strip{color:#33485a;font-size:14px;line-height:1.5;margin:0 0 12px}
      #qtyFourAxisOverviewV1 .qty-four-axis-legacy-toggle{margin-top:10px;font-size:14px}
      `;document.head.append(style);
    }

  }
  function render(ctx){
    const host=document.getElementById('qty-shared-market');
    if(!host||!ctx||ctx.contract!=='QTY_MARKET_CONTEXT_READ_ONLY_V1'||!ctx.domains?.market_four_axis_descriptive)return false;
    const o=mount();if(!o)return false;
    sharedStyle();paint(o,interpret(ctx),true);
    const {series,history,meta}=operationalQuoteData(ctx);
    quoteBoard(o,series,ctx,history,meta);
    if(ctx.domains?.market_funds_source)marketFundsObservation(o,ctx.domains.market_funds_source);
    fourAxisDescriptive(o,ctx.domains?.market_four_axis_descriptive);
    const top=o.querySelector('.qty-four-axis-top');if(top?.querySelector('h2'))top.querySelector('h2').textContent='시장 현황 · 4축';
    // The public host has no QTY internal detail tabs; keep metric evidence and remove unconnected controls.
    o.querySelectorAll('button[data-action="detail"],button[data-action="legacy"]').forEach(b=>b.remove());
    const status=o.querySelector('[data-field="load-status"]');if(status)status.hidden=true;
    host.hidden=false;return true;
  }
  window.QTYSharedMarket=Object.freeze({render});
})();
/* QTY clock display source SHA256 11def00af0f694cf6540f1652f72688c141bd565278d263ac168fd83e56d1d36; existing SVG functions, public host adapter. */
(function(){
'use strict';
const by = id => document.getElementById(id);
const names = {KOSPI:'코스피',SP500:'S&P 500',NASDAQCOM:'나스닥 종합',DJIA:'다우존스 산업평균'};
const clockData = {}, quotes = {}, chartErrors = {}, historyErrors = {}, historyRenderKeys = {};
const fmt = (n, digits) => n.toLocaleString('ko-KR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const signed = (n, digits) => (n>0?'+':'') + fmt(n,digits);
const pad = n => String(n).padStart(2,'0');
const kst = iso => new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit', timeZone:'Asia/Seoul', hour12:false}).format(new Date(iso));
const element = (tag, text, cls) => {
  const node = document.createElement(tag); if (text != null) node.textContent=text;
  if (cls) node.className=cls; return node;
};
const svgNode = (tag, attrs, text) => {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if(text!=null) node.textContent=text; return node;
};
function dial(seconds, color) {
  const svg=svgNode('svg',{viewBox:'0 0 100 100',class:'dial','aria-hidden':'true'});
  svg.append(svgNode('circle',{cx:50,cy:50,r:47,fill:'#163647'}));
  function point(rad,r) {return [50+r*Math.sin(rad),50-r*Math.cos(rad)];}
  for(let i=0;i<60;i++) {
    const a=i*Math.PI/30, p=point(a,i%5===0?36:41),q=point(a,44);
    svg.append(svgNode('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:i===0?'#ffb579':'#afc4ca','stroke-width':i%5===0?2:0.8}));
  }
  const end=point(-Math.min(seconds/60,59.999)*Math.PI/30,34);
  svg.append(svgNode('line',{x1:50,y1:50,x2:end[0],y2:end[1],stroke:color,'stroke-width':3,'stroke-linecap':'round'}),svgNode('circle',{cx:50,cy:50,r:3.4,fill:color}));
  return svg;
}
function plot(rows,label) {
  const W=380,H=120,L=54,R=8,T=12,B=22;
  const vals=rows.map(r=>r.close),min=Math.min(...vals),max=Math.max(...vals);
  const slack=(max-min || Math.max(max*.005,1))*.15, low=min-slack,high=max+slack;
  const x=i=>L+(W-L-R)*(rows.length===1?.5:i/(rows.length-1)), y=v=>T+(H-B-T)*(high-v)/(high-low);
  const svg=svgNode('svg',{viewBox:'0 0 380 120',role:'img','aria-label':label+' 최근 '+rows.length+'개 관측 종가',class:'graph'});
  for (const v of [high,(low+high)/2,low]) {
    svg.append(svgNode('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'#dce5e7'}),svgNode('text',{x:L-4,y:y(v)+4,'text-anchor':'end'},fmt(v,max-low<5?1:0)));
  }
  const points=rows.map((r,i)=>x(i)+','+y(r.close)).join(' ');
  svg.append(svgNode('polyline',{points,fill:'none',stroke:'#247482','stroke-width':2.3,'stroke-linejoin':'round'}));
  rows.forEach((r,i)=>{
    const dot=svgNode('circle',{cx:x(i),cy:y(r.close),r:i===rows.length-1?3.2:2.3,fill:'#247482',opacity:i===rows.length-1?1:.3});
    dot.append(svgNode('title',{},r.date+' · '+fmt(r.close,2)));svg.append(dot);
  });
  svg.append(svgNode('text',{x:L,y:H-4},rows[0].date.slice(5)),svgNode('text',{x:W-R,y:H-4,'text-anchor':'end'},rows.at(-1).date.slice(5)));
  return svg;
}
function drawChart(id, key) {
  const box=by(id), all=quotes[key]||[], n=Number(by('range').value),rows=all.slice(-n);
  if(!rows.length){box.replaceChildren(element('p',chartErrors[key]||'QTY 종가 조회 중','empty'));return;}
  const last=rows.at(-1), prev=rows.at(-2), line=element('div',null,'quote');
  line.append(element('span',fmt(last.close,2)+' '));
  if(prev){const pct=(last.close/prev.close-1)*100;line.append(element('span','전거래일 '+signed(pct,2)+'%','chg '+(pct>0?'up':pct<0?'down':'')));}
  box.replaceChildren(line,plot(rows,names[key]),element('p','종가 '+last.date+' · '+rows.length+'거래일'+(rows.length<n?' 확보':'')+' · QTY'+(last.value_state==='YAHOO_PROVISIONAL'?' · Yahoo 잠정값':last.value_state==='FRED_REFERENCE'?' · FRED 기준값':''),'foot'));
  if(chartErrors[key])box.append(element('p',chartErrors[key]+' · 직전 조회 차트','foot warning'));
}
function drawCharts(){drawChart('kospi-chart','KOSPI');drawChart('us-chart',by('us').value);}
function clockSeconds(v,ref){return Math.max(0,Math.round((ref-v)*60));}
function duration(s){return pad(Math.floor(s/60))+':'+pad(s%60);}
function historyPlot(rows,key,d,raw,box){
  const W=460,H=raw?142:200,L=57,R=12,T=15,B=29;
  const val=raw?r=>r.value:r=>clockSeconds(r.value,d.reference);
  const guide=raw?[{v:d.reference,label:'자정 기준 '+fmt(d.reference,key==='kr'?1:3),color:'#a84842'},{v:key==='kr'?12:0,label:key==='kr'?'주의 기준 12':'장기 평균 0',color:'#92733a'}]:[{v:0,label:'자정 00:00',color:'#a84842'},{v:clockSeconds(key==='kr'?12:0,d.reference),label:key==='kr'?'주의 12:00':'평균 '+duration(clockSeconds(0,d.reference)),color:'#92733a'}];
  let min=Infinity,max=-Infinity;
  for(const r of rows){const v=val(r);min=Math.min(min,v);max=Math.max(max,v);}
  for(const g of guide){min=Math.min(min,g.v);max=Math.max(max,g.v);}
  const slack=(max-min||1)*.08;
  const low=raw?min-slack:0, high=raw?max+slack:Math.max(60,max+slack);
  const y=v=>T+(H-T-B)*(raw?(high-v)/(high-low):(v-low)/(high-low));
  const start=rows[0].t,end=rows.at(-1).t,x=t=>L+(W-L-R)*(end===start?.5:(t-start)/(end-start));
  const label=raw?v=>fmt(v,key==='kr'?1:2):v=>duration(Math.max(0,Math.round(v)));
  const svg=svgNode('svg',{viewBox:`0 0 ${W} ${H}`,class:'history-graph',role:'img','aria-label':(key==='kr'?'한국 ':'글로벌 ')+(raw?'원천 금융스트레스지수':'자정까지 남은 시간')+' '+rows[0].date+' ~ '+rows.at(-1).date,'data-count':rows.length,'data-start':rows[0].date,'data-end':rows.at(-1).date,'data-last-value':val(rows.at(-1))});
  for(const v of [low,(low+high)/2,high]){svg.append(svgNode('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'#e1e7e9'}),svgNode('text',{x:L-5,y:y(v)+4,'text-anchor':'end'},label(v)));}
  for(const g of guide){svg.append(svgNode('line',{x1:L,x2:W-R,y1:y(g.v),y2:y(g.v),stroke:g.color,'stroke-width':1.3,class:'threshold','data-reference':g.v}));}
  svg.append(svgNode('polyline',{points:rows.map(r=>`${x(r.t).toFixed(3)},${y(val(r)).toFixed(3)}`).join(' '),fill:'none',stroke:'#247482','stroke-width':1.8,'stroke-linejoin':'round'}));
  const last=rows.at(-1);const dot=svgNode('circle',{cx:x(last.t),cy:y(val(last)),r:3.6,fill:'#247482'});dot.append(svgNode('title',{},last.date+' · '+label(val(last))));svg.append(dot);
  svg.append(svgNode('text',{x:L,y:H-7},rows[0].date),svgNode('text',{x:W-R,y:H-7,'text-anchor':'end'},last.date));
  const caption=element('p',last.date+' · '+(raw?fmt(last.value,key==='kr'?1:3):duration(val(last))),'history-cursor');caption.setAttribute('aria-live','off');
  const cursor=svgNode('line',{x1:0,x2:0,y1:T,y2:H-B,stroke:'#82949c','stroke-dasharray':'2 3',visibility:'hidden','pointer-events':'none'});svg.append(cursor);
  svg.addEventListener('pointermove',e=>{
    const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const a=p.matrixTransform(svg.getScreenCTM().inverse());
    if(a.x<L||a.x>W-R)return;const t=start+(end-start)*(a.x-L)/(W-R-L);let l=0,r=rows.length-1;
    while(l<r){const m=(l+r)>>1;if(rows[m].t<t)l=m+1;else r=m;}
    if(l>0&&Math.abs(rows[l-1].t-t)<Math.abs(rows[l].t-t))l--;const q=rows[l];
    cursor.setAttribute('x1',x(q.t));cursor.setAttribute('x2',x(q.t));cursor.setAttribute('visibility','visible');caption.textContent=q.date+' · '+(raw?fmt(q.value,key==='kr'?1:3):duration(val(q)));
  });
  svg.addEventListener('pointerleave',()=>{cursor.setAttribute('visibility','hidden');caption.textContent=last.date+' · '+(raw?fmt(last.value,key==='kr'?1:3):duration(val(last)));});
  const legend=element('div',null,'history-legend');for(const g of guide){const tag=element('span',g.label);tag.style.setProperty('--mark',g.color);legend.append(tag);}legend.append(element('span','최신 관측','current-point'));
  box.append(svg,legend,caption,element('p',rows[0].date+' ~ '+last.date+' · '+rows.length.toLocaleString('ko-KR')+'개 실제 관측','history-range-note'));
}

function render(ctx){
 const host=by('qtyi-crisis-clock');if(!host||!ctx?.crisis_clock_public)return false;
 const d=ctx.crisis_clock_public;
 const root=element('div',null,'qty-clock-public-panel');root.id='qty-clock-public-panel';
 const head=element('header');head.append(element('h2','금융위기 시계'),element('p','자정에 가까울수록 각 시장의 금융 스트레스가 해당 기준에 가깝습니다.','meta'));root.append(head);
 const pair=element('section',null,'pair clocks');
 for(const key of ['kr','global']){
   const x=d[key],kr=key==='kr',box=element('article'),h=element('div',null,'clock-head');box.append(h);h.append(element('h3',kr?'한국':'글로벌'),element('span',kr?'한국은행 · 월별':'OFR · 일별'));
   if(!x||!Number.isSafeInteger(x.remaining_seconds)||x.remaining_seconds<0){box.append(element('p','관측자료 미확인','empty'));pair.append(box);continue;}
   const n=x.remaining_seconds,text=element('div'),block=element('div',null,'clock-data');
   text.append(element('span','자정까지 · 분/초','meta'),element('strong',duration(n),'time'),element('span',x.label,'state '+(n===0?'hot':x.near?'warm':'calm')));block.append(dial(n,n===0?'#ff9789':x.near?'#ffc47f':'#b1e0c6'),text);
   box.append(block,element('p','관측 '+x.as_of+' · '+(x.status==='cached_error'?'원천 조회 실패 · 직전 관측 유지':x.status==='seed'?'설치본 관측 · 확인 대기':'QTY 공개 발행 자료'),'meta'));
   if(Number.isSafeInteger(x.change_seconds))box.append(element('p',x.change_seconds===0?'직전 관측 대비 변화 없음':`직전 관측 대비 ${Math.abs(x.change_seconds)}초 ${x.change_seconds<0?'자정에 접근':'자정에서 멀어짐'}`,'move'));
   if(x.last_success)box.append(element('p','원천 확인 '+kst(x.last_success)+' KST','status'));
   const a=element('a',kr?'한국은행 원천 지표':'OFR 원천 지표');a.href=kr?'https://snapshot.bok.or.kr/dashboard/A6':'https://www.financialresearch.gov/financial-stress-index/';a.target='_blank';a.rel='noopener noreferrer';box.append(a);pair.append(box);
 }
 root.append(pair);
 const chart=element('section',null,'market'),ch=element('div',null,'chart-head');ch.append(element('h3','한·미 지수'));chart.append(ch);
 const range=element('select');range.id='range';for(const n of [20]){const op=element('option','최근 '+n+'거래일');op.value=n;range.append(op)}ch.append(range);
 const indices=element('div',null,'pair indices'),k=element('article'),u=element('article'),kb=element('div'),ub=element('div');kb.id='kospi-chart';ub.id='us-chart';k.append(element('h3','코스피'),kb);
 const sel=element('select');sel.id='us';sel.setAttribute('aria-label','미국 지수 선택');for(const key of ['SP500','NASDAQCOM','DJIA']){const op=element('option',names[key]);op.value=key;sel.append(op)}u.append(sel,ub);indices.append(k,u);chart.append(indices);root.append(chart);
 const global=d.global;
 if(global?.history?.length>=2){const hist=element('section',null,'history-block');hist.append(element('h3','금융위기 시계 · 과거 추세'),element('p','공개 범위: 글로벌 최근 '+global.history.length+'개 관측. 한국은행 원자료·이력은 공개하지 않습니다.','meta'));const rows=global.history.map(r=>({date:r[0],value:r[1],t:Date.parse(r[0]+'T00:00:00Z')}));historyPlot(rows,'global',{reference:global.reference},false,hist);root.append(hist);}
 root.append(element('p','금융위기 발생 시각·확률 또는 매매 신호가 아닙니다. 한국은행 원자료와 미승인 이력은 재배포하지 않습니다.','meta'));
 host.replaceChildren(root);
 const group=ctx.domains?.market_index_quotes;
 for(const key of Object.keys(names)){const q=key==='KOSPI'?group?.indices?.[key]:group?.operational_us_indices?.[key];quotes[key]=Array.isArray(q?.rows)?q.rows:[];if(q?.freshness&&q.freshness.status!=='CURRENT_OBSERVED_SESSION')chartErrors[key]='최근 거래일 자료 대기 또는 확인 필요';else delete chartErrors[key];}
 range.onchange=drawCharts;sel.onchange=drawCharts;drawCharts();return true;
}
window.QTYSharedClock=Object.freeze({render});
})();
