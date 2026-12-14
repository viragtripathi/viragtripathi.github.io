'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:950px)');
const menu = $('.menu');
const links = $('.nav-links');
function setMenu(open) {
  links.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
}
if (menu && links) {
  menu.hidden = false;
  links.classList.add('enhanced');
  menu.addEventListener('click', () => {
    const opening = !links.classList.contains('open');
    setMenu(opening);
    if (opening) links.querySelector('a').focus();
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && links.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click',event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin',event => {
    if (!event.target.closest('.nav')) setMenu(false);
  });
  narrow.addEventListener('change', () => setMenu(false));
}

const controls = $('.archive-controls');
if (controls) {
  const items = $$('.archive-item');
  controls.hidden = false;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    for (const option of controls.querySelectorAll('button')) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    for (const item of items) {
      item.hidden = button.dataset.filter !== 'all' && item.dataset.category !== button.dataset.filter;
      if (!item.hidden && !reducedMotion.matches && item.animate) {
        item.animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}], {duration:270});
      }
    }
    $('#archive-status').textContent = items.filter(item => !item.hidden).length + ' projects shown';
    trackReading();
  });
}

const clock = $('[data-local-clock]');
if (clock) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone:'America/New_York', hour:'numeric', minute:'2-digit', hour12:true
  });
  function updateClock() {
    if (!document.hidden) clock.textContent = format.format(new Date()) + ' ET';
  }
  updateClock();
  setInterval(updateClock,15000);
  document.addEventListener('visibilitychange',updateClock);
}

const portal = $('.portal');
if (portal && window.Pip) {
  const robot = portal.querySelector('.pip');
  const react = mood => window.Pip.react(robot,mood);
  react('idle');
  for (const evt of ['pointerenter','focus']) portal.addEventListener(evt,() => react('happy'));
  for (const evt of ['pointerleave','blur']) portal.addEventListener(evt,() => react('idle'));
}

const progress = $('.reading');
const story = $('.story');
const sections = story ? $$('.prose section') : $$('#work,#demo,#projects,#about,#writing');
const sectionLinks = story ? $$('.story aside a') : $$('[data-section]');
let queued = false;
let previous;
function trackReading() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const height = Math.max(1,document.documentElement.scrollHeight - innerHeight);
    const current = sections.filter(section => section.getBoundingClientRect().top <= innerHeight*.34).pop();
    let id = current ? current.id : '';
    if (!story && (id === 'demo' || id === 'projects')) id = 'work';
    if (story && !id) id = 'problem';
    if (id !== previous) {
      for (const a of sectionLinks) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
      previous = id;
    }
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1,Math.max(0,scrollY/height)) + ')';
  });
}
if (story) $('[data-section="work"]').setAttribute('aria-current','location');
addEventListener('scroll',trackReading,{passive:true});
addEventListener('resize',trackReading);
addEventListener('pageshow',trackReading);
trackReading();

// Animate once on entry. Content is visible even if this enhancement fails.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      if (entry.boundingClientRect.top > innerHeight*.56) {
        element.classList.add('reveal');
        element.addEventListener('animationend', () => element.classList.remove('reveal'),{once:true});
      }
      observer.unobserve(element);
    }
  },{rootMargin:'0px 0px -20px'});
  $$('.section-head,.case-card,.demo-grid,.about,.field-grid article,.fieldbook,.prose section,.contact').forEach(el => observer.observe(el));
}
