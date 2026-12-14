// Pip's glass, light, and enamel finishes are local to each inline drawing.
(() => {
  'use strict';
  if (window.Pip) return;
  let serial = 0;
  const styles = document.createElement('style');
  styles.textContent = `
    .pip-art{display:block;width:100%;height:auto;overflow:visible;pointer-events:none}
    @media (prefers-reduced-motion:no-preference) {
      .pip-float { animation:pip-float 4.1s ease-in-out infinite }
      .pip-blink { transform-origin:140px 115px; animation:pip-blink 5.3s ease-in-out infinite }
      .pip-stem { transform-origin:141px 51px; animation:pip-stem 2.05s ease-in-out infinite alternate }
      .pip-hand { transform-origin:0 0; animation:pip-swing 2.05s ease-in-out infinite alternate }
      .pip-beam { transform-origin:140px 239px; animation:pip-beam 1.45s ease-in-out infinite alternate }
      .pip-spark { transform-box:fill-box; transform-origin:center; animation:pip-spark 1.2s ease-in-out infinite alternate }
      .pip-joy { transform-origin:140px 148px; animation:pip-joy .72s ease-in-out }
      .pip-joy .pip-hand { animation:pip-wave .23s ease-in-out 4 alternate }
      html[data-motion="off"] .pip-art * { animation-play-state:paused }
    }
    @keyframes pip-float { 0%,100%{ transform:translateY(3px) } 50%{ transform:translateY(-4px) } }
    @keyframes pip-blink { 0%,40%,43%,93%,96%,100%{ transform:scaleY(1) } 41.5%,94.5%{ transform:scaleY(.07) } }
    @keyframes pip-stem { from{transform:rotate(-6deg)} to{transform:rotate(7deg)} }
    @keyframes pip-swing { from{transform:rotate(-4deg)} to{transform:rotate(7deg)} }
    @keyframes pip-wave { from{transform:rotate(-18deg)} to{transform:rotate(14deg)} }
    @keyframes pip-beam { from{opacity:.6;transform:scaleY(.8)} to{opacity:1;transform:scaleY(1.1)} }
    @keyframes pip-spark { from{opacity:.55;transform:scale(.72)} to{opacity:1;transform:scale(1.12)} }
    @keyframes pip-joy { 0%,100%{transform:none} 18%{transform:translateY(5px) scale(1.04,.95)}
      49%{transform:translateY(-9px) rotate(5deg) scale(.98,1.035)} 78%{transform:rotate(-3deg)} }
  `;
  document.head.appendChild(styles);

  function art(mood = 'idle') {
    const id = 'pip' + (++serial) + '-';
    const paint = name => 'url(#' + id + name + ')';
    const happy = mood === 'happy' || mood === 'celebrate';
    const thinking = mood === 'thinking';
    const confused = mood === 'confused';
    const tilt = confused ? 9 : thinking ? -8 : happy ? 4 : -4;
    const eye = (x,y,scale) => `
      <g transform="translate(${x} ${y}) scale(${scale})">
        <ellipse rx="36" ry="40" fill="${paint('aura')}"/>
        ${happy ? '<path d="M-13 5Q0-19 13 5" fill="none" stroke="#7cffff" stroke-width="8"/>'
          : `<rect x="-11" y="-18" width="22" height="36" rx="11" fill="${paint('led')}"/>
            <ellipse cx="-3" cy="-11" rx="5" ry="3" fill="white" opacity=".8"/>`}
      </g>`;
    const hand = (x,y,angle,mirror) => `
      <g transform="translate(${x} ${y}) rotate(${angle}) scale(${mirror} 1)">
        <g class="pip-hand">
          <rect x="-11" y="-28" width="22" height="13" rx="6" fill="${paint('gold')}"/>
          <path d="M-11-22Q0-26 11-22L13-17Q0-20-13-17Z" fill="#33323b"/>
          <path d="M-14-17Q-1-22 13-17C22-7 17 19 4 22C-12 26-24 1-14-17Z" fill="${paint('pearl')}"/>
          <path d="M-11-15Q-2-18 10-15" stroke="#fff" stroke-width="2" fill="none"/>
          <ellipse cx="13" cy="2" rx="6" ry="10" fill="${paint('pearl')}" transform="rotate(-23 13 2)"/>
          <path d="M-6 12L-5 19M1 13L2 20" fill="none" stroke="#707486" opacity=".42"/>
        </g>
      </g>`;
    const spark = (x,y,size) => `<g transform="translate(${x} ${y}) scale(${size})">
      <path class="pip-spark" fill="#ffdd81" d="M0-13Q1-1 11 0Q1 1 0 13Q-1 1-11 0Q-1-1 0-13Z"/></g>`;
    return `<svg class="pip-art" xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280" aria-hidden="true" focusable="false" stroke-linecap="round">
      <defs>
        <radialGradient id="${id}pearl" cx=".34" cy=".18" r=".86">
          <stop stop-color="#fff"/><stop offset=".5" stop-color="#fff8ea"/><stop offset=".75" stop-color="#dedce2"/>
          <stop offset=".93" stop-color="#a4acc3"/><stop offset="1" stop-color="#ffe2a9"/>
        </radialGradient>
        <radialGradient id="${id}gold" cx=".36" cy=".2" r=".86">
          <stop stop-color="#ffef90"/><stop offset=".5" stop-color="#ffad19"/><stop offset=".84" stop-color="#ec5e08"/>
          <stop offset="1" stop-color="#a33a0d"/>
        </radialGradient>
        <linearGradient id="${id}glass" x2=".42" y2="1">
          <stop stop-color="#334d66"/><stop offset=".45" stop-color="#0b1226"/>
          <stop offset=".8" stop-color="#0b1226"/><stop offset="1" stop-color="#233250"/>
        </linearGradient>
        <linearGradient id="${id}led" x2="0" y2="1">
          <stop stop-color="#e5ffff"/><stop offset=".5" stop-color="#67ffff"/><stop offset="1" stop-color="#00dcff"/>
        </linearGradient>
        <radialGradient id="${id}aura">
          <stop stop-color="#00eeff" stop-opacity=".68"/><stop offset="1" stop-color="#00aaff" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${id}amber">
          <stop stop-color="#ffcb39"/><stop offset="1" stop-color="#ff8500" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g class="pip-float">
        <g class="${happy ? 'pip-joy' : 'pip-rest'}">
          <g class="pip-beam">
            <ellipse cx="140" cy="247" rx="44" ry="30" fill="${paint('aura')}"/>
            <ellipse cx="140" cy="248" rx="19" ry="3" fill="#45ecff" opacity=".48"/>
            <ellipse cx="140" cy="255" rx="10" ry="1.5" fill="#45ecff" opacity=".34"/>
          </g>
          <rect x="116" y="219" width="48" height="23" rx="12" fill="#292735" stroke="#99edf4" stroke-width="2"/>
          <path d="M87 188Q87 156 140 156T193 188Q189 238 140 238T87 188" fill="${paint('gold')}"/>
          <path d="M96 171C116 156 164 156 184 171C186 213 168 233 140 233S94 213 96 171Z" fill="${paint('pearl')}"/>
          <ellipse cx="140" cy="175" rx="48" ry="11" opacity=".22" fill="#292735"/>
          <circle cx="140" cy="205" r="17" fill="#fff5dc"/>
          <circle cx="140" cy="204" r="16" fill="${paint('gold')}"/>
          <circle cx="140" cy="204" r="12" fill="${paint('glass')}"/>
          <path d="M140 194Q141 203 150 204Q141 205 140 214Q139 205 130 204Q139 203 140 194Z" fill="#ffce50"/>
          <g transform="rotate(${tilt} 140 116)">
            <g class="pip-stem">
              <path d="M141 51Q138 33 151 24" fill="none" stroke="#acb4c8" stroke-width="6"/>
              <circle cx="153" cy="22" r="23" fill="${paint('amber')}"/>
              <circle cx="153" cy="22" r="10" fill="${paint('gold')}" stroke="#ffdb70"/>
              <ellipse cx="150" cy="18" rx="3.8" ry="2.4" fill="#fff9da"/>
            </g>
            ${[1,-1].map(side => `<g transform="translate(140 113) scale(${side} 1)">
              <rect x="76" y="-30" width="32" height="60" rx="16" fill="${paint('gold')}"/>
              <rect x="74" y="-35" width="23" height="70" rx="12" fill="#31374a"/>
              <path d="M103-10V8" stroke="#ffe592" stroke-width="3.5"/>
            </g>`).join('')}
            <path d="M45 114C45 59 72 41 140 41S235 59 235 114Q235 180 140 180T45 114Z" fill="${paint('pearl')}"/>
            <path d="M64 75Q79 48 132 47" fill="none" stroke="#fff" stroke-width="5"/>
            <path d="M113 43Q140 39 167 43L157 57H123Z" fill="${paint('gold')}"/>
            <path d="M125 47Q140 45 155 47" fill="none" stroke="#fff5bb" stroke-width="2.5"/>
            <path d="M57 117C57 74 74 60 140 60S223 74 223 117Q223 165 140 165T57 117Z" fill="${paint('glass')}" stroke="#48546a" stroke-width="4"/>
            <path d="M66 102Q68 68 122 68H153Q99 73 66 102" fill="#e6fcff" opacity=".12"/>
            <path d="M102 159Q140 165 178 159" fill="none" stroke="#719ac5" opacity=".43" stroke-width="2"/>
            ${confused ? '<path d="M89 87Q95 76 112 79M165 95L181 90" fill="none" stroke="#65f6ff" stroke-width="4"/>' : ''}
            <g class="pip-blink">
              ${eye(thinking ? 113 : 103,thinking ? 103 : 114,confused ? .94 : 1)}
              ${eye(thinking ? 187 : 177,thinking ? 103 : 114,confused ? .68 : 1)}
            </g>
            <path d="${happy ? 'M127 127Q140 149 153 127Z' : thinking ? 'M138 133L147 132' : confused ? 'M128 136Q135 125 143 132T154 131' : 'M129 128Q140 141 151 128'}"
              fill="${happy ? '#7ffbff' : 'none'}" stroke="#75faff" stroke-width="4"/>
            <path d="M81 135H92M188 135H199" stroke="#ff9760" stroke-width="5"/>
          </g>
          ${happy ? hand(32,158,150,-1) : hand(63,208,31,1)}
          ${happy ? hand(248,149,210,1) : thinking ? hand(183,175,-143,-1) : confused ? hand(217,207,-36,-1) : hand(236,179,207,1)}
          ${happy ? spark(39,47,1.1)+spark(17,66,.6)+spark(238,33,.7)+spark(251,56,1.1) : ''}
          ${mood === 'celebrate' ? spark(217,218,1.2)+spark(67,233,.9)+spark(95,248,.45) : ''}
        </g>
      </g>
    </svg>`;
  }

  function react(container, mood) {
    if (container) container.innerHTML = art(mood);
  }
  window.Pip = { art, react };
})();
