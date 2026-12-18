'use strict';
// The renderer owns the hook pose; the layout anchors it to the same
// physical hole whether the front or the back artwork faces the reader.
const stillHookPort={x:54,y:225.5};
const paintHookYaw=(angle,snap=false,pose)=>window.badgeClasp3D?.drive(angle,snap,pose)||stillHookPort;
function paintBadgeAssembly(state){
 window.badgeAssemblyLatest=state;
 window.badgeAssemblyView?.draw(state);
}

function createBadgeFlip(stage,badge,wake,onFlip){
 const get=id=>document.getElementById(id);
 const button=get('frontBadgeButton'),tray=get('badgeWalletTray');
 let back=false;
 function toggle(force){
    if(badge.inert)return;
    const next=typeof force==='boolean'?force:!back;
    if(next===back)return;
    back=next;
    onFlip(back);
    button.setAttribute('aria-pressed',String(back));
    button.setAttribute('aria-label',document.documentElement.lang==='en'?(back?"Flip Carp's badge to the front":"Flip Carp's badge to the back"):(back?'翻回 Carp 工牌正面':'翻到 Carp 工牌背面'));
    stage.dataset.badgeTarget=back?'back':'front';
    if(!back){
       if(tray.contains(document.activeElement))button.focus({preventScroll:true});
       tray.hidden=true;tray.inert=true;
    }
    wake();
 }
 function sync(active,yaw,x,bottom,width,height){
    const facingBack=back&&Math.cos(yaw)<-.47;
    const on=active&&facingBack;
    tray.hidden=!on;tray.inert=!on;
    stage.dataset.badgeFace=Math.cos(yaw)<0?'back':'front';
    if(!on)return;
    const left=Math.max(117,Math.min(width-117,x));
    const top=Math.min(height-46,Math.max(0,bottom+10));
    tray.style.transform='translate3d('+left.toFixed(2)+'px,'+top.toFixed(2)+'px,0) translateX(-50%)';
 }
 function act(what){if(what==='flip')toggle()}
 button.addEventListener('click',e=>{
    // Pointer taps are arbitrated by the same threshold as dragging.
    // Keyboard and assistive-technology activation use the native button.
    if(e.detail===0){e.preventDefault();toggle()}
 });
 stage.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&back&&(badge.contains(e.target)||tray.contains(e.target))){
       e.preventDefault();toggle(false);button.focus({preventScroll:true});
    }
 });
 return {act,sync,back:()=>back};
}
