'use strict';
function makeLanyard(svg){
 const nodes=s=>svg.querySelector(s);
 const material=['l','r'].map(s=>Object.fromEntries(['rope','weave','shadow','selvage','stitches','webbing'].map(k=>[k,nodes('#'+k+'-'+s)])));
 const pins=[
  {el:nodes('#pinGrok'),side:-1,t:.357,lean:-12,width:3.2,lo:63,hi:97},
  {el:nodes('#pinAdventure'),side:-1,t:.601,lean:8,width:2.15,lo:42,hi:66},
  {el:nodes('#pinDevfest'),side:1,t:.470,lean:14,width:2.9,lo:57,hi:87}
 ];
 const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
 let vw=0,vh=0;
 const curves={};
 function viewport(w,h){
   if(vw===w&&vh===h)return;
   vw=w;vh=h;svg.setAttribute('viewBox','0 0 '+w+' '+h)
 }
 function sceneWidth(vw){return clip(vw*.022,17.2,29)}
 function draw(side,control,width,ratio=1,room=1){
   const f=side<0?0:1;
   const {sx,sy,x1,y1,x2,y2,ex,ey}=control;
   curves[side]={...control,width};
   const fmt=x=>x.toFixed(2);
   const m=material[f], outer=[], inner=[], edge=[], dark=[];
   const xy=(x,y)=>fmt(x)+','+fmt(y);
   // Sample the cubic as a flat woven strip, not a round stroked cord.
   for(let i=0;i<=24;i++){
     const t=i/24,v=1-t;
     const x=v*v*v*sx+3*v*v*t*x1+3*v*t*t*x2+t*t*t*ex;
     const y=v*v*v*sy+3*v*v*t*y1+3*v*t*t*y2+t*t*t*ey;
     const tx=3*v*v*(x1-sx)+6*v*t*(x2-x1)+3*t*t*(ex-x2);
     const ty=3*v*v*(y1-sy)+6*v*t*(y2-y1)+3*t*t*(ey-y2);
     const len=Math.hypot(tx,ty)||1, nx=ty/len,ny=-tx/len;
     const fold=Math.pow(t,12), half=width*(.5-.15*fold), light=half-.82;
     outer.push(xy(x+nx*half,y+ny*half));inner.push(xy(x-nx*half,y-ny*half));
     edge.push(xy(x-nx*light,y-ny*light));dark.push(xy(x+nx*(half-.40),y+ny*(half-.40)));
   }
   const outline='M'+outer.join('L')+'L'+inner.reverse().join('L')+'Z';
   for(const k of ['rope','weave','shadow'])m[k].setAttribute('d',outline);
   m.selvage.setAttribute('d','M'+dark.join('L'));
   m.stitches.setAttribute('d','M'+edge.join('L'));
   const grainAngle=Math.atan2(sx-ex,ey-sy)*180/Math.PI;
   m.webbing.setAttribute('patternTransform','translate('+fmt(ex)+' '+fmt(ey)+') rotate('+fmt(grainAngle)+')');
   const roomScale=clip(room,.37,1);
   for(const pin of pins)if(pin.side===side){
      const t=pin.t,v=1-t;
      const px=v*v*v*sx+3*v*v*t*x1+3*v*t*t*x2+t*t*t*ex;
      const py=v*v*v*sy+3*v*v*t*y1+3*v*t*t*y2+t*t*t*ey;
      const tx=3*v*v*(x1-sx)+6*v*t*(x2-x1)+3*t*t*(ex-x2);
      const ty=3*v*v*(y1-sy)+6*v*t*(y2-y1)+3*t*t*(ey-y2);
      const lean=pin.lean+clip(Math.atan2(-tx,Math.max(12,ty))*180/Math.PI,-35,35);
      const scale=clip(sceneWidth(vw)*pin.width,pin.lo,pin.hi)*roomScale*ratio;
      pin.el.setAttribute('transform','translate('+fmt(px)+' '+fmt(py)+') rotate('+fmt(lean)+') scale('+fmt(scale)+')');
   }
 }
 return {viewport,curves,draw,sceneWidth,svg}
}

