'use strict';
(() => {
const cv=document.querySelector('#lettering'),stage=document.querySelector('.stage'),intro=document.querySelector('.intro'),badge=document.querySelector('#badge'),svg=document.querySelector('#tether');
const read=id=>document.getElementById(id);
const runway=intro.querySelector('.badge-runway');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const liquid=createLiquid(cv,read('inkVector'),read('inkText'),read('inkOut'),read('inkBridge'));
const clip=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const x=clip((v-a)/(b-a));return x*x*(3-2*x)};
const lanyard=makeLanyard(svg),dock=read('badgeDock'),gear=read('badgeHardware'),castFront=read('castFront');
let vw=0,vh=0,dpr=1,p=0,target=0,frame=0,last=0,shown=false,inView=true,inkTime=0,assets=false,fallen=false,hand=null;
let badgeW=0,badgeH=0,anchor=0,hang=0,rope=0,g=0,rigAge=0,dockY=0,dockH=0;
const point={x:0,y:0,vx:0,vy:0,a:0,va:0};
// A slight free pivot around the white plate's eyelet during arrival.
const W={a:0,v:0,yaw:0,spin:0,hook:0,hookV:0,face:0,faceV:0,facePassed:false,room:0};
let caught=false,grabEngine=false,retreat=null,pullUp=0;
const retractTop=.33,retractEnd=.025;
const renderedY=()=>point.y-pullUp*Math.max(32,point.y+badgeH*1.09+58);
const strapWidth=()=>lanyard.sceneWidth(vw);
const badgeActions=createBadgeFlip(stage,badge,wake,flipImpulse);
function flipImpulse(back){
 W.facePassed=false;
 if(reduced.matches||hand?.dragging||!fallen||!shown)return;
 // A tap transfers a bounded impulse to the tether and a lighter twist
 // to the plate. The same springs settle both; no second visual rig.
 const side=back?1:-1;
 point.vx+=side*(vw<540?112:154)*clip(1-Math.abs(point.vx)/255);
 point.va+=side*.19*clip(1-Math.abs(point.va)/1.4);
 W.spin+=side*.76*clip(1-Math.abs(W.spin)/1.65);
}
const plateYaw=()=>W.yaw+W.face;
const reserveWallet=()=>badgeActions.back()||W.face>Math.PI*.50;
function liftForWallet(){return reserveWallet()?clip(hang-14+dockY+dockH-(vh-68),0,86):0}
function flipStep(dt){
 const goal=badgeActions.back()?Math.PI:0,room=liftForWallet();
 if(reduced.matches){W.face=goal;W.faceV=0;W.room=room;return}
 W.room=mix(W.room,room,1-Math.exp(-dt*8.5));
 for(let left=dt;left>0;){
   const h=Math.min(left,1/165);
   // Let the hinge pass the target, then reverse on its own spring.
   // Less damping after first contact makes the return swings legible.
   const before=W.face-goal;
   const damping=W.facePassed?7.4:13.8;
   W.faceV+=(-113*before-damping*W.faceV)*h;
   W.face+=W.faceV*h;
   if(before*(W.face-goal)<0)W.facePassed=true;
   left-=h;
 }
 if(Math.abs(W.face-goal)<.002&&Math.abs(W.faceV)<.02){W.face=goal;W.faceV=0}
}
function size(){
 const oldW=vw,oldH=vh;vw=stage.clientWidth;vh=stage.clientHeight;
 badgeW=badge.offsetWidth;badgeH=badge.offsetHeight;dockY=dock.offsetTop;dockH=dock.offsetHeight;
 const hole=dockH*.0468+badgeW*.0264;
 castFront.style.setProperty('--cast-width',dock.offsetWidth+'px');
 castFront.style.setProperty('--cast-height',dockH+'px');
 castFront.style.setProperty('--cast-hole',hole.toFixed(2)+'px');
 anchor=clip(vw*(vw<540?.153:.068),47,124);
 const originalHang=clip(vh*.768-badgeH*.936+15,clip(vh-badgeH*.961-23,33,92),vh*.53);
 // Give the visible woven strap more run by extending its physical rest
 // length, not by clipping a blue graphic or offsetting the buckle alone.
 // Preserve room for the badge and the bottom hint.
 const plateBottom=dockY+dockH;
 const clothExtra=vw<540?58:72,free=vh-originalHang-plateBottom-Math.max(26,vh*.072);
 hang=originalHang+clip(free,0,clothExtra);g=clip(vh*2.72,1050,2190);
 rope=Math.hypot(anchor,hang)-g*Math.hypot(anchor,hang)/(2*116*hang);
 if(oldW){point.x=(point.x-oldW*.5)*vw/oldW+vw*.5;point.y*=vh/oldH}
 dpr=Math.min(devicePixelRatio||1,1.55,Math.sqrt(2400000/(vw*vh)));
 lanyard.viewport(vw,vh);
 if(assets)liquid.layout(vw,vh,dpr);
 scroll();wake()
}
function ropePaths(half,b,end){
 const sx=vw*.5+half*anchor,sy=-15;
 const ex=end.x,ey=end.y;
 const dx=ex-sx,dy=ey-sy,dist=Math.hypot(dx,dy);
 // A taut strap follows the straight line to the mouth.
 // Reserve curvature for compression or motion, not static tension.
 const bend=clip((rope-dist-2)*.26,0,33)*half;
 const shake=clip(point.vx*.034- W.spin*3.3,-26,26)*Math.max(0.,Math.min(1.,(ey+20)/90));
 lanyard.draw(half,{sx,sy,x1:sx+dx*.28+bend-shake*.20,x2:sx+dx*.68+bend+shake,y1:mix(sy,ey,.28),y2:mix(sy,ey,.68),ex,ey},b*(1-.19*Math.abs(Math.sin(plateYaw()))),1,clip((ey-sy)/145,.62,1));
}
const degrees=a=>a*180/Math.PI;
function normalConnector(){
 const a=W.a,K=point.a,zero=badgeW*.5;
 const gx=zero,gy=dockY+dockH*.0468+badgeW*.06*.44;
 const hw=(.329/1.125)*badgeH/260,rot=a*.27,c=Math.cos(rot),s=Math.sin(rot),pc=Math.cos(K),ps=Math.sin(K);
 const port=paintHookYaw(W.hook,reduced.matches,{yaw:plateYaw(),roll:a-rot,scale:dock.offsetWidth/(hw*100)});
 const localToStage=(px,py)=>{
   const u=(px-port.x)*hw,v=(py-port.y)*hw,x=gx+u*c-v*s-zero,y=gy+u*s+v*c-badgeH*.006;
   return {x:point.x+x*pc-y*ps,y:renderedY()-2+badgeH*.006+x*ps+y*pc};
 };
 gear.style.transform='translate3d('+gx.toFixed(3)+'px,'+gy.toFixed(3)+'px,0) rotate('+rot.toFixed(6)+'rad) scale('+hw.toFixed(6)+') translate('+(-port.x).toFixed(5)+'px,'+(-port.y).toFixed(5)+'px)';
 const center=localToStage(port.x,port.y);
 gear.dataset.renderPort=[center.x.toFixed(3),center.y.toFixed(3)].join(',');
 return {end:side=>localToStage(54+side*13,5.8),scale:hw*100,roll:K+rot};
}
function drawNormal(){
 lanyard.viewport(vw,vh);
 const b=strapWidth(),port=normalConnector();ropePaths(-1,b,port.end(-1));ropePaths(1,b,port.end(1));
 const hinge=dockY+dockH*.0468+badgeW*.0264-badgeH*.006;
 const x=point.x-Math.sin(point.a)*hinge,y=renderedY()-2+badgeH*.006+Math.cos(point.a)*hinge;
 gear.dataset.designPort=[x.toFixed(3),y.toFixed(3)].join(',');
 paintBadgeAssembly({w:vw,h:vh,x,y,width:dock.offsetWidth,
   angle:point.a+W.a,yaw:plateYaw(),curves:lanyard.curves,hardware:port});
}
function paintCasts(){
 const hinge=dockY+dockH*.0468+badgeW*.0264-badgeH*.006;
 const gx=point.x-Math.sin(point.a)*hinge,gy=renderedY()-2+badgeH*.006+Math.cos(point.a)*hinge;
 const tiltZ=degrees(point.a+W.a);
 const deep=Math.abs(degrees(W.a))*.22+clip((hang-15-point.y)*.045,-2,15);
 const offsetX=badgeW*.070+deep*.79,offsetY=badgeW*.078+deep*.92;
 castFront.style.transform='translate3d('+(gx+offsetX).toFixed(2)+'px,'+(gy+offsetY).toFixed(2)+'px,0) rotate('+tiltZ.toFixed(2)+'deg) rotateY('+degrees(plateYaw()).toFixed(2)+'deg)';
 castFront.style.setProperty('--shadow-soft',clip(badgeW*.026+deep*.37,5.8,15).toFixed(2)+'px');
 castFront.style.opacity=(.45+.55*Math.abs(Math.cos(plateYaw()))).toFixed(3);
}
function place(){
 badge.style.transform='translate3d('+(point.x-badgeW*.5).toFixed(2)+'px,'+(renderedY()-2).toFixed(2)+'px,0) rotate('+point.a.toFixed(4)+'rad)';
 badge.style.setProperty('--frontSwing',degrees(W.a).toFixed(2)+'deg');
 badge.style.setProperty('--badge-yaw',degrees(plateYaw()).toFixed(2)+'deg');
 drawNormal();
 paintCasts();
 stage.dataset.badgeTime=rigAge.toFixed(3);
 stage.dataset.badgePose=[point.x,renderedY(),point.a,W.a,plateYaw()].map(x=>x.toFixed(3)).join(',');
 if(reserveWallet()){
   const frame=stage.getBoundingClientRect(),card=read('frontSurface').getBoundingClientRect();
   badgeActions.sync(shown&&card.bottom-frame.y>56,plateYaw(),card.x+card.width/2-frame.x,card.bottom-frame.y,vw,vh);
 }else badgeActions.sync(false,plateYaw(),0,0,vw,vh);
 stage.style.setProperty('--hint',(!hand?.dragging?ss(.56,.99,rigAge)*ss(.29,.51,p)*.83:0).toFixed(3));
}
// The plate can twist at the clasp independently of the rope pendulum.
function swivel(dt,torque=0){
 if(reduced.matches){W.yaw=W.spin=0;return}
 W.spin=clip(W.spin+(torque-8.7*W.yaw-(grabEngine?2.36:1.62)*W.spin)*dt,-12,12);
 W.yaw+=W.spin*dt;
 if(Math.abs(W.yaw)>2.98){W.yaw=clip(W.yaw,-2.98,2.98);W.spin*=-.26}
 if(Math.abs(W.yaw)<.001&&Math.abs(W.spin)<.006&&Math.abs(torque)<.03)W.yaw=W.spin=0;
}
function plateSwing(dt,lateral,clasp){
 if(reduced.matches){W.a=W.v=0;return}
 const impulse=clip(-lateral*.00032-clasp*.026,-.44,.44);
 W.v=clip(W.v+(-5.5*W.a-(grabEngine?1.58:1.08)*W.v+impulse)*dt,-.44,.44);
 W.a+=W.v*dt;
 const limit=grabEngine?.051:.109;
 if(Math.abs(W.a)>limit){W.a=clip(W.a,-limit,limit);W.v*=-.36}
 if(Math.abs(W.a)<.00012&&Math.abs(W.v)<.0017&&Math.abs(impulse)<.035)W.a=W.v=0;
}
function arrivalTether(dt){
 const q=point;
 if(reduced.matches&&!hand){q.x=vw*.5;q.y=hang-14-W.room;q.a=0;q.vx=q.vy=q.va=0;plateSwing(dt,0,0);swivel(dt);return}
 // Unilateral elastic constraints. The lanyard catches the initial free
 // fall with a low-loss vertical catch. Air drag damps the remaining sway.
 let fx=-q.vx*.28,fy=g-q.vy*.55,tor=-12.6*Math.sin(q.a)-1.38*q.va,tension=0;
 if(q.y>-17)for(const side of [-1,1]){
    const dx=vw*.5+anchor*side-q.x,dy=-15-q.y,l=Math.hypot(dx,dy),ext=l-(rope-W.room);
    if(ext>0&&l>1){
      const UX=dx/l, UY=dy/l;
      const speed=-q.vx*UX-q.vy*UY;
      const force=Math.max(0,116*ext+6.1*speed);
      tension+=force;
      fx+=force*UX;fy+=force*UY
    }
 }
 if(!caught&&q.vy>40&&tension>g*.54){
    caught=true;
    if(!reduced.matches){
      q.vx+=vw<540?172:217;q.va+=.256;
      W.v-=.36;W.spin+=1.44;
    }
 }
 tor+=clip(q.vx*.0021,-.42,.42);
 q.vx=clip(q.vx+fx*dt,-2400,2400);q.vy=clip(q.vy+fy*dt,-2800,2800);
 q.x+=q.vx*dt;q.y+=q.vy*dt;
 q.va=clip(q.va+tor*dt,-6,6);q.a+=q.va*dt;
 plateSwing(dt,fx,tor);swivel(dt,clip(q.vx*.0042,-.72,.72));
 const angleLimit=.179;
 if(Math.abs(q.a)>angleLimit){q.a=clip(q.a,-angleLimit,angleLimit);q.va*=-.26}
 // Keep the actual plate corners within the visible stage.
 if(q.y> -badgeH*.20){
   const hinge=dockY+dockH*.0468+badgeW*.0264-badgeH*.006;
   const w=badgeW*.44,top=-dockH*.0468-badgeW*.0264,bottom=dockH+top;
   const xp=-hinge*Math.sin(q.a),yp=hinge*Math.cos(q.a)+badgeH*.006-2;
   const angle=q.a+W.a,c=Math.cos(angle),s=Math.sin(angle);
   const lo=xp-Math.abs(c)*w+Math.min(-top*s,-bottom*s);
   const hi=xp+Math.abs(c)*w+Math.max(-top*s,-bottom*s);
   const lower=yp+Math.abs(s)*w+Math.max(top*c,bottom*c);
   const x0=8.5-lo,x1=vw-8.5-hi;
   if(x1>=x0&&(q.x<x0||q.x>x1)){q.x=clip(q.x,x0,x1);q.vx*=-.23}
   else if(x1<x0){q.x=(x0+x1)*.5;q.vx*=.38}
   const finalY=vh-(reserveWallet()?62:9)-lower;
   if(q.y>finalY){q.y=finalY;if(q.vy>0)q.vy*=-.42}
 }
}
// First-release pointer physics (9a39e56): same planar spring forces,
 // local grip lever, integration caps and edge responses. The current strap
 // rest length and badge dimensions are used rather than the old art sizes.
function firstTether(dt){
 const q=point,grip=hand?.dragging?hand:null;
 if(reduced.matches&&!grip){q.x=vw*.5;q.y=hang-14-W.room;q.a=0;q.vx=q.vy=q.va=0;swivel(dt);return}
 let fx=-q.vx*.54,fy=g-q.vy*.57,tor=-15.6*Math.sin(q.a)-2.12*q.va;
 if(q.y>-17)for(const side of [-1,1]){
    const dx=vw*.5+anchor*side-q.x,dy=-15-q.y,l=Math.hypot(dx,dy),ext=l-(rope-W.room);
    if(ext>0&&l>1){
      const UX=dx/l, UY=dy/l;
      const speed=-q.vx*UX-q.vy*UY;
      const force=Math.max(0,116*ext+5.4*speed);
      fx+=force*UX;fy+=force*UY
    }
 }
 let twist=0;
 if(grip){
    const c=Math.cos(q.a),s=Math.sin(q.a),x=grip.rx*c-grip.ry*s,y=grip.rx*s+grip.ry*c;
    const ex=grip.x-q.x-x,ey=grip.y-q.y-y;
    const hx=clip(108*ex-13*(q.vx-q.va*y),-7600,7600),hy=clip(108*ey-13*(q.vy+q.va*x),-7600,7600);
    fx+=hx;fy+=hy;
    tor+=(x*hy-y*hx)/Math.max(3200,badgeH*badgeH*.71);
    twist=clip(hx*.004+(x/Math.max(badgeW,1))*hy*.005,-18,18);
 }
 else tor+=clip(q.vx*.012,-3,3);
 q.vx=clip(q.vx+fx*dt,-2400,2400);q.vy=clip(q.vy+fy*dt,-2800,2800);
 q.x+=q.vx*dt;q.y+=q.vy*dt;
 q.va=clip(q.va+tor*dt,-6,6);q.a+=q.va*dt;
 if(Math.abs(q.a)>1.30){q.a=clip(q.a,-1.30,1.30);q.va*=-.33}
 const lim=badgeW*.46;
 if(q.x<lim||q.x>vw-lim){q.x=clip(q.x,lim,vw-lim);q.vx*=-.27}
 let floor=vh-badgeH*.31;
 if(reserveWallet()){
   const hinge=dockY+dockH*.0468+badgeW*.0264-badgeH*.006;
   const socketY=hinge*Math.cos(q.a)+badgeH*.006-2;
   const a=q.a+W.a,c=Math.cos(a),s=Math.sin(a),w=badgeW*.44;
   const top=-dockH*.0468-badgeW*.0264,bottom=dockH+top;
   const edge=socketY+Math.abs(s)*w+Math.max(top*c,bottom*c);
   floor=Math.min(floor,vh-62-edge);
 }
 if(q.y>floor){q.y=floor;if(q.vy>0)q.vy*=-.28}
 // Preserve continuity if grabbed during the entrance, without charging
 // the original drag solver with a second spring or a staged arrival kick.
 swivel(dt,twist+clip(q.va*.43,-1.4,1.4));
 W.v+=(-24*W.a-9.8*W.v)*dt;W.a+=W.v*dt;
 if(Math.abs(W.a)<.00007&&Math.abs(W.v)<.00024)W.a=W.v=0;
}
function startRig(){
 point.x=vw*.5-clip(vw*.023,12,27);point.y=-dockY-dockH-23;point.vx=8;point.vy=clip(vh*.35,205,328);point.a=-.013;point.va=.026;
 W.a=-.029;W.v=-.030;W.yaw=-.16;W.spin=.025;W.hook=0;W.hookV=0;
 caught=false;grabEngine=false;rigAge=0;retreat=null;pullUp=0;fallen=true
}
function pointer(event){
 const r=stage.getBoundingClientRect();
 return [clip(event.clientX-r.left,8,vw-8),clip(event.clientY-r.top,-10,vh-12)];
}
badge.addEventListener('pointerdown',e=>{
 if(!shown||!fallen||hand||e.button!==0&&e.pointerType==='mouse'||e.target.closest('a'))return;
 e.preventDefault();
 const [x,y]=pointer(e),dx=x-point.x,dy=y-point.y,c=Math.cos(point.a),s=Math.sin(point.a),action=e.target.closest('[data-card-action]')?.dataset.cardAction;
 hand={id:e.pointerId,x,y,startX:x,startY:y,rx:dx*c+dy*s,ry:-dx*s+dy*c,threshold:e.pointerType==='touch'?8:5,dragging:false,action,t:performance.now(),swipeX:0};
 badge.setPointerCapture(e.pointerId);wake()
});
badge.addEventListener('pointermove',e=>{
 if(!hand||e.pointerId!==hand.id)return;
 e.preventDefault();
 const [x,y]=pointer(e),now=performance.now();
 const seconds=clip((now-hand.t)/1000,.010,.12);
 hand.swipeX=mix(hand.swipeX,clip((x-hand.x)/seconds,-2200,2200),.56);
 hand.x=x;hand.y=y;hand.t=now;
 if(!hand.dragging&&Math.hypot(hand.x-hand.startX,hand.y-hand.startY)>hand.threshold){
   hand.dragging=true;grabEngine=true;caught=true;badge.classList.add('is-held')
 }
 wake()
});
function release(e){
 if(!hand||e.pointerId!==hand.id)return;
 const done=hand;
 hand=null;badge.classList.remove('is-held');
 if(e.type==='pointerup'&&done.dragging&&!reduced.matches){
   const swipe=done.swipeX*Math.exp(-(performance.now()-done.t)/125);
   W.spin+=clip(swipe*.0044+point.vx*.0018,-8.2,8.2);
 }
 if(e.type==='pointerup'&&!done.dragging&&done.action){
   const [x,y]=pointer(e);
   if(Math.hypot(x-done.startX,y-done.startY)<=done.threshold)badgeActions.act(done.action)
 }
 wake()
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])badge.addEventListener(name,release);
badge.addEventListener('keydown',e=>{
 const kick={ArrowLeft:[-390,-65,-.95],ArrowRight:[390,-65,.95],ArrowUp:[0,-420,.35],ArrowDown:[0,290,-.35]};
 if(!shown||!kick[e.key])return;e.preventDefault();grabEngine=true;caught=true;const k=kick[e.key];point.vx+=k[0];point.vy+=k[1];point.va+=k[2];if(!reduced.matches)W.spin+=k[0]*.0053;wake()
});
function scroll(){
 const R=intro.getBoundingClientRect();
 const hold=runway?.offsetHeight||0,release=intro.offsetHeight-vh,entrance=Math.max(1,release-hold),travel=-R.top;
 inView=R.bottom>16&&R.top<vh;target=clip(travel/entrance);
 stage.dataset.badgeHold=(travel>=entrance&&travel<release)?'true':'false';
 wake()
}
function tick(now){
 frame=0;
 if(document.hidden||!inView)return;
 const raw=(now-last)/1000,dt=clip(raw,0,.05),mechanics=clip(raw,0,.105);last=now;
 const prior=p;
 if(reduced.matches)p=target;
 else p+= (target-p)*(1-Math.exp(-dt*13.3));
 if(Math.abs(target-p)<.0001)p=target;
 if(p>=.169&&!fallen)startRig();
 // On the way back up, keep drawing the same rig and haul its free
 // end upwards. Keep the entrance opacity until the entire badge exits.
 if(reduced.matches)retreat=null;
 else if(!retreat&&shown&&!hand&&p<retractTop&&p<prior){
   const from=Math.max(.146,Math.min(retractTop,prior));
   retreat={from,alpha:ss(.145,.272,from)};
 }
 if(retreat&&p>=retreat.from&&p>=prior)retreat=null;
 pullUp=retreat?1-ss(retractEnd,retreat.from,p):0;
 const exited=retreat&&p<=retractEnd;
 if(fallen&&!hand&&(exited||(!retreat&&p<.082))){fallen=false;hand=null;retreat=null;pullUp=0}
 const active=fallen&&(retreat!==null||p>.146);
 if(active!==shown){shown=active;badge.classList.toggle('is-active',active);stage.dataset.badgeActive=active?'true':'false'}
 const inert=!active||pullUp>.08;
 if(badge.inert!==inert)badge.inert=inert;
 stage.style.setProperty('--rig',active?(retreat?.alpha??ss(.145,.272,p)).toFixed(3):'0');
 if(active){
    rigAge+=mechanics;
    flipStep(dt);
    const advance=grabEngine?firstTether:arrivalTether;
    for(let left=grabEngine?dt:mechanics;left>0;){const h=Math.min(left,1/165);advance(h);left-=h}
    // The hook follows a small fraction of the card twist and lags the
    // lateral push, independently of the upper ring's in-plane swing.
    if(reduced.matches){W.hook=W.hookV=0}
    else{
       const pull=hand?.dragging?clip((hand.x-hand.startX)/260,-1,1)*.76:0;
       const wanted=clip(.94*W.yaw+.00135*point.vx+pull*.50,-1.12,1.12);
       for(let left=dt;left>0;){
          const h=Math.min(left,1/165);
          W.hookV+=(205*(wanted-W.hook)-27*W.hookV)*h;
          W.hook=clip(W.hook+W.hookV*h,-1.12,1.12);
          left-=h;
       }
       if(Math.abs(W.hook)<.002&&Math.abs(W.hookV)<.014&&Math.abs(wanted)<.002)W.hook=W.hookV=0;
    }
    place()
 }
 if(!active)badgeActions.sync(false,plateYaw(),0,0,vw,vh);
 if(assets){
    inkTime+=dt;
    const introMix=ss(.035,.79,p),scale=mix(1,vw<600?1.31:1.49,introMix);
    // Keep the current letter treatment; slide its baseline as a single layer.
    const bottomInset=clip(vh*.125,62,132);
    const center=mix(vh*.5,vh-bottomInset,ss(.06,.92,p));
    stage.style.setProperty('--ink-y',(center-vh*.5).toFixed(2)+'px');
    stage.style.setProperty('--ink-scale',scale.toFixed(3));
    stage.style.setProperty('--ink-alpha',mix(1,0,introMix).toFixed(3));
    stage.style.setProperty('--ink-weight',mix(0,vw<600?1.65:3.1,introMix).toFixed(2)+'px');
    stage.style.setProperty('--ink-soft',introMix>.015?'blur('+mix(0,vw<600?.74:1.15,introMix).toFixed(2)+'px)':'none');
    const state=liquid.frame(inkTime,center,scale,reduced.matches);
    if(state.phrase)stage.dataset.phrase=state.phrase;
    if(state.mode)stage.dataset.inkMode=state.mode;
    stage.dataset.inkPart=state.part||'';
    if(state.count)stage.dataset.grainCount=String(state.count);
 }
 if(!reduced.matches||hand||Math.abs(target-p)>.0001)wake()
}
function wake(){if(!frame&&!document.hidden&&inView)frame=requestAnimationFrame(tick)}
addEventListener('resize',size,{passive:true});
addEventListener('scroll',scroll,{passive:true});
document.addEventListener('visibilitychange',()=>{last=performance.now();wake()});
reduced.addEventListener('change',()=>{inkTime=0;wake()});
const copy=read('copyMail'),status=read('copyStatus');
if(copy)copy.onclick=async()=>{
 const text=window.tonyContent?.email || 'tht801113@163.com';
 try{await navigator.clipboard.writeText(text);status.textContent=(document.documentElement.lang==='en'?'Email copied.':'邮箱已复制。')}
 catch {
   const fld=document.createElement('textarea');fld.value=text;fld.setAttribute('aria-label',(document.documentElement.lang==='en'?'Email address':'邮箱地址'));
   fld.style.cssText='position:fixed;top:0;left:-1000px';document.body.appendChild(fld);fld.select();let success=false;
   try{success=document.execCommand('copy')}catch{}
   fld.remove();status.textContent=success?(document.documentElement.lang==='en'?'Email copied.':'邮箱已复制。'):(document.documentElement.lang==='en'?'Email address: ':'邮箱地址：')+text;
 }
};
document.querySelectorAll('a[href="#project-zhishi"]').forEach(a=>a.addEventListener('click',()=>{
 const box=document.querySelector('#project-zhishi details');if(box)box.open=true
}));
function revealProjectHash(){
 const id=location.hash.slice(1);
 if(!id.startsWith('project-'))return;
 const detail=document.getElementById(id)?.querySelector('details.record');
 if(detail)detail.open=true;
}
addEventListener('hashchange',revealProjectHash);
revealProjectHash();
if(!liquid.hasCanvas)stage.classList.add('no-canvas');
size();
(Promise.all(document.fonts?[
 document.fonts.load('700 100px InkLatin','Carp'),
 document.fonts.load('700 100px InkCJK',liquid.words.join(''))
]:[])).catch(()=>{}).then(()=>{
 assets=true;liquid.layout(vw,vh,dpr);stage.classList.add('ink-ready');wake()
});
})();
