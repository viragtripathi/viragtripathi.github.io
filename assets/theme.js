/* Apply the saved palette before the first paint, even on the offline game. */
(() => {
  'use strict';
  const root=document.documentElement, key='vt:theme';
  const meta=document.querySelector('meta[name="theme-color"]');
  const darkColor=meta?.getAttribute('content') || '#090a10';
  const valid=value=>value==='dark'||value==='light';
  let choice;
  try { choice=localStorage.getItem(key)||localStorage.getItem('theme'); } catch {}
  const icons={
    light:'<circle cx="12" cy="12" r="4.2"/><path d="M12 1.7v2.1M12 20.2v2.1M1.7 12h2.1m16.4 0h2.1M4.7 4.7 6.2 6.2m11.6 11.6 1.5 1.5m-14.6 0 1.5-1.5M17.8 6.2l1.5-1.5"/>',
    dark:'<path d="M20.8 14.5A9.3 9.3 0 0 1 9.5 3.2a9.2 9.2 0 1 0 11.3 11.3Z"/>'
  };
  const controls=()=>Array.from(document.querySelectorAll('[data-theme-toggle]'));
  function sync(){
    const next=root.dataset.theme==='light'?'dark':'light';
    for(const button of controls()){
      button.title='Switch to '+next+' mode';
      button.setAttribute('aria-label',button.title);
      button.innerHTML=`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[next]}</svg>`;
    }
  }
  function apply(value){
    root.dataset.theme=value;
    meta?.setAttribute('content',value==='light'?'#fbf6ed':darkColor);
    sync();
  }
  function set(value,save=true){
    if(!valid(value))return;
    if(save){try{localStorage.setItem(key,value)}catch{}}
    if(root.dataset.theme===value)return;
    apply(value);
    document.dispatchEvent(new Event('themechange'));
  }
  function toggle(event){
    const next=root.dataset.theme==='light'?'dark':'light';
    if(!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
       root.dataset.motion==='off' || document.body.classList.contains('still')){
      set(next); return;
    }
    const rect=event.currentTarget.getBoundingClientRect();
    root.style.setProperty('--theme-x',rect.left+rect.width/2+'px');
    root.style.setProperty('--theme-y',rect.top+rect.height/2+'px');
    const transition=document.startViewTransition(()=>set(next));
    transition.ready.catch(()=>{}); // A second interaction may skip the first reveal.
  }
  function init(){
    sync();
    for(const button of controls())button.addEventListener('click',toggle);
  }
  apply(valid(choice)?choice:'dark');
  window.SiteTheme={set};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.addEventListener('storage',e=>{if(e.key===key)set(valid(e.newValue)?e.newValue:'dark',false)});
  window.addEventListener('pageshow',e=>{
    if(e.persisted){try{set(localStorage.getItem(key),false)}catch{}}
  });
})();
