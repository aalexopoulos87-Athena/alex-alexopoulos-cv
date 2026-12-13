(()=>{const st=location.search.includes('static');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.reveal').forEach(el=>st?el.classList.add('in'):io.observe(el));
// nav highlight
const links=[...document.querySelectorAll('.nav a')],secs=links.map(a=>document.querySelector(a.getAttribute('href')));
const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});secs.forEach(s=>s&&so.observe(s));
// leader card tilt
const c=document.getElementById('lcard');
if(c&&matchMedia('(hover:hover)').matches){c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.transform='rotateY('+((x-.5)*18)+'deg) rotateX('+((.5-y)*18)+'deg)';c.style.setProperty('--hx',(x*100)+'%');c.style.setProperty('--hy',(y*100)+'%')});c.addEventListener('pointerleave',()=>{c.style.transform=''})}
else if(c){let t=0;setInterval(()=>{t+=.04;c.style.setProperty('--hx',(50+40*Math.sin(t))+'%');c.style.setProperty('--hy',(50+40*Math.cos(t*.7))+'%')},60)}
// booster
const pb=document.getElementById('packbtn'),pl=document.getElementById('pulls');
const ps=document.getElementById('packstage'),pc=document.getElementById('packcue');
function openPack(){if(ps)ps.classList.add('opened');pb.setAttribute('aria-expanded','true');pb.classList.add('torn');setTimeout(()=>{pb.hidden=true;pl.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>pl.classList.add('open')))},st?0:550)}
pb.addEventListener('click',openPack);if(pc)pc.addEventListener('click',openPack);if(st){pb.hidden=true;if(ps)ps.classList.add('opened');pl.hidden=false;pl.classList.add('open')}
// quest progress
const qm=document.getElementById('questmap'),qf=document.getElementById('qfill'),qt=document.getElementById('qtoken'),nodes=[...qm.querySelectorAll('.qnode')];
function q(){const r=qm.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,(vh*.6-r.top)/r.height));const h=(r.height-12)*(st?1:p);qf.style.height=h+'px';qt.style.top=h+'px';nodes.forEach(n=>n.classList.toggle('lit',st||n.getBoundingClientRect().top<vh*.6))}
addEventListener('scroll',q,{passive:true});addEventListener('resize',q);q();
// trophies
const tr=[...document.querySelectorAll('.tr')];const to=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const i=tr.indexOf(e.target);setTimeout(()=>e.target.classList.add('unl'),i%4*180);to.unobserve(e.target)}}),{threshold:.5});
tr.forEach(t=>st?t.classList.add('unl'):to.observe(t));})();