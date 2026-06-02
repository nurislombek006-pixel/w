(function(){
  'use strict';
  document.documentElement.classList.add('liquid-ios26-ready');
  function ripple(e){
    const el=e.currentTarget;
    if(!el || el.querySelector('.liquid-ripple')) return;
    const r=document.createElement('span');
    r.className='liquid-ripple';
    const rect=el.getBoundingClientRect();
    const size=Math.max(rect.width,rect.height)*1.4;
    r.style.cssText='position:absolute;left:'+(e.clientX-rect.left-size/2)+'px;top:'+(e.clientY-rect.top-size/2)+'px;width:'+size+'px;height:'+size+'px;border-radius:999px;background:rgba(255,255,255,.28);transform:scale(0);opacity:.9;pointer-events:none;animation:liquidRipple .55s ease-out forwards;z-index:1';
    el.appendChild(r);
    setTimeout(()=>r.remove(),620);
  }
  const style=document.createElement('style');
  style.textContent='@keyframes liquidRipple{to{transform:scale(1);opacity:0}} .btn>*,.drawer-item>*,.option>*,.real-option>*{position:relative;z-index:2}';
  document.head.appendChild(style);
  document.addEventListener('pointerdown',function(e){
    const el=e.target.closest('.btn,.mode-tab,.seg button,.quick button,.drawer-item,.option,.real-option,.copy,.icon-btn,.menu-toggle');
    if(el) ripple({currentTarget:el,clientX:e.clientX,clientY:e.clientY});
  },{passive:true});
})();
