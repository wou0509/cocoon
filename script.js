(() => {
 const story=document.querySelector('#story'),frame=document.querySelector('#story-frame'),panel=document.querySelector('#story-panel');
 const scenes=[...document.querySelectorAll('.scene')],nav=[...document.querySelectorAll('.nav-item')];
 const toggle=document.querySelector('#detail-toggle');
 const canHover=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 1024px), (max-height: 680px), (pointer: coarse)');
 // One playback controller: muted inline autoplay, with a direct gesture fallback.
 const introVideo=document.querySelector('#cover-video');
 let coverVisitArmed=true,coverPlayPending=false,coverNeedsGesture=false;
 function coverFraction(){
   const rect=introVideo.closest('.cover').getBoundingClientRect();
   return Math.max(0,Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0))/Math.max(1,Math.min(rect.height,innerHeight));
 }
 function playCover(fromGesture=false){
   if(!introVideo||coverPlayPending||coverFraction()<.8||document.hidden)return;
   if(!coverVisitArmed&&!coverNeedsGesture)return;
   if(!introVideo.paused&&!introVideo.ended){coverVisitArmed=false;coverNeedsGesture=false;return;}
   if(!fromGesture&&(reduced.matches||coverNeedsGesture))return;
   introVideo.muted=true;
   if(introVideo.ended)introVideo.currentTime=0;
   coverVisitArmed=false;coverNeedsGesture=false;coverPlayPending=true;
   try {
     Promise.resolve(introVideo.play()).catch(()=>{coverNeedsGesture=true;}).finally(()=>{coverPlayPending=false;});
   }catch{coverPlayPending=false;coverNeedsGesture=true;}
 }
 if(introVideo){
   introVideo.muted=true;introVideo.defaultMuted=true;introVideo.loop=false;
   introVideo.setAttribute('playsinline','');introVideo.setAttribute('webkit-playsinline','');
   introVideo.closest('.cover').addEventListener('click',()=>playCover(true));
   introVideo.addEventListener('pause',()=>{
     if(!introVideo.ended&&introVideo.currentTime>0)coverNeedsGesture=true;
   });
   reduced.addEventListener('change',()=>{
     if(reduced.matches)introVideo.pause();
     else {coverVisitArmed=true;coverNeedsGesture=false;requestUpdate();}
   });
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestUpdate();});
   window.addEventListener('pageshow',()=>requestUpdate());
 }
 function updateCoverPlayback(){
   if(!introVideo)return;
   const fraction=coverFraction();
   if(fraction<=.18){coverVisitArmed=true;coverNeedsGesture=false;}
   if(fraction>=.8)playCover();
 }
 let layoutCompact=compact.matches,withinStory=false,lastFrameHeight=0;
 const colors=[[49,49,49],[49,49,49],[59,66,69],[49,49,49],[49,49,49],[79,91,89],[56,69,75],[62,64,64]];
 let active=-1,ticking=false,hovering=false,pinned=false,blocked=false,allowHoverAt=0;
 const columns=[...document.querySelectorAll('.element-column')];
 const venue=document.querySelector('.venue-scene'),zones=[...venue.querySelectorAll('[data-zone]')];
 const venueInfo=document.querySelector('#venue-info'),venueTitle=document.querySelector('#venue-info-title'),venueEn=document.querySelector('#venue-info-en'),venueCopy=document.querySelector('#venue-info-copy');
 const venueContent={
   wall:{title:'LED牆面',en:'LED WALL',copy:'三面牆壁呈現繭的視覺與最終沉浸式展演。線條與色彩由中央向地面擴散，再延伸至牆面，將觀眾包覆於共同創造的生命之中。'},
   floor:{title:'地面投影',en:'FLOOR',copy:'9 × 9 公尺的地面用於線條生成與色彩擴散。中央互動區供觀眾操作、等待與配對，外圍觀賞區讓未操作的觀眾也能參與展演。'},
   cube:{title:'中央互動方塊',en:'INTERACTIVE CUBE',copy:'中央設置約 1.4 × 1.4 公尺、高約 1.1 公尺的方塊，四面皆可觸控。觀眾透過觸碰留下光點，與另一位觀眾的座標相互連結。'},
   entry:{title:'展場入口',en:'ENTRY',copy:'觀眾由入口進入展場，並被中央方塊發出的微弱光線吸引。可自由走入中央互動區，或於外圍觀賞區觀看展演。'}
 };
 let currentZone=null;
 function selectZone(key){
   if(key===currentZone)return;
   currentZone=key;
   venue.classList.toggle('has-zone',!!key);
   if(key){const item=venueContent[key];venue.dataset.zone=key;venueTitle.textContent=item.title;venueEn.textContent=item.en;venueCopy.textContent=item.copy;}
   else delete venue.dataset.zone;
   venueInfo.setAttribute('aria-hidden',String(!key));
   zones.forEach(z=>z.setAttribute('aria-pressed',String(z.dataset.zone===key)));
 }
 zones.forEach(z=>{
   z.setAttribute('aria-pressed','false');
   z.addEventListener('pointerenter',e=>{if(!compact.matches&&active===3&&canHover.matches&&e.pointerType==='mouse')selectZone(z.dataset.zone);});
   z.addEventListener('pointerleave',e=>{if(!compact.matches&&active===3&&canHover.matches&&e.pointerType==='mouse'&&currentZone===z.dataset.zone){const related=e.relatedTarget?.closest?.('.venue-zone');if(related?.dataset.zone!==z.dataset.zone)selectZone(related?.dataset.zone||null);}});
   z.addEventListener('focus',()=>{if(compact.matches||active===3)selectZone(z.dataset.zone);});
   z.addEventListener('blur',e=>{if(!compact.matches&&active===3){const next=e.relatedTarget?.closest?.('.venue-zone');if(!next)selectZone(null);}});
   z.addEventListener('click',()=>{if(compact.matches||active===3)selectZone(z.dataset.zone);});
 });

 // The overview is always available: hovering previews a category and clicking
 // locks it. Only the supplied figures are shown; unknown allocations stay pending.
 const budgetScene=document.querySelector('.budget'),budgetItems=[...budgetScene.querySelectorAll('.budget-item')];
 const budgetLabel=document.querySelector('#budget-amount-label'),budgetValue=document.querySelector('#budget-amount-value'),budgetDetail=document.querySelector('#budget-detail'),budgetInstruction=document.querySelector('#budget-instruction'),budgetPercent=document.querySelector('#budget-percent');
 const budgetData={
   av:{amount:210000,percent:30,lines:['投影設備｜高流明投影機、短焦鏡頭、吊架、訊號延伸器','運算設備｜高效能工作站、GPU、TouchDesigner 授權、網路設備','音響設備｜喇叭、擴大機、音訊介面、音源線材']},
   personnel:{amount:140000,percent:20,lines:['策展統籌、互動程式開發、視覺設計、聲音設計、硬體工程、現場技術人員']},
   cube:{amount:105000,percent:15,lines:['互動裝置｜四面觸控感測系統、控制板、LED、電源、訊號線材','裝置結構｜方塊骨架、外殼、透光板材、表面處理、加工費']},
   construction:{amount:70000,percent:10,lines:['投影牆面、地面處理、遮光工程、配電、線路隱藏']},
   operation:{amount:56000,percent:8,lines:['場地租借、水電、清潔、保險']},
   transport:{amount:28000,percent:4,lines:['設備運送、裝置搬運、進撤場施工']},
   publicity:{amount:21000,percent:3,lines:['主視覺輸出、展覽說明牌、攝影、錄影']},
   reserve:{amount:70000,percent:10,lines:['設備故障、材料損耗、臨時追加工程']}
 };
 let budgetCurrent=null,budgetPinned=null;
 function showBudget(key){
   if(key===budgetCurrent)return;
   budgetCurrent=key;
   const item=key?budgetData[key]:null;
   budgetScene.classList.toggle('has-budget',!!item);
   budgetLabel.textContent='預算';
   budgetValue.textContent=item?'NT$'+item.amount.toLocaleString('en-US'):'NT$700,000';
   budgetPercent.textContent=item?item.percent+'%':'';
   budgetInstruction.setAttribute('aria-hidden',String(!!item));
   budgetDetail.setAttribute('aria-hidden',String(!item));
   budgetDetail.replaceChildren(...(item?.lines||[]).map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
   budgetItems.forEach(button=>{const selected=button.dataset.budget===key;button.classList.toggle('is-selected',selected);button.setAttribute('aria-pressed',String(button.dataset.budget===budgetPinned));});
   if(!reduced.matches){budgetValue.animate([{opacity:.15},{opacity:1}],{duration:250,easing:'ease-out'});if(item)budgetDetail.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});}
 }
 budgetItems.forEach(button=>{
   const key=button.dataset.budget;
   button.addEventListener('pointerenter',e=>{if((compact.matches||active===7)&&canHover.matches&&e.pointerType==='mouse')showBudget(key);});
   button.addEventListener('pointerleave',e=>{if((compact.matches||active===7)&&canHover.matches&&e.pointerType==='mouse'&&!e.relatedTarget?.closest?.('.budget-item'))showBudget(budgetPinned);});
   button.addEventListener('focus',()=>{if((compact.matches||active===7)&&button.matches(':focus-visible'))showBudget(key);});
   button.addEventListener('blur',e=>{if((compact.matches||active===7)&&!e.relatedTarget?.closest?.('.budget-item'))showBudget(budgetPinned);});
   button.addEventListener('click',()=>{
     if(!compact.matches&&active!==7)return;
     budgetPinned=budgetPinned===key?null:key;
     showBudget(budgetPinned);
     budgetItems.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.budget===budgetPinned)));
   });
 });

 const selectedElements=new Map();
 let elementBlocked=false;
 function selectElement(column,group=null){
   if(!group&&column)group=column.closest('.elements-scene');
   const groups=group?[group]:[...document.querySelectorAll('.elements-scene')];
   groups.forEach(g=>{
     const chosen=column&&column.closest('.elements-scene')===g?column:null;
     if(selectedElements.get(g)===chosen)return;
     selectedElements.set(g,chosen);
     g.querySelectorAll('.element-column').forEach(c=>{
       const open=c===chosen,detail=c.querySelector('.element-reveal'),label=c.querySelector('.element-label');
       c.classList.toggle('is-open',open);label.setAttribute('aria-expanded',String(open));
       detail.inert=!open;detail.setAttribute('aria-hidden',String(!open));
       if(!open)detail.scrollTop=0;
     });
   });
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const rgb=a=>'rgb('+a.join(',')+')';
 const cover=document.querySelector('.cover');
 // The first transition is an automatic, short page movement. Scroll position
 // is animated internally instead of being left halfway by a small wheel gesture.
 let coverMotion=false,coverWheelLock=0,coverWheelDirection=0,lastScrollY=window.scrollY,touchStart=null,coverAnimationId=0;
 const introTop=()=>window.scrollY+story.getBoundingClientRect().top;
 function completeCover(toIntro,hash){
   const target=toIntro?introTop():0,from=window.scrollY,dist=target-from;
   if(coverMotion)return;
   coverMotion=true;
   document.documentElement.classList.add("cover-transitioning");
   coverWheelDirection=toIntro?1:-1;
   const duration=reduced.matches?0:330;
   const started=performance.now();
   const animate=now=>{
     const t=duration?clamp((now-started)/duration,0,1):1;
     const eased=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
     window.scrollTo({top:from+dist*eased,behavior:'instant'});
     requestUpdate();
     if(t<1){coverAnimationId=requestAnimationFrame(animate);return;}
     window.scrollTo({top:target,behavior:'instant'});
     coverMotion=false;
     document.documentElement.classList.remove("cover-transitioning");
     coverWheelLock=performance.now()+170;
     lastScrollY=target;
     if(hash)history.replaceState(null,'',hash);
   };
   coverAnimationId=requestAnimationFrame(animate);
 }
 function coverAction(direction){
   if(compact.matches)return false;
   const y=window.scrollY,edge=introTop();
   // Down from cover, or up from the beginning of the intro, completes as a single gesture.
   if(direction>0&&y<edge-1){completeCover(true);return true;}
   if(direction<0&&y>0.5&&y<=edge+2){completeCover(false);return true;}
   return false;
 }
 window.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||!e.deltaY)return;
   const direction=Math.sign(e.deltaY);
   if(coverMotion){e.preventDefault();return;}
   if(performance.now()<coverWheelLock&&direction===coverWheelDirection){
     e.preventDefault();coverWheelLock=performance.now()+100;return;
   }
   if(coverAction(direction))e.preventDefault();
 },{passive:false});
 window.addEventListener('touchstart',e=>{touchStart=e.touches[0]?.clientY??null;},{passive:true});
 window.addEventListener('touchmove',e=>{
   if(coverMotion){if(e.cancelable)e.preventDefault();return;}
   if(touchStart===null||e.touches.length!==1)return;
   const diff=touchStart-e.touches[0].clientY;
   if(Math.abs(diff)>24&&coverAction(Math.sign(diff))){if(e.cancelable)e.preventDefault();touchStart=null;}
 },{passive:false});
 window.addEventListener('touchend',()=>{touchStart=null;},{passive:true});
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('button,input,textarea,select,a,[contenteditable]'))return;
   const direction=['ArrowDown','PageDown',' '].includes(e.key)?(e.shiftKey?-1:1):['ArrowUp','PageUp'].includes(e.key)?-1:0;
   if(direction&&(coverMotion||coverAction(direction)))e.preventDefault();
 });
 document.querySelectorAll('a[href="#story"]').forEach(a=>a.addEventListener('click',e=>{if(!compact.matches&&window.scrollY<introTop()){e.preventDefault();completeCover(true,'#story');}}));
 document.querySelectorAll('a[href="#top"]').forEach(a=>a.addEventListener('click',e=>{
   if(!compact.matches&&window.scrollY>0){e.preventDefault();if(window.scrollY<=introTop()+2)completeCover(false,'#top');else{window.scrollTo({top:0,behavior:'instant'});history.replaceState(null,'','#top');requestUpdate();}}
 }));
 function handleCoverScroll(){
   // Scrollbar dragging, touch momentum, or a keyboard scroll cannot leave the
   // cover/intro boundary in a permanent intermediate state either.
   const y=window.scrollY,edge=introTop(),delta=y-lastScrollY;
   if(compact.matches){lastScrollY=y;return;}
   lastScrollY=y;
   if(!coverMotion&&y>1&&y<edge-1&&Math.abs(delta)>.1)completeCover(delta>0);
 }

 const floating=document.querySelector('.floating-identity');
 const anchorPairs=[
   [document.querySelector('.cover-glyph'),document.querySelector('.brand-glyph'),document.querySelector('.floating-glyph')],
   [document.querySelector('.cover-word'),document.querySelector('.brand-name'),document.querySelector('.floating-word')]
 ];
 let logoMetrics=null;
 function measureLogo(){
   const coverRect=cover.getBoundingClientRect(),frameRect=frame.getBoundingClientRect();
   const measure=(el,parentRect)=>{
     const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
     const size=parseFloat(style.fontSize),line=parseFloat(style.lineHeight);
     return {x:rect.left-parentRect.left,y:rect.top-parentRect.top,size,line:Number.isFinite(line)?line:size*1.2,spacing:parseFloat(style.letterSpacing)||0};
   };
   logoMetrics=anchorPairs.map(([a,b,target])=>({start:measure(a,coverRect),end:measure(b,frameRect),target}));
 }
 function updateLogo(ink){
   if(compact.matches){document.documentElement.classList.remove('floating-ready');floating.style.opacity='0';return;}
   if(!logoMetrics)measureLogo();
   const coverRect=cover.getBoundingClientRect(),frameRect=frame.getBoundingClientRect();
   const progress=clamp(-coverRect.top/(coverRect.height||innerHeight),0,1);
   const p=progress*progress*(3-2*progress);
   const sectionProgress=clamp(-story.getBoundingClientRect().top/(frame.offsetHeight||innerHeight),0,scenes.length-1);
   // The supplied point/line/plane reference has a nearly white, floating watermark.
   const watermark=Math.max(0,1-Math.abs(sectionProgress-1));
   const tint=active===3?[244,243,239]:ink.map((v,j)=>Math.round(v+([211,211,211][j]-v)*watermark));
   const color=rgb([244,243,239].map((v,j)=>Math.round(v+(tint[j]-v)*p)));
   for(const {start,end,target} of logoMetrics){
     const mix=(a,b)=>a+(b-a)*p;
     const offsetY=progress>=1?Math.min(0,frameRect.top):0;
     target.style.setProperty('--fx',mix(start.x,end.x)+'px');
     target.style.setProperty('--fy',(mix(start.y,end.y)+offsetY)+'px');
     target.style.setProperty('--ffs',mix(start.size,end.size)+'px');
     target.style.setProperty('--flh',mix(start.line,end.line)+'px');
     target.style.setProperty('--fls',mix(start.spacing,end.spacing)+'px');
     target.style.setProperty('--fc',color);
   }
   floating.style.opacity=frameRect.bottom<=0?'0':'1';
   document.documentElement.classList.add('floating-ready');
 }

 function renderReveal(){
   const show=compact.matches||Boolean(hovering||pinned);
   panel.classList.toggle('revealed',show);
   toggle.setAttribute('aria-pressed',String(show));
   toggle.setAttribute('aria-label',show?'收合詳細介紹':'展開詳細介紹');
   scenes.forEach((s,i)=>{const detail=s.querySelector('.scene-content');if(!detail)return;const visible=compact.matches||(i===active&&show);detail.inert=!visible;detail.setAttribute('aria-hidden',String(!visible));});
 }
 function activate(i,force=false){
   if(i===active&&!force)return;
   active=i;
   frame.classList.toggle('intro-active',i===0);panel.classList.toggle('intro-active',i===0);
   frame.classList.toggle('elements-active',i===1||i===4);panel.classList.toggle('elements-active',i===1||i===4);
   frame.classList.toggle('venue-active',i===3&&!compact.matches);panel.classList.toggle('venue-active',i===3&&!compact.matches);
   panel.classList.toggle('budget-active',i===7);
   if(!compact.matches){budgetPinned=null;showBudget(null);selectZone(null);selectElement(null);}
   else if(!currentZone)selectZone('floor');
   elementBlocked=false;
   hovering=false;pinned=false;blocked=false;allowHoverAt=performance.now()+220;
   scenes.forEach((s,j)=>{s.classList.toggle('active',j===i);s.inert=!compact.matches&&j!==i;if(j===i&&!compact.matches){const detail=s.querySelector('.scene-content');if(detail)detail.scrollTop=0;}});
   nav.forEach(n=>{const selected=n.dataset.category===scenes[i].dataset.category;n.classList.toggle('active',selected);if(selected)n.setAttribute('aria-current','true');else n.removeAttribute('aria-current');});
   renderReveal();
 }
 function update(){
   ticking=false;
   const r=story.getBoundingClientRect();
   const height=frame.offsetHeight||innerHeight;
   withinStory=r.top<=innerHeight*.45&&r.bottom>innerHeight*.25;
   let pos;
   if(compact.matches){
     const line=innerHeight*.36;
     let which=0;
     scenes.forEach((s,i)=>{if(s.getBoundingClientRect().top<=line)which=i;});
     pos=which;
   }else pos=clamp(-r.top/height,0,scenes.length-1);
   lastFrameHeight=height;
   const first=Math.floor(pos),second=Math.min(scenes.length-1,first+1),f=pos-first;
   const ink=colors[first].map((v,j)=>Math.round(v+(colors[second][j]-v)*f));
   story.style.setProperty('--ink',compact.matches?'rgb(49,49,49)':rgb(ink));
   activate(Math.round(pos));
   updateLogo(ink);
   updateCoverPlayback();
 }
 function resizeLayout(){
   const changed=layoutCompact!==compact.matches,wasInStory=withinStory,chapter=Math.max(0,active),height=frame.offsetHeight||innerHeight;
   logoMetrics=null;
   if(changed){
     layoutCompact=compact.matches;
     cancelAnimationFrame(coverAnimationId);coverMotion=false;coverWheelLock=0;
     document.documentElement.classList.remove('cover-transitioning');
     activate(chapter,true);
     if(wasInStory){
       const target=compact.matches?window.scrollY+scenes[chapter].getBoundingClientRect().top:window.scrollY+story.getBoundingClientRect().top+chapter*height;
       window.scrollTo({top:target,behavior:'instant'});
     }
   }else if(!compact.matches&&wasInStory&&lastFrameHeight&&Math.abs(height-lastFrameHeight)>2){
     window.scrollTo({top:window.scrollY+story.getBoundingClientRect().top+chapter*height,behavior:'instant'});
   }
   lastScrollY=window.scrollY;
   requestUpdate();
 }
 function requestUpdate(){if(!ticking){ticking=true;requestAnimationFrame(update);}}
 function go(i){i=clamp(i,0,scenes.length-1);const top=compact.matches?scrollY+scenes[i].getBoundingClientRect().top:scrollY+story.getBoundingClientRect().top+i*frame.offsetHeight;window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});}
 function hover(e){if(compact.matches||active===1||active===3||active===4||active===7)return;if(canHover.matches&&e.pointerType==='mouse'&&!blocked&&!e.target.closest('button')&&performance.now()>=allowHoverAt&&!hovering){hovering=true;renderReveal();}}
 panel.addEventListener('pointermove',hover);
 columns.forEach(c=>{
   const label=c.querySelector('.element-label');
   c.addEventListener('pointermove',e=>{if(!compact.matches&&c.closest('.scene').classList.contains('active')&&canHover.matches&&e.pointerType==='mouse'&&!elementBlocked)selectElement(c);});
   c.addEventListener('pointerleave',e=>{if(!compact.matches&&canHover.matches&&e.pointerType==='mouse'){elementBlocked=false;if(selectedElements.get(c.closest('.elements-scene'))===c)selectElement(null,c.closest('.elements-scene'));}});
   label.addEventListener('click',()=>{const group=c.closest('.elements-scene');if(!compact.matches&&!group.classList.contains('active'))return;const next=selectedElements.get(group)===c?null:c;elementBlocked=next===null;selectElement(next,group);});
 });

 panel.addEventListener('pointerleave',()=>{hovering=false;blocked=false;renderReveal();});
 toggle.addEventListener('click',e=>{e.stopPropagation();if(hovering||pinned){hovering=false;pinned=false;blocked=true;}else{pinned=true;blocked=false;}renderReveal();});
 panel.addEventListener('click',e=>{if(compact.matches||active===1||active===3||active===4||active===7)return;if(!canHover.matches&&!e.target.closest('button,a')&&!panel.classList.contains('revealed')){pinned=true;renderReveal();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(active===7){budgetPinned=null;showBudget(null);}if(active===3)selectZone(null);if(active===1||active===4){selectElement(null);elementBlocked=true;}pinned=false;hovering=false;blocked=true;renderReveal();}});
 document.querySelectorAll('[data-to]').forEach(n=>n.addEventListener('click',()=>go(Number(n.dataset.to))));
 addEventListener('scroll',()=>{handleCoverScroll();requestUpdate();},{passive:true});addEventListener('resize',resizeLayout,{passive:true});compact.addEventListener('change',resizeLayout);
 if(document.fonts)document.fonts.ready.then(()=>{logoMetrics=null;requestUpdate();});
 canHover.addEventListener('change',()=>{hovering=false;pinned=false;blocked=false;renderReveal();});
 update();
})();
