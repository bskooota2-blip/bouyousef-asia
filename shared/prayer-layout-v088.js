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
const style=document.createElement('style');style.textContent=".byUnifiedCompass .compass{direction:ltr;position:relative;width:94px;height:94px;flex-shrink:0;border:5px solid #caa256;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff 20%,#d8efff 100%);box-shadow:0 3px 12px #116a9c2b,inset 0 0 0 2px #fff}\n.byUnifiedCompass .compass-n,.byUnifiedCompass .compass-e,.byUnifiedCompass .compass-s,.byUnifiedCompass .compass-w{position:absolute;font-weight:900;font-size:11px;color:#0a4a80;line-height:1}.byUnifiedCompass .compass-n{top:3px;left:50%;transform:translateX(-50%);color:#c23c3c}.byUnifiedCompass .compass-s{bottom:3px;left:50%;transform:translateX(-50%)}.byUnifiedCompass .compass-e{right:5px;top:50%;transform:translateY(-50%)}.byUnifiedCompass .compass-w{left:5px;top:50%;transform:translateY(-50%)}\n.byUnifiedCompass .compass-needle{position:absolute;top:50%;left:50%;display:block;width:70px;height:70px;margin:-35px 0 0 -35px;text-align:center;font-size:40px;line-height:70px;color:#c33b34;text-shadow:0 1px 2px #fff;transform:rotate(-90deg);transition:transform .25s}\n.byUnifiedCompass .compass-hub{position:absolute;width:10px;height:10px;background:#0d5791;border:2px solid white;border-radius:50%;top:50%;left:50%;transform:translate(-50%,-50%)}\n.byUnifiedCompass .compass{width:88px!important;height:88px!important;margin:auto!important;box-sizing:border-box}.byUnifiedCompass{direction:ltr;width:100%;display:flex;justify-content:center}.byUnifiedCompass .compass-needle{width:70px!important;height:70px!important;margin:-35px 0 0 -35px!important}";document.head.append(style);
let heading=null, listening=false, timer;
const cards=new Map();
function draw(card,state){
 const b=parseFloat(state.degree.textContent);if(!Number.isFinite(b))return;
 const a=b*Math.PI/180, dial=state.marker.parentElement,r=Math.max(15,dial.clientWidth/2-13);state.marker.style.left=(dial.clientWidth/2+r*Math.sin(a))+'px';state.marker.style.top=(dial.clientHeight/2-r*Math.cos(a))+'px';state.marker.style.transform='translate(-50%,-50%)';state.arrow.style.transform='rotate('+((heading??0)-90)+'deg)';
}
function scan(){document.querySelectorAll(selector).forEach(card=>{
 if(cards.has(card)||card.closest('[hidden]'))return;
 const degree=Array.from(card.querySelectorAll('#hk-v032-bearing,#mc-v040-qibla,.direction,.by4-degree,strong,b,span,div')).find(e=>/^\s*\d+(?:\.\d+)?\s*°\s*$/.test(e.textContent));
 if(!degree)return;
 const old=card.querySelector('.hk-v032-dial,.mc-v040-dial,.by4-dial,.by1073-direction-dial,.compass');
 const host=document.createElement('div');host.style.cssText='width:84px;max-width:100%;margin:2px auto;direction:ltr';
 host.className='byUnifiedCompass';host.innerHTML="<div aria-label=\"بوصلة اتجاه القبلة؛ رمز الكعبة يشير إلى الاتجاه\" class=\"compass\"><span class=\"compass-n\">ش</span><span class=\"compass-e\">ق</span><span class=\"compass-w\">غ</span><span class=\"compass-s\">ج</span><span aria-hidden=\"true\" class=\"compass-needle\" data-arrow style=\"direction:ltr\"><svg viewBox=\"0 0 70 70\" width=\"100%\" height=\"100%\" aria-hidden=\"true\" style=\"display:block\"><path d=\"M65 35 L35 27 L35 43 Z\" fill=\"#c62828\"/></svg></span><span data-kaaba style=\"position:absolute;left:50%;top:50%;font-size:20px;line-height:1;z-index:3;pointer-events:none\">🕋</span><span class=\"compass-hub\"></span></div>";
 if(old){old.style.setProperty('display','none','important');old.after(host)}else card.prepend(host);
 const btn=document.createElement('button');btn.type='button';btn.textContent='تفعيل البوصلة';btn.style.cssText='font:inherit;font-size:11px;padding:3px 6px;border:1px solid #70b8ed;border-radius:6px;background:white;color:#083766;cursor:pointer';
 const status=document.createElement('div');status.style.cssText='font-size:10px;line-height:1.2';status.textContent='اتجاه جغرافي • فعّل المستشعر';status.setAttribute('role','status');
 card.querySelectorAll('.by4-qibla-enable,.by4-qibla-status').forEach(e=>e.style.setProperty('display','none','important'));card.append(btn,status);card.style.setProperty('height','auto','important');card.style.setProperty('max-height','none','important');
 const state={degree,marker:host.querySelector('[data-kaaba]'),arrow:host.querySelector('[data-arrow]'),status};cards.set(card,state);btn.onclick=enable;draw(card,state);
 });for(const [card,state] of cards)draw(card,state);}
 function say(s){for(const state of cards.values())state.status.textContent=s;}
 function read(e){let h;if(Number.isFinite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0)h=e.webkitCompassHeading;else if((e.absolute===true||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha))h=360-e.alpha;else return;heading=(h+(screen.orientation?.angle??window.orientation??0)+360)%360;clearTimeout(timer);timer=setTimeout(()=>{heading=null;scan();say('انقطعت بيانات الاتجاه؛ أعد التفعيل')},12000);scan();say('بوصلة حية تقريبية');}
 async function enable(){try{if(!window.isSecureContext||!window.DeviceOrientationEvent)throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){say('لم يتم السماح بالمستشعر');return;}if(!listening){window.addEventListener('deviceorientationabsolute',read);window.addEventListener('deviceorientation',read);listening=true;}heading=null;scan();say('بانتظار اتجاه الهاتف');clearTimeout(timer);timer=setTimeout(()=>say('لم تصل بيانات الاتجاه؛ تحقق من الصلاحيات'),10000);}catch(e){say('المستشعر غير متاح في هذا المتصفح');}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();setInterval(scan,1500);
})();
