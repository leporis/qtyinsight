/* Read the QTY-produced public file. No data generation or calculation. */
(()=>{'use strict';
let pending=null;
async function load(){
 if(pending)return pending;
 pending=(async()=>{
  const r=await fetch(new URL('publication-current.json',document.baseURI).href,{credentials:'same-origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(r.status===404)return null;if(!r.ok)throw Error('READ_FAILED');
  const b=await r.json();
  if(b?.schema!=='QTY_INSIGHT_PUBLIC_DATA_BUNDLE_V1'||b.publication_approved!==true||!b.publications||typeof b.publications!=='object')throw Error('BAD_PUBLICATION');
  return b.publications;
 })();
 try{return await pending}finally{pending=null}
}
window.QTYInsightCurrent=Object.freeze({read:async key=>(await load())?.[key]??null});
})();
