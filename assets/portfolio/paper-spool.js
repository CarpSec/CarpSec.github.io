'use strict';
/* An orthographic view of a textured cylinder. Rotation changes surface UVs,
   not lighting or the screen position of the cylinder. The ink lives in the
   same material atlas as the dimples, so it winds around the axle too. */
function makePaperSpool(canvas){
 const g=canvas?.getContext('2d',{alpha:true});
 if(!g)return null;
 const atlas=document.createElement('canvas'),a=atlas.getContext('2d',{alpha:false});
 const TW=792,TH=682,TAU=Math.PI*2,turn=2.63;
 atlas.width=TW;atlas.height=TH;
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const frac=x=>x-Math.floor(x);
 const bell=x=>Math.exp(-x*x);
 function noise(a,b){let x=(Math.imul(a+92821,1597334677)^Math.imul(b+5119,3812015801))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return (x^(x>>>16))>>>0}
 const stock=a.createImageData(TW,TH),ink=stock.data;
 const scale=16.4; // offset diagonal dimples pressed into uncoated tissue
 for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){
   const X=(x+.89*y)/scale,Y=(.94*y-x)/scale,nx=Math.floor(X),ny=Math.floor(Y);
   const shift=((noise(nx,ny)&255)/255-.5)*.08;
   const u=(frac(X+shift)-.5),v=(frac(Y-shift)-.5);
   const d=Math.hypot(u*1.03,v);
   const light=bell((d-.188)*13)*clamp((u*.63+v)*5,-1,1)*19-bell(d*5.1)*7.8;
   const fiber=(noise(x,y)&255)/255-.50;
   const fluff=(noise(x>>2,y>>1)&255)/255-.50;
   const cloud=1.3*Math.sin(x*.052+y*.017)+1.9*Math.cos(x*.012-y*.065)+.8*Math.sin(x*.18-y*.31);
   const tone=238.5+cloud+light+fiber*8.7+fluff*4.1;
   const i=(y*TW+x)*4;ink[i]=tone+.75;ink[i+1]=tone+.70;ink[i+2]=tone+.76;ink[i+3]=255;
 }
 a.putImageData(stock,0,0);
 a.strokeStyle='#292826';a.fillStyle='#292826';
 a.lineCap='round';a.lineJoin='round';
 const at=(angle)=>TH*frac(angle/TAU);
 // UV at closed = centered hamburger. When it rotates toward the open
 // position it goes behind the upper rim as the printed chevron approaches.
 const icon=at(.167),header=at(turn+.022);
 a.lineWidth=6.2;
 for(const y of [-11,0,11]){
   a.beginPath();a.moveTo(TW*.439,icon+y);a.lineTo(TW*.561,icon+y);a.stroke()
 }
 a.lineWidth=7.1;
 a.beginPath();a.moveTo(TW*.869,header-6);a.lineTo(TW*.893,header+6);a.lineTo(TW*.918,header-6);a.stroke();
 let lastAngle=NaN,lastFlutter=NaN;
 function dimensions(){
   const factor=clamp(window.devicePixelRatio||1,1.75,2.2);
   const w=Math.max(12,Math.round(canvas.clientWidth*factor)),h=Math.max(12,Math.round(canvas.clientHeight*factor));
   if(canvas.width===w&&canvas.height===h)return false;
   canvas.width=w;canvas.height=h;return true
 }
 function render(progress,flutter=0,force=false){
   const angle=-turn*progress;
   if(force)dimensions();
   if(!force&&Math.abs(angle-lastAngle)<.0018&&Math.abs(flutter-lastFlutter)<.023)return;
   lastAngle=angle;lastFlutter=flutter;
   const w=canvas.width,h=canvas.height;
   const base=.077*h,radius=.446*h,mid=base+radius;
   const ending=.960*h,dy=(.007+.010*flutter)*h;
   g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;
   // End caps: two visible ellipses of layered fibrous paper.
   function rim(x,side){
     const r=.021*w;
     const grad=g.createLinearGradient(x-r,mid-radius,x+r,mid+radius);
     grad.addColorStop(0,'#d9dad9');grad.addColorStop(.28,'#eaeae8');grad.addColorStop(.55,'#d1d1d0');grad.addColorStop(.87,'#929291');grad.addColorStop(1,'#9a9c9b');
     g.save();g.translate(x,mid+side*dy);g.fillStyle=grad;g.beginPath();g.ellipse(0,0,r,radius*.985,side*.049,0,TAU);g.fill();
     g.lineWidth=Math.max(.7,.0019*w);
     for(let j=1;j<6;j++){const f=1-j*.134;g.beginPath();g.ellipse(side*j*.25,0,r*f,radius*f,0,0,TAU);g.strokeStyle=j%2?'#6d685f31':'#fff9';g.stroke()}
     g.restore();
   }
   rim(.042*w,-1);rim(.953*w,1);
   // Physical profile: shallow irregular feed edge joining a round cylinder,
   // with a short taper toward either layered end.
   g.save();g.beginPath();
   g.moveTo(.044*w,base+3+dy*.24);
   g.bezierCurveTo(w*.102,base-2,w*.63,base-1,w*.91,base+dy*.27);
   g.quadraticCurveTo(w*.965,base+dy*.25,w*.970,base+h*.103);
   g.bezierCurveTo(w*.988,h*.33,w*.987,h*.73,w*.975,ending-h*.053);
   g.quadraticCurveTo(w*.971,ending+h*.012,w*.931,ending+h*.010);
   const irregular=[.92,.83,.76,.66,.56,.48,.39,.29,.21,.14,.087,.043];
   for(let i=0;i<irregular.length;i++){
      const f=irregular[i],yy=ending+h*(.015*Math.sin(i*2.64)+.011*Math.cos(i*1.66))+dy*Math.sin(Math.PI*f)*.52;
      g.lineTo(w*f,yy)
   }
   g.quadraticCurveTo(w*.023,ending-h*.038,w*.027,ending-h*.13);
   g.bezierCurveTo(w*.013,h*.59,w*.021,h*.267,w*.030,base+h*.092);g.closePath();g.clip();
   for(let y=Math.floor(base-4);y<Math.ceil(ending+h*.07);y++){
     if(y<0||y>=h)continue;
     const phi=Math.asin(clamp((y+.5-mid)/radius,-.99965,.99965));
     const u=frac((phi-angle)/TAU)*TH;
     g.drawImage(atlas,0,Math.min(TH-1,u),TW,1,0,y,w,1.22)
   }
   // Diffuse reflection on the *stationary* normal field. The opacity and
   // hue change little; the pronounced curved tonal ramp gives thickness.
   // Large, diffuse upper-left light on the stationary cylindrical
   // normal field. Keep the exposed fold matte; no sharp glossy stripe.
   const key=g.createLinearGradient(w*.19,base,w*.206,ending);
   key.addColorStop(0,'#292a2a1d');key.addColorStop(.085,'#f0f1f01d');
   key.addColorStop(.25,'#f7f7f54b');key.addColorStop(.42,'#ebebea08');
   key.addColorStop(.59,'#35373729');key.addColorStop(.77,'#35353759');
   key.addColorStop(.94,'#24262764');key.addColorStop(1,'#34353556');
   g.fillStyle=key;g.fillRect(0,0,w,h);
   const ends=g.createLinearGradient(0,h*.58,w,h*.45);
   ends.addColorStop(0,'#34383a36');ends.addColorStop(.024,'#f5f5f25e');
   ends.addColorStop(.070,'#eeeeee10');ends.addColorStop(.63,'#e9eaea00');
   ends.addColorStop(.93,'#383b3b14');ends.addColorStop(.979,'#3538382b');
   ends.addColorStop(1,'#25282956');
   g.fillStyle=ends;g.fillRect(0,0,w,h);
   // Large light makes a softly graded diagonal penumbra that gets
   // stronger toward the lower right. The same direction falls on the
   // moving paper sheet and chrome rail; it doesn't spin with the UVs.
   const wash=g.createRadialGradient(w*.93,h*1.67,0,w*.93,h*1.67,w*.485);
   wash.addColorStop(0,'#20232378');wash.addColorStop(.48,'#292b2d46');wash.addColorStop(.91,'#34373708');wash.addColorStop(1,'#34373700');
   g.fillStyle=wash;g.fillRect(0,0,w,h);
   const softRim=g.createLinearGradient(0,h*.895,0,h*.962);
   softRim.addColorStop(0,'#34342f00');softRim.addColorStop(.75,'#35363425');softRim.addColorStop(1,'#f0f0e63c');
   g.fillStyle=softRim;g.fillRect(0,h*.895,w,h*.077);g.restore();
   canvas.dataset.axle=angle.toFixed(4);
   canvas.dataset.menuInk=clamp(Math.sin(turn+.022+angle),-1,1).toFixed(3);
   canvas.dataset.menuCurvature=Math.max(0,Math.cos(turn+.022+angle)).toFixed(3);
 }
 return {render}
}

