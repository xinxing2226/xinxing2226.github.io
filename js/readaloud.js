/* 馨星映画 · 小说朗读（浏览器内置 Web Speech API，免费、免装插件） */
(function(){
  if(!('speechSynthesis' in window)) return;
  if(window.__ttsReady) return; window.__ttsReady = true;
  var synth = window.speechSynthesis;
  var btn = null, state = 'idle', chunks = [], curEl = null, keep = null;

  function pickVoice(){
    var vs = synth.getVoices() || [];
    var zh = vs.filter(function(v){ return /^zh/i.test(v.lang) || /chinese|中文|普通话/i.test(v.name); });
    if(!zh.length) return null;
    zh.sort(function(a,b){
      function s(v){
        return (/zh[-_]?CN/i.test(v.lang)?0:1) + (v.localService?0:2) +
          (/xiaoxiao|yunxi|huihui|kangkang|yaoyao|tingting|普通话/i.test(v.name)?0:4);
      }
      return s(a) - s(b);
    });
    return zh[0];
  }

  function collect(){
    var root = document.querySelector('.read-box') || document.querySelector('main') || document.body;
    var ps = Array.prototype.slice.call(root.querySelectorAll('p.bk-p, p'));
    var out = [];
    ps.forEach(function(p){
      var t = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if(!t || /^`+$/.test(t)) return;
      if(p.closest && p.closest('.st-endnav')) return;
      var i = 0, B = 90;
      while(i < t.length){
        var end = Math.min(t.length, i + B);
        if(end < t.length){
          var seg = t.slice(i, end);
          var cut = Math.max(seg.lastIndexOf('。'), seg.lastIndexOf('！'), seg.lastIndexOf('？'), seg.lastIndexOf('；'), seg.lastIndexOf('…'));
          if(cut > 30) end = i + cut + 1;
        }
        out.push({ p: p, text: t.slice(i, end) });
        i = end;
      }
    });
    return out;
  }

  function mark(el){
    if(curEl === el) return;
    if(curEl) curEl.classList.remove('tts-on');
    curEl = el;
    if(el){
      el.classList.add('tts-on');
      try{
        var r = el.getBoundingClientRect();
        if(r.top < 90 || r.bottom > window.innerHeight - 90) el.scrollIntoView({behavior:'smooth', block:'center'});
      }catch(e){}
    }
  }

  var IDLE = '听朗读', STOP = '停止朗读';

  function setBtn(text, on){
    if(!btn) return;
    btn.textContent = text;
    btn.style.background = on ? '#0b3d5c' : '#155e86';
  }

  function finish(){
    state = 'idle';
    if(keep){ clearInterval(keep); keep = null; }
    if(curEl) curEl.classList.remove('tts-on');
    curEl = null;
    setBtn(IDLE, false);
  }

  function stop(){
    try{ synth.cancel(); }catch(e){}
    finish();
  }

  function speak(i){
    if(state !== 'speaking') return;
    if(i >= chunks.length){ finish(); return; }
    var c = chunks[i];
    mark(c.p);
    var u = new SpeechSynthesisUtterance(c.text);
    u.lang = 'zh-CN';
    u.rate = 1;
    u.pitch = 1;
    var v = pickVoice();
    if(v) u.voice = v;
    u.onend = function(){ if(state === 'speaking') speak(i + 1); };
    u.onerror = function(){ if(state === 'speaking') speak(i + 1); };
    try{ synth.speak(u); }catch(e){ finish(); }
  }

  function start(){
    chunks = collect();
    if(!chunks.length){
      setBtn('本页没有可朗读的正文', false);
      setTimeout(function(){ setBtn(IDLE, false); }, 1800);
      return;
    }
    state = 'speaking';
    try{ synth.cancel(); }catch(e){}
    setBtn(STOP, true);
    speak(0);
    if(keep) clearInterval(keep);
    /* Chrome 长文朗读 15 秒自动断：定时 resume 续命 */
    keep = setInterval(function(){
      if(state === 'speaking' && synth.speaking){ try{ synth.resume(); }catch(e){} }
    }, 8000);
  }

  function init(){
    btn = document.createElement('button');
    btn.id = 'ttsBtn';
    btn.type = 'button';
    btn.title = '点击朗读本页全文，再点停止';
    btn.textContent = IDLE;
    btn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin-left:auto;background:#155e86;color:#eaf7ff;border:1px solid #3d8bff;border-radius:999px;padding:6px 16px;font-size:14px;font-weight:700;line-height:1.4;cursor:pointer;font-family:"Microsoft YaHei",system-ui,sans-serif;white-space:nowrap';
    btn.addEventListener('click', function(){ if(state === 'speaking') stop(); else start(); });
    var nav = document.querySelector('.read-nav');
    if(nav){
      nav.appendChild(btn);
    } else {
      var box = document.querySelector('.read-box');
      if(box && box.parentNode){
        var bar = document.createElement('div');
        bar.style.cssText = 'display:flex;justify-content:flex-end;max-width:760px;margin:0 auto';
        bar.appendChild(btn);
        box.parentNode.insertBefore(bar, box);
      } else {
        document.body.appendChild(btn);
      }
    }
    var st = document.createElement('style');
    st.textContent = '.bk-p.tts-on{background:rgba(111,227,255,.10);border-radius:6px;box-shadow:inset 3px 0 0 #6fe3ff;transition:background .2s}#ttsBtn:hover{background:#1b6d9c!important}';
    document.head.appendChild(st);
    window.addEventListener('beforeunload', function(){ try{ synth.cancel(); }catch(e){} });
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
