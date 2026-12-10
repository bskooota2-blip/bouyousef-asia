/* V088 – apply a consistent city selector; preserve existing prayer/compass scripts. */
(function(){'use strict';
  const conf=window.BY051_PAGE||{};
  if(!conf.kind)return;
  const pages=['thailand','malaysia','hong-kong','macau'];
  if(!pages.includes(conf.country))return;
  function addPicker(target, label){
    if(!target||target.querySelector('.by088-select'))return;
    const dropdown=document.createElement('select');
    dropdown.className='by088-select';dropdown.setAttribute('aria-label','اختيار المدينة أو المنطقة');
    const current=location.pathname.split('/').pop()||'index.html';
    const add=(name,href)=>{let op=document.createElement('option');op.textContent=name;op.value=href;
      if(href===current)op.selected=true;dropdown.appendChild(op)};
    const mainName=conf.country==='hong-kong'?'هونغ كونغ':conf.country==='macau'?'مكاو':conf.country==='malaysia'?'ماليزيا':'تايلند';
    add(mainName,'index.html');
    (conf.places||[]).forEach(p=>{if(p&&p.label&&p.href&&!dropdown.querySelector('option[value="'+CSS.escape(p.href)+'"]'))add(p.label,p.href)});
    if(current!=='index.html'&&!Array.from(dropdown.options).some(x=>x.value===current)){
      const selected=document.querySelector('#selectedCityTitle')?.textContent?.trim()||label||'المدينة الحالية';
      add(selected,current);
    }
    dropdown.value=current;
    dropdown.addEventListener('change',()=>{if(dropdown.value&&dropdown.value!==current)location.href=dropdown.value});
    const caption=document.createElement('label');caption.className='by088-select-label';caption.textContent='📍 اختيار المدينة / المنطقة';
    target.append(caption,dropdown);
  }
  function apply(){
    // Thailand / Malaysia city overviews already contain the live city, compass and six prayer times.
    const city=document.querySelector('.gz-overview.by4-prayer>.city-banner');
    if(city){
      const title=city.querySelector('h1')?.textContent?.trim()||'';
      addPicker(city,title);
    }
    // Hong Kong / Macau region pages create the prayer section using the common v052 script.
    const region=document.querySelector('.by052-live-widget .by052-prayer-grid');
    if(region&&!region.querySelector('.by088-region-city')){
      const panel=document.createElement('div');panel.className='by088-region-city';
      region.appendChild(panel);addPicker(panel,'');
      const compass=region.querySelector('.by052-qibla');
      if(compass)compass.setAttribute('aria-label','البوصلة واتجاه القبلة');
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
})();

/* Unified live Qibla dial */
(function(){
const selector='.hk-v032-compass,.mc-v040-compass,.gz-qibla-panel .qibla,.gz-qibla-panel .by4-compass,.by052-qibla';
let heading=null, listening=false, timer;
const cards=new Map();
function draw(card,state){
 const b=parseFloat(state.degree.textContent);if(!Number.isFinite(b))return;
 const a=b*Math.PI/180;state.marker.setAttribute('x',String(50+34*Math.sin(a)));state.marker.setAttribute('y',String(50-34*Math.cos(a)+5));
 state.arrow.setAttribute('transform','rotate('+(heading??0)+' 50 50)');state.arrow.style.visibility=heading===null?'hidden':'visible';
}
function scan(){document.querySelectorAll(selector).forEach(card=>{
 if(cards.has(card)||card.closest('[hidden]'))return;
 const degree=card.querySelector('#hk-v032-bearing,#mc-v040-qibla,.direction,strong:not(:first-child),.by4-degree')||Array.from(card.querySelectorAll('strong,b,span,div')).find(e=>/^\s*\d+(?:\.\d+)?\s*°\s*$/.test(e.textContent));
 if(!degree)return;
 const old=card.querySelector('.hk-v032-dial,.mc-v040-dial,.by4-dial,.by1073-direction-dial,.compass');
 const host=document.createElement('div');host.style.cssText='width:84px;max-width:100%;margin:2px auto;direction:ltr';
 host.innerHTML='<svg viewBox="0 0 100 100" width="100%" style="display:block"><circle cx="50" cy="50" r="46" fill="#f0f8ff" stroke="#caa256" stroke-width="5"/><g font-size="10" fill="#17466b" text-anchor="middle"><text x="50" y="15">ش</text><text x="87" y="54">ق</text><text x="50" y="92">ج</text><text x="13" y="54">غ</text></g><path data-arrow d="M50 19 L56 50 L44 50 Z" fill="#c62828"/><circle cx="50" cy="50" r="3" fill="#17466b"/><text data-kaaba font-size="17" text-anchor="middle">🕋</text></svg>';
 if(old){old.style.setProperty('display','none','important');old.after(host)}else card.prepend(host);
 const btn=document.createElement('button');btn.type='button';btn.textContent='↻ تفعيل / تحديث البوصلة';btn.style.cssText='font:inherit;font-size:11px;padding:3px 6px;border:1px solid #70b8ed;border-radius:6px;background:white;color:#083766;cursor:pointer';
 const status=document.createElement('div');status.style.cssText='font-size:10px;line-height:1.2';status.textContent='اتجاه جغرافي • فعّل المستشعر';status.setAttribute('role','status');
 card.append(btn,status);card.style.setProperty('height','auto','important');card.style.setProperty('max-height','none','important');
 const state={degree,marker:host.querySelector('[data-kaaba]'),arrow:host.querySelector('[data-arrow]'),status};cards.set(card,state);btn.onclick=enable;draw(card,state);
 });for(const [card,state] of cards)draw(card,state);}
 function say(s){for(const state of cards.values())state.status.textContent=s;}
 function read(e){let h;if(Number.isFinite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0)h=e.webkitCompassHeading;else if((e.absolute===true||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha))h=360-e.alpha;else return;heading=(h+(screen.orientation?.angle??window.orientation??0)+360)%360;clearTimeout(timer);timer=setTimeout(()=>{heading=null;scan();say('انقطعت بيانات الاتجاه؛ أعد التفعيل')},12000);scan();say('بوصلة حية تقريبية');}
 async function enable(){try{if(!window.isSecureContext||!window.DeviceOrientationEvent)throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){say('لم يتم السماح بالمستشعر');return;}if(!listening){window.addEventListener('deviceorientationabsolute',read);window.addEventListener('deviceorientation',read);listening=true;}heading=null;scan();say('بانتظار اتجاه الهاتف');clearTimeout(timer);timer=setTimeout(()=>say('لم تصل بيانات الاتجاه؛ تحقق من الصلاحيات'),10000);}catch(e){say('المستشعر غير متاح في هذا المتصفح');}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();setInterval(scan,1500);
})();
