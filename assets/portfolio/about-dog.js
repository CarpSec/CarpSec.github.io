'use strict';
(() => {
  const stickers=[...document.querySelectorAll('button[data-drop-sticker]')];
  const tags=[...document.querySelectorAll('button[data-tag-sticker]')];
  const status=document.getElementById('dogStatus');
  if((!stickers.length&&!tags.length)||!status) return;
  for(const sticker of stickers){
    sticker.hidden=false;
    sticker.parentElement.classList.add('has-dog');
  }
  for(const tag of tags){tag.hidden=false;tag.parentElement.lastElementChild.previousElementSibling.hidden=true;}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const field=document.createElement('div');
  field.className='sticker-field';
  field.setAttribute('role','group');
  field.setAttribute('aria-label',(document.documentElement.lang==='en'?'Draggable stickers':'可拖动的贴纸'));
  const items=[];
  const contact=document.getElementById('contact');
  const contactContent=contact?.querySelector('.content');
  const english=document.documentElement.lang==='en';
  const copy={
    prompt:english?'Drag a sticker here':'把贴纸拖到这里',
    pinned:english?'Sticker placed. Drag again to move it, or press Enter to peel it off.':'贴纸已贴好。可以继续拖动，或按回车揭下。',
    ready:english?'Drag to move. Press Enter to place in Contact.':'可拖动。联系页可按回车贴放。'
  };
  const board=document.createElement('div');board.className='contact-sticker-board';
  const tray=document.createElement('div');tray.className='contact-sticker-tray';
  tray.setAttribute('aria-hidden','true');
  const outlines={};
  for(const id of ['top','middle','lower','tray']){
    const outline=document.createElement('div');outline.className='sticker-drop-zone';outline.setAttribute('aria-hidden','true');
    const label=document.createElement('span');label.textContent=copy.prompt;
    outline.append(label);board.append(outline);outlines[id]=outline;
  }
  let zones=[],boardBox;
  function extent(el){
    if(!el)return null;
    const range=document.createRange();range.selectNodeContents(el);
    const rows=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
    const box=el.getBoundingClientRect();
    return {left:box.left,right:rows.length?Math.min(box.right,Math.max(...rows.map(r=>r.right))):box.right,top:box.top,bottom:box.bottom};
  }
  function layoutBoard(){
    if(!board.isConnected)return;
    boardBox=board.getBoundingClientRect();
    const h=extent(contactContent.querySelector('h2')),p=extent(contactContent.querySelector('p'));
    const index=extent(contactContent.querySelector('.index')), links=contactContent.querySelector('.contact-actions')?.getBoundingClientRect();
    const footer=contactContent.querySelector('footer')?.getBoundingClientRect();
    zones=[];
    if(!h||!links||!footer)return;
    function rect(id,l,t,r,b){
      const z={id,l:l-boardBox.left,t:t-boardBox.top,r:r-boardBox.left,b:b-boardBox.top};
      if(z.r-z.l>=76&&z.b-z.t>=72)zones.push(z);
    }
    if(tray.getClientRects().length){
      const box=tray.getBoundingClientRect();
      rect('tray',box.left,box.top,box.right,box.bottom);
    }else{
      rect('top',(index?.right||h.left+88)+24,boardBox.top+18,footer.right,h.top-10);
      const titleRight=Math.max(h.right,p?.right||0);
      rect('middle',titleRight+16,h.top-2,links.left-16,footer.top-15);
      rect('lower',links.left,links.bottom+15,links.right,footer.top-15);
    }
    for(const [id,outline] of Object.entries(outlines)){
      const z=zones.find(q=>q.id===id);
      outline.hidden=!z;
      if(z){
        outline.style.left=z.l+'px';outline.style.top=z.t+'px';
        outline.style.width=(z.r-z.l)+'px';outline.style.height=(z.b-z.t)+'px';
      }
    }
    for(const b of items)if(b.pin) drawPin(b);
  }
  const padFor=(z,b)=>Math.min(b.r*1.42,58,(z.r-z.l)/2-4,(z.b-z.t)/2-4);
  function dropAt(x,y){
    if(!board.isConnected)return null;
    boardBox=board.getBoundingClientRect();
    const lx=x-boardBox.left,ly=y-boardBox.top;
    const z=zones.find(v=>lx>=v.l&&lx<=v.r&&ly>=v.t&&ly<=v.b);
    return z?{zone:z.id,u:(lx-z.l)/(z.r-z.l),v:(ly-z.t)/(z.b-z.t)}:null;
  }
  function drawPin(b){
    const z=zones.find(q=>q.id===b.pin.zone)||zones[0];
    b.el.hidden=!z;
    if(!z)return;
    const pad=padFor(z,b), scale=pad/(b.r*1.42);
    const x=clamp(z.l+(z.r-z.l)*b.pin.u,z.l+pad,z.r-pad);
    const y=clamp(z.t+(z.b-z.t)*b.pin.v,z.t+pad,z.b-pad);
    b.el.style.transform='translate3d('+(x-b.r)+'px,'+(y-b.r)+'px,0) rotate('+b.a+'rad) scale('+scale+')';
  }
  function attachSticker(b,pin,animate=true){
    b.pin=pin;b.vx=b.vy=b.spin=0;
    board.append(b.el);b.el.classList.add('is-stuck');
    b.el.setAttribute('aria-description',copy.pinned);
    drawPin(b);
    status.textContent=copy.pinned;
    if(animate&&!reduce.matches)b.el.firstElementChild.animate(
      [{transform:'scale(1.09)'},{transform:'scale(.97)'},{transform:'scale(1)'}],
      {duration:230,easing:'ease-out'});
  }
  function peelSticker(b){
    const r=b.el.getBoundingClientRect();
    b.x=r.left+r.width/2;b.y=r.top+r.height/2;
    b.pin=null;b.el.classList.remove('is-stuck');b.el.hidden=false;
    b.el.setAttribute('aria-description',copy.ready);
    field.append(b.el);draw(b);
  }
  function markDrop(b,x,y){
    if(!board.isConnected)return;
    const pin=dropAt(x,y);
    board.classList.add('is-dragging');
    for(const [id,outline] of Object.entries(outlines))outline.classList.toggle('is-target',id===pin?.zone);
    return pin;
  }
  function clearDrop(){
    if(items.some(b=>b.grab))return;
    board.classList.remove('is-dragging');
    for(const outline of Object.values(outlines))outline.classList.remove('is-target');
  }
  function keyboardDrop(b){
    layoutBoard();
    if(!boardBox||Math.min(innerHeight,boardBox.bottom)-Math.max(0,boardBox.top)<80)return;
    const z=zones.find(v=>boardBox.top+v.t>=0&&boardBox.top+v.b<=innerHeight)||zones[0];
    if(!z)return;
    const other=items.filter(v=>v.pin?.zone===z.id).length;
    attachSticker(b,{zone:z.id,u:[.25,.62,.40,.83][other%4],v:[.47,.45,.72,.40][other%4]});
    b.el.focus({preventScroll:true});
  }
  let bounds, frame=0, last=0, rest=0, started=false;
  function size(){
    if(!started) return;
    const vp=window.visualViewport, pad=getComputedStyle(field);
    const x=vp?.offsetLeft || 0, y=vp?.offsetTop || 0;
    bounds={left:x+5+parseFloat(pad.paddingLeft),right:x+(vp?.width||innerWidth)-5-parseFloat(pad.paddingRight),
      top:y+5,bottom:y+(vp?.height||innerHeight)-8-parseFloat(pad.paddingBottom)};
    for(const b of items) wall(b);
    layoutBoard();wake();
  }
  function wall(b){
    if(b.pin)return;
    const {left,right,top,bottom}=bounds, r=b.r;
    if(b.x-r<left){b.x=left+r;if(b.vx<0){b.spin-=b.vy*.007;b.vx*=-.57}}
    if(b.x+r>right){b.x=right-r;if(b.vx>0){b.spin+=b.vy*.007;b.vx*=-.57}}
    if(b.y-r<top){b.y=top+r;if(b.vy<0)b.vy*=-.53}
    if(b.y+r>=bottom-.03){
      b.y=bottom-r;
      if(b.vy>38){b.vy*=-.55;b.spin+=b.vx*.012}
      else if(b.vy>0)b.vy=0;
      b.vx*=.92;b.spin*=.9;
    }
  }
  function collide(a,b){
    if(a.pin||b.pin)return;
    const dx=b.x-a.x, dy=b.y-a.y, min=a.r+b.r;
    const d2=dx*dx+dy*dy;
    if(d2>=min*min) return;
    const d=Math.sqrt(d2), nx=d>.0001?dx/d:1, ny=d>.0001?dy/d:0;
    const ma=a.grab?0:a.im, mb=b.grab?0:b.im, sum=ma+mb;
    if(!sum) return;
    const push=(min-d)/sum;
    a.x-=nx*push*ma;a.y-=ny*push*ma;
    b.x+=nx*push*mb;b.y+=ny*push*mb;
    const vx=b.vx-a.vx, vy=b.vy-a.vy, normal=vx*nx+vy*ny;
    if(normal>=0) return;
    const j=-(1+(normal<-80?.55:0))*normal/sum;
    const tangential=clamp(-(vx*-ny+vy*nx)/sum,-j*.18,j*.18);
    const ix=j*nx-tangential*ny, iy=j*ny+tangential*nx;
    a.vx-=ix*ma;a.vy-=iy*ma;
    b.vx+=ix*mb;b.vy+=iy*mb;
    a.spin-=tangential*ma/a.r;
    b.spin-=tangential*mb/b.r;
  }
  function sweepHeld(b,x,y){
    const sx=b.x, sy=b.y;
    const tx=clamp(x,bounds.left+b.r,bounds.right-b.r);
    const ty=clamp(y,bounds.top+b.r,bounds.bottom-b.r);
    const steps=Math.max(1,Math.min(80,Math.ceil(Math.hypot(tx-sx,ty-sy)/8)));
    // Move through intermediate positions so fast touch events cannot
    // teleport a held sticker across a neighbouring one without contact.
    for(let step=1;step<=steps;step++){
      b.x=sx+(tx-sx)*step/steps;b.y=sy+(ty-sy)*step/steps;
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<items.length;i++)for(let k=i+1;k<items.length;k++)collide(items[i],items[k]);
        for(const piece of items)wall(piece);
      }
    }
    items.forEach(draw);
  }
  function draw(b){
    if(b.pin)return;
    b.el.style.transform='translate3d('+(b.x-b.r)+'px,'+(b.y-b.r)+'px,0) rotate('+b.a+'rad)';
  }
  function update(now){
    frame=0;
    const dt=last?Math.min(.033,(now-last)/1000):1/60;
    last=now;
    if(!reduce.matches){
      for(let i=0;i<4;i++){
        const h=dt/4;
        for(const b of items){
          if(b.pin)continue;
          if(!b.grab){
            b.vy=Math.min(1300,b.vy+1450*h);
            b.vx*=Math.exp(-.65*h);
            b.spin*=Math.exp(-1.65*h);
            b.x+=b.vx*h;b.y+=b.vy*h;
            b.a+=clamp(b.spin,-10,10)*h;
          }
          wall(b);
        }
        for(let pass=0;pass<3;pass++){
          for(let i=0;i<items.length;i++)for(let k=i+1;k<items.length;k++)collide(items[i],items[k]);
          for(const b of items)wall(b);
        }
      }
    }else{
      for(const b of items)wall(b);
    }
    items.forEach(draw);
    const moving=!reduce.matches && items.some(b=>!b.pin&&(b.grab||Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.spin)*9>7||b.y+b.r<bounds.bottom-1));
    rest=moving?0:rest+dt;
    if(rest<.25)frame=requestAnimationFrame(update);else last=0;
  }
  function wake(){
    rest=0;
    if(!frame){last=0;frame=requestAnimationFrame(update)}
  }
  function add(img,x,y,d,vx,vy,a,spin){
    const el=document.createElement('button');
    el.type='button';el.className='sticker-piece';el.setAttribute('aria-label',img.alt||(document.documentElement.lang==='en'?'White bear sticker':'白熊贴纸'));
    el.style.width=d+'px';el.setAttribute('aria-description',copy.ready);img.alt='';img.draggable=false;
    el.append(img);field.append(el);
    const b={el,x,y,r:d/2,vx,vy,a,spin,im:(60/d)**2,grab:null,pin:null};
    items.push(b);
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0 || b.grab) return;
      if(e.pointerType==='touch')e.preventDefault();
      const fromPin=b.pin;
      if(fromPin)peelSticker(b);
      b.grab={fromPin,id:e.pointerId,ox:b.x-e.clientX,oy:b.y-e.clientY,x:e.clientX,y:e.clientY,t:e.timeStamp,moved:false};
      b.vx=b.vy=b.spin=0;el.classList.add('is-held');el.setPointerCapture(e.pointerId);markDrop(b,b.x,b.y);wake();
    });
    el.addEventListener('pointermove',e=>{
      const g=b.grab;
      if(!g||g.id!==e.pointerId) return;
      const dt=Math.max(9,e.timeStamp-g.t), dx=e.clientX-g.x, dy=e.clientY-g.y;
      b.vx=.34*b.vx+.66*clamp(dx*1000/dt,-1250,1250);
      b.vy=.34*b.vy+.66*clamp(dy*1000/dt,-1250,1250);
      b.a+=clamp(dx*.005,-.18,.18);
      sweepHeld(b,e.clientX+g.ox,e.clientY+g.oy);
      g.moved||=Math.abs(dx)+Math.abs(dy)>2;g.x=e.clientX;g.y=e.clientY;g.t=e.timeStamp;
      markDrop(b,b.x,b.y);wake();
    });
    function release(e){
      const g=b.grab;
      if(!g||g.id!==e.pointerId)return;
      b.grab=null;el.classList.remove('is-held');
      const pin=e.type==='pointerup'?(g.moved?dropAt(b.x,b.y):g.fromPin):g.fromPin;
      if(pin&&(g.moved||g.fromPin)){attachSticker(b,pin,g.moved);clearDrop();wake();return;}
      clearDrop();
      if(e.type==='pointercancel'||e.type==='lostpointercapture'||e.timeStamp-g.t>105)b.vx=b.vy=0;
      b.spin=clamp(b.vx*.012,-7,7);wake();
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(event=>el.addEventListener(event,release));
    el.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        if(b.pin){
          peelSticker(b);b.el.focus({preventScroll:true});
          if(reduce.matches)b.y=bounds.bottom-b.r;
          wall(b);draw(b);wake();
        }else keyboardDrop(b);
        return;
      }
      if(b.pin)return;
      const dirs={ArrowLeft:[-220,-95],ArrowRight:[220,-95],ArrowUp:[0,-380],ArrowDown:[0,150]};
      if(!dirs[e.key]||reduce.matches)return;
      e.preventDefault();[b.vx,b.vy]=dirs[e.key];b.spin=b.vx*.012;wake();
    });
    return b;
  }
  function start(){
    if(started)return;
    started=true;document.body.append(field);
    if(contact&&contactContent){
      contact.append(board);
      contactContent.querySelector('footer')?.before(tray);
      if('ResizeObserver' in window){
        const observer=new ResizeObserver(layoutBoard);
        observer.observe(contact);
        const actions=contact.querySelector('.contact-actions');
        if(actions)observer.observe(actions);
      }
    }
    size();
  }
  function burstAt(x,y){
    const burst=document.createElement('div');burst.className='tag-burst';
    burst.setAttribute('aria-hidden','true');
    burst.style.transform='translate('+x+'px,'+y+'px)';
    field.append(burst);
    const colours=['#3027b9','#6055e8','#a499ef','#ebc375','#332d55'];
    for(let i=0;i<27;i++){
      const dot=document.createElement('i');
      const theta=i*Math.PI*2/27+(Math.random()-.5)*.22;
      const radius=27+Math.random()*58, dx=Math.cos(theta)*radius, dy=Math.sin(theta)*radius;
      dot.style.background=colours[i%colours.length];
      const width=2+Math.random()*4;dot.style.width=dot.style.height=width+'px';
      burst.append(dot);
      dot.animate([
        {transform:'translate(-50%,-50%) scale(.45)',opacity:.85},
        {transform:'translate('+dx+'px,'+dy+'px) scale(.5)',opacity:.92,offset:.6},
        {transform:'translate('+dx*1.22+'px,'+(dy*1.22+14)+'px) scale(.1)',opacity:0}
      ],{duration:390+Math.random()*140,easing:'cubic-bezier(.15,.72,.38,1)',fill:'forwards'});
    }
    setTimeout(()=>burst.remove(),550);
  }
  for(const tag of tags){
    const source=tag.parentElement.querySelector('template').content.querySelector('img');
    // Preload the chosen drawing so it is there on the first tap.
    const preload=new Image();preload.src=source.src;
    tag.addEventListener('click',()=>{
      if(tag.getAttribute('aria-disabled')==='true')return;
      const r=tag.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
      tag.setAttribute('aria-disabled','true');
      tag.setAttribute('aria-label',tag.textContent+(document.documentElement.lang==='en'?', sticker collected':'，贴纸已领取'));
      start();
      const diameter=clamp(bounds.right*.185,63,96);
      const piece=add(source.cloneNode(),x,y,diameter,0,reduce.matches?0:-280,0,reduce.matches?0:1.9);
      if(reduce.matches)piece.y=bounds.bottom-piece.r;
      else{
        burstAt(x,y);
        piece.el.firstElementChild.animate([
          {scale:'.13',opacity:.45},
          {scale:'1.12',opacity:1,offset:.62},
          {scale:'1',opacity:1}
        ],{duration:260,easing:'cubic-bezier(.2,.72,.3,1)'});
      }
      wall(piece);draw(piece);
      status.textContent=document.documentElement.lang==='en'?'Collected: '+source.alt+'.':'获得'+source.alt+'。';
      wake();
    });
  }
  for(const sticker of stickers)sticker.addEventListener('click',e=>{
    if(sticker.classList.contains('is-detached'))return;
    const r=sticker.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
    start();
    const pic=sticker.querySelector('img'), pose=getComputedStyle(pic).transform;
    const m=pose==='none'?null:new DOMMatrixReadOnly(pose);
    const angle=m?Math.atan2(m.b,m.a):0;
    const name=sticker.getAttribute('aria-label')?.replace(/^(?:放下|Drop (?:the )?)/i,'')||(document.documentElement.lang==='en'?'Sticker':'贴纸');
    const img=pic.cloneNode();img.alt=name;
    sticker.classList.add('is-detached');
    sticker.tabIndex=-1;
    // Release at exactly the painted centre and orientation, at rest.
    // Gravity and boundary contacts determine the trajectory from here.
    const piece=add(img,x,y,r.width,0,0,angle,0);
    if(reduce.matches)piece.y=bounds.bottom-piece.r;
    wall(piece);
    draw(piece);
    if(e.detail===0)piece.el.focus({preventScroll:true});
    status.textContent=document.documentElement.lang==='en'?'Sticker dropped. Press and drag to move it.':'贴纸已放下，可以按住拖动。';
    wake();
  });
  addEventListener('resize',size,{passive:true});
  document.querySelector('main')?.addEventListener('scroll',size,{passive:true});
  window.visualViewport?.addEventListener('resize',size,{passive:true});
  window.visualViewport?.addEventListener('scroll',size,{passive:true});
  reduce.addEventListener('change',()=>{
    if(reduce.matches && started)items.forEach(b=>{if(!b.pin){b.y=bounds.bottom-b.r;b.vx=b.vy=b.spin=0}});
    if(started)wake();
  });
})();
