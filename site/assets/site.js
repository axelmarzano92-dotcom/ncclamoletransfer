(function(){
  var top=document.querySelector('.top'),tt=document.querySelector('.to-top');
  function onScroll(){var y=window.scrollY||0;if(top)top.classList.toggle('scrolled',y>40);if(tt)tt.classList.toggle('on',y>700);}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  var els=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);
      e.target.querySelectorAll('[data-count]').forEach(count);}})},{threshold:.12});
    els.forEach(function(el){io.observe(el)});
  } else { els.forEach(function(el){el.classList.add('in')}); }
  function count(el){var end=+el.dataset.count,t0=null,d=1400;
    function step(t){if(!t0)t0=t;var p=Math.min((t-t0)/d,1);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);}
    requestAnimationFrame(step);}
  var fab=document.querySelector('.wa-fab');
  if(fab){setTimeout(function(){fab.classList.add('show');setTimeout(function(){fab.classList.remove('show')},6000)},2500);}
})();

/*lang*/
(function(){
  var top=document.querySelector('.top');
  function syncLock(){document.documentElement.classList.toggle('menu-open',!!(top&&top.classList.contains('open')));}
  function closeMenu(){if(top&&top.classList.contains('open')){top.classList.remove('open');var b=top.querySelector('.burger');if(b)b.setAttribute('aria-expanded','false');}syncLock();}
  var bg=top&&top.querySelector('.burger');if(bg)bg.addEventListener('click',function(){setTimeout(function(){syncLock();if(top.classList.contains('open'))top.scrollTop=0;},0);});
  window.addEventListener('resize',function(){if(window.innerWidth>1100)closeMenu();});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape')closeMenu();});
  function go(id,smooth){var el=id&&document.getElementById(id);if(!el)return false;
    el.scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});
    var t=el.classList.contains('tgrp')?el:(el.closest('.tgrp')||el);t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash');return true;}
  document.addEventListener('click',function(ev){
    var a=ev.target.closest&&ev.target.closest('a[href]');if(!a)return;
    var u;try{u=new URL(a.href,location.href);}catch(e){return;}
    var inMenu=!!a.closest('.top nav');
    if(u.origin===location.origin&&u.pathname===location.pathname&&u.hash){
      ev.preventDefault();closeMenu();
      setTimeout(function(){if(go(decodeURIComponent(u.hash.slice(1)),true))history.replaceState(null,'',u.hash);},inMenu?60:0);
    } else if(inMenu){closeMenu();}
  });
  window.addEventListener('load',function(){if(location.hash)setTimeout(function(){go(decodeURIComponent(location.hash.slice(1)),false);},80);});
})();
(function(){
  var imgs=document.querySelectorAll('.hero-slides img');
  if(imgs.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var i=0;
  setInterval(function(){
    if(document.hidden)return;
    var cur=imgs[i];i=(i+1)%imgs.length;var nx=imgs[i];
    nx.classList.remove('on');void nx.offsetWidth;nx.classList.add('on');cur.classList.remove('on');
  },5000);
})();
(function(){
  document.querySelectorAll('.lang').forEach(function(w){
    var b=w.querySelector('.lang-btn');
    b.addEventListener('click',function(ev){ev.stopPropagation();var o=w.classList.toggle('open');b.setAttribute('aria-expanded',o);});
  });
  document.addEventListener('click',function(){document.querySelectorAll('.lang.open').forEach(function(w){w.classList.remove('open');w.querySelector('.lang-btn').setAttribute('aria-expanded','false');});});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape')document.querySelectorAll('.lang.open').forEach(function(w){w.classList.remove('open');w.querySelector('.lang-btn').setAttribute('aria-expanded','false');});});
})();
