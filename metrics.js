(()=>{
  var TOPIC="cv-8ca741159703d585beca5469c3304ab7";
  var PK="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAkWixs6sIuOsUwyADxrfwVTzg7NzwrACcwiMQHt+UYXDF1By38pOLnLUYPvOIghEzOtPuYPUUMUgllbxw6iO+qcm1lO3NN0OuAElROGi+EPjG2XbAecTJC/Uox6Vgq4LqbeVJ439ZLvB4RmgZeQUZf++Jxe5TsYXtH+F6jCmclC67kShlvX3PxLH5wIusHHrNFTmX90Zzwt8CcWbEctGc/3taaROanFG9oeWe/1Cu3heIHOpAlSSv4lpmsp/dmLWsjwMyw6A1/rM/s3akA0gpqTgFX5USrKEEm7YPHxOvRGmO6b5v5TyOMqKshyPIUCkPloQQlOp1uD5GF1/WKdlMcwIDAQAB";
  var ENDPOINT='https://ntfy.sh/'+TOPIC, HEARTBEAT_MS=60000;
  function rid(){
    try{if(crypto&&crypto.randomUUID)return crypto.randomUUID();}catch(e){}
    var a=new Uint8Array(16);
    try{crypto.getRandomValues(a);}catch(e){for(var i=0;i<16;i++)a[i]=Math.random()*256|0;}
    return Array.from(a,function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
  }
  function b64(buf){
    var u=new Uint8Array(buf), s='';
    for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  var vid=rid(), visitorId='', returning=false;
  try{
    var prev=localStorage.getItem('cv_vid_v1');
    if(prev){visitorId=prev;returning=true;}
    else{visitorId=rid();localStorage.setItem('cv_vid_v1',visitorId);}
  }catch(e){visitorId=rid();}

  var openedAt=new Date().toISOString(), totalActive=0, lastTick=performance.now();
  var sections=[], spent={}, inView=new Set(), actions=[], lastSentActive=-1, enc=null, sealed=null;
  var tz='';
  try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}

  var cryptoReady=(function(){
    try{
      if(!(window.crypto&&crypto.subtle))return Promise.resolve();
      var der=Uint8Array.from(atob(PK),function(c){return c.charCodeAt(0);});
      return crypto.subtle.importKey('spki',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']).then(function(pub){
        return crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']).then(function(k){
          return crypto.subtle.exportKey('raw',k).then(function(raw){
            return crypto.subtle.encrypt({name:'RSA-OAEP'},pub,raw);
          }).then(function(wk){enc={k:k,wk:b64(wk)};});
        });
      }).catch(function(){});
    }catch(e){return Promise.resolve();}
  })();

  function seal(obj){
    if(!enc)return Promise.reject(new Error('no crypto'));
    var iv=crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},enc.k,new TextEncoder().encode(JSON.stringify(obj))).then(function(ct){
      return 'v1.'+enc.wk+'.'+b64(iv)+'.'+b64(ct);
    });
  }

  function post(body){
    if(!body)return;
    var url=ENDPOINT+'/publish?message='+encodeURIComponent(body);
    try{fetch(url,{method:'GET',mode:'no-cors',referrerPolicy:'no-referrer',keepalive:true}).catch(function(){});return;}catch(e){}
    try{var img=new Image();img.referrerPolicy='no-referrer';img.src=url;}catch(e){}
  }

  function setupSections(){
    [].slice.call(document.querySelectorAll('section[id]')).forEach(function(el){
      sections.push({label:el.id,el:el});
      spent[el.id]=0;
    });
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){
        es.forEach(function(e){if(e.isIntersecting)inView.add(e.target);else inView.delete(e.target);});
      },{threshold:[0,0.25,0.5,0.75,1]});
      sections.forEach(function(s){io.observe(s.el);});
    } else {
      sections.forEach(function(s){inView.add(s.el);});
    }
  }

  function visiblePx(el){
    var r=el.getBoundingClientRect(), h=window.innerHeight||document.documentElement.clientHeight;
    return Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0));
  }

  function tick(){
    var now=performance.now();
    if(lastTick&&document.visibilityState==='visible'){
      var dt=Math.min((now-lastTick)/1000,5);
      totalActive+=dt;
      var best=null, bestPx=0;
      sections.forEach(function(s){
        if(!inView.has(s.el))return;
        var px=visiblePx(s.el);
        if(px>bestPx){best=s;bestPx=px;}
      });
      if(best)spent[best.label]+=dt;
    }
    lastTick=now;
  }

  function payload(kind,extra){
    var secs={};
    Object.keys(spent).forEach(function(k){if(spent[k]>=1)secs[k]=Math.round(spent[k]);});
    var p={
      kind:kind,
      visit_id:vid,
      visitor_id:visitorId,
      returning:returning,
      opened_at:openedAt,
      sent_at:new Date().toISOString(),
      active_seconds:Math.round(totalActive),
      sections:secs,
      actions:actions.slice(),
      referrer:(document.referrer||'').slice(0,200),
      query:(location.search||'').slice(0,200),
      user_agent:(navigator.userAgent||'').slice(0,200),
      screen:screen.width+'x'+screen.height,
      viewport:window.innerWidth+'x'+window.innerHeight,
      lang:navigator.language||'',
      tz:tz
    };
    if(extra){Object.keys(extra).forEach(function(k){p[k]=extra[k];});}
    return p;
  }

  function send(kind,force,extra){
    tick();
    var a=Math.round(totalActive);
    if(!force&&a===lastSentActive)return;
    lastSentActive=a;
    var p=payload(kind,extra);
    cryptoReady.then(function(){return seal(p);}).then(post).catch(function(){});
  }

  function recordAction(name,detail){
    var entry=detail?(name+' ('+detail+')'):name;
    if(actions.indexOf(entry)===-1)actions.push(entry);
    send('action',true,detail?{action:name,action_detail:detail}:{action:name});
  }

  function refreshSnapshot(){
    if(!enc)return;
    tick();
    seal(payload('close')).then(function(b){sealed={body:b,active:Math.round(totalActive)};}).catch(function(){});
  }

  var lastHide=0;
  function onHide(){
    var nowMs=Date.now();
    if(nowMs-lastHide<1500)return;
    lastHide=nowMs;
    tick();
    if(sealed&&sealed.active!==lastSentActive){post(sealed.body);lastSentActive=sealed.active;}
    send('hidden');
  }

  function bindClicks(){
    document.addEventListener('click',function(e){
      var t=e.target;
      if(!t||!t.closest)return;
      if(t.closest('#packbtn')||t.closest('#packcue')){
        recordAction('pack_open');
        return;
      }
      var a=t.closest('a[href]');
      if(!a)return;
      var href=a.getAttribute('href')||'';
      if(/\.pdf(?:\?|#|$)/i.test(href)){
        recordAction('pdf_download',href.split('/').pop());
      } else if(href.indexOf('mailto:')===0){
        recordAction('email_click');
      } else if(href.indexOf('linkedin.com')!==-1){
        recordAction('linkedin_click');
      } else if(href.indexOf('http')===0){
        try{recordAction('external_link',new URL(href).hostname);}catch(err){recordAction('external_link');}
      }
    },{passive:true});
  }

  function init(){
    setupSections();
    bindClicks();
    send('open',true);
    setInterval(tick,1000);
    setInterval(refreshSnapshot,5000);
    setInterval(function(){if(document.visibilityState==='visible')send('heartbeat');},HEARTBEAT_MS);
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')onHide();else lastTick=performance.now();});
    window.addEventListener('pagehide',onHide);
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
})();
