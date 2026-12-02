(() => {
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const items=[...document.querySelectorAll('.shoe-lineup figure')].map((figure,i)=>({figure,img:figure.querySelector('img'),i,x:0,y:0,vx:0,vy:0,rect:figure.getBoundingClientRect()}));
 let pointer=null,frame=0,previous=0;
 const measure=()=>items.forEach(item=>item.rect=item.figure.getBoundingClientRect());
 document.addEventListener('pointermove',e=>{if(fine.matches&&e.pointerType!=='touch'&&!e.target.closest('header,aside'))pointer={x:e.clientX,y:e.clientY};else pointer=null;},{passive:true});
 const leave=()=>{pointer=null;};document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);document.getElementById('menu').addEventListener('click',leave);
 function draw(now){frame=0;if(reduce.matches||document.hidden)return;const dt=Math.min((now-(previous||now))/1000,.032);previous=now;
 items.forEach(o=>{const r=o.rect,cx=r.left+r.width/2,cy=r.top+r.height/2;let tx=0,ty=0;
 if(pointer){const dx=pointer.x-cx,dy=pointer.y-cy,d=Math.hypot(dx,dy),reach=Math.max(200,r.width*.95),force=Math.max(0,1-d/reach);tx=-dx/Math.max(d,70)*10*force;ty=-dy/Math.max(d,70)*8*force;}
 o.vx+=((tx-o.x)*100-o.vx*11)*dt;o.vy+=((ty-o.y)*100-o.vy*11)*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
 const t=now/1000,phase=o.i*2.1;const floatY=Math.sin(t*(1.04-o.i*.08)+phase)*5,floatX=Math.sin(t*.48+phase)*1.5;
 o.img.style.translate=`${(o.x+floatX).toFixed(3)}px ${(o.y+floatY).toFixed(3)}px`;
 });frame=requestAnimationFrame(draw);}
 function start(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;if(reduce.matches){items.forEach(o=>o.img.style.removeProperty('translate'));return;}measure();if(!document.hidden)frame=requestAnimationFrame(draw);}
 window.addEventListener('resize',measure);window.addEventListener('scroll',measure,{passive:true});new ResizeObserver(measure).observe(document.querySelector('.shoe-lineup'));reduce.addEventListener('change',start);document.addEventListener('visibilitychange',start);start();
})();

(() => {
  const root = document.documentElement;
  const cursor = document.querySelector('#site-cursor');
  const dot = cursor.firstElementChild;
  const label = document.querySelector('#shoe-cursor');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const trail = Array.from({ length: 5 }, (_, index) => {
    const node = document.createElement('span');
    node.className = 'cursor-trail-dot';
    node.style.setProperty('--size', `${14 - index * 2}px`);
    node.style.setProperty('--alpha', `${.58 - index * .1}`);
    cursor.prepend(node);
    return { node, x: 0, y: 0 };
  });

  let zone = '';
  let x = 0;
  let y = 0;
  let frame = 0;
  let previousTime = 0;
  let pointer = null;

  function place(node, left, top) {
    node.style.translate = `${left}px ${top}px`;
  }

  function updateTrail(now) {
    frame = 0;
    const easing = 1 - Math.exp(-Math.min(now - (previousTime || now - 16), 48) / 42);
    previousTime = now;
    let targetX = x;
    let targetY = y;
    let moving = false;
    for (const point of trail) {
      const dx = targetX - point.x;
      const dy = targetY - point.y;
      const unsettled = Math.hypot(dx, dy) > .15;
      point.x = unsettled ? point.x + dx * easing : targetX;
      point.y = unsettled ? point.y + dy * easing : targetY;
      place(point.node, point.x, point.y);
      moving ||= unsettled;
      targetX = point.x;
      targetY = point.y;
    }
    if (moving) frame = requestAnimationFrame(updateTrail);
  }

  function stopTrail() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
  }

  function hide() {
    pointer = null;
    zone = '';
    root.classList.remove('has-site-cursor');
    cursor.removeAttribute('data-zone');
    label.classList.remove('is-visible');
    stopTrail();
  }

  function update(target) {
    const section = target?.closest('[data-cursor-zone]');
    if (!section) {
      hide();
      return;
    }

    const image = target.closest('img[data-cursor-label]');
    const showLabel = Boolean(image);
    const nextZone = showLabel ? 'shoe' : section.dataset.cursorZone;
    if (showLabel) {
      label.textContent = image.dataset.cursorLabel;
      label.dataset.tone = image.dataset.cursorTone;
      const margin = 8;
      const left = Math.min(x + 14, root.clientWidth - label.offsetWidth - margin);
      const above = y - label.offsetHeight - 10;
      label.style.left = `${Math.max(margin, left)}px`;
      label.style.top = `${above >= margin ? above : y + 14}px`;
    }
    label.classList.toggle('is-visible', showLabel);
    cursor.classList.toggle('has-shoe-label', showLabel);
    place(dot, x, y);

    if (nextZone !== zone) {
      stopTrail();
      for (const point of trail) {
        point.x = x;
        point.y = y;
        place(point.node, x, y);
      }
      zone = nextZone;
      cursor.dataset.zone = zone;
    }

    root.classList.add('has-site-cursor');
    if (zone === 'trail' && !frame) {
      previousTime = 0;
      frame = requestAnimationFrame(updateTrail);
    }
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || !mouse.matches) {
      hide();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    pointer = { x, y };
    update(event.target);
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (pointer) update(document.elementFromPoint(pointer.x, pointer.y));
  }, { passive: true });
  window.addEventListener('resize', hide);
  window.addEventListener('blur', hide);
  root.addEventListener('pointerleave', hide);
  document.addEventListener('pointercancel', hide);
  document.addEventListener('keydown', hide);
  document.addEventListener('visibilitychange', hide);
  motion.addEventListener('change', hide);
  mouse.addEventListener('change', hide);
})();

(() => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*+-?';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  let active;

  function stop() {
    clearInterval(timer);
    timer = undefined;
    if (active) {
      active.text.classList.remove('is-scrambling');
      active.display.textContent = '';
      active = undefined;
    }
  }

  for (const text of document.querySelectorAll('[data-scramble]')) {
    const original = Array.from(text.textContent);
    const display = document.createElement('span');
    display.className = 'scramble-overlay';
    display.setAttribute('aria-hidden', 'true');
    text.append(display);

    text.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      stop();
      active = { text, display };
      text.classList.add('is-scrambling');
      const started = performance.now();

      function draw() {
        const elapsed = performance.now() - started;
        const restored = Math.floor(Math.max(0, elapsed - 90) / 480 * original.length);
        if (restored >= original.length) {
          stop();
          return;
        }

        display.textContent = original.map((char, index) => {
          if (index < restored || /\s/.test(char)) return char;
          const choice = alphabet.replace(char, '');
          return choice[Math.floor(Math.random() * choice.length)];
        }).join('');
      }

      draw();
      timer = setInterval(draw, 35);
    });
  }

  document.addEventListener('focusin', stop);
  window.addEventListener('blur', stop);
  motion.addEventListener('change', stop);
})();
