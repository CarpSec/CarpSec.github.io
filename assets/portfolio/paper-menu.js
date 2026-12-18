'use strict';
(() => {
 const edge=document.getElementById('navProbe'),root=document.getElementById('paperMenu'),assembly=document.getElementById('paperAssembly');
 const toggle=document.getElementById('rollToggle'),strip=document.getElementById('paperStrip'),content=document.getElementById('paperScroll');
 const links=document.getElementById('paperLinks'),lines=document.getElementById('paperTies'),left=document.getElementById('tieL'),right=document.getElementById('tieR');
 const pageShadow=document.getElementById('paperPageShadow'),shadowPage=document.getElementById('paperCastPagePath'),shadowMetal=document.getElementById('paperCastMetalPath');
 if(!edge||!root||!toggle)return;
 const texture=makePaperSpool(document.getElementById('spoolSurface'));
 if(texture)toggle.classList.add('roll-ready');
 const realPaper=window.createPaperModel?.(assembly);
 const quiet=matchMedia('(prefers-reduced-motion:reduce)');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let visible=false,wanted=false,expanded=false,scheduled=0,last=0,metricsDirty=true;
 let rest=46,g=1230,full=0,wide=0,tall=0,lip=12;
 let grab=null,skipTapUntil=0;
 const P={x:0,vx:0,y:-153,vy:0,a:-.068,va:0,unroll:0,ve:0,flap:0,vf:0};
 function measure(){
    wide=root.clientWidth;tall=lines.clientHeight||innerHeight;
    const short=Math.max(130,tall-Math.min(178,tall*.36));
    const natural=links.scrollHeight+11;
    lip=clamp(wide*.079,13,18);
    full=Math.max(80,Math.min(natural,short)-lip);
    rest=clamp(tall*.058,31,58);
    lines.setAttribute('viewBox','0 0 '+wide+' '+tall);
    pageShadow?.setAttribute('viewBox','0 0 '+wide+' 1');
    assembly.style.setProperty('--paper-height',(full+lip).toFixed(2)+'px');
    metricsDirty=false
 }
 function setOpen(value,returnFocus=false){
    if((!visible||!wanted)&&value)return;
    if(value!==expanded&&!quiet.matches){
      // Momentum from pulling the tail also loads the hanger and the thin
      // undamped cut edge. Subsequent motion comes from the coupled solver.
      P.vy+=value?69:53;P.va+=value?.085:-.081;P.vf+=value?13:-11;
    }
    expanded=value;toggle.setAttribute('aria-expanded',String(value));
    if(!value){
       if(returnFocus)toggle.focus({preventScroll:true});
       strip.inert=true;strip.classList.remove('is-open');
    }
    wake()
 }
 function scrollState(){
   const p=edge.getBoundingClientRect(),limit=clamp(innerHeight*.087,40,87);
   const show=p.top<=limit;
   if(show===wanted)return;
   wanted=show;
   if(wanted&&!visible){
     visible=true;root.hidden=false;root.inert=false;
     P.y=quiet.matches?rest:-150;P.vy=quiet.matches?0:41;
     P.a=quiet.matches?0:-.066;P.va=quiet.matches?0:.30;
     P.unroll=P.ve=P.flap=P.vf=0;metricsDirty=true;
   }else if(!wanted&&visible){
     endGrab();
     // Keep the same solved motion when reversing before it winds offscreen.
     setOpen(false);
   }
   wake()
 }
 function visualBottom(){
   return Math.max(wide*.444+15,wide*.390+lip+P.unroll)+Math.abs(Math.sin(P.a))*wide*.53+44
 }
 function stow(){
   const focusInside=root.contains(document.activeElement);
   visible=false;root.inert=true;root.hidden=true;
   if(focusInside&&document.activeElement instanceof HTMLElement)document.activeElement.blur();
   root.dataset.roll='offscreen';root.dataset.sheet='closed'
 }
 function cast(distance){
   if(!shadowPage||!shadowMetal)return;
   // The upper-left light projects only the moving mechanism and paper
   // silhouette onto the page under this widget. No viewport tint.
   const w=wide,l=w*.070,r=w*.930,sl=w*.104,sr=w*.896;
   const top=w*.153,join=w*.390,base=join+distance-.5;
   const dx=13+clamp(P.unroll*.026,0,8),dy=12+clamp(P.unroll*.032,0,10);
   const curl=clamp(P.flap*1.35,-3,3);
   const n=v=>v.toFixed(2);
   const d='M'+n(l+dx)+' '+n(top+dy)+' H'+n(r+dx)+' Q'+n(r+dx+5)+' '+n(top+dy)+' '+n(r+dx+4)+' '+n(top+dy+7)+
     ' L'+n(r+dx+4)+' '+n(join+dy+5)+' H'+n(sr+dx+3)+' L'+n(sr+dx+2)+' '+n(base+dy-curl)+
     ' Q'+n((sl+sr)*.505+dx)+' '+n(base+dy+3)+' '+n(sl+dx-1)+' '+n(base+dy+curl)+
     ' V'+n(join+dy+5)+' H'+n(l+dx-3)+' V'+n(top+dy+7)+' Q'+n(l+dx-4)+' '+n(top+dy)+' '+n(l+dx)+' '+n(top+dy)+'Z';
   shadowPage.setAttribute('d',d);
   const X=10,Y=12;
   shadowMetal.setAttribute('d','M'+n(w*.149+X)+' '+n(w*.305+Y)+' C'+n(w*.025+X)+' '+n(w*.304+Y)+' '+n(w*.012+X)+' '+n(w*.101+Y)+' '+n(w*.16+X)+' '+n(w*.100+Y)+
    ' H'+n(w*.84+X)+' C'+n(w*.986+X)+' '+n(w*.101+Y)+' '+n(w*.979+X)+' '+n(w*.304+Y)+' '+n(w*.85+X)+' '+n(w*.305+Y));
 }
 function warmCloth(){
   const center=wide*.5,ca=Math.cos(P.a),sa=Math.sin(P.a);
   const modelled=assembly.classList.contains('paper-metal-modeled');
   const points=modelled?[[left,.244],[right,.764]]:[[left,80/342],[right,261/342]];
   for(const [node,f] of points){
      const bx=f*wide,wy=wide*(modelled?.043:.044),dx=bx-center;
      const endX=P.x+center+dx*ca-wy*sa,endY=P.y+dx*sa+wy*ca;
      const side=f<.5?-1:1,dir=clamp(P.vy*.014,-8,7)*side;
      const bow=clamp(endY*.052,0,5)*side;
      node.setAttribute('d','M'+(bx+bow).toFixed(1)+',-10 C'+(bx+bow*.55).toFixed(1)+','+((endY-10)*.25).toFixed(1)+' '+(endX+dir+bow).toFixed(1)+','+((endY-10)*.69).toFixed(1)+' '+endX.toFixed(1)+','+endY.toFixed(1));
   }
 }
 function physics(h){
   const goal=expanded?full:0;
   const held=wanted&&grab?.moved?grab:null;
   P.vx+=(105*((held?.x??0)-P.x)-(held?17:10.8)*P.vx)*h;
   P.x=clamp(P.x+P.vx*h,-23,23);
   P.ve+=(125*(goal-P.unroll)-15.4*P.ve)*h;
   P.unroll+=P.ve*h;
   if(P.unroll<0){P.unroll=0;P.ve=Math.abs(P.ve)*.11}
   if(P.unroll>full+Math.min(10,full*.037)){
      P.unroll=full+Math.min(10,full*.037);P.ve=-Math.abs(P.ve)*.27
   }
   P.vf+=(-114*P.flap-6.1*P.vf+P.ve*.021+P.vy*.027)*h;
   P.flap=clamp(P.flap+P.vf*h,-3.35,3.35);
   if(wanted){
     const K=147,spoolDrag=clamp(Math.abs(P.ve)*1.7,0,1330);
     const ext=Math.max(0,P.y-(rest+(held?.y??0)-g/K));
     const tension=ext===0?0:Math.max(0,K*ext+9.7*P.vy);
     P.vy+=(g-tension-.34*P.vy+spoolDrag)*h;
     P.va+=(54*((held?.angle??0)-P.a)-8.7*P.va+.012*P.vy+P.ve*.0007)*h;
   }else{
     // Lift in a single trajectory. Paper retracts through the feed slot
     // while frame and suspended ties rise with the moving physical pivot.
     const offscreen=-Math.max(wide*.46+76,visualBottom()+23);
     const shortening=1-clamp(P.unroll/(Math.max(1,full)),0,1);
     P.vy+=(60*(offscreen-P.y)*(.28+.72*shortening)-13.4*P.vy)*h;
     P.va+=(-62*(P.a+.020)-7.9*P.va+.0018*P.vy)*h;
   }
   P.vy=clamp(P.vy,-1820,1820);P.y+=P.vy*h;
   P.a=clamp(P.a+P.va*h,-.145,.145);
 }
 function wake(){if(!scheduled&&!document.hidden)scheduled=requestAnimationFrame(frame)}
 function frame(now){
    scheduled=0;if(document.hidden)return;
    scrollState();
    if(!visible)return;
    const resized=metricsDirty||!wide;
    if(resized)measure();
    const dt=clamp((now-last)/1000,0,.037);last=now;
    if(quiet.matches){
       P.unroll=expanded?full:0;P.y=wanted?rest:-visualBottom()-40;
       P.x=P.vx=P.a=P.vy=P.va=P.ve=P.flap=P.vf=0
    }else for(let time=dt;time>0;){const h=Math.min(time,1/180);physics(h);time-=h}
    const u=clamp(P.unroll/Math.max(1,full),0,1.043);
    const feed=Math.min(0,P.unroll-full),distance=lip+P.unroll;
    warmCloth();cast(distance);
    assembly.style.setProperty('--roll-x',P.x.toFixed(2)+'px');
    assembly.style.setProperty('--roll-y',P.y.toFixed(2)+'px');
    assembly.style.setProperty('--roll-angle',(P.a*180/Math.PI).toFixed(2)+'deg');
    assembly.style.setProperty('--visible-paper',distance.toFixed(2)+'px');
    assembly.style.setProperty('--feed',feed.toFixed(2)+'px');
    assembly.style.setProperty('--curl',clamp(P.flap*1.5,-2.05,2.55).toFixed(2)+'px');
    assembly.style.setProperty('--curl-tilt',clamp(P.flap*.84,-1.3,1.8).toFixed(2)+'px');
    assembly.style.setProperty('--shadow-shift',(-4.5+P.flap*.98+P.a*35).toFixed(2)+'px');
    realPaper?.render(wide,distance,feed,u,P.flap);
    if(texture&&!realPaper?.ready)texture.render(u,P.flap*.13,resized);
    const linksReady=wanted&&expanded&&P.unroll>=full*.975;
    strip.inert=!linksReady;
    strip.classList.toggle('is-open',linksReady);
    const motion=Boolean(grab?.moved)||Math.abs(P.x)>.12||Math.abs(P.vx)>.44||Math.abs(P.y-rest)>.12||Math.abs(P.vy)>.46||Math.abs(P.a)>.0021||Math.abs(P.va)>.023;
    const unfold=Math.abs(P.unroll-(expanded?full:0))>.16||Math.abs(P.ve)>.39;
    root.dataset.roll=!wanted?'reeling':grab?.moved?'held':motion?'falling':'settled';
    root.dataset.rollY=P.y.toFixed(2);
    root.dataset.sheet=unfold?(expanded?'opening':'closing'):(expanded?'open':'closed');
    root.dataset.feed=feed.toFixed(2);
    if(!expanded&&!unfold&&content.scrollTop)content.scrollTop=0;
    if(!wanted&&P.y+visualBottom()<-1){stow();return}
    if(!wanted||motion||unfold||Math.abs(P.flap)>.035||Math.abs(P.vf)>.075)wake();
 }
 function endGrab(e){
   if(!grab||(e&&grab.id!==e.pointerId))return;
   const {id,moved}=grab;grab=null;
   toggle.classList.remove('is-grabbed');
   if(moved){
     skipTapUntil=performance.now()+420;
     last=performance.now();wake();
   }
   if(toggle.hasPointerCapture(id))toggle.releasePointerCapture(id);
 }
 toggle.addEventListener('pointerdown',e=>{
   if(!wanted||quiet.matches||!e.isPrimary||e.button!==0)return;
   skipTapUntil=0;
   grab={id:e.pointerId,fromX:e.clientX,fromY:e.clientY,baseX:P.x,baseY:clamp(P.y-rest,-13,23),x:0,y:0,angle:0,moved:false};
 });
 addEventListener('pointermove',e=>{
   if(!grab||e.pointerId!==grab.id)return;
   const dx=e.clientX-grab.fromX,dy=e.clientY-grab.fromY;
   if(!grab.moved){
     if(Math.hypot(dx,dy)<6)return;
     grab.moved=true;
     toggle.setPointerCapture(e.pointerId);
     toggle.classList.add('is-grabbed');
     last=performance.now();
   }
   grab.x=clamp(grab.baseX+dx*.52,-20,20);
   grab.y=clamp(grab.baseY+dy*.64,-13,24);
   grab.angle=clamp(dx*.003,-.091,.091);
   e.preventDefault();wake();
 },{passive:false});
 for(const event of ['pointerup','pointercancel'])addEventListener(event,endGrab,{passive:true});
 toggle.addEventListener('lostpointercapture',endGrab);
 addEventListener('blur',()=>endGrab());
 toggle.addEventListener('keydown',e=>{
   if(!wanted||quiet.matches||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   const x=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
   const y=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
   P.vx=clamp(P.vx+x*78,-130,130);
   P.vy=clamp(P.vy+y*86,-145,145);
   P.va=clamp(P.va+x*.24,-.48,.48);
   last=performance.now();wake();
 });
 toggle.onclick=e=>{
   if(e.detail>0&&performance.now()<skipTapUntil){e.preventDefault();return;}
   setOpen(!expanded);
 };
 for(const a of links.querySelectorAll('a'))a.addEventListener('click',()=>{
     const item=document.getElementById(a.hash.slice(1));setOpen(false,true);
     if(item){item.setAttribute('tabindex','-1');item.focus({preventScroll:true})}
 });
 document.addEventListener('pointerdown',e=>{if(expanded&&!root.contains(e.target))setOpen(false)},{passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded){e.preventDefault();setOpen(false,true)}});
 addEventListener('scroll',()=>{scrollState();if(visible&&metricsDirty)wake()},{passive:true});
 addEventListener('resize',()=>{metricsDirty=true;scrollState();wake()},{passive:true});
 quiet.addEventListener('change',()=>{if(quiet.matches)endGrab();metricsDirty=true;wake()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=performance.now();scrollState();wake()}});
 scrollState();
})()

