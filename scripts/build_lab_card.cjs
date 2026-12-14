// Generate the game's Open Graph card using the same SVG robot used at play time.
const {createCanvas,loadImage} = require('@napi-rs/canvas');
const fs = require('node:fs');
const sharp = require('sharp');
const path = require('node:path');
const vm = require('node:vm');
const asset = name => path.join(__dirname, '../assets', name);
const scene = createCanvas(1200,630);
const c = scene.getContext('2d');
const tau = Math.PI*2;
function circle(x,y,r,fill) {
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function planet(x,y,r,light,dark,ring) {
  c.save(); c.translate(x,y); c.rotate(-.41);
  const g=c.createRadialGradient(-r*.35,-r*.55,0,0,0,r*1.25);
  g.addColorStop(0,'#fff8de');g.addColorStop(.21,light);
  g.addColorStop(.65,dark);g.addColorStop(.95,'#131127');
  c.shadowBlur=28;c.shadowColor=light+'75';
  circle(0,0,r,g);c.shadowBlur=0;
  c.save();c.clip();
  for (let i=0;i<3;i++) {
    c.beginPath();c.ellipse(0,-r*.84,r*1.5,r*(.56+i*.36),0,0,tau);
    c.strokeStyle=i%2?'#ffffff24':'#22175824';c.lineWidth=r*.15;c.stroke();
  }
  c.restore();
  if (ring) {
    c.beginPath();c.ellipse(0,0,r*1.55,r*.31,0,-.9,Math.PI+.9);
    c.strokeStyle=light;c.lineWidth=r*.16;c.stroke();
  }
  c.restore();
}
async function render() {
  const env={window:{},document:{head:{appendChild(){}},createElement(){return {};}}};
  vm.runInNewContext(fs.readFileSync(asset('pip.js'),'utf8'),env);
  const robot=env.window.Pip.art('idle').replace('width="280" height="280"', 'width="900" height="900"');
  const gradient=c.createRadialGradient(865,291,42,865,291,720);
  gradient.addColorStop(0,'#443280');gradient.addColorStop(.45,'#201b41');gradient.addColorStop(1,'#0a0b15');
  c.fillStyle=gradient;c.fillRect(0,0,1200,630);
  let seed=112;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for (let i=0;i<900;i++) {
    const x=rand()*1200, y=rand()*630;
    c.globalAlpha=rand()*(x<562?.29:.78);
    circle(x,y,rand()**3*1.6+.3,'#eff4ff');
  }
  c.globalAlpha=1;
  for (const r of [210,254,287]) {
    c.beginPath();c.arc(873,315,r,0,tau);
    c.strokeStyle='#dedbff40';c.setLineDash(r===254?[4,7]:[]);c.lineWidth=1;c.stroke();
  }
  const hues=[['#ffd765','#f4731b'],['#9fffe3','#0fbaa8'],['#cbb8ff','#684fec'],['#ffeca2','#e66959'],['#7ee6ff','#5162df'],['#ffbaed','#a633aa']];
  hues.forEach(([light,dark],i)=>{
    const a=(i+4)*tau/6;
    planet(873+254*Math.cos(a),315+254*Math.sin(a),[43,31,39,33,37,26][i],light,dark,i%2===0);
  });
  const pixels = await sharp(Buffer.from(robot)).resize(394).png().toBuffer();
  c.drawImage(await loadImage(pixels),676,118,394,394);
  c.drawImage(await loadImage(fs.readFileSync(asset('favicon.svg'))),78,76,49,39);
  c.font='bold 23px Arial, sans-serif';c.fillStyle='#f4f3ff';c.fillText('Virag Tripathi',142,104);
  c.font='bold 98px Arial, sans-serif';c.letterSpacing='-6px';c.fillText('Pip’s',72,290);
  c.fillStyle='#ffb134';c.letterSpacing='-2px';c.font='italic 111px Georgia, serif';c.fillText('AI Lab',78,397);
  c.letterSpacing='0px';c.fillStyle='#e5e1f2';c.font='29px Arial, sans-serif';
  c.fillText('Teach a tiny robot to learn.',80,483);
  c.fillText('Six missions and a free-play lab.',80,525,480);
  fs.writeFileSync(asset('lab-social.png'),scene.toBuffer('image/png'));
}
render().catch(e=>{console.error(e);process.exitCode=1;});
