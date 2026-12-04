/* Starrfield V26: smooth optical glass and early particle reveal. */
(() => {
'use strict';
const $=id=>document.getElementById(id), reduced=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover: hover) and (pointer: fine)');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const track=$('h18-track'), stage=$('h18-stage'), scene=$('h18-visual'), canvas=$('h18-particles'), layer=$('h18-image-layer'), liquid=$('h25-lens'), ribbon=$('h25-ribbon'), button=$('h18-reveal'), reveal=$('h18-object-reveal'), hint=$('h18-reveal-hint'), credit=$('h18-credit');
const status=$('h18-state'),percent=$('h18-percent'),bar=$('h18-progress'),note=$('h18-scroll-text');
const sandScene=$('h19-sand-scene'), skillsScene=$('h19-skills'), infoScene=$('h19-magnetic'), prev=$('h19-prev'), next=$('h19-next'), count=$('h19-scene-count');
const skillBlocks=[...skillsScene.querySelectorAll('.h19-skill')], infoBlocks=[...infoScene.querySelectorAll('.h19-magnet-grid article')];
let timeline=0,pinned=false;
const ctx=canvas.getContext('2d'), lc=layer.getContext('2d');
if(!ctx||!lc)return;
const forms=[{key:'porsche',name:'911 GT3 RS',id:'001'},{key:'camera',name:'MIRRORLESS CAMERA',id:'002'},{key:'cube',name:'RUBIK’S CUBE',id:'003'}];
let form=null,image=null,available=[],cycleArmed=false,cycleNumber=0;
// Preload all targets so switching a hidden sculpture never waits for a network request.
const formURL=key=>'/images/site/forms/'+key+'.webp';
function loadForm(f){return new Promise(resolve=>{const img=new Image();let settled=false;const finish=value=>{if(settled)return;settled=true;clearTimeout(timeout);img.onload=img.onerror=null;resolve(value);};const timeout=setTimeout(()=>finish(null),12000);img.onload=()=>finish({...f,image:img});img.onerror=()=>finish(null);img.src=formURL(f.key);});}
function selectForm(){const alternatives=available.filter(f=>f.key!==form?.key),choices=alternatives.length?alternatives:available;if(!choices.length)return false;
  const chosen=choices[Math.floor(Math.random()*choices.length)];if(form?.key===chosen.key)return false;
  form=chosen;image=chosen.image;scene.dataset.form=form.key;scene.dataset.cycle=String(++cycleNumber);scene.querySelector('.h18-coordinate').textContent='+ FORM / '+form.id;credit.hidden=form.key!=='porsche';reveal.setAttribute('aria-label','Trace a small area of '+form.name+' to reveal its image');return true;
}
let particles=[],W=0,H=0,iw=0,ih=0,scale=1,ox=0,oy=0,dpr=1,current=0,target=0,ready=false,finished=false,anim=0,trailAnim=0,points=[],last=null,lastMouse=null;
const source=document.createElement('canvas'), mask=document.createElement('canvas'), mc=mask.getContext('2d'), feather=document.createElement('canvas'), fc=feather.getContext('2d');
const palette=['#393d50','#525973','#727a9c','#939bc3','#b0b8dc','#cdd3ed','#e0e4f5','#f5f2ea'];
let seed=17017;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function build(){
  particles=[];seed=17017;
  if(form.key==='porsche'){
    // Original supplied studio image is stored intact. Clip to the car in the canvas,
    // keeping the same perspective and colour. Credit is shown separately in the UI.
    iw=650;ih=265;source.width=iw;source.height=ih;const c=source.getContext('2d');c.save();c.translate(-40,-458);
    const outline=new Path2D('M58 486 Q58 481 65 481 L126 484 Q136 480 144 485 L196 485 Q233 474 270 472 L333 472 Q399 475 445 500 L480 522 Q488 525 490 535 L548 542 Q596 544 623 560 Q643 576 653 597 L669 608 L670 642 L669 668 L676 678 Q680 686 665 692 Q638 700 604 704 L409 707 Q388 716 365 714 Q323 715 306 693 L137 679 Q118 681 101 676 Q81 672 74 651 L64 644 L59 626 L64 602 L64 582 Q65 568 76 556 L110 539 L142 523 L143 505 L132 489 L85 489 L85 506 Q80 510 72 506 L63 504 Z');
    c.clip(outline);c.drawImage(image,0,0);c.restore();
  }else{const ratio=image.naturalWidth/image.naturalHeight;iw=Math.min(860,Math.round(590*ratio));ih=Math.round(iw/ratio);source.width=iw;source.height=ih;source.getContext('2d').drawImage(image,0,0,iw,ih);}
  const data=source.getContext('2d').getImageData(0,0,iw,ih).data,step=innerWidth<760?4.8:3.6;
  for(let y=1;y<ih-1;y+=step)for(let x=1;x<iw-1;x+=step){const xx=Math.min(iw-1,Math.floor(x+rnd()*step*.85)),yy=Math.min(ih-1,Math.floor(y+rnd()*step*.85)),k=(yy*iw+xx)*4;if(data[k+3]<128)continue;const l=(data[k]*.299+data[k+1]*.587+data[k+2]*.114)/255,z=rnd()*2-1,a=rnd()*Math.PI*2,r=Math.sqrt(1-z*z)*Math.cbrt(rnd()),bx=Math.cos(a)*r,by=Math.sin(a)*r,theta=rnd()*Math.PI*2;particles.push({x:xx-iw/2,y:yy-ih/2,bx,by,z,bcol:clamp(Math.floor(4.4-bx*1.5-by*2+z*.8+(rnd()-.5)*2),0,7),col:clamp(Math.floor(1.1+l*6.6+(rnd()-.5)*1.2),0,7),ex:Math.cos(theta)*(.35+rnd()*.65),ey:Math.sin(theta)*(.3+rnd()*.7),delay:rnd()*.19,size:.55+rnd()*.85});}
  if(!particles.length)throw Error('Empty form');
}
function clearReveal(){lc.clearRect(0,0,W,H);scene.dataset.trace='off';}
function clearTrail(){points=[];last=null;hideLiquid();clearReveal();}
function requestTrail(){if(!trailAnim&&points.length)trailAnim=requestAnimationFrame(draw);}
function resize(){dpr=Math.min(devicePixelRatio||1,1.75);W=scene.clientWidth;H=scene.clientHeight;for(const c of [canvas,layer,mask,feather]){c.width=Math.max(1,Math.round(W*dpr));c.height=Math.max(1,Math.round(H*dpr));}for(const c of [ctx,lc,mc])c.setTransform(dpr,0,0,dpr,0,0);layoutForm();clearTrail();if(ready)render(current);}
function layoutForm(){scale=Math.min(W*.82/iw,H*.76/ih);ox=(W-iw*scale)/2;oy=(H-ih*scale)/2;Object.assign(reveal.style,{width:iw*scale+'px',height:ih*scale+'px',left:ox+'px',top:oy+'px'});}
// Only reselect once per completed form, after the scene has faded out or the sphere is restored.
// Keep viewport trail samples; only clear the old image mask.
function renewForm(){if(!cycleArmed)return;cycleArmed=false;if(!selectForm())return;build();layoutForm();clearReveal();render(current);requestTrail();}
const revealStart=.78, revealFull=.90;
function canReveal(){return ready&&current>=revealStart&&(!pinned||timeline<.46);}
function syncReveal(){const active=canReveal();if(active!==finished){finished=active;reveal.disabled=!active;hint.hidden=!active;hint.textContent=fine.matches?'TRACE TO REVEAL THE IMAGE':'TAP TO REVEAL A PATCH';if(!active)clearReveal();requestTrail();}}
function render(t){current=clamp(t);t=current;ctx.clearRect(0,0,W,H);const cx=W*.5,cy=H*.5,r=Math.min(H*.285,W*.235),burst=Math.sin(Math.PI*smooth(clamp(t/.81)))*.86,settled=smooth((t-.48)/.42),grain=Math.max(.62,Math.min(2.1,scale*2.7));for(const p of particles){const u=smooth(clamp((t/.90-p.delay)/(1-p.delay))),m=smooth((u-.10)/.90),scatter=burst*(1-m*.30),x=cx+mix(p.bx*r,p.x*scale,m)+p.ex*W*.31*scatter,y=cy+mix(p.by*r,p.y*scale,m)+p.ey*H*.28*scatter;ctx.fillStyle=palette[Math.round(mix(p.bcol,p.col,settled))];ctx.globalAlpha=mix(.48+.5*(p.z+1)/2,1,settled);const sz=grain*p.size*(1+.16*(1-settled));ctx.fillRect(x,y,sz,sz);}ctx.globalAlpha=1;
  stage.style.setProperty('--p',current.toFixed(4));stage.style.setProperty('--settled',settled.toFixed(4));bar.style.width=`${Math.round(t*100)}%`;percent.textContent=`${String(Math.round(t*100)).padStart(3,'0')}%`;status.textContent=t<.12?'ORIGIN / PARTICLE FIELD':t<.87?'DISPERSION / IN MOTION':'FORM / '+form.name;note.textContent=t>.92?'Discover my skills':'Scroll to transform';button.querySelector('.h18-scroll-icon').textContent='↓';
  const done=t>=.998&&(!pinned||timeline<.46);if(done&&pinned&&timeline>=.33&&timeline<.42)cycleArmed=true;syncReveal();if(finished)requestTrail();
}
// Keep the sculpture reveal independent from the page effect.
// The page layer uses a cursor-following optical trace instead of a circular lens.
const duration=1120,brush=()=>innerWidth<760?44:62,softness=()=>innerWidth<760?12:19;
const rc=ribbon.getContext('2d');let glassTime=0;
const glassLife=560;
function clearRibbon(){if(!rc)return;rc.setTransform(1,0,0,1,0,0);rc.clearRect(0,0,ribbon.width||0,ribbon.height||0);}
function hideLiquid(){liquid.hidden=true;ribbon.hidden=true;clearRibbon();glassTime=0;}
function fitRibbon(){if(ribbon.width!==innerWidth||ribbon.height!==innerHeight){ribbon.width=innerWidth;ribbon.height=innerHeight;}}
function blurredCopy(dest,src,pixelRatio,blur){dest.save();dest.setTransform(1,0,0,1,0,0);dest.filter=`blur(${blur*pixelRatio}px)`;dest.drawImage(src,0,0);dest.restore();}
function paint(c,pts,t,dx=0,dy=0){
  for(let i=0;i<pts.length;i++){
    const b=pts[i],a=pts[i-1],life=clamp(1-(t-b.t)/duration);if(!life)continue;
    const width=brush()*(.57+.43*life);
    c.fillStyle=c.strokeStyle=`rgba(255,255,255,${smooth(life)})`;
    c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();
    if(a&&!b.break&&b.t-a.t<110){c.moveTo(a.x-dx,a.y-dy);c.lineTo(b.x-dx,b.y-dy);c.stroke();}
    else{c.arc(b.x-dx,b.y-dy,width/2,0,Math.PI*2);c.fill();}
  }
}
function strokeTrace(a,b,life){
  if(!a||!b||b.break)return;
  const d=Math.hypot(b.x-a.x,b.y-a.y);if(d<.6)return;
  const glow=brush()*(.54+.46*life), core=brush()*(.20+.26*life);
  rc.save();
  rc.lineCap='round';rc.lineJoin='round';
  rc.filter=`blur(${18*dpr}px)`;
  rc.strokeStyle=`rgba(255,255,255,${0.028*life})`;
  rc.lineWidth=glow;
  rc.beginPath();rc.moveTo(a.x,a.y);rc.lineTo(b.x,b.y);rc.stroke();
  rc.filter=`blur(${11*dpr}px)`;
  rc.strokeStyle=`rgba(12,16,28,${0.045*life})`;
  rc.lineWidth=glow*.72;
  rc.beginPath();rc.moveTo(a.x,a.y+1.4);rc.lineTo(b.x,b.y+1.4);rc.stroke();
  rc.filter=`blur(${5*dpr}px)`;
  rc.strokeStyle=`rgba(255,255,255,${0.070*life})`;
  rc.lineWidth=core;
  rc.beginPath();rc.moveTo(a.x,a.y);rc.lineTo(b.x,b.y);rc.stroke();
  rc.restore();
}
function distortPage(t){
  if(!rc||!fine.matches||reduced.matches||document.body.classList.contains('menu-open')){hideLiquid();return;}
  const trail=points.filter(p=>!p.touch&&t-p.t<glassLife).slice(-26);
  const latest=trail.at(-1);
  if(!latest){hideLiquid();return;}
  fitRibbon();
  ribbon.hidden=false; liquid.hidden=true;
  rc.setTransform(1,0,0,1,0,0); rc.clearRect(0,0,ribbon.width,ribbon.height);
  glassTime=t;
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i];
    const life=smooth(clamp(1-(t-b.t)/glassLife));
    strokeTrace(a,b,life);
  }
  const headLife=smooth(clamp(1-(t-latest.t)/glassLife));
  const radius=brush()*(.18+.32*headLife);
  const glow=rc.createRadialGradient(latest.x-6,latest.y-8,0,latest.x,latest.y,radius*2.4);
  glow.addColorStop(0,`rgba(255,255,255,${0.095*headLife})`);
  glow.addColorStop(.35,`rgba(255,255,255,${0.048*headLife})`);
  glow.addColorStop(1,'rgba(255,255,255,0)');
  rc.save();
  rc.filter=`blur(${4*dpr}px)`;
  rc.fillStyle=glow;
  rc.beginPath();rc.arc(latest.x,latest.y,radius*2.4,0,Math.PI*2);rc.fill();
  rc.restore();
}
function draw(t){
  trailAnim=0;points=points.filter(p=>t-p.t<duration);lc.clearRect(0,0,W,H);
  const rect=scene.getBoundingClientRect(),active=finished&&(!pinned||timeline<.46)&&rect.bottom>0&&rect.top<innerHeight;
  if(active&&points.some(p=>p.x>=rect.left-80&&p.x<=rect.right+80&&p.y>=rect.top-80&&p.y<=rect.bottom+80)){mc.clearRect(0,0,W,H);paint(mc,points,t,rect.left,rect.top);fc.clearRect(0,0,feather.width,feather.height);blurredCopy(fc,mask,dpr,softness());lc.globalAlpha=smooth((current-revealStart)/(revealFull-revealStart));lc.drawImage(source,ox,oy,iw*scale,ih*scale);lc.globalAlpha=1;lc.globalCompositeOperation='destination-in';lc.drawImage(feather,0,0,W,H);lc.globalCompositeOperation='source-over';scene.dataset.trace='on';}else scene.dataset.trace='off';
  distortPage(t);
  if(points.length)trailAnim=requestAnimationFrame(draw);
}
function addPoint(x,y,touch=false,forceBreak=false){const t=performance.now(),p={x,y,t,touch};if(last&&!forceBreak&&last.touch===touch&&t-last.t<110){const n=Math.min(24,Math.max(1,Math.ceil(Math.hypot(x-last.x,y-last.y)/12)));for(let i=1;i<=n;i++)points.push({x:mix(last.x,x,i/n),y:mix(last.y,y,i/n),t:mix(last.t,t,i/n),touch});}else{p.break=true;points.push(p);}last=p;if(points.length>160)points.splice(0,points.length-160);if(!trailAnim)trailAnim=requestAnimationFrame(draw);}
addEventListener('pointermove',e=>{if(document.body.classList.contains('menu-open')){lastMouse=null;return;}if(e.pointerType==='touch'){if(finished&&e.target===reveal)addPoint(e.clientX,e.clientY,true);return;}if(fine.matches&&!reduced.matches){lastMouse={x:e.clientX,y:e.clientY};addPoint(e.clientX,e.clientY);}}, {passive:true});
reveal.addEventListener('pointerdown',e=>{if(finished&&(e.pointerType==='touch'||reduced.matches))addPoint(e.clientX,e.clientY,true,true);});
reveal.addEventListener('click',e=>{if(finished&&e.detail===0){const r=reveal.getBoundingClientRect();addPoint(r.left+r.width/2,r.top+r.height/2,true,true);}});
for(const e of ['pointerleave','pointercancel','blur'])addEventListener(e,()=>{last=null;lastMouse=null;});
const magnets=Array.from(document.querySelectorAll('[data-magnet]'));let magnetRaf=0;
function magnet(){magnetRaf=0;for(const el of magnets){if(reduced.matches){el.style.setProperty('--m','1');continue;}let baseTop=-window.scrollY;for(let node=el;node;node=node.offsetParent)baseTop+=node.offsetTop;const t=clamp((innerHeight*.97-baseTop)/(innerHeight*.34));const m=1-Math.pow(1-t,3);el.dataset.m=m;el.style.setProperty('--m',m.toFixed(4));}}
// All three moments share a single sticky viewport. Native scroll remains in control.
function scrollValue(){const range=track.offsetHeight-stage.offsetHeight;return range>1?clamp(-track.getBoundingClientRect().top/range):1;}
const phase=(p,a,b)=>clamp((p-a)/(b-a));
function setActive(el,visible,interactive){el.classList.toggle('is-active',visible);el.inert=!interactive;el.setAttribute('aria-hidden',String(!interactive));}
function bounce(t){t=clamp(t);return t===1?1:1-Math.pow(1-t,2.6)*Math.cos(t*9);}
function sequence(p){
  timeline=p;
  if(p>=.50&&cycleArmed)renewForm();
  const sandA=1-smooth(phase(p,.42,.50)), skillA=smooth(phase(p,.43,.51))*(1-smooth(phase(p,.77,.85))), infoA=smooth(phase(p,.79,.89));
  stage.style.setProperty('--sand-alpha',sandA.toFixed(4));stage.style.setProperty('--skill-alpha',skillA.toFixed(4));stage.style.setProperty('--mag-alpha',infoA.toFixed(4));
  sandScene.classList.toggle('is-inactive',sandA<.002);sandScene.inert=p>=.48;sandScene.setAttribute('aria-hidden',String(p>=.48));
  setActive(skillsScene,skillA>.002,p>=.49&&p<.79);setActive(infoScene,infoA>.002,p>=.85);
  skillBlocks.forEach((el,i)=>{const e=phase(p,.44+i*.013,.59+i*.013),out=phase(p,.73+i*.007,.82+i*.007),land=bounce(e),lift=smooth(out);const tilt=(i%2?1:-1)*(3+i%3);el.style.setProperty('--sx',((i%2?1:-1)*(24+i*4)*(1-land))+'px');el.style.setProperty('--sy',(-Math.max(350,innerHeight*.68)*(1-land)-Math.max(450,innerHeight*.8)*lift)+'px');el.style.setProperty('--sr',(tilt*(1-land)+tilt*lift)+'deg');el.style.setProperty('--so',(smooth(e*3)*(1-smooth(out))).toFixed(4));});
  infoBlocks.forEach((el,i)=>{const f=phase(p,.80+i*.025,.94+i*.018),m=bounce(f),dx=[-200,0,200][i],dy=[85,170,85][i],r=[-8,3,8][i];el.style.setProperty('--ix',dx*(1-m)+'px');el.style.setProperty('--iy',dy*(1-m)+'px');el.style.setProperty('--ir',r*(1-m)+'deg');el.style.setProperty('--io',smooth(f*2.5).toFixed(4));});
  count.textContent=p<.48?'01 / 03':p<.82?'02 / 03':'03 / 03';prev.disabled=p<.005;next.setAttribute('aria-label',p>=.96?'Continue to portfolio details':'Next animation moment');
  syncReveal();
}
function tick(){anim=0;const delta=target-current;if(Math.abs(delta)<.001){render(target);if(pinned&&timeline<=.025&&target<=.001&&cycleArmed)renewForm();return;}render(current+delta*.20);anim=requestAnimationFrame(tick);}
// Keep viewport-space samples alive during wheel, trackpad and programmatic scroll.
// Re-sample a stationary mouse while scrolling so its reveal brush does not disappear
// underneath it; the ordinary lifetime still applies once scrolling stops.
function onScroll(){if(lastMouse&&fine.matches&&!reduced.matches&&!document.body.classList.contains('menu-open')){addPoint(lastMouse.x,lastMouse.y);}else requestTrail();if(!magnetRaf)magnetRaf=requestAnimationFrame(magnet);if(!ready||!pinned)return;const p=scrollValue();sequence(p);target=phase(p,0,.33);if(Math.abs(target-current)>.0005&&!anim)anim=requestAnimationFrame(tick);else if(!anim&&p<=.025&&target<=.001&&current<=.001&&cycleArmed)renewForm();}
function go(p){const range=track.offsetHeight-stage.offsetHeight;window.scrollTo({top:track.getBoundingClientRect().top+scrollY+range*p,behavior:reduced.matches?'instant':'smooth'});}
function details(){document.getElementById('portfolio-info').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});}
button.addEventListener('click',()=>{if(!pinned){details();return;}go(current>.92?.67:.36);});
prev.addEventListener('click',()=>{if(!pinned)return;go(timeline>.83?.67:timeline>.43?.36:0);});
next.addEventListener('click',()=>{if(!pinned)return;if(timeline<.34)go(.36);else if(timeline<.65)go(.67);else if(timeline<.96)go(.98);else details();});
function preference(){if(!ready)return;if(anim)cancelAnimationFrame(anim);anim=0;pinned=!reduced.matches&&innerHeight>480;track.classList.toggle('is-ready',pinned);track.classList.toggle('h19-pinned',pinned);if(!pinned){sandScene.classList.remove('is-inactive');sandScene.inert=false;sandScene.removeAttribute('aria-hidden');for(const el of [skillsScene,infoScene]){el.classList.remove('is-active');el.inert=false;el.removeAttribute('aria-hidden');}timeline=0;}resize();if(pinned){sequence(scrollValue());target=phase(timeline,0,.33);}else target=1;render(target);magnet();}
function init(){if(ready)return;try{if(!selectForm())throw Error('No form images loaded');build();ready=true;preference();scene.classList.add('is-ready');addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',preference,{passive:true});reduced.addEventListener('change',preference);fine.addEventListener('change',()=>{clearTrail();hint.textContent=fine.matches?'TRACE TO REVEAL THE IMAGE':'TAP TO REVEAL A PATCH';});}catch(e){console.warn('Particle fallback',e);ready=false;pinned=false;finished=false;scene.classList.remove('is-ready');track.classList.remove('is-ready','h19-pinned');sandScene.classList.remove('is-inactive');sandScene.inert=false;sandScene.removeAttribute('aria-hidden');for(const el of [skillsScene,infoScene]){el.classList.remove('is-active');el.inert=false;el.removeAttribute('aria-hidden');}reveal.disabled=true;hint.hidden=true;credit.hidden=true;button.hidden=true;}}
Promise.all(forms.map(loadForm)).then(results=>{available=results.filter(Boolean);if(available.length)init();else button.hidden=true;});
})();
