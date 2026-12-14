// Optional artwork regeneration only. The pre-rendered still is checked in.
const {createCanvas} = require('@napi-rs/canvas');
const project = require('../assets/solar.js');
const {join} = require('node:path');
const {writeFileSync} = require('node:fs');
const {sin, cos, PI, abs} = Math;
const side = 1440;
const canvas = createCanvas(side, side);
const c = canvas.getContext('2d');
c.scale(side/800, side/800);
c.translate(400,400);
c.fillStyle = '#000';
c.fillRect(-400,-400,800,800);
c.globalCompositeOperation = 'lighter';
let seed = 9980;
const rnd = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
const turn = 2*PI;
function glow(x,y,r,color,opacity) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  for (const [pos, a] of [[0,1],[.35,.39],[1,0]]) {
    g.addColorStop(pos, 'rgba('+color+','+opacity*a+')');
  }
  c.fillStyle=g;
  c.fillRect(x-r,y-r,2*r,2*r);
}
glow(0,0,396,'230,68,2',.15);
function line(u, offset, begin, end, jitter=0, points=false) {
  c.beginPath();
  for (let i=begin; i<=end; i++) {
    const [x,y] = project(i/360*turn,u,offset);
    if (points) {
      const s=.4+1.8*rnd()**5;
      c.fillRect(x+jitter*(rnd()-.5),y+jitter*(rnd()-.5),s,s);
    } else c.lineTo(x,y);
  }
  c.stroke();
}
for (let i=0;i<440;i++) {
  const u=i/440*turn;
  c.strokeStyle=sin(u*5+.8)>.25 ? '#ffac33' : '#ff3904';
  c.globalAlpha=.09+abs(sin(u*4))**7*.26;
  c.lineWidth=rnd()*.8+.28;
  line(u,(rnd()-.5)*3,0,360);
}
for (let i=0;i<95;i++) {
  const u=rnd()*turn;
  c.globalAlpha=.25*rnd()+.04;
  c.lineWidth=.48;
  c.strokeStyle=c.fillStyle=i%3 ? '#ff6c0a' : '#ffb84c';
  line(u,(rnd()-.5)*46,0,360,14,i%2);
}
for (let i=0;i<160;i++) {
  const u=rnd()*turn, s=Math.floor(rnd()*360);
  c.globalAlpha=rnd()*.8;
  c.lineWidth=rnd()+.28;
  c.strokeStyle=c.fillStyle=i%3 ? '#ff7708' : '#ffc966';
  line(u,(rnd()-.5)*13,s,s+Math.floor(70*rnd()),2,i%2);
}
c.globalAlpha=1;
for (let i=0; i<1200; i++) {
  const a=rnd()*turn, r=155+rnd()*212;
  const x=cos(a)*r, y=sin(a)*r, size=.3+rnd()**4*1.8;
  if (i%29===0) glow(x,y,size*8,'255,136,11',.66);
  c.fillStyle='rgba(255,186,94,'+(.15+rnd()*.75)+')';
  c.fillRect(x,y,size,size);
}
for (let i=0; i<200; i++) {
  const [x,y]=project(rnd()*turn,rnd()*turn);
  glow(x,y,rnd()*54+12,'255,77,1',rnd()*.16);
}
const bloom=createCanvas(side,side);
const b=bloom.getContext('2d');
b.filter='blur(20px)';
b.drawImage(canvas,0,0);
c.resetTransform();
c.globalAlpha=.34;
c.drawImage(bloom,0,0);
writeFileSync(join(__dirname,'../assets/sun.webp'),canvas.toBuffer('image/webp',95));
