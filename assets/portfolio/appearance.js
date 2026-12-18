(() => {
 'use strict';
 const root=document.documentElement, sheet=document.querySelector('#appearance-dark');
 if(!sheet)return;
 const system=window.matchMedia('(prefers-color-scheme: dark)');
 const key='carp-appearance', darkMedia='(prefers-color-scheme: dark)';
 const metas=[...document.querySelectorAll('meta[name="theme-color"]')];
 const valid=x=>x==='light'||x==='dark'?x:'auto';
 let choice='auto',sync;
 try{choice=valid(localStorage.getItem(key))}catch{}
 const apply=()=>{
   const effective=choice==='auto'?(system.matches?'dark':'light'):choice;
   root.dataset.appearance=effective;
   sheet.media=choice==='auto'?darkMedia:effective==='dark'?'all':'not all';
   metas.forEach((meta,i)=>{meta.media=choice==='auto'?'(prefers-color-scheme: '+(i?'dark':'light')+')':(i===(effective==='dark'?1:0)?'all':'not all')});
   sync?.();
 };
 apply();
 if(system.addEventListener)system.addEventListener('change',apply);else system.addListener(apply);
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null){choice=valid(event.newValue);apply()}});
 document.addEventListener('DOMContentLoaded',()=>{
    const picker=document.querySelector('#appearance-picker'),button=document.querySelector('#appearance-toggle'),panel=document.querySelector('#appearance-options');
    if(!picker||!button||!panel)return;
    const radios=[...panel.querySelectorAll('input[name="appearance"]')];
    sync=()=>radios.forEach(r=>{r.checked=r.value===choice});
    sync();picker.hidden=false;
    const close=(returnFocus=false)=>{panel.hidden=true;button.setAttribute('aria-expanded','false');if(returnFocus)button.focus()};
    button.addEventListener('click',()=>{
      if(!panel.hidden){close();return;}
      panel.hidden=false;button.setAttribute('aria-expanded','true');radios.find(r=>r.checked)?.focus()
    });
    panel.addEventListener('change',event=>{
      if(!radios.includes(event.target))return;
      choice=valid(event.target.value);
      try{localStorage.setItem(key,choice)}catch{}
      apply();
    });
    picker.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){event.preventDefault();close(true)}});
    document.addEventListener('pointerdown',event=>{if(!panel.hidden&&!picker.contains(event.target))close()});
    picker.addEventListener('focusout',event=>{if(event.relatedTarget&&!picker.contains(event.relatedTarget))close()});
 });
})();
