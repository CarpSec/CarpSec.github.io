'use strict';
/* Adherent grains: keep common material, pool nearby donors to receivers,
   and pull rounded grains out of the old strokes into the next contours. */
function createLiquid(canvas,vector,text,outgoing,path){
 const WORDS=window.tonyContent?.phrases || ['我是Carp','欢迎来到我的个人网站','肥肠高兴认识你！','欢迎到页面下方添加我的联系方式！','祝你每天都开开心心~'];
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
 const FONTS='InkLatin,InkCJK,Georgia,serif';
 const layer=canvas.getContext('2d',{alpha:true});
 const mask=document.createElement('canvas'),ctx=mask.getContext('2d',{willReadFrequently:true});
 let w=0,h=0,RD=1,k=1,mw=0,mh=0,layouts=[],pairs=[],img=null;
 let previous='',stateStamp='';
 function fit(s,size){ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='700 '+size+'px '+FONTS;return ctx.measureText(s)}
 function layout(W,H,DP){
   if(!ctx||!layer||!W||!H)return;
   w=W;h=H;RD=DP;
   const base=Math.min(w*.171,h*.27,206),maxW=Math.min(w*.89,1560);
   layouts=WORDS.map(s=>{
    let info=fit(s,base);
    const fs=Math.min(base,base*maxW/Math.max(6,info.width));
    info=fit(s,fs);
    return {s,fs,ww:info.width,yy:((info.actualBoundingBoxAscent||fs*.76)-(info.actualBoundingBoxDescent||0))*.5,xoff:((info.actualBoundingBoxLeft||0)-(info.actualBoundingBoxRight||0))*.5}
   });
   k=Math.min(w<550?1.42:1.08,1320/(w+18));
   mw=Math.ceil((w+18)*k);mh=Math.ceil(Math.min(h*.57+20,base*1.78+42)*k);
   mask.width=mw;mask.height=mh;img=ctx.createImageData(mw,mh);
   canvas.width=Math.max(1,Math.floor(w*RD));canvas.height=Math.max(1,Math.floor(h*RD));
   vector.setAttribute('viewBox','0 0 '+w+' '+h);
   const masks=layouts.map(({s,fs,yy,xoff})=>{
      ctx.clearRect(0,0,mw,mh);
      ctx.font='700 '+(fs*k)+'px '+FONTS;ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillStyle='#181614';ctx.fillText(s,mw*.5+xoff*k,mh*.5+yy*k);
      const src=ctx.getImageData(0,0,mw,mh).data,A=new Uint8Array(mw*mh);
      for(let i=0;i<A.length;i++)A[i]=src[i*4+3];
      return A
   });
   pairs=masks.map((A,i)=>buildPair(A,masks[(i+1)%masks.length]));
   previous='';stateStamp='';
 }
 function pointAt(i){return {x:(i%mw+.5-mw*.5)/k,y:(Math.floor(i/mw)+.5-mh*.5)/k}}
 function buildPair(A,B){
   const from=[],to=[],shared=[];
   const aa=[],bb=[];
   // Column-major scan gives stable left-to-right order. Do not carry
   // the pixels where source and destination already coincide.
   for(let x=0;x<mw;x++)for(let y=0;y<mh;y++){
      const i=y*mw+x,a=A[i],b=B[i];
      let s=Math.min(a,b);
      if(s&&x>2&&y>2&&x<mw-3&&y<mh-3){
        const edges=[i-mw*2,i+mw*2,i-2,i+2,i+mw-1,i-mw+1];
        let support=0;for(const v of edges)support+=Math.min(A[v],B[v]);
        // Small accidental intersections are carried rather than left as
        // stray slivers; major shared strokes stay correctly anchored.
        s=Math.round(s*ss(157,620,support))
      }
      if(s)shared.push(i,s);
      if(a>s){from.push(i);aa.push(a-s)}
      if(b>s){to.push(i);bb.push(b-s)}
   }
   const split=w<560?10:21,by=2;
   const regions=[];
   // Weighted quantile splits balance transfer mass globally without forcing
   // short and long strings onto a uniform normalized outline.
   function coarse(ids,al,N){
     const total=al.reduce((a,b)=>a+b,0),bands=Array.from({length:N},()=>[]);
     let acc=0;
     for(let i=0;i<ids.length;i++){const j=Math.min(N-1,Math.floor((acc+al[i]*.5)*N/Math.max(1,total)));bands[j].push({id:ids[i],a:al[i]});acc+=al[i]}
     return bands
   }
   function fine(band,N){
     band.sort((g,f)=>(Math.floor(g.id/mw)-Math.floor(f.id/mw))||(g.id%mw-f.id%mw));
     return coarse(band.map(o=>o.id),band.map(o=>o.a),N)
   }
   const left=coarse(from,aa,split),right=coarse(to,bb,split);
   for(let j=0;j<split;j++){
      const as=fine(left[j],by),bs=fine(right[j],by);
      for(let row=0;row<by;row++)regions.push([as[row],bs[row],j,row])
   }
   function center(points,target=null){
     let cx=0,cy=0,s=0;
     for(const item of points){const p=pointAt(item.id);cx+=p.x*item.a;cy+=p.y*item.a;s+=item.a}
     return {x:cx/Math.max(s,1),y:cy/Math.max(s,1),mass:s/(255*k*k)}
   }
   function anchor(points,C,D){
     const dx=D.x-C.x,dy=D.y-C.y,l=Math.hypot(dx,dy),nudge=Math.min(13,l*.13);
     const aim={x:C.x+dx/Math.max(1,l)*nudge,y:C.y+dy/Math.max(1,l)*nudge};
     let min=Infinity,pos=aim;
     for(const item of points){const q=pointAt(item.id);const score=(q.x-aim.x)**2+(q.y-aim.y)**2+(item.a<144?38:0);if(score<min){pos=q;min=score}}
     return pos
   }
   function attach(points,P){
     let N=points.length,dmax=2,pixels=new Uint32Array(N),alpha=new Uint8Array(N),dist=new Float32Array(N);
     for(let j=0;j<N;j++){const {id,a}=points[j],q=pointAt(id);const d=Math.hypot(q.x-P.x,(q.y-P.y)*.84);pixels[j]=id*4+3;alpha[j]=a;dist[j]=d;dmax=Math.max(dmax,d)}
     for(let j=0;j<N;j++)dist[j]/=dmax;
     return {pixels,alpha,dist}
   }
   function byHeight(list){return list.slice().sort((a,b)=>a.id/mw-b.id/mw)}
   function skinpoints(points,N,P,other){
     const aim=byHeight(points.filter(q=>q.a>112));
     const all=aim.length?aim:byHeight(points);
     const ox=other.x-P.x,oy=other.y-P.y,L=Math.max(1,Math.hypot(ox,oy));
     const r=[];
     for(let i=0;i<N;i++){
       const begin=Math.floor(i*all.length/N),stop=Math.max(begin+1,Math.ceil((i+1)*all.length/N));
       let high=-Infinity,best=all[begin]||all[0];
       for(let j=begin;j<stop&&j<all.length;j++){
         const q=pointAt(all[j].id),d=((q.x-P.x)*ox+(q.y-P.y)*oy)/L;
         const v=d*.64-Math.abs(q.y-P.y)*.074+all[j].a*.018;
         if(v>high){high=v;best=all[j]}
       }
       r.push(best?pointAt(best.id):P)
     }
     return r
   }
   const streams=[];
   for(const [x,y,group,row] of regions){
     if(!x.length||!y.length)continue;
     const X=center(x),Y=center(y),P=anchor(x,X,Y),Q=anchor(y,Y,X);
     const dx=Q.x-P.x,dy=Q.y-P.y,l=Math.hypot(dx,dy),sign=row?1:-1;
     // Respect the closest local destination; use a short monotonic arc
     // above or below the baseline to keep neighboring ink streams orderly.
     const bend=sign*Math.min(w*.109,16+l*.22)*ss(3,51,l);
     const C1={x:P.x+dx*.32,y:P.y+dy*.18+bend};
     const C2={x:P.x+dx*.72,y:P.y+dy*.70+bend*.71};
     const area=(X.mass+Y.mass)*.5,N=Math.max(13,Math.min(49,Math.round(Math.sqrt(area)*(w<550?1.11:.83))));
     const DX=skinpoints(x,N,P,Q),DY=skinpoints(y,N,Q,P);
     const grains=DX.map((q,i)=>{
        const b=DY[i],xf=b.x-q.x,yf=b.y-q.y,L=Math.hypot(xf,yf);
        const v=(i+.5)/N, offset=(v-.5)*Math.min(28,L*.22);
        const radius=clamp(Math.sqrt(area/Math.max(1,N))*.286,w<550?.47:.63,w<550?1.43:2.28)*(.72+.55*((i*13+group*3+row)%19)/18);
        return {a:q,b,c1:{x:q.x+xf*.29,y:q.y+yf*.23+bend*.74+offset},c2:{x:q.x+xf*.73,y:q.y+yf*.70+bend*.44+offset*.63},L,radius,
          lag:.02+.18*v+.022*((group+i)%3)};
     });
     streams.push({P,Q,C1,C2,l,grains,area,start:.018+.175*group/(split-1)+row*.024,
       end:.82+.174*group/(split-1),src:attach(x,P),dst:attach(y,Q)})
   }
   return {streams,shared:Uint32Array.from(shared),A,B,grainCount:streams.reduce((n,f)=>n+f.grains.length,0)}
 }
 function setText(x,i,s,X,Y){
    const h=layouts[i];if(x.textContent!==h.s)x.textContent=h.s;
    x.setAttribute('font-size',h.fs.toFixed(2));
    x.setAttribute('transform','translate('+X.toFixed(2)+' '+Y.toFixed(2)+') scale('+s.toFixed(5)+') translate('+h.xoff.toFixed(2)+' '+h.yy.toFixed(2)+')')
 }
 function release(depart,dist){
    if(depart<=0)return 1;
    if(depart>=1)return 0;
    const edge=.165;const front=1.10-depart*1.25;
    return 1-ss(front-edge,front+edge*.45,dist)
 }
 function deposit(arrive,dist){
    if(arrive<=0)return 0;
    if(arrive>=1)return 1;
    const front=arrive*1.28-.12;
    return 1-ss(front-.115,front+.13,dist)
 }
 function shape(p,i,alpha,dis,state,fn){
    if(state<=0&&fn===deposit||state>=1&&fn===release)return;
    if(state<=0&&fn===release||state>=1&&fn===deposit){for(let j=0;j<i.length;j++)p[i[j]]=Math.min(255,p[i[j]]+alpha[j]);return;}
    for(let j=0;j<i.length;j++)p[i[j]]=Math.min(255,p[i[j]]+Math.round(alpha[j]*fn(state,dis[j])))
 }
 function paintMask(pair,phase){
   const px=img.data;
   // R/G/B are uniform ink; clear previous alpha and keep exact
   // source/receiver anti-aliasing from the font outlines.
   px.fill(0);
   for(let j=0;j<pair.shared.length;j+=2)px[pair.shared[j]*4+3]=pair.shared[j+1];
   for(const f of pair.streams){
      let step=clamp((phase-f.start)/(f.end-f.start));
      f.step=step;
      const donor=ss(.073,.602,step),receiver=ss(.585,.988,step);
      shape(px,f.src.pixels,f.src.alpha,f.src.dist,donor,release);
      shape(px,f.dst.pixels,f.dst.alpha,f.dst.dist,receiver,deposit);
   }
   // Exact boundary masks guarantee a seamless vector ⇄ ink handoff.
   if(phase<.037||phase>.984){
     const end=phase>.5,blend=end?ss(.984,1,phase):1-ss(0,.037,phase),original=end?pair.B:pair.A;
     for(let i=0;i<original.length;i++){
       const j=i*4+3;px[j]=Math.round(mix(px[j],original[i],blend))
     }
   }
   for(let i=0;i<px.length;i+=4)if(px[i+3]){px[i]=24;px[i+1]=22;px[i+2]=20}
   ctx.putImageData(img,0,0)
 }
 function curve(f,t){
   const v=1-t,P=f.a,Q=f.b,A=f.c1,B=f.c2;
   return {x:v*v*v*P.x+3*v*v*t*A.x+3*v*t*t*B.x+t*t*t*Q.x,
     y:v*v*v*P.y+3*v*v*t*A.y+3*v*t*t*B.y+t*t*t*Q.y}
 }
 function face(c,x,y,r){
   if(r>.19){c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2);}
 }
 // A short pinched neck exists only at an actual donor or receiver edge.
 // Most of each trajectory is a clean round grain, not a line or a cloud.
 function neck(c,a,b,r,pull){
   const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);
   if(l<.38||pull<.025||l>r*3.05)return;
   const ux=dx/l,uy=dy/l,nx=-uy,ny=ux;
   const base=r*.62*pull,end=r*.52*pull,lp=l*.49;
   c.moveTo(a.x+nx*base,a.y+ny*base);
   c.bezierCurveTo(a.x+nx*base+ux*lp,a.y+ny*base+uy*lp,b.x+nx*end-ux*l*.26,b.y+ny*end-uy*l*.26,b.x+nx*end,b.y+ny*end);
   c.lineTo(b.x-nx*end,b.y-ny*end);
   c.bezierCurveTo(b.x-nx*end-ux*l*.28,b.y-ny*end-uy*l*.28,a.x-nx*base+ux*lp,a.y-ny*base+uy*lp,a.x-nx*base,a.y-ny*base);
   c.closePath()
 }
 function grains(c,f,beads){
    for(const g of f.grains){
       const t=clamp((f.step-g.lag)/(.967-g.lag));
       if(t<.008||t>.998||g.L<1.5)continue;
       // Each tiny grain moves independently once free of the outline.
       const fly=ss(.008,.984,t),p=curve(g,fly);
       const life=ss(.004,.106,t)*(1.-ss(.892,1.,t));
       const radius=g.radius*life;
       if(beads){face(c,p.x,p.y,radius);continue}
       if(t<.14){
          const adhere=ss(.026,.058,t)*(1.-ss(.079,.14,t));
          neck(c,g.a,p,Math.max(.71,radius),adhere);
       } else if(t>.873){
          const adhere=ss(.873,.928,t)*(1.-ss(.950,.988,t));
          neck(c,g.b,p,Math.max(.71,radius),adhere);
       }
    }
 }
 function paint(pair,t,center,scale){
   paintMask(pair,t);
   layer.setTransform(RD,0,0,RD,0,0);layer.clearRect(0,0,w,h);
   layer.save();
   layer.translate(w*.5,center);layer.scale(scale,scale);
   // Fine point grains in flight; two very brief boundary necks.
   layer.beginPath();
   for(const f of pair.streams)grains(layer,f,false);
   layer.fillStyle='#181614';layer.fill();
   layer.beginPath();
   for(const f of pair.streams)grains(layer,f,true);
   layer.fill();
   layer.imageSmoothingEnabled=true;layer.imageSmoothingQuality='high';
   layer.drawImage(mask,-mw/(k*2),-mh/(k*2),mw/k,mh/k);
   if(document.documentElement.dataset.appearance==='dark'){
      layer.setTransform(RD,0,0,RD,0,0);
      layer.globalCompositeOperation='source-in';
      layer.fillStyle='#eae6dd';layer.fillRect(0,0,w,h);
   }
   layer.restore();
 }
 function frame(time,centerY,scale,reduced){
    if(!layouts.length)return {};
    const hold=2.90,duration=1.53,L=hold+duration;
    const a=reduced?0:Math.floor(time/L)%WORDS.length,b=(a+1)%WORDS.length,t=reduced?0:clamp((time%L-hold)/duration);
    const morph=t>.007&&t<.993;
    if(morph&&pairs[a]){
       canvas.style.visibility='visible';vector.style.visibility='hidden';
       const stamp=(document.documentElement.dataset.appearance||'light')+'|'+a+'|'+t.toFixed(4)+'|'+centerY.toFixed(2)+'|'+scale.toFixed(4);
       if(stamp!==stateStamp){paint(pairs[a],t,centerY,scale);stateStamp=stamp}
    }else{
       canvas.style.visibility='hidden';vector.style.visibility='visible';
       const i=t>=.993?b:a,signature=i+'|'+centerY.toFixed(2)+'|'+scale.toFixed(4);
       if(signature!==previous){
         setText(text,i,scale,w*.5,centerY);text.style.opacity='1';outgoing.style.opacity='0';path.style.opacity='0';previous=signature
       }
    }
    return {phrase:WORDS[t>=.993?b:a],mode:morph?'adherent-grains':'vector',part:morph?t.toFixed(3):'',count:morph?pairs[a].grainCount:0}
 }
 return {layout,frame,words:WORDS,hasCanvas:!!ctx&&!!layer,fonts:FONTS};
}

