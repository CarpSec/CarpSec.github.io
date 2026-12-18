'use strict';
(() => {
 const rail=document.getElementById('worksRail');
 const belt=rail?.querySelector('.works-belt'),runway=rail?.closest('.works-runway');
 const sticky=runway?.querySelector('.works-sticky'),section=runway?.closest('.section-works'),meter=runway?.querySelector('.works-progress i');
 const scroller=document.querySelector('main');
 if(!rail||!belt||!runway||!sticky||!section||!('ResizeObserver' in window))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width: 600px)');
 let distance=0,travel=0,origin=0,pin=0,width=0,paint=0,measureFrame=0,active=false,near=true,lastOffset=-1,lastTime=0;
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 function render(now,snap=false){
   paint=0;
   if(!active)return;
   const vertical=scroller.scrollTop-origin+pin;
   const target=clamp(vertical/travel,0,1)*distance;
   const error=target-lastOffset;
   // Slow gestures stay close to the finger; a large wheel step eases in
   // over a few frames instead of moving the full distance in one paint.
   const dt=lastTime?clamp(now-lastTime,1,50):1000/60;
   const tau=16+29*clamp((Math.abs(error)-6)/72,0,1);
   const offset=snap||lastOffset<0||vertical < -100||vertical > travel+100||Math.abs(error)<.3
     ?target:lastOffset+error*(1-Math.exp(-dt/tau));
   if(offset!==lastOffset){
     lastOffset=offset;
     belt.style.transform='translate3d('+(-offset).toFixed(3)+'px,0,0)';
     if(meter)meter.style.transform='scaleX('+(offset/distance).toFixed(5)+')';
   }
   if(offset!==target&&near){
     lastTime=now;
     paint=requestAnimationFrame(render);
   }else lastTime=0;
 }
 function queue(){if(!paint&&active&&near)paint=requestAnimationFrame(render);}
 function sync(){
   if(paint)cancelAnimationFrame(paint);
   render(performance.now(),true);
 }
 function layout(){
   measureFrame=0;
   const height=scroller.clientHeight;
   width=rail.clientWidth;
   distance=Math.max(0,belt.scrollWidth-width);
   const stageHeight=sticky.offsetHeight+(active?0:36);
   const next=!reduced.matches&&distance>12&&stageHeight<height-16;
   if(next!==active){
     active=next;
     rail.classList.toggle('is-scroll-driven',active);
     runway.classList.toggle('is-scroll-driven',active);
     if(active)rail.scrollLeft=0;
     else{belt.style.removeProperty('transform');meter?.style.removeProperty('transform');}
   }
   travel=active?Math.round(clamp(distance*.96,height*.55,height*1.8)):0;
   runway.style.setProperty('--work-travel',travel+'px');
   if(active){
     const railInset=rail.offsetTop;
     const aim=compact.matches?height*.418-railInset:clamp(height*.04,12,42);
     pin=Math.round(clamp(aim,8,Math.max(8,height-sticky.offsetHeight-12)));
     runway.style.setProperty('--works-pin',pin+'px');
     const bounds=runway.getBoundingClientRect();
     origin=scroller.scrollTop+bounds.top-scroller.getBoundingClientRect().top;
     const inset=bounds.top-section.getBoundingClientRect().top;
     section.style.scrollMarginTop=Math.max(70,pin-inset+12)+'px';
   }else{
     runway.style.removeProperty('--works-pin');section.style.removeProperty('scroll-margin-top');
   }
   lastOffset=-1;
   sync();
 }
 function layoutSoon(){if(!measureFrame)measureFrame=requestAnimationFrame(layout);}
 function goTo(x){
   scroller.scrollTo({top:origin-pin+clamp(x/distance,0,1)*travel,behavior:'instant'});
   sync();
 }
 rail.addEventListener('focusin',e=>{
   if(!active||!e.target.matches(':focus-visible'))return;
   const card=e.target.closest('.work');if(!card)return;
   const x=card.offsetLeft;
   if(x<lastOffset+1||x+card.offsetWidth>lastOffset+width-1)goTo(x-3);
 });
 rail.addEventListener('keydown',e=>{
   if(!active||e.target!==rail||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   const x=e.key==='Home'?0:e.key==='End'?distance:lastOffset+(e.key==='ArrowRight'?1:-1)*width*.72;
   goTo(x);
 });
 const resize=new ResizeObserver(layoutSoon);
 for(const el of [rail,sticky,section,document.querySelector('.editorial')])if(el)resize.observe(el);
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
   near=entry.isIntersecting;
   belt.classList.toggle('works-near',near);
   // Snap to the mathematically correct endpoint even if a user flings
   // past the section, without keeping a scroll listener hot farther away.
   if(!near&&active)sync();else queue();
 },{rootMargin:'320px 0px'}).observe(runway);
 else belt.classList.add('works-near');
 addEventListener('resize',layoutSoon,{passive:true});
 addEventListener('scroll',queue,{passive:true});
 scroller.addEventListener('scroll',queue,{passive:true});
 addEventListener('pageshow',layoutSoon);
 reduced.addEventListener('change',layoutSoon);
 document.fonts?.ready.then(layoutSoon);
 layout();
})();
