/* Analytic particle fields. Static light is cached so only the foreground needs a frame loop. */
window.Sky = (() => {
  const tau = Math.PI*2, {sin, cos, pow, abs, sqrt, exp} = Math;
  function random(seed) { return () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296; }
  function glow(c,x,y,size,color,alpha=1) {
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,'rgba('+color+','+alpha+')');
    g.addColorStop(.3,'rgba('+color+','+alpha*.38+')');
    g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=g; c.fillRect(x-size,y-size,size*2,size*2);
  }
  function flare(c,x,y,r,col='255,180,100') {
    glow(c,x,y,r*4,col,.24); glow(c,x,y,r,col,.98);
    c.fillStyle='#fff6db';c.beginPath();c.arc(x,y,r*.26,0,tau);c.fill();
    c.beginPath();c.moveTo(x-2*r,y);c.lineTo(x,y-r*.12);c.lineTo(x+2*r,y);c.lineTo(x,y+r*.12);c.fill();
  }
  function galaxy(canvas,rotatePlanets) {
    const c=canvas.getContext('2d'), rng=random(856);
    if(!c)return ()=>{};
    const dust=()=>rng()+rng()+rng()-1.5;
    const base=document.createElement('canvas'), p=base.getContext('2d');
    base.width=canvas.width=1800; base.height=canvas.height=1240;
    p.scale(2,2);p.translate(445,309);p.rotate(-.34);
    p.globalCompositeOperation='lighter';
    glow(p,0,0,347,'160,70,26',.19);
    glow(p,140,-20,305,'123,60,128',.14);
    glow(p,-187,96,243,'101,49,140',.1);
    for(let i=0;i<1750;i++){
      let x=(rng()-.5)*1040,y=(rng()-.5)*804,s=rng()**7*1.3+.22;
      p.fillStyle='rgba(251,226,203,'+(.16+rng()*.57)+')';
      p.fillRect(x,y,s,s);
      if(i%110===0)flare(p,x,y,1.6+rng()*2);
    }
    // The distant halo spirals in ribbons. Scatter increases with orbital radius.
    const colors=['255,126,50','255,181,89','246,130,86','199,137,247','122,136,231'];
    for(let band=0;band<100;band++){
      const a=tau*rng(), w=1+rng()**2*34, spread=rng(), col=colors[band%5];
      for(let j=0;j<420;j++){
        const t=rng(), r=142+420*t*t, z=a+t*2.8;
        const x=r*cos(z), y=r*sin(z)*(.5+.41*spread)+dust()*w*(t+.24);
        const s=.4+1.4*rng()**5;
        p.fillStyle='rgba('+col+','+((1-t)*(.08+.35*rng()))+')'; p.fillRect(x,y,s,s);
      }
    }
    // A luminous, rippling torus, drawn as thousands of correlated orbital paths.
    for(let i=0;i<430;i++){
      const d=dust(), a=rng()*tau, tail=rng()**3, thick=tail*93+7;
      const shade=tail>.49?'232,118,95':i%4?'252,129,49':'255,210,129';
      const r0=150+d*thick+tail*43, phase=rng()*tau;
      p.beginPath();
      for(let j=0;j<=200;j++){
        const t=a+j*.0115;
        const r=r0+12*sin(3*t+1+tail*3)+7*cos(4*t+tail*3)+thick*.27*sin(t*5+phase)+4*sin(t*10+phase);
        const x=r*cos(t)*(1+.22*tail),y=r*sin(t)*(.99-.28*tail);
        if(j===0)p.moveTo(x,y);else p.lineTo(x,y);
        if(rng()<.4) {
          const s=rng()**4*1.75+.33; p.fillStyle='rgba('+shade+','+(rng()*.56+.09)+')';
          p.fillRect(x+dust()*(8+thick*.6),y+dust()*(7+thick*.7),s,s);
        }
      }
      p.lineWidth=.25+rng()*.5; p.strokeStyle='rgba('+shade+','+(.016+.08*rng())+')';p.stroke();
    }
    for(let i=0;i<155;i++){
      const t=rng()*tau,r=151+12*sin(3*t+1)+7*cos(4*t);
      glow(p,r*cos(t),r*sin(t),14+49*rng(),'255,91,18',.025+rng()*.095);
    }
    p.globalCompositeOperation='source-over';
    const core=p.createRadialGradient(-20,-40,8,0,0,154);
    core.addColorStop(0,'#0b0a10');core.addColorStop(.6,'#100d15');core.addColorStop(.84,'rgba(35,17,24,.89)');core.addColorStop(1,'rgba(128,47,8,0)');
    p.fillStyle=core;p.beginPath();p.arc(0,0,155,0,tau);p.fill();
    p.globalCompositeOperation='lighter';
    // A fine latitudinal mesh wraps the dark center.
    for(let i=0;i<47;i++){
      p.beginPath();
      const v=i/46, b=sin(v*tau)*.5;
      p.ellipse(0,0,142,142*abs(sin(v*Math.PI)),.75+b,0,tau);
      p.strokeStyle='rgba(255,145,78,'+(.025+v*.08)+')';p.lineWidth=.5;p.stroke();
    }
    for(let j=0;j<3200;j++){
      const t=tau*rng(),r=142*sqrt(rng());
      p.fillStyle='rgba(255,170,96,'+rng()*.55*(.2+r/156)+')';
      p.fillRect(r*cos(t),r*sin(t),.8,.8);
    }
    for(let i=0;i<120;i++){
      p.beginPath();const phase=rng()*tau, z=dust();
      for(let j=0;j<=340;j++){
        const t=j*tau/340,r=142+z*7+3*sin(6*t+phase)+4*cos(3*t+phase);
        p.lineTo(r*cos(t),r*sin(t));
      }
      p.strokeStyle=i%3?'rgba(253,118,35,.054)':'rgba(255,192,108,.13)';p.lineWidth=rng()*.85+.18;p.stroke();
    }
    // Some streams pass in front of the core and join a band across the page.
    for(let i=0;i<97;i++){
      const z=dust(), ph=.9*rng()+.64, shade=i%7?'252,137,65':'197,162,255';
      p.beginPath();
      for(let j=0;j<=400;j++){
        const x=(j-200)*2.4;
        const y=sin(ph+x*.007)*53 + 14*cos(x*.014+ph)+z*(21+cos(x*.012)*7)+x*.13;
        p.lineTo(x,y);
        if(rng()<.45){
          const s=.38+rng()**5*1.8;
          p.fillStyle='rgba('+shade+','+(.13+.53*rng())*exp(-x*x/144000)+')';
          p.fillRect(x,y+dust()*(12+abs(x)/13),s,s);
        }
      }
      p.lineWidth=.4;p.strokeStyle='rgba('+shade+','+(.018+.048*rng())+')';p.stroke();
    }
    flare(p,-142,4,10);flare(p,133,54,7);
    for(let i=0;i<17;i++){let t=rng()*tau,r=168+rng()*125;flare(p,cos(t)*r,sin(t)*r,1+rng()*2.6)}
    let time=0,prev=0,frame=0,dx=0,dy=0,tx=0,ty=0,drift=0,drag=null,visible=true;
    const stars=Array.from({length:640},()=>[rng()*tau,140+rng()**2*235,rng()+.25,rng()*tau]);
    const draw=stamp=>{
      const moving=!document.body.classList.contains('still') && !document.hidden && visible;
      const dt=moving ? Math.min(48,stamp-prev)*.001:0;prev=stamp;time+=dt;
      dx+=(tx-dx)*.07;dy+=(ty-dy)*.07;
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,900,620);
      c.translate(445+dx,309+dy);c.rotate(.033*sin(time*.3)+drift);
      c.drawImage(base,-445,-309,900,620);
      c.globalCompositeOperation='lighter';
      for(const [a,r,s,k] of stars){
        let t=a+time*18/r,x=r*cos(t),y=r*sin(t)*(.78+.2*cos(k));
        c.fillStyle='rgba(255,185,112,'+(.52+.43*cos(time*1.5+k))+')';c.fillRect(x,y,s,s);
      }
      c.globalCompositeOperation='source-over';
      frame=moving?requestAnimationFrame(draw):0;
    };
    const resume=()=>{if(!frame)draw(performance.now())};
    const ob=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()});
    ob.observe(canvas);document.addEventListener('visibilitychange',resume);document.addEventListener('motion',resume);
    canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
    canvas.onpointermove=e=>{if(document.body.classList.contains('still'))return;
      const r=canvas.getBoundingClientRect();
      tx=((e.clientX-r.left)/r.width-.5)*36;ty=((e.clientY-r.top)/r.height-.5)*28;
      if(drag!==null){drift+=(e.clientX-drag)*.006;drag=e.clientX;rotatePlanets(drift)}
    };
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
    canvas.onpointerleave=()=>{tx=ty=0};
    resume();
    return ()=>{cancelAnimationFrame(frame);ob.disconnect();document.removeEventListener('visibilitychange',resume);document.removeEventListener('motion',resume)};
  }

  // Small mathematical illustrations, each with a different topology.
  function figure(canvas,n) {
    const rng=random(n+427), c=canvas.getContext('2d');
    if(!c)return;
    canvas.width=600;canvas.height=400;c.scale(2,2);c.translate(153,101);
    const ink=['255,158,78','176,145,255','77,206,240','249,139,119','112,223,174','242,192,105'][n];
    c.globalCompositeOperation='lighter';glow(c,0,0,117,ink,.095);
    const point=(x,y,s=1,a=.6)=>{c.fillStyle='rgba('+ink+','+a+')';c.fillRect(x,y,s,s)};
    for(let i=0;i<330;i++)point((rng()-.5)*300,(rng()-.5)*199,rng()*1.35,rng()*.6);
    const line=(x,y,X,Y,a=.3)=>{c.strokeStyle='rgba('+ink+','+a+')';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
    if(n===0) {
      c.rotate(-.43);
      for(let i=0;i<92;i++){
        let t=tau*i/92, last;
        for(let j=0;j<=86;j++){
          let v=tau*j/86,r=55+(22+7*sin(3*t))*cos(v+2*t),z=(31+10*sin(3*t))*sin(v+2*t);
          let x=1.1*r*cos(t),y=r*sin(t)*.58+z*.86+12*sin(2*t);
          if(last)line(...last,x,y,.16+.35*(1+sin(t))/2);last=[x,y];
          if(j%3===0)point(x,y,.95,.62);
        }
      }
    } else if(n===1) {
      c.rotate(-.25);
      for(let i=-29;i<30;i++){
        let last;
        for(let j=-75;j<=75;j++){
          const x=j*1.53, y=i*1.68+sin(x*.039+i*.046)*32*cos(x*.009)+13*sin(i*.104+x*.025);
          if(last)line(...last,x,y,.28);last=[x,y];point(x,y,1.05,.56);
        }
      }
    } else if(n===2||n===4){
      let N=n===2?7:5;
      const pos=(a,b,d)=>[(a-b)*82/N,(a+b-(N-1))*43/N+(d-(N-1)*.5)*92/N];
      for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){
        let [x,y]=pos(i,j,k);
        if(i)line(x,y,...pos(i-1,j,k),.21);
        if(j)line(x,y,...pos(i,j-1,k),.24);
        if(k && n===2)line(x,y,...pos(i,j,k-1),.15);
        if(n===4){let a=pos(i+.41,j,k),b=pos(i,j+.41,k);line(...a,x,y,.8);line(...b,x,y,.8)}
        point(x-1,y-1,2.35,.7);if(rng()<.064)flare(c,x,y,3,ink);
      }
    } else if(n===3){
      for(let i=0;i<7;i++){
        const t=tau*i/7,x=cos(t)*69,y=sin(t)*68;line(0,0,x,y,.7);flare(c,x,y,6,ink);
        for(let j=-5;j<6;j++){
          let a=t+j*.13,X=x+cos(a)*34,Y=y+sin(a)*29;
          line(x,y,X,Y,.55);point(X,Y,2,.95);
        }
      }flare(c,0,0,12,ink);
    }else {
      for(let i=0;i<63;i++){const a=tau*i/63;let last;
        for(let j=0;j<=100;j++){
          let t=tau*j/100, x=92*cos(t),y=44*sin(2*t+a*.52)*sin(a)*.6+37*sin(2*t);
          if(last)line(...last,x,y,.4);last=[x,y];point(x,y,.94,.6);
        }
      }
    }
  }
  return {galaxy,figure};
})();
