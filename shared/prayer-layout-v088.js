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

/* V178 – one fixed geographic dial (as in China), with a live phone-heading needle. */
(function(){
'use strict';
if(window.BY178_QIBLA||window.BY177_QIBLA)return;
window.BY178_QIBLA=true;
const selector='.by4-compass,.hk-v032-compass,.mc-v040-compass,.gz-qibla-panel .qibla,.by052-qibla,.by177-city-qibla';
const norm=n=>((n%360)+360)%360;
const bearing=(lat,lon)=>{const r=Math.PI/180,p=lat*r,d=(39.8262-lon)*r;return norm(Math.atan2(Math.sin(d),Math.cos(p)*Math.tan(21.4225*r)-Math.sin(p)*Math.cos(d))/r);};
const style=document.createElement('style');
style.textContent=`
.by177-qibla-active{height:auto!important;max-height:none!important;min-width:0;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;direction:rtl!important;text-align:center!important}
.by177-dial{direction:ltr;position:relative;width:88px;height:88px;box-sizing:border-box;border:4px solid #cba35b;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff 20%,#d8efff 100%);box-shadow:0 3px 12px #116a9c2b;flex:none;margin:3px auto}
.by177-dial .by177-n,.by177-dial .by177-e,.by177-dial .by177-s,.by177-dial .by177-w{position:absolute;font:900 10px/1 Tahoma,Arial,sans-serif;color:#0a4a80}
.by177-n{top:2px;left:50%;transform:translateX(-50%);color:#c62828!important}.by177-s{bottom:2px;left:50%;transform:translateX(-50%)}.by177-e{right:3px;top:50%;transform:translateY(-50%)}.by177-w{left:3px;top:50%;transform:translateY(-50%)}
.by177-arrow{position:absolute;width:70px;height:70px;left:50%;top:50%;margin:-35px 0 0 -35px;transform:rotate(-90deg);opacity:.35;pointer-events:none}
.by177-arrow svg{display:block;width:100%;height:100%}.by177-kaaba{position:absolute;transform:translate(-50%,-50%);font-size:17px;line-height:1;z-index:3;pointer-events:none}
.by177-controls{display:flex;flex-direction:column;align-items:center;gap:3px;width:100%;min-width:0;direction:rtl}
.by177-controls button{font:700 12px/1.4 Tahoma,Arial,sans-serif;padding:5px 9px;border:1px solid #70b8ed;border-radius:8px;background:#fff;color:#083766;cursor:pointer}
.by177-status{font:400 11px/1.4 Tahoma,Arial,sans-serif;color:#315a78;overflow-wrap:anywhere;max-width:100%}\n.by178-reading{font:700 11px/1.4 Tahoma,Arial,sans-serif;color:#165079;text-align:center;min-height:16px}.by178-version{font:400 10px/1.4 Tahoma,Arial,sans-serif;color:#57758a}.by178-aligned{color:#0c7739!important}.by177-controls button{background:#0b4c88!important;color:#fff!important;min-height:32px!important}
.by177-city-qibla{padding:12px;border:1px solid #cba35b;background:#f1faff;border-radius:16px;color:#083766;min-height:175px}
.by177-city-qibla strong{font-size:22px;direction:ltr}
`;
document.head.append(style);
let heading=null,active=false,timer=0,lastAbsolute=0,attempt=0,angle=null;
let message='اتجاه القبلة من الشمال الجغرافي';
const cards=new Map();
function say(s){message=s;for(const state of cards.values()){state.status.textContent=s;state.button.textContent=active?'↻ تحديث البوصلة':'🧭 تشغيل البوصلة';}}
function getDegree(card){return [...card.querySelectorAll('#by4-bearing,#hk-v032-bearing,#mc-v040-qibla,.direction,.by4-degree,strong,b,span,div')].find(e=>/^\s*\d+(?:\.\d+)?\s*°\s*$/.test(e.textContent));}
function draw(state){const b=parseFloat(state.degree.textContent);if(!Number.isFinite(b))return;const a=b*Math.PI/180;state.marker.style.left=(50+36*Math.sin(a))+'%';state.marker.style.top=(50-36*Math.cos(a))+'%';state.arrow.style.transform='rotate('+((angle??0)-90)+'deg)';state.arrow.style.opacity=heading===null?'.35':'1';if(heading===null){state.reading.textContent='اتجاه الهاتف: —';state.reading.classList.remove('by178-aligned');}else{const delta=norm(b-heading+180)-180;const aligned=Math.abs(delta)<=5;state.reading.textContent=aligned?'✓ باتجاه القبلة':'اتجاه الهاتف: '+Math.round(heading)%360+'° • '+(delta>0?'يمين ':'يسار ')+Math.round(Math.abs(delta))+'°';state.reading.classList.toggle('by178-aligned',aligned);}}
function scan(){
 for(const [card,state] of cards){if(!card.isConnected||!card.contains(state.degree)||!card.contains(state.host)){cards.delete(card);state.host.remove();state.controls.remove();}}
 for(const card of document.querySelectorAll(selector)){
  if(card.closest('[hidden]'))continue;
  if(cards.has(card)){draw(cards.get(card));continue;}
  const degree=getDegree(card);if(!degree)continue;
  const host=document.createElement('div');host.className='by177-dial';host.setAttribute('role','img');host.setAttribute('aria-label','اتجاه القبلة: الكعبة ثابتة والسهم يمثل اتجاه الهاتف');
  host.innerHTML='<span class="by177-n">ش</span><span class="by177-e">ق</span><span class="by177-s">ج</span><span class="by177-w">غ</span><span class="by177-arrow" aria-hidden="true"><svg viewBox="0 0 70 70" aria-hidden="true"><path d="M65 35 L35 27 L35 43 Z" fill="#c62828"/><path d="M5 35 L35 27 L35 43 Z" fill="#242424"/></svg></span><span class="by177-kaaba" aria-hidden="true">🕋</span>';
  const controls=document.createElement('div');controls.className='by177-controls';
  const button=document.createElement('button');button.type='button';button.textContent=active?'↻ تحديث البوصلة':'🧭 تشغيل البوصلة';
  const status=document.createElement('div');status.className='by177-status';status.setAttribute('role','status');status.textContent=message;
  const reading=document.createElement('div');reading.className='by178-reading';reading.textContent='اتجاه الهاتف: —';const version=document.createElement('span');version.className='by178-version';version.textContent='Qibla V178';button.addEventListener('click',enable);controls.append(button,reading,status,version);
  for(const old of card.querySelectorAll('.hk-v032-dial,.mc-v040-dial,.by4-dial,.by1073-direction-dial,.compass,.by4-qibla-enable,.by4-qibla-status'))old.style.setProperty('display','none','important');
  card.classList.add('by177-qibla-active');degree.before(host);card.append(controls);
  const state={degree,host,controls,button,status,reading,marker:host.querySelector('.by177-kaaba'),arrow:host.querySelector('.by177-arrow')};cards.set(card,state);draw(state);
 }
 for(const card of cards.keys())for(const old of card.querySelectorAll('.by1073-direction-dial'))old.style.setProperty('display','none','important');
}
function stop(){active=false;clearTimeout(timer);window.removeEventListener('deviceorientationabsolute',read);window.removeEventListener('deviceorientation',read);heading=null;angle=null;scan();}
function timeout(){stop();say('لم تصل بيانات الاتجاه. اسمح بالحركة والمستشعرات في المتصفح ثم اضغط تشغيل البوصلة');}
function read(e){
 if(!active)return;let h;
 if(Number.isFinite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0)h=e.webkitCompassHeading;
 else if((e.absolute===true||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha))h=360-e.alpha;
 else return;
 if(e.type==='deviceorientationabsolute')lastAbsolute=Date.now();
 else if(!Number.isFinite(e.webkitCompassHeading)&&Date.now()-lastAbsolute<1000)return;
 heading=norm(h+(screen.orientation?.angle??window.orientation??0));
 angle=angle===null?heading:angle+norm(heading-angle+180)-180;
 for(const state of cards.values())draw(state);
 clearTimeout(timer);timer=setTimeout(timeout,12000);
 if(message!=='بوصلة حية تقريبية • وجّه السهم الأحمر إلى الكعبة')say('بوصلة حية تقريبية • وجّه السهم الأحمر إلى الكعبة');
}
async function enable(){
 const id=++attempt;stop();lastAbsolute=0;
 try{
  if(!window.isSecureContext||!window.DeviceOrientationEvent)throw Error('unsupported');
  if(typeof DeviceOrientationEvent.requestPermission==='function'){
   const permission=await DeviceOrientationEvent.requestPermission();if(id!==attempt)return;
   if(permission!=='granted'){say('لم يتم السماح بالمستشعر؛ تحقق من صلاحيات الحركة');return;}
  }
  if(id!==attempt)return;active=true;
  window.addEventListener('deviceorientationabsolute',read);window.addEventListener('deviceorientation',read);
  say('حرّك الهاتف أفقيًا بعيدًا عن المعادن');timer=setTimeout(timeout,10000);
 }catch(e){if(id===attempt)say('المستشعر غير متاح هنا؛ افتح الموقع مباشرة في Chrome أو Safari');}
}
function addCityCard(){
 const cfg=window.BY164_DATA,coords=cfg?.coordinates;
 if(!cfg||!['thailand','malaysia','hong-kong','macau'].includes(cfg.country)||!Array.isArray(coords)||coords.length!==2||!coords.every(Number.isFinite))return;
 const header=document.querySelector('.gz-overview.by4-prayer');if(!header||header.querySelector(selector))return;
 const panel=document.createElement('div');panel.className='gz-qibla-panel';const card=document.createElement('div');card.className='by177-city-qibla';const title=document.createElement('b');title.textContent='القبلة – '+cfg.name;const value=document.createElement('strong');value.textContent=bearing(coords[0],coords[1]).toFixed(1)+'°';card.append(title,value);panel.append(card);header.append(panel);
 // City template no longer has the old prayer cards. Keep its banner layout intact.
 header.style.setProperty('grid-template-columns','minmax(0,1fr) minmax(120px,1fr)','important');header.style.setProperty('grid-template-areas','"city qibla"','important');
 header.querySelector('.city-banner')?.style.setProperty('grid-area','city','important');panel.style.setProperty('grid-area','qibla','important');
}
function start(){addCityCard();scan();setInterval(scan,1000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
