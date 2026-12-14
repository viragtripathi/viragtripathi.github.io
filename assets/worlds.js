// Orthographic views of six invented planets. The surface, lighting and optional
// navigation mesh are baked into RGBA pixels once, independent of the orbit animation.
(() => {
  'use strict';
  const size = 320, center = size / 2, radius = 142;
  const { abs, cos, exp, floor, max, min, sin, sqrt } = Math;
  const clamp = x => max(0, min(1, x));
  const smooth = x => x*x*(3 - 2*x);
  const mix = (a,b,t) => a + (b-a)*t;
  const worlds = [
    // Atmosphere, color ramp from valleys to peaks, ocean color if present.
    [[255,136,46], ['451719','963020','d56827','f5a850','ffdc95']],
    [[46,152,255], ['143637','284844','727147','bd975c','f1ddad'], [9,65,163]],
    [[40,255,230], ['06444b','007264','32b396','a2e3c4','f1fff1'], [0,115,126]],
    [[172,114,255], ['291550','573699','9670da','c5a1f4','fff1fa']],
    [[255,87,68], ['331320','73212b','c63331','ff7150','ffb593']],
    [[255,197,109], ['643134','b1653c','d89550','f1ca87','fff1cb']]
  ];
  const cache = [];
  function random(seed) {
    return () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // A repeating 3D lattice avoids seams at poles or a longitude boundary.
  let lattice;
  function noise(x,y,z) {
    const i = floor(x), j = floor(y), k = floor(z);
    x = smooth(x-i); y = smooth(y-j); z = smooth(z-k);
    const a = i&63, b = (i+1)&63, c = (j&63)<<6, d = ((j+1)&63)<<6;
    const e = (k&63)<<12, f = ((k+1)&63)<<12;
    return mix(
      mix(mix(lattice[a+c+e],lattice[b+c+e],x),mix(lattice[a+d+e],lattice[b+d+e],x),y),
      mix(mix(lattice[a+c+f],lattice[b+c+f],x),mix(lattice[a+d+f],lattice[b+d+f],x),y),z);
  }
  function terrain(x,y,z) {
    let level = 0, strength = .58;
    for (let octave = 0; octave < 7; octave++) {
      level += strength * noise(x,y,z);
      const nx = (x*.8 - y*.6)*2.08;
      y = (x*.6 + y*.8)*2.08;
      x = nx; z *= 2.08; strength *= .57;
    }
    return level;
  }

  // Twist the cloud belts around storms, then sample them on a tilted sphere.
  function belts(x,y,z,violet) {
    const u = violet ? .95*x + .31*y : .98*x - .2*y;
    let v = violet ? -.31*x + .95*y - .23*z : .2*x + .98*y + .28*z;
    const dx = (u + (violet ? .26 : .35))*5;
    const dy = (v - (violet ? .08 : .32))*10;
    const r2 = dx*dx + dy*dy;
    const swirl = 4.6 * exp(-r2*.77);
    v += (dy*(cos(swirl)-1) + dx*sin(swirl))*.1;
    const eddies = terrain(u*4, v*9, z*5);
    v += eddies * (.019 + .018*sin(15*v)) + .007*noise(u*19,v*51,z*13);
    let color = .57 + .13*sin(14*v) + .14*sin(31*v + 2) + .08*sin(77*v)
      + .055*sin(154*v) + .04*cos(241*v) + .095*eddies;
    color += .09*exp(-r2)*sin(20*r2) - .42*exp(-4*r2);
    return color;
  }

  // Raised crater lips and shallow basins, sampled by chord distance on the sphere.
  function craters() {
    const map = new Float32Array(size*size);
    const rand = random(7123);
    for (let i = 0; i < 135; i++) {
      const angle = i*2.4, z = rand(), r = sqrt(1-z*z);
      const x = r*cos(angle), y = r*sin(angle);
      const width = .009 + .085*rand()**4;
      const pixel = (v,side) => floor(center + radius*(v + 1.4*side*width));
      const bottom = pixel(y,1), right = pixel(x,1);
      for (let row = pixel(y,-1); row <= bottom; row++) {
        const b = (row+.5-center)/radius;
        for (let col = pixel(x,-1); col <= right; col++) {
          const a = (col+.5-center)/radius;
          const c = sqrt(max(0,1-a*a-b*b));
          const d = sqrt((a-x)**2 + (b-y)**2 + (c-z)**2)/width;
          if (d < 1.4) map[row*size+col] += width*(1.25*exp(-29*(d-1)**2) - 1.8*max(0,1-d*d));
        }
      }
    }
    return map;
  }

  function render(image,index) {
    if (!lattice) lattice = Float32Array.from({length:64**3}, random(83159));
    const [air,colors,sea] = worlds[index];
    const ramp = colors.map(hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16)));
    const gas = index === 3 || index === 5;
    const heights = gas ? null : new Float32Array(size*size);
    const lights = [];
    const pits = index === 4 ? craters() : null;
    const rand = random(38491 + 979*index);
    const pixels = image.data;
    const offset = 11*index + 3;
    for (let row = 0; row < size; row++) {
      const y = (row+.5-center)/radius;
      for (let col = 0; col < size; col++) {
        const x = (col+.5-center)/radius;
        const dist = sqrt(x*x+y*y), edge = (dist-1)*radius;
        if (edge > 16) continue;
        const pos = col + row*size, p = 4*pos;
        const z = sqrt(max(0,1-dist*dist));
        const light = -.71*x - .58*y + .40*z;
        const sun = clamp(.45 + .64*light);
        if (edge > .5) {
          const glow = (.22 + .78*sun)*(.69*exp(-edge/1.6) + .31*exp(-edge/6))*(1-edge/16);
          pixels[p] = air[0]; pixels[p+1] = air[1]; pixels[p+2] = air[2];
          pixels[p+3] = 255*glow;
          continue;
        }
        let color, slope = 0, haze = 0, ocean = 0, gloss = 0, town = 0;
        if (gas) {
          color = belts(x,y,z,index===3);
        } else {
          const u = x + .22*(noise(3*x+offset,3*y,3*z)-.5);
          const v = y + .22*(noise(3*x,3*y+offset,3*z)-.5);
          const h = terrain(2.45*u+offset,2.45*v,2.45*z) + (pits ? pits[pos] : 0);
          const ridge = abs(noise(13*u,13*v,13*z)-.5);
          color = .50 + 1.65*(h-.66) + .32*ridge;
          if (sea) {
            const altitude = h - (index===1 ? .68 : .73);
            ocean = clamp(.5 - 35*altitude);
            color = .12 + 2.1*max(0,altitude) + .52*ridge;
            const curl = .4*noise(x*5,y*4,z*4);
            const cloud = terrain(4*u-curl,8*v+curl,5*z+offset);
            haze = .85*smooth(clamp((cloud-.74)*3.7)) + .12*clamp((cloud-.57)*6);
            if (index===2) haze = max(haze*.75,clamp((abs(y+.16*x)-.78 + .15*(h-.65))*6));
            const reflection = clamp(-.426*x - .346*y + .837*z);
            gloss = reflection**26 * ocean * (1-haze) * (.47+.42*ridge);
            if (altitude>-.01 && light<.12) {
              const cluster = noise(x*19+offset,y*19,z*19);
              const density = exp(-abs(altitude-.05)*9) * smooth(clamp((cluster-.32)*1.7));
              town = clamp(z*5) * clamp((.12-light)*3.2) * (1-.6*haze) * density *
                (.23 + (rand() < .42*density ? .9 + rand()*1.5 : 0));
            }
          }
          // Project the light onto the surface before applying the local relief.
          const height = heights[pos] = (1-ocean)*(h-.67 + .062*ridge);
          const east = height - heights[pos-1], south = height - heights[pos-size];
          slope = clamp(z*4)*clamp((light+.15)*4) *
            (.71*east + .58*south + light*(x*east+y*south)) * (sea ? 2.1 : 5.2);
        }
        const t = clamp(color)*4, k = min(floor(t),3);
        const daybreak = light+.035;
        const shade = .048 + .97*sqrt(.5*(daybreak + sqrt(daybreak*daybreak + .011))) + slope;
        const rim = (.26 + .71*sun)*(.82*exp(min(0,edge)/2.4) + .35*exp(edge/13));
        const halo = (.16+.69*sun)*exp(min(0,edge)/1.15);
        const grain = (rand()-.5)*(gas ? 5 : 11);
        for (let c = 0; c < 3; c++) {
          let pigment = mix(ramp[k][c], ramp[k+1][c], t-k);
          if (ocean) pigment = mix(pigment,sea[c],ocean);
          pigment = mix(pigment,246,haze);
          const day = (pigment+grain)*max(.05,shade)*(1.05-.055*c);
          const illumination = town*(c===0 ? 255 : c===1 ? 141 : 39);
          pixels[p+c] = day + 3 + c*3 + 224*gloss + illumination + air[c]*rim + 156*halo;
        }
        pixels[p+3] = 255*(1-.64*clamp(edge+.5));
        if (town>.32) lights.push(p);
      }
    }
    // A small warm bloom joins clusters of cities without blurring the shore.
    const neighbors = [-size,-1,1,size];
    for (const p of lights) {
      const strength = pixels[p]/255;
      for (const step of neighbors) {
        pixels[p+4*step] += strength * 31;
        pixels[p+4*step+1] += strength * 13;
      }
    }
  }

  // Link nearby points on a Fibonacci sphere. Projecting
  // normalized chords traces great-circle arcs, including at the curved limb.
  function navigation(image,index) {
    const points = [], pixels = image.data;
    const color = index===1 ? [255,184,84] : worlds[index][0].map(c => .7*c+76);
    function glow(x,y,r,power,white=0) {
      const half = Math.ceil(r*2);
      for (let j = floor(y)-half; j <= y+half; j++) {
        for (let i = floor(x)-half; i <= x+half; i++) {
          const weight = power*exp(-((i-x)**2+(j-y)**2)/(r*r));
          const p = (j*size+i)*4;
          for (let c=0;c<3;c++) pixels[p+c] += mix(color[c],255,white)*weight;
        }
      }
    }
    for (let i = 0; i < 65; i++) {
      const z = 1 - (i+.5)/68;
      const r = sqrt(1-z*z), angle = i*2.4 + .7*index;
      const x = r*cos(angle), y = r*sin(angle);
      for (const [a,b,c] of points) {
        const dot = a*x+b*y+c*z;
        if (dot < .917) continue;
        const steps = Math.ceil(radius*sqrt(2-2*dot)*1.3);
        const power = (.28 + .24*sin(113*dot))*min(1,z*3);
        for (let j = 0; j < steps; j++) {
          const t = j/steps;
          const m = (radius-1)/sqrt(1-2*(1-dot)*t*(1-t));
          glow(center-.5+m*mix(x,a,t),center-.5+m*mix(y,b,t),.48,power);
        }
      }
      points.push([x,y,z]);
      const u = center-.5+(radius-1)*x, v = center-.5+(radius-1)*y;
      const bright = i%5===2 ? 1.7 : 1;
      const power = min(1,z*4);
      glow(u,v,bright*3,.33*power);
      glow(u,v,bright*.92,1.85*power,.58);
    }
  }

  window.paintWorld = function (canvas,index,mesh=false) {
    if (!Number.isInteger(index) || !worlds[index]) return false;
    try {
      const ctx = canvas?.getContext?.('2d');
      if (!ctx?.createImageData || !ctx.putImageData) return false;
      if (canvas.width !== size) canvas.width = size;
      if (canvas.height !== size) canvas.height = size;
      if (!cache[index]) {
        const image = ctx.createImageData(size,size);
        render(image,index);
        cache[index] = image;
      }
      const key = mesh ? index+worlds.length : index;
      if (!cache[key]) {
        const image = ctx.createImageData(size,size);
        image.data.set(cache[index].data);
        navigation(image,index);
        cache[key] = image;
      }
      ctx.putImageData(cache[key],0,0);
      return true;
    } catch {
      return false;
    }
  };
})();
