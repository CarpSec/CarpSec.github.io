'use strict';
(() => {
  const editor = document.querySelector('.editorial');
  if (!editor) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const aboutTitles = [...editor.querySelectorAll('#about > .index, #about .about-heading > h2')].map(node => ({
    node, glyphs: [...node.querySelectorAll('.ink-char')], count: -1
  }));
  const artworkRail = editor.querySelector('#worksRail');
  const artworks = [...editor.querySelectorAll('.work-art')];
  const groups = [...editor.querySelectorAll('.skill-col')];
  const rows = [...editor.querySelectorAll('.skill-col dl > div')];
  let activeSections = null;
  const timeline = editor.querySelector('.timeline');
  const experience = editor.querySelector('#experience');
  const yearDisplay = experience?.querySelector('#expYear');
  const experienceRows = Array.from(timeline?.querySelectorAll('article[data-exp-year]') || []);
  const experienceSummaries = experienceRows.map(node=>node.querySelector('summary'));
  let prevActive = -2, yearMotion = null;
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = n => n*n*(3 - 2*n);
  let frame = 0, enabled = false;
  const set = (el, key, value) => {
    if (el.style.getPropertyValue(key) !== value) el.style.setProperty(key, value);
  };
  function update() {
    frame = 0;
    const vp = window.innerHeight;
    const height = Math.max(vp, 310);
    const position = (r, start, span) => ease(clamp((height*start - r.top)/(height*span)));
    const vv = window.visualViewport;
    const visible = vv?.height || vp;
    const top = vv?.offsetTop || 0;
    if(!activeSections||activeSections.has('about'))for (const line of aboutTitles) {
      const {node,glyphs} = line;
      const y = (node.getBoundingClientRect().top-top)/Math.max(1,visible);
      // One colour step per character, with no intermediate colours.
      const progress = clamp((.93-y)/.59);
      const count = enabled ? Math.floor(progress*glyphs.length) : glyphs.length;
      if (count === line.count) continue;
      for (let i=0;i<glyphs.length;i++) glyphs[i].classList.toggle('ink-set',i<count);
      node.classList.add('ink-ready');
      line.count=count;
    }
    if((!activeSections||activeSections.has('experience'))&&timeline&&experience&&yearDisplay&&experienceRows.length){
      const head=top+visible*.57;
      const summaries=experienceSummaries.map(summary=>summary.getBoundingClientRect());
      let active=-1;
      if(experience.getBoundingClientRect().bottom>=head){
        for(let i=0;i<summaries.length;i++){
          if(summaries[i].top+Math.min(56,summaries[i].height*.5)<=head)active=i;
        }
      }
      if(active!==prevActive){
        if(prevActive>=0)experienceRows[prevActive].classList.remove('is-current');
        if(active>=0)experienceRows[active].classList.add('is-current');
        const year=experienceRows[Math.max(0,active)].dataset.expYear;
        if(year&&year!==yearDisplay.textContent){
          yearDisplay.textContent=year;
          yearMotion?.cancel();
          if(enabled)yearMotion=yearDisplay.animate([{transform:'translateY(.6em)',opacity:.35},{transform:'translateY(0)',opacity:1}],{duration:350,easing:'cubic-bezier(.16,1,.3,1)'});
        }
        experience.dataset.activeIndex=String(active);
        prevActive=active;
      }
      const line=timeline.getBoundingClientRect();
      const headProgress=enabled?clamp((head-line.top)/Math.max(line.height,1)):1;
      set(timeline,'--write-head',(100*headProgress).toFixed(2)+'%');
    }
    if (!enabled) return;
    const motionOn=name=>!activeSections||activeSections.has(name);
    const arts = motionOn('works')&&!artworkRail?.classList.contains('is-scroll-driven') ? artworks.map(node => [node,node.getBoundingClientRect()]):[];
    const panels = motionOn('skills') ? groups.map(node => [node,node.getBoundingClientRect()]):[];
    const records = panels.length ? rows.map(node => [node,node.getBoundingClientRect()]):[];
    for (const [node, r] of arts) {
      const phase = position(r,.99,.47), left = 1 - phase;
      const parallax = clamp((vp-r.top)/(vp+r.height))*2 - 1;
      set(node,'--open',(100*phase).toFixed(2)+'%');
      set(node,'--iris',(13 + phase*65).toFixed(2)+'%');
      set(node,'--art-rise',(27*left).toFixed(2)+'px');
      set(node,'--art-zoom',(1.035+.14*left).toFixed(4));
      set(node,'--art-drift',(-12*parallax).toFixed(2)+'px');
      set(node,'--iris-opacity',(.52+.48*phase).toFixed(3));
      set(node,'--orbit-rise',(29*left).toFixed(1)+'px');
      set(node,'--orbit-turn',(-28*left).toFixed(1)+'deg');
      set(node,'--orbit-scale',(.72+.28*phase).toFixed(3));
      set(node,'--cover-tilt',(-9-20*left).toFixed(2)+'deg');
      set(node,'--cover-pitch',(38*left).toFixed(2)+'deg');
      set(node,'--cover-rise',(9+52*left).toFixed(2)+'%');
      set(node,'--cover-scale',(.82+.18*phase).toFixed(3));
    }
    for (const [node,r] of panels) {
      const phase=position(r,.93,.44);
      set(node,'--scan-y',(6+94*phase).toFixed(2)+'%');
      set(node,'--scan-alpha',(Math.sin(Math.PI*phase)*.83).toFixed(3));
    }
    for (const [node,r] of records) {
      const story = node.matches('article');
      const phase = position(r,story?.95:.94,story?.32:.30);
      const near = 1 - phase;
      set(node,'--row-y',(near*(story?22:12)).toFixed(2)+'px');
      set(node,'--date-x',(-near*18).toFixed(2)+'px');
      set(node,'--row-alpha',(.48+.52*phase).toFixed(3));
      set(node,'--mark-alpha',(.24+.76*phase).toFixed(3));
      set(node,'--mark-size',(.52+.48*phase).toFixed(3));
      set(node,'--trace',(phase*100).toFixed(2)+'%');
    }
  }
  function queue() {
    if (!frame&&(!activeSections||activeSections.size)) frame = requestAnimationFrame(update);
  }
  function mode(){
    enabled=!mq.matches;
    if(frame) cancelAnimationFrame(frame);
    update();
    editor.classList.toggle('has-editorial-motion',enabled);
  }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue,{passive:true});
  addEventListener('pageshow',queue);
  window.visualViewport?.addEventListener('resize',queue,{passive:true});
  window.visualViewport?.addEventListener('scroll',queue,{passive:true});
  editor.addEventListener('toggle',queue,true);
  document.fonts?.ready.then(queue);
  mq.addEventListener('change',mode);
  mode();
  if('IntersectionObserver' in window){
    activeSections=new Set();
    const proximity=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(e.isIntersecting)activeSections.add(e.target.id);
        else activeSections.delete(e.target.id);
      }
      queue();
    },{rootMargin:'100px 0px'});
    for(const id of ['about','works','skills','experience']){
      const area=editor.querySelector('#'+id);if(area)proximity.observe(area);
    }
  }
})();
