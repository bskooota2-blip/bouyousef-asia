/* Thailand: unified modal search, live catalog data from the existing city pages. */
(function(){
'use strict';
const cities={bangkok:['بانكوك','Bangkok','กรุงเทพมหานคร'],chiangmai:['شيانغ ماي','Chiang Mai','เชียงใหม่'],pattaya:['باتايا','Pattaya','พัทยา'],phuket:['بوكيت','Phuket','ภูเก็ต'],krabi:['كرابي','Krabi','กระบี่'],huahin:['هوا هين','Hua Hin','หัวหิน'],kohsamui:['كوه ساموي','Koh Samui','เกาะสมุย']};
const cats={'الأسواق':'markets','المجمعات التجارية':'malls','المطاعم':'restaurants','الكافيهات':'cafes','السياحة والمعالم':'sights','الفنادق':'hotels','المواصلات':'transit','المساجد':'mosques','الصحة':'health','المستشفيات':'health','العيادات':'health','العلاج الطبيعي':'health','الطب التايلندي والبديل':'health','السبا والمساج':'health'};
const slug=location.pathname.split('/').pop().replace(/\.html$/i,'');
const current=Object.hasOwn(cities,slug)?slug:null;
const normal=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\p{P}\p{S}]+/gu,' ').replace(/\s+/g,' ').trim();
const text=v=>String(v??'').trim();
const stable=p=>[p.cat,p.en,p.address].map(v=>text(v).toLowerCase()).join('|');
function parseCatalog(html){
 const match=/\bconst\s+places\s*=\s*\[/.exec(html);
 if(!match)throw Error('No catalog');
 const start=match.index+match[0].length-1;
 let depth=0,quoted=false,escaped=false,end=-1;
 for(let i=start;i<html.length;i++){
  const ch=html[i];
  if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}
  if(ch==='"'){quoted=true;continue;}
  if(ch==='[')depth++;
  if(ch===']'&&--depth===0){end=i+1;break;}
 }
 if(end<0)throw Error('Incomplete catalog');
 const rows=JSON.parse(html.slice(start,end));
 if(!Array.isArray(rows))throw Error('Invalid catalog');
 return rows;
}
const cache=new Map();
async function loadCity(city){
 if(cache.has(city))return cache.get(city);
 const promise=(async()=>{
  if(city===current&&typeof places!=='undefined'&&Array.isArray(places))return places;
  const res=await fetch(city+'.html',{cache:'no-cache',credentials:'same-origin'});
  if(!res.ok)throw Error('Catalog unavailable');
  return parseCatalog(await res.text());
 })();
 cache.set(city,promise);
 try{return await promise}catch(err){cache.delete(city);throw err}
}
function entries(rows,city,all){
 const loc=cities[city];
 const seen=new Set();
 const records=[];
 if(all)records.push({type:'city',city,ar:loc[0],en:loc[1],th:loc[2],hay:normal(loc.join(' '))});
 for(const p of rows){
  const section=cats[p.cat];
  if(!section||!p.ar||!p.en)continue;
  const key=stable(p);
  if(seen.has(key))continue;
  seen.add(key);
  const extra=city===current&&typeof window.BY172?.words==='function'&&typeof by172Key==='function'?window.BY172.words(by172Key(key)):'';
  const hay=normal([p.ar,p.en,p.th,p.cat,p.address,p.note,p.aliases,p.cuisine,p.tags,p.area,p.mall,p.hotel,p.healthGroup,p.sightGroup,loc.join(' '),extra].filter(Boolean).join(' '));
  records.push({type:'place',city,section,key,ar:p.ar,en:p.en,th:p.th,cat:p.cat,note:p.note,hay});
 }
 if(all)for(const category of new Set(records.filter(r=>r.type==='place').map(r=>r.cat))){
  records.push({type:'section',city,section:cats[category],ar:category,cat:category,hay:normal([category,...loc].join(' '))});
 }
 return records;
}
function search(rows,q){
 const v=normal(q),tokens=v.split(' ').filter(Boolean);
 if(!tokens.length)return [];
 const rank=r=>{const name=normal([r.ar,r.en,r.th].filter(Boolean).join(' '));return (normal(r.ar)===v||normal(r.en)===v||normal(r.th)===v?100:0)+(name.includes(v)?35:0)+tokens.filter(t=>name.includes(t)).length*5+(r.type==='place'?3:0)};
 return rows.filter(r=>tokens.every(t=>r.hay.includes(t))).sort((a,b)=>rank(b)-rank(a));
}
function reveal(key,section){
 const target=[...document.querySelectorAll('.place[data-place-key]')].find(c=>c.dataset.placeKey===key);
 if(!target)return false;
 const sectionEl=target.closest('.dir-section');
 if(!sectionEl||typeof selectCategory!=='function'||typeof applyFilters!=='function')return false;
 const info=document.getElementById('by107-tile');
 if(info?.getAttribute('aria-pressed')==='true')info.click();
 document.getElementById('directory').hidden=false;
 const cat=sectionEl.id||section;
 if(typeof by170Chosen!=='undefined')by170Chosen.delete(cat);
 if(typeof by172Chosen!=='undefined')by172Chosen.delete(cat);
 sectionEl.querySelectorAll('.by170-filter,.by172-filter').forEach(b=>b.setAttribute('aria-pressed','false'));
 selectCategory(cat,false);
 if(typeof shownLimits!=='undefined')shownLimits[cat]=sectionEl.querySelectorAll('.place').length;
 applyFilters();
 target.classList.add('byTHSearchHighlight');
 target.setAttribute('tabindex','-1');
 requestAnimationFrame(()=>{target.scrollIntoView({block:'center',behavior:'smooth'});target.focus({preventScroll:true})});
 setTimeout(()=>target.classList.remove('byTHSearchHighlight'),5000);
 return true;
}
function destination(r){
 const url=new URL(r.city+'.html',location.href);
 if(r.type==='place')url.searchParams.set('place',r.key);
 if(r.section)url.hash=r.section;
 return url.href;
}
window.BYTH_SEARCH={parseCatalog,entries,search,destination};
function boot(){
 if(document.getElementById('byTHSearchDialog'))return;
 const dialog=document.createElement('dialog');
 dialog.id='byTHSearchDialog';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','byTHSearchHeading');
 dialog.innerHTML='<header class="byTHSearchHead"><h2 id="byTHSearchHeading"></h2><button type="button" id="byTHSearchClose" aria-label="إغلاق البحث">✕</button></header><form id="byTHSearchForm" role="search"><input type="search" id="byTHSearchInput" autocomplete="off" aria-label="كلمة البحث" placeholder="ابحث باللغات الثلاث..." dir="auto"><button type="submit">بحث</button></form><p id="byTHSearchCount" role="status" aria-live="polite"></p><div id="byTHSearchResults" role="region" aria-label="نتائج البحث"></div>';
 document.body.append(dialog);
 const field=dialog.querySelector('input'),head=dialog.querySelector('h2'),count=dialog.querySelector('#byTHSearchCount'),results=dialog.querySelector('#byTHSearchResults');
 let scope=null,prior=null,serial=0,limit=150;
 const el=(tag,cls,value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value)node.textContent=value;return node};
 function close(){if(dialog.open)dialog.close()}
 dialog.addEventListener('close',()=>{serial++;document.body.classList.remove('byTHSearchOpen');if(prior?.isConnected)prior.focus({preventScroll:true});prior=null});
 dialog.querySelector('#byTHSearchClose').addEventListener('click',close);
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()});
 function jump(r){
  prior=null;
  close();
  if(r.city===current&&r.type==='place'&&reveal(r.key,r.section))return;
  if(r.city===current&&r.type==='section'&&typeof selectCategory==='function'){selectCategory(r.section);return;}
  location.href=destination(r);
 }
 async function render(reset=true){
  if(reset)limit=150;
  const version=++serial,q=field.value.trim(),oldScroll=reset?0:results.scrollTop;
  results.replaceChildren();results.scrollTop=0;
  if(!normal(q)){count.textContent='اكتب كلمة للبحث في المدن والأماكن والمطاعم والفنادق وغيرها.';return;}
  count.textContent='جاري البحث…';
  const keys=scope?[scope]:Object.keys(cities);
  const loaded=await Promise.allSettled(keys.map(async city=>entries(await loadCity(city),city,!scope)));
  if(!dialog.open||version!==serial)return;
  const failed=loaded.filter(x=>x.status==='rejected').length;
  const matches=search(loaded.flatMap(x=>x.status==='fulfilled'?x.value:[]),q);
  count.textContent='عدد النتائج: '+matches.length+(failed?' — تعذر تحميل '+failed+' من المدن، النتائج المتاحة فقط':'')+(matches.length>limit?' — تُعرض أول '+limit+' نتيجة':'');
  if(!matches.length){results.append(el('div','byTHSearchEmpty',failed?'لم تظهر نتائج في البيانات المتاحة. حاول مجددًا عند الاتصال بالإنترنت.':'لا توجد نتائج مطابقة. جرّب كلمة بالعربية أو الإنجليزية أو التايلندية.'));return;}
  const frag=document.createDocumentFragment();
  matches.slice(0,limit).forEach(r=>{
   const card=el('article','byTHSearchResult'),body=el('div','byTHSearchResultMain');
   body.append(el('strong','',r.ar),el('small','',cities[r.city][0]+' — '+(r.type==='city'?'المدن':r.type==='section'?'الأقسام':r.cat)));
   if(r.en&&r.en!==r.ar)body.append(el('small','',r.en));
   if(r.th&&r.th!==r.en&&r.th!==r.ar)body.append(el('small','',r.th));
   if(r.note)body.append(el('p','',text(r.note).slice(0,160)));
   const go=el('button','',r.type==='place'?'الانتقال إلى الموقع':'الانتقال');go.type='button';go.addEventListener('click',()=>jump(r));
   card.append(body,go);frag.append(card);
  });
  if(matches.length>limit){const more=el('button','byTHSearchMore','عرض المزيد من النتائج');more.type='button';more.addEventListener('click',()=>{limit+=150;render(false)});frag.append(more)}
  results.append(frag);results.scrollTop=oldScroll;
 }
 function open(which,value){
  if(document.documentElement.classList.contains('by071-lock-pending'))return;
  scope=which;
  head.textContent=scope?'🔎 بحث في أماكن '+cities[scope][0]:'🔎 بحث في جميع المدن والأقسام';
  if(!dialog.open){
   prior=document.activeElement;
   document.body.classList.add('byTHSearchOpen');
   dialog.showModal();
  }
  field.value=value??'';field.focus();render();
 }
 dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();render()});
 field.addEventListener('input',()=>render());
 // Capture before legacy handlers, including nav forms added dynamically by existing scripts.
 document.addEventListener('click',e=>{
  const btn=e.target.closest('#by4-search-fab');
  if(!btn)return;
  e.preventDefault();e.stopImmediatePropagation();open(null,'');
 },true);
 document.addEventListener('submit',e=>{
  const form=e.target;
  if(!form.matches('#by4-local-search,.by146-search,#by149-search,.by128-country-search,#by4-search-form'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const value=form.querySelector('input')?.value||'';
  open(form.matches('.by128-country-search,#by4-search-form')?null:current,value);
 },true);
 document.addEventListener('input',e=>{
  if(e.isTrusted&&e.target.matches('.by146-search input,#by149-query,#by4-local-query'))e.stopImmediatePropagation();
 },true);
 const target=new URLSearchParams(location.search).get('place');
 if(target&&current){
  const goToTarget=()=>{
   if(!reveal(target,location.hash.slice(1))){
    const title=target.split('|')[1];if(title){const box=document.getElementById('search');if(box){box.value=title;box.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('directory')?.scrollIntoView({block:'start'});}}
   }
  };
  if(document.documentElement.classList.contains('by071-lock-pending')){
   document.addEventListener('by071-session-verified',e=>{if(e.detail?.authenticated)goToTarget()},{once:true});
  }else goToTarget();
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
