/* The still and the moving lights use the same projected, twisted torus.
   Only the moving highlights need to be drawn on each frame. */
(() => {
  'use strict';
  const {sin, cos, PI} = Math;
  const circle = 2 * PI;

  function project(a, phase, offset = 0) {
    const v = phase + 3*a + .22*sin(3*a) + .4*cos(2*a - 1);
    const r = 175 + 101*cos(v) + 12*sin(2*v + 3*a + .6) + 6*sin(5*a) + offset;
    const z = 161*sin(v) + 18*sin(2*a) + 20*cos(3*a + v);
    const b = a + .43*sin(v + .55) + .06*cos(2*a) + .08*sin(4*a - v);
    return [cos(b)*r + .19*z, sin(b)*r*.82 + .60*z];
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = project;
    return;
  }

  const sky = document.querySelector('.sky');
  if (!sky) return;
  const orbit = window.AIOrbit.mount(sky.querySelector('.orbit-system'));
  const canvas = sky.querySelector('.sun canvas');
  const sun = sky.querySelector('.sun');
  const ctx = canvas.getContext('2d');
  const motion = sky.querySelector('.motion');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0, last = 0, frame = 0, visible = true, paused = reduced.matches;
  let targetX = 0, targetY = 0, x = 0, y = 0;
  const trails = Array.from({length: 62}, (_, i) => ({
    phase: i * 2.4, start: i * 1.31, speed: .12 + i%7 * .036,
    length: 5 + i%16, hue: i%3 ? '#ffae35' : '#ff6324'
  }));

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 1000 / 32) return;
    time += Math.min(65, now - last)/1000;
    last = now;
    x += (targetX - x)*.085;
    y += (targetY - y)*.085;
    const angle = time*2.3 + x*7;
    sun.style.transform = 'perspective(1100px) rotateY(' + x*10 + 'deg) rotateX(' + (-y*10)
      + 'deg) rotate(' + angle + 'deg) scale(' + (1 + .012*sin(time*.84)) + ')';
    ctx.clearRect(-400, -400, 800, 800);
    for (const trail of trails) {
      const start = trail.start + trail.speed*time;
      const phase = trail.phase + .09*sin(time*.52 + trail.start);
      let point;
      ctx.beginPath();
      for (let k = trail.length; k >= 0; k--) {
        point = project(start - k*.012, phase);
        ctx.lineTo(...point);
      }
      const brightness = .32 + .21*sin(phase + time) + .14*(Math.abs(x)+Math.abs(y));
      ctx.globalAlpha = brightness;
      ctx.strokeStyle = trail.hue;
      ctx.stroke();
      ctx.fillStyle = '#fff4ce';
      ctx.fillRect(point[0]-1,point[1]-1,2.3,2.3);
    }
    // A slower, outer layer gives the dust a different depth from the filaments.
    for (let i = 0; i < 180; i++) {
      const a = i*circle*.618 + (i%9-5)*.005*time;
      const r = 190 + 171*((i*37)%181)/181 + 6*sin(time*.4+i);
      ctx.globalAlpha = .35 + .33*sin(time+i);
      const s = .8 + i%5*.28;
      ctx.fillStyle = i%3 ? '#ff9030' : '#ffdaa3';
      ctx.fillRect(cos(a)*r + x*14, sin(a)*r + y*14, s, s);
    }
  }

  function resize() {
    if (!ctx) return;
    const size = Math.min(1440, Math.round(sky.clientWidth*(window.devicePixelRatio || 1)));
    if (!size || size === canvas.width) return;
    canvas.width = canvas.height = size;
    ctx.setTransform(size/800, 0, 0, size/800, size/2, size/2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1;
  }

  function update() {
    cancelAnimationFrame(frame);
    const run = !paused && visible && !document.hidden;
    sky.classList.toggle('still', !run);
    document.documentElement.dataset.motion = paused ? "off" : "on";
    orbit.resume();
    motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    motion.title = motion.getAttribute('aria-label');
    motion.classList.toggle('paused', paused);
    if (run && ctx) frame = requestAnimationFrame(draw);
  }

  motion.hidden = false;
  motion.addEventListener('click', () => { paused = !paused; update(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; update(); });
  document.addEventListener('visibilitychange', update);
  sky.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused) return;
    const rect = sky.getBoundingClientRect();
    targetX = 2*(event.clientX - rect.left)/rect.width - 1;
    targetY = 2*(event.clientY - rect.top)/rect.height - 1;
  });
  sky.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(sky);
  }
  window.addEventListener('resize', resize);
  resize();
  update();
})();
