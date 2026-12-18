'use strict';
(() => {
 const rail=document.getElementById('awardRail'), track=document.getElementById('awardTrack'), button=document.getElementById('awardPlayback');
 const original=track?.firstElementChild;
 if(!rail||!original||!original.children.length||!button||!('IntersectionObserver' in window)||!('ResizeObserver' in window))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=!reduced.matches,visible=false,hovering=false,dragging=false,quietUntil=0;
 let glide=null;
 const dragDecay=240;
 const stopGlide=()=>{glide=null;};
 let period=0,anchor=0,offset=0,last=0,raf=0,lastWritten,settleTimer=0;
 const copy=()=>{
   const n=original.cloneNode(true);
   n.setAttribute('aria-hidden','true');
   n.querySelectorAll('a,button').forEach(el=>el.tabIndex=-1);
   return n;
 };
 let before=copy(),after=copy();
 track.prepend(before.cloneNode(true),before);
 track.append(after,after.cloneNode(true));
 rail.classList.add('awards-loop');
 const wrap=(x,m)=>((x%m)+m)%m;
 const renderButton=()=>{button.textContent=document.documentElement.lang==='en'?(playing?'Pause scrolling':'Play scrolling'):(playing?'暂停滚动':'播放滚动');};
 function move(x){
   // Every copy has identical geometry. Changing the scroll origin to an
   // equivalent copy never changes the rendered card or direction.
   rail.scrollLeft=x;
   lastWritten=rail.scrollLeft;
 }
 function measure(){
   stopGlide();
   const phase=period>0?wrap((rail.scrollLeft-anchor)/period,1):0;
   period=after.offsetLeft-original.offsetLeft;
   if(period<=0)return;
   const needed=Math.ceil(rail.clientWidth/period)+1;
   while(track.children.length<needed*2+1){track.prepend(copy());track.append(copy());}
   anchor=original.offsetLeft-track.firstElementChild.offsetLeft;
   offset=phase*period;
   move(anchor+offset);
   last=0;
   wake();
 }
 function hold(ms=1400){quietUntil=performance.now()+ms;last=0;}
 function canRun(t){
   return visible&&playing&&!document.hidden&&!dragging&&!hovering&&!rail.contains(document.activeElement)&&period>0&&t>=quietUntil;
 }
 function normalize(){
   if(!period||dragging||glide||rail.contains(document.activeElement))return;
   const x=rail.scrollLeft;
   if(x<anchor||x>=anchor+period) move(anchor+wrap(x-anchor,period));
 }
 function frame(t){
   raf=0;
   if(glide){
     if(!visible||document.hidden||reduced.matches||!period){
       stopGlide();
     }else{
       const dt=Math.max(0,Math.min(50,t-glide.t));
       const decay=Math.exp(-dt/dragDecay);
       offset=wrap(offset+glide.v*dragDecay*(1-decay),period);
       move(anchor+offset);
       glide.v*=decay;
       glide.t=t;
       if(Math.abs(glide.v)<.035){stopGlide();hold(260);}
     }
   }else if(canRun(t)){
     const x=rail.scrollLeft;
     if(lastWritten===undefined||Math.abs(x-lastWritten)>1){
       offset=wrap(x-anchor,period);last=0;
     }
     if(last)offset=wrap(offset+Math.min(44,t-last)*.038,period);
     move(anchor+offset);
     last=t;
   }else last=0;
   wake();
 }
 function wake(){
   if(!raf&&visible&&(playing||glide)&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 rail.addEventListener('scroll',()=>{
   if(lastWritten!==undefined&&Math.abs(rail.scrollLeft-lastWritten)<1)return;
   hold();
   clearTimeout(settleTimer);
   settleTimer=setTimeout(()=>{normalize();wake();},175);
   // A very long native fling may pass the middle copies. Recenter only
   // near the physical ends, leaving ordinary touch momentum untouched.
   if(!dragging&&period>0&&(rail.scrollLeft<period*.30||rail.scrollWidth-rail.clientWidth-rail.scrollLeft<period*.30))normalize();
 },{passive:true});
 rail.addEventListener('scrollend',()=>{normalize();wake();},{passive:true});
 rail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hovering=true;});
 rail.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;hold(280);wake();}});
 let mouse=null,touchId=null,suppressClickUntil=0;
 rail.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'){
     if(e.button!==0||!period)return;
     suppressClickUntil=0;
     mouse={id:e.pointerId,start:e.clientX,last:e.clientX,t:performance.now(),v:0,moved:false};
   }else{
     if(!e.isPrimary)return;
     touchId=e.pointerId;
   }
   stopGlide();dragging=true;hold();
 });
 window.addEventListener('pointermove',e=>{
   if(!mouse||e.pointerId!==mouse.id)return;
   if(!mouse.moved){
     if(Math.abs(e.clientX-mouse.start)<6)return;
     mouse.moved=true;
     rail.setPointerCapture(e.pointerId);
     rail.classList.add('is-mouse-dragging');
     const focused=document.activeElement;
     if(rail.contains(focused)&&!focused.matches(':focus-visible'))focused.blur();
   }
   e.preventDefault();
   const delta=mouse.last-e.clientX;
   if(delta){
     const now=performance.now();
     const dt=Math.max(1,now-mouse.t);
     const v=delta/Math.max(8,dt);
     const recent=Math.abs(mouse.v)>0&&Math.sign(v)===Math.sign(mouse.v)&&dt<95;
     const blend=1-Math.exp(-dt/32);
     mouse.v=recent?mouse.v+(v-mouse.v)*blend:v;
     mouse.t=now;
     mouse.last=e.clientX;
   }
   // Wrap to an identical group while dragging; the rail never hits an edge.
   offset=wrap(rail.scrollLeft-anchor+delta,period);
   move(anchor+offset);
 },{passive:false});
 function finishPointer(e){
   if(mouse?.id===e.pointerId){
     if(mouse.moved){
       const now=performance.now();
       suppressClickUntil=now+400;
       const idle=now-mouse.t;
       const v=Math.max(-2.1,Math.min(2.1,mouse.v))*Math.exp(-idle/62);
       if(e.type==='pointerup'&&period&&visible&&!reduced.matches&&idle<105&&Math.abs(v)>.065){
         offset=wrap(rail.scrollLeft-anchor,period);
         glide={v,t:now};
       }
     }
     mouse=null;
     rail.classList.remove('is-mouse-dragging');
   }else if(touchId===e.pointerId)touchId=null;
   else return;
   dragging=Boolean(mouse||touchId!==null);
   hold();wake();
 }
 for(const evt of ['pointerup','pointercancel'])window.addEventListener(evt,finishPointer,{passive:true});
 rail.addEventListener('lostpointercapture',finishPointer);
 rail.addEventListener('dragstart',e=>{if(mouse)e.preventDefault();});
 rail.addEventListener('click',e=>{
   if(e.detail&&suppressClickUntil>performance.now()){
     e.preventDefault();e.stopImmediatePropagation();
     suppressClickUntil=0;
   }
 },true);
 rail.addEventListener('wheel',e=>{
   stopGlide();
   // Normal vertical scrolling can leave the section; Shift+wheel moves the rail.
   if(e.shiftKey&&!e.ctrlKey&&!e.deltaX&&e.deltaY&&period){
     e.preventDefault();
     const unit=e.deltaMode===1?18:e.deltaMode===2?rail.clientWidth:1;
     offset=wrap(rail.scrollLeft-anchor+e.deltaY*unit,period);
     move(anchor+offset);
   }
   hold();wake();
 },{passive:false});
 rail.addEventListener('keydown',()=>{stopGlide();hold();wake();});
 rail.addEventListener('focusin',stopGlide);
 // When keyboard focus leaves the original set, rejoin the loop in place.
 rail.addEventListener('focusout',()=>setTimeout(()=>{normalize();wake();},0));
 button.addEventListener('click',()=>{stopGlide();playing=!playing;last=0;quietUntil=0;hovering=false;renderButton();wake();});
 reduced.addEventListener('change',()=>{if(reduced.matches){stopGlide();playing=false;renderButton();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGlide();last=0;wake();});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)stopGlide();last=0;wake();},{threshold:.05}).observe(rail);
 const resize=new ResizeObserver(measure);resize.observe(rail);resize.observe(original);
 renderButton();button.hidden=false;measure();
})();
