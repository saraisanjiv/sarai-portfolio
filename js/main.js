// main.js
// magnetic portrait + halo + headline + mobile-friendly behavior
// (Only small, safe tweaks added: mobile-scale reduction + extra guards)

(function(){
  const hero = document.querySelector('.hero');
  const portrait = document.getElementById('portrait');
  const portraitShadow = document.getElementById('portraitShadow');
  const bigTitle = document.getElementById('bigTitle');
  const portraitWrap = document.getElementById('portraitWrap');

  // NAV TOGGLE
  const navToggle = document.getElementById('navToggle');
  const siteNav = document.getElementById('siteNav');

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // close nav when a link is clicked (mobile)
    siteNav.addEventListener('click', (e) => {
      if (e.target && e.target.matches('a')) {
        siteNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  if(!hero || !portrait) return;

  // compute device state (recomputed on resize/orientation)
  function getIsMobile() {
    return window.matchMedia('(max-width:820px)').matches;
  }

  let isMobile = getIsMobile();

  // Scale values: smaller on mobile to avoid upscaling / blurriness
  let IDLE_SCALE = isMobile ? 1.02 : 1.08;
  let MOVE_SCALE = isMobile ? 0.995 : 0.96;
  const ROTATE_MAX = 8;
  const MOVE_STRENGTH = 0.08;

  // initial idle (apply scale only if it's meaningful)
  if (!isMobile) {
    portrait.style.transform = `scale(${IDLE_SCALE})`;
  } else {
    portrait.style.transform = `scale(1)`; // no upscale on mobile
  }

  // on resize/orientation change, recalc mobile state and adapt scales
  function recomputeMobileState() {
    const prev = isMobile;
    isMobile = getIsMobile();
    IDLE_SCALE = isMobile ? 1.02 : 1.08;
    MOVE_SCALE = isMobile ? 0.995 : 0.96;
    // update idle transform if the device state changed
    if (prev !== isMobile) {
      if (!isMobile) portrait.style.transform = `scale(${IDLE_SCALE})`;
      else portrait.style.transform = `scale(1)`;
    }
  }
  window.addEventListener('resize', recomputeMobileState);
  window.addEventListener('orientationchange', recomputeMobileState);

  // smooth reset to idle
  function reset() {
    portrait.style.transition = 'transform 700ms cubic-bezier(.2,.9,.2,1)';
    portrait.style.transform = `scale(${IDLE_SCALE})`;
    if(isMobile) portrait.style.transform = 'scale(1)'; // keep mobile neutral

    if(portraitShadow) {
      portraitShadow.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 420ms';
      portraitShadow.style.transform = '';
      portraitShadow.style.opacity = '0.95';
    }
    if(bigTitle) bigTitle.style.transform = '';
  }

  let raf = false;
  let lastE = null;

  function apply(e){
    lastE = e;
    const rect = hero.getBoundingClientRect();
    // compute normalized coordinates relative to hero
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    const rotateX = ny * ROTATE_MAX;
    const rotateY = -nx * ROTATE_MAX;
    const tx = nx * rect.width * MOVE_STRENGTH;
    const ty = ny * rect.height * MOVE_STRENGTH * 0.45;

    portrait.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1)';
    const scaleTo = isMobile ? 1.0 : MOVE_SCALE;
    portrait.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scaleTo})`;

    if(portraitShadow) {
      const stx = tx * 0.5, sty = ty * 0.35;
      portraitShadow.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 420ms';
      portraitShadow.style.transform = `translate3d(${stx}px, ${sty}px, 0) rotate(${rotateY*0.28}deg)`;
      const intensity = Math.min(Math.abs(nx)+Math.abs(ny),1);
      portraitShadow.style.opacity = `${0.92 + intensity*0.06}`;
    }

    if(bigTitle) {
      bigTitle.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1)';
      bigTitle.style.transform = `translate3d(${nx*6}px, ${ny*6}px, 0) rotateX(${rotateX/2}deg) rotateY(${rotateY/2}deg)`;
    }

    raf = false;
  }

  hero.addEventListener('mousemove', (e)=>{
    lastE = e;
    if(!raf){
      raf = true;
      requestAnimationFrame(()=> apply(lastE));
    }
  });

  // For touch devices: make the portrait slightly reactive to touchmove
  hero.addEventListener('touchmove', (ev) => {
    if (!ev.touches || !ev.touches[0]) return;
    const touch = ev.touches[0];
    // create a faux mouse event object with clientX/Y
    lastE = { clientX: touch.clientX, clientY: touch.clientY };
    if(!raf){
      raf = true;
      requestAnimationFrame(()=> apply(lastE));
    }
  }, {passive:true});

  hero.addEventListener('mouseleave', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', ()=>{ if(document.hidden) reset(); });

  // sticky header & reveal helpers
  (function(){
    const header = document.getElementById('siteHeader');
    const links = Array.from(document.querySelectorAll('.site-nav .nav-link'));
    const sections = links.map(l => document.querySelector(l.getAttribute('href')));
    function onScroll(){
      if(window.scrollY > 60) header.classList.add('scrolled'); else header.classList.remove('scrolled');
      const y = window.scrollY + window.innerHeight * 0.35;
      let idx = 0;
      sections.forEach((s,i)=>{ if(s && s.offsetTop <= y) idx = i; });
      links.forEach((l,i)=> l.classList.toggle('active', i===idx));
    }
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();

    // reveal
    const reveals = document.querySelectorAll('.reveal');
    if('IntersectionObserver' in window && reveals.length){
      const ob = new IntersectionObserver((entries)=> {
        entries.forEach(en=>{
          if(en.isIntersecting){ en.target.classList.add('visible'); ob.unobserve(en.target); }
        });
      }, {root:null, rootMargin:'0px 0px -10%', threshold:.12});
      reveals.forEach(r=>ob.observe(r));
    } else reveals.forEach((r,i)=>setTimeout(()=>r.classList.add('visible'),120*i));
  })();

  /* --------------------------
     HEADLINE AUTO-FIT (single-line)
     - keeps the headline on one line
     - scales font-size so the full line fits inside its container
     - only adjusts font-size (no color/style changes)
     -------------------------- */

  (function headlineAutoFit(){
    if(!bigTitle) return;
    const container = document.documentElement; // measure against full viewport width

    // binary search to find largest font-size (px) that fits without overflow
    function fits(sizePx){
      bigTitle.style.fontSize = sizePx + 'px';
      // use getBoundingClientRect to measure content width
      const titleWidth = bigTitle.getBoundingClientRect().width;
      const containerWidth = container.getBoundingClientRect().width;
      // allow small padding tolerance
      return titleWidth <= (containerWidth - 8);
    }

    function computeFontSize(){
      // bounds (px)
      const minPx = 18;
      const maxPx = 220;
      let low = minPx, high = maxPx, best = minPx;
      // binary search 6-8 iterations enough
      for(let i=0;i<8;i++){
        const mid = Math.floor((low + high)/2);
        if(fits(mid)){
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      // apply final size with a smooth cap to avoid sudden huge jumps on very large screens
      bigTitle.style.fontSize = best + 'px';
    }

    // debounce wrapper
    let resizeTimer = null;
    function scheduleCompute(){
      if(resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(()=>{ computeFontSize(); resizeTimer = null; }, 80);
    }

    // run after fonts load (if any)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(()=> computeFontSize()).catch(()=> computeFontSize());
    } else computeFontSize();

    window.addEventListener('resize', scheduleCompute);
    window.addEventListener('orientationchange', scheduleCompute);

    // also observe container width changes (e.g., sidebar toggles)
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(scheduleCompute);
      ro.observe(container);
      ro.observe(bigTitle);
    }
  })();

})();
/* === Soft cursor-follow light (paste at end of js/main.js) === */
(function(){
  // small throttle to avoid too many style updates
  let ticking = false;
  document.addEventListener('mousemove', (e) => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        document.body.style.setProperty('--x', e.clientX + 'px');
        document.body.style.setProperty('--y', e.clientY + 'px');
        ticking = false;
      });
      ticking = true;
    }
  }, {passive: true});
})();
// main.js
// magnetic portrait + halo + headline + mobile-friendly behavior
// (Only small, safe tweaks added: mobile-scale reduction + extra guards)

(function(){
  const hero = document.querySelector('.hero');
  const portrait = document.getElementById('portrait');
  const portraitShadow = document.getElementById('portraitShadow');
  const bigTitle = document.getElementById('bigTitle');
  const portraitWrap = document.getElementById('portraitWrap');

  // NAV TOGGLE
  const navToggle = document.getElementById('navToggle');
  const siteNav = document.getElementById('siteNav');

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // close nav when a link is clicked (mobile)
    siteNav.addEventListener('click', (e) => {
      if (e.target && e.target.matches('a')) {
        siteNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  if(!hero || !portrait) return;

  // compute device state (recomputed on resize/orientation)
  function getIsMobile() {
    return window.matchMedia('(max-width:820px)').matches;
  }

  let isMobile = getIsMobile();

  // Scale values: smaller on mobile to avoid upscaling / blurriness
  let IDLE_SCALE = isMobile ? 1.02 : 1.08;
  let MOVE_SCALE = isMobile ? 0.995 : 0.96;
  const ROTATE_MAX = 8;
  const MOVE_STRENGTH = 0.08;

  // initial idle (apply scale only if it's meaningful)
  if (!isMobile) {
    portrait.style.transform = `scale(${IDLE_SCALE})`;
  } else {
    portrait.style.transform = `scale(1)`; // no upscale on mobile
  }

  // on resize/orientation change, recalc mobile state and adapt scales
  function recomputeMobileState() {
    const prev = isMobile;
    isMobile = getIsMobile();
    IDLE_SCALE = isMobile ? 1.02 : 1.08;
    MOVE_SCALE = isMobile ? 0.995 : 0.96;
    // update idle transform if the device state changed
    if (prev !== isMobile) {
      if (!isMobile) portrait.style.transform = `scale(${IDLE_SCALE})`;
      else portrait.style.transform = `scale(1)`;
    }
  }
  window.addEventListener('resize', recomputeMobileState);
  window.addEventListener('orientationchange', recomputeMobileState);

  // smooth reset to idle
  function reset() {
    portrait.style.transition = 'transform 700ms cubic-bezier(.2,.9,.2,1)';
    portrait.style.transform = `scale(${IDLE_SCALE})`;
    if(isMobile) portrait.style.transform = 'scale(1)'; // keep mobile neutral

    if(portraitShadow) {
      portraitShadow.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 420ms';
      portraitShadow.style.transform = '';
      portraitShadow.style.opacity = '0.95';
    }
    if(bigTitle) bigTitle.style.transform = '';
  }

  let raf = false;
  let lastE = null;

  function apply(e){
    lastE = e;
    const rect = hero.getBoundingClientRect();
    // compute normalized coordinates relative to hero
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    const rotateX = ny * ROTATE_MAX;
    const rotateY = -nx * ROTATE_MAX;
    const tx = nx * rect.width * MOVE_STRENGTH;
    const ty = ny * rect.height * MOVE_STRENGTH * 0.45;

    portrait.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1)';
    const scaleTo = isMobile ? 1.0 : MOVE_SCALE;
    portrait.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scaleTo})`;

    if(portraitShadow) {
      const stx = tx * 0.5, sty = ty * 0.35;
      portraitShadow.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 420ms';
      portraitShadow.style.transform = `translate3d(${stx}px, ${sty}px, 0) rotate(${rotateY*0.28}deg)`;
      const intensity = Math.min(Math.abs(nx)+Math.abs(ny),1);
      portraitShadow.style.opacity = `${0.92 + intensity*0.06}`;
    }

    if(bigTitle) {
      bigTitle.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1)';
      bigTitle.style.transform = `translate3d(${nx*6}px, ${ny*6}px, 0) rotateX(${rotateX/2}deg) rotateY(${rotateY/2}deg)`;
    }

    raf = false;
  }

  hero.addEventListener('mousemove', (e)=>{
    lastE = e;
    if(!raf){
      raf = true;
      requestAnimationFrame(()=> apply(lastE));
    }
  });

  // For touch devices: make the portrait slightly reactive to touchmove
  hero.addEventListener('touchmove', (ev) => {
    if (!ev.touches || !ev.touches[0]) return;
    const touch = ev.touches[0];
    // create a faux mouse event object with clientX/Y
    lastE = { clientX: touch.clientX, clientY: touch.clientY };
    if(!raf){
      raf = true;
      requestAnimationFrame(()=> apply(lastE));
    }
  }, {passive:true});

  hero.addEventListener('mouseleave', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', ()=>{ if(document.hidden) reset(); });

  // sticky header & reveal helpers
  (function(){
    const header = document.getElementById('siteHeader');
    const links = Array.from(document.querySelectorAll('.site-nav .nav-link'));
    const sections = links.map(l => document.querySelector(l.getAttribute('href')));
    function onScroll(){
      if(window.scrollY > 60) header.classList.add('scrolled'); else header.classList.remove('scrolled');
      const y = window.scrollY + window.innerHeight * 0.35;
      let idx = 0;
      sections.forEach((s,i)=>{ if(s && s.offsetTop <= y) idx = i; });
      links.forEach((l,i)=> l.classList.toggle('active', i===idx));
    }
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();

    // reveal
    const reveals = document.querySelectorAll('.reveal');
    if('IntersectionObserver' in window && reveals.length){
      const ob = new IntersectionObserver((entries)=> {
        entries.forEach(en=>{
          if(en.isIntersecting){ en.target.classList.add('visible'); ob.unobserve(en.target); }
        });
      }, {root:null, rootMargin:'0px 0px -10%', threshold:.12});
      reveals.forEach(r=>ob.observe(r));
    } else reveals.forEach((r,i)=>setTimeout(()=>r.classList.add('visible'),120*i));
  })();

  /* --------------------------
     HEADLINE AUTO-FIT (single-line)
     - keeps the headline on one line
     - scales font-size so the full line fits inside its container
     - only adjusts font-size (no color/style changes)
     -------------------------- */

  (function headlineAutoFit(){
    if(!bigTitle) return;
    const container = document.documentElement; // measure against full viewport width

    // binary search to find largest font-size (px) that fits without overflow
    function fits(sizePx){
      bigTitle.style.fontSize = sizePx + 'px';
      // use getBoundingClientRect to measure content width
      const titleWidth = bigTitle.getBoundingClientRect().width;
      const containerWidth = container.getBoundingClientRect().width;
      // allow small padding tolerance
      return titleWidth <= (containerWidth - 8);
    }

    function computeFontSize(){
      // bounds (px)
      const minPx = 18;
      const maxPx = 220;
      let low = minPx, high = maxPx, best = minPx;
      // binary search 6-8 iterations enough
      for(let i=0;i<8;i++){
        const mid = Math.floor((low + high)/2);
        if(fits(mid)){
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      // apply final size with a smooth cap to avoid sudden huge jumps on very large screens
      bigTitle.style.fontSize = best + 'px';
    }

    // debounce wrapper
    let resizeTimer = null;
    function scheduleCompute(){
      if(resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(()=>{ computeFontSize(); resizeTimer = null; }, 80);
    }

    // run after fonts load (if any)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(()=> computeFontSize()).catch(()=> computeFontSize());
    } else computeFontSize();

    window.addEventListener('resize', scheduleCompute);
    window.addEventListener('orientationchange', scheduleCompute);

    // also observe container width changes (e.g., sidebar toggles)
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(scheduleCompute);
      ro.observe(container);
      ro.observe(bigTitle);
    }
  })();

})();
/* === Soft cursor-follow light (paste at end of js/main.js) === */
(function(){
  // small throttle to avoid too many style updates
  let ticking = false;
  document.addEventListener('mousemove', (e) => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        document.body.style.setProperty('--x', e.clientX + 'px');
        document.body.style.setProperty('--y', e.clientY + 'px');
        ticking = false;
      });
      ticking = true;
    }
  }, {passive: true});
})();
/* ===== Scroll-driven horizontal brand scroller ===== */
(function(){
  const scroller = document.querySelector('#brand-scroller');
  if(!scroller) return;

  const inner = scroller.querySelector('.scroller-inner');
  const tiles = inner ? Array.from(inner.children) : [];
  if(!inner || tiles.length === 0) return;

  // reveal tiles when scroller enters viewport
  if('IntersectionObserver' in window) {
    const ob = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if(en.isIntersecting) scroller.classList.add('visible');
      });
    }, {threshold: 0.2});
    ob.observe(scroller);
  } else {
    scroller.classList.add('visible');
  }

  // compute scroll => translate mapping
  // we move inner left as page scrolls down; speed multiplier controls sensitivity.
  const SPEED = 0.45; // 0.0 = no movement, higher = faster lateral movement

  // Store scroller top position recalculated on resize
  let rectTop = scroller.getBoundingClientRect().top + window.scrollY;
  function recompute() {
    rectTop = scroller.getBoundingClientRect().top + window.scrollY;
  }
  window.addEventListener('resize', recompute, {passive:true});

  // animation frame throttle
  let ticking = false;
  function onScroll() {
    if(!ticking) {
      window.requestAnimationFrame(() => {
        const scrollY = window.scrollY || window.pageYOffset;
        const relative = scrollY - rectTop; // pixels scrolled past the top of scroller
        // choose an offset behaviour: when scroller is above viewport, relative negative
        // we'll map relative into a translateX value but clamp so it doesn't run away.
        // Use a subtle parabola-ish mapping for smoothness:
        const translateX = - Math.max(-400, Math.min(1000, relative * SPEED));
        inner.style.transform = `translate3d(${translateX}px, 0, 0)`;
        ticking = false;
      });
      ticking = true;
    }
  }

  // initial
  window.addEventListener('scroll', onScroll, {passive:true});
  // run once to set initial position
  recompute();
  onScroll();

  // optional: smooth loop if you want automatic continuous marquee when not scrolling.
  // (kept commented out — enable if desired)
  /*
  let autoOffset = 0;
  setInterval(()=> {
    autoOffset -= 0.5; // pixels per tick
    inner.style.transform = `translate3d(${autoOffset}px,0,0)`;
  }, 16);
  */
})();
// Contact form micro-feedback (append to main.js)
(function(){
  const form = document.getElementById('contactForm');
  const sendBtn = document.getElementById('sendBtn');
  const toast = document.getElementById('contactToast');

  if(!form || !sendBtn || !toast) return;

  form.addEventListener('submit', function(e){
    e.preventDefault();

    // small validation guard
    const name = form.querySelector('#cf_name').value.trim();
    const email = form.querySelector('#cf_email').value.trim();
    const msg = form.querySelector('#cf_message').value.trim();
    if(!name || !email || !msg) {
      // show simple feedback
      toast.textContent = 'Please fill all fields.';
      toast.classList.add('show');
      setTimeout(()=> toast.classList.remove('show'), 2200);
      return;
    }

    // simulate send: show sending state
    sendBtn.classList.add('sending');
    sendBtn.querySelector('.btn-text').textContent = 'Sending...';

    // simulate network delay (replace with real fetch when ready)
    setTimeout(()=> {
      sendBtn.classList.remove('sending');
      sendBtn.querySelector('.btn-text').textContent = 'Send message';
      // clear fields
      form.reset();

      // show success toast
      toast.textContent = 'Message sent — thanks! ✅';
      toast.classList.add('show');
      setTimeout(()=> toast.classList.remove('show'), 2800);
    }, 1100);
  });

  // optional: download vCard (keeps current behavior simple)
  const vBtn = document.getElementById('downloadVcard');
  if(vBtn) {
    vBtn.addEventListener('click', () => {
      // small client-side vCard (name + email)
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'FN:Sarai Sanjiv',
        'EMAIL:saraisanjiv@gmail.com',
        'END:VCARD'
      ].join('\n');

      const blob = new Blob([vcard], {type: 'text/vcard'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'sarai.vcf';
      document.body.appendChild(a); a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }
})();
/* ===== contactCanvas: slow floating orbs (append to main.js) ===== */
(function(){
  const canvas = document.getElementById('contactCanvas');
  if(!canvas) return;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(600, Math.floor(rect.width * devicePixelRatio));
    canvas.height = Math.max(240, Math.floor(rect.height * devicePixelRatio));
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx && (ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0));
  }

  const ctx = canvas.getContext('2d');
  const orbs = [];
  const ORB_COUNT = Math.max(6, Math.floor(window.innerWidth / 220)); // scale with width

  for(let i=0;i<ORB_COUNT;i++){
    orbs.push({
      x: Math.random() * 1.0, // normalized
      y: Math.random() * 0.6 + 0.15,
      r: Math.random() * 60 + 20,
      speedX: (Math.random()*0.2 - 0.1) * 0.02,
      speedY: (Math.random()*0.12 - 0.06) * 0.02,
      hue: 260 + Math.random()*40,
      alpha: 0.03 + Math.random()*0.06
    });
  }

  let rafId = null;
  function draw() {
    if(window.innerWidth < 600) { ctx.clearRect(0,0,canvas.width,canvas.height); return; }
    const w = canvas.width / devicePixelRatio;
    const h = canvas.height / devicePixelRatio;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    orbs.forEach(o => {
      // update positions (normalized)
      o.x += o.speedX * (0.5 + Math.sin(Date.now()*0.00012 + o.r)*0.5);
      o.y += o.speedY * (0.5 + Math.cos(Date.now()*0.00009 + o.r)*0.5);
      // wrap
      if(o.x < -0.2) o.x = 1.2;
      if(o.x > 1.4) o.x = -0.2;
      if(o.y < -0.2) o.y = 1.2;
      if(o.y > 1.4) o.y = -0.2;

      const gx = Math.floor(o.x * w);
      const gy = Math.floor(o.y * h);
      const gr = o.r;

      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, `hsla(${o.hue}, 70%, 62%, ${o.alpha})`);
      grad.addColorStop(0.35, `hsla(${o.hue}, 70%, 52%, ${o.alpha*0.7})`);
      grad.addColorStop(1, `hsla(${o.hue}, 70%, 35%, 0)`);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI*2);
      ctx.fill();
    });

    rafId = requestAnimationFrame(draw);
  }

  function start() {
    resize();
    if(rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    clearTimeout(window._contactCanvasResize);
    window._contactCanvasResize = setTimeout(start, 180);
  }, {passive:true});

  // init after small delay so layout is stable
  setTimeout(()=> { start(); }, 180);
})();
/* ===== About Me word-by-word blur + typewriter summary ===== */
(function(){
  const title = document.getElementById('aboutTitle');
  const summary = document.getElementById('aboutSummary');
  if(!title || !summary) return;

  // Split title into words for staggered blur
  const words = title.textContent.trim().split(/\s+/);
  title.textContent = '';
  words.forEach((w, i) => {
    const span = document.createElement('span');
    span.className = 'bt-word';
    span.textContent = w + ' ';
    span.style.transitionDelay = (i * 250) + 'ms'; // delay between words
    title.appendChild(span);
  });

  // Observer to trigger both effects
  const obs = new IntersectionObserver((entries, ob) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        title.classList.add('in-view');
        startTyping(summary);
        ob.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  obs.observe(title);

  // Typewriter for summary
  function startTyping(el){
    const text = el.textContent.trim();
    el.textContent = '';
    el.classList.add('typing');
    el.style.width = 'auto';
    let i = 0;
    const speed = 40; // ms per character
    function typeChar(){
      if(i < text.length){
        el.textContent += text.charAt(i);
        i++;
        setTimeout(typeChar, speed);
      } else {
        el.classList.remove('typing');
        el.style.borderRight = 'none';
      }
    }
    typeChar();
  }
})();
/* === Skill Bars Auto-Fill Animation === */
(function(){
  const fills = document.querySelectorAll('.skill .fill');
  if (!fills.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bar = entry.target;
        const target = bar.getAttribute('data-width');
        bar.style.width = target;
        observer.unobserve(bar);
      }
    });
  }, { threshold: 0.4 });

  fills.forEach(f => observer.observe(f));
})();
