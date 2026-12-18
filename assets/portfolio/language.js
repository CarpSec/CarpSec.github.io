'use strict';
(() => {
 const toggle=document.querySelector('.language-switch');
 if(!toggle)return;
 const destination=toggle.getAttribute('href');
 const allowed=new Set(['top','about','works','skills','experience','awards','thoughts','contact']);
 const sections=[...document.querySelectorAll('main section[id]')].filter(el=>allowed.has(el.id));
 const isDeep=id=>/^project-[a-zA-Z0-9_-]+$/.test(id)&&document.getElementById(id);
 function sync(preferCurrentSection=false){
   const anchor=location.hash.slice(1);
   let current=(allowed.has(anchor)||isDeep(anchor))?anchor:'';
   if(preferCurrentSection&&!isDeep(current)){
     const line=Math.min(160,innerHeight*.25);
     const seen=sections.filter(el=>el.getBoundingClientRect().top<=line).at(-1);
     if(seen)current=seen.id;
   }
   toggle.setAttribute('href',destination+(current&&current!=='top'?'#'+current:''));
 }
 sync();
 addEventListener('hashchange',()=>sync());
 toggle.addEventListener('click',()=>sync(true));
})();