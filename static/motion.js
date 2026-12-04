/* HAN REJUVE — 動畫（GSAP + ScrollTrigger）
   只用 transform / opacity，開啟「減少動態效果」時全部略過。
   GSAP 沒載入時，base.html 的 CSS 淡入會接手。 */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var html = document.documentElement;
  html.classList.add('gsap');
  var $ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var EASE = 'power3.out';

  /* 開場動畫播完後才開始首頁動畫 */
  function afterIntro(fn) {
    if (!html.classList.contains('hr-intro')) return fn();
    var done = false;
    var mo = new MutationObserver(function () {
      if (!done && !html.classList.contains('hr-intro')) { done = true; mo.disconnect(); fn(); }
    });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  }

  /* 把中文標題拆成單字，逐字浮現 */
  function splitChars(el) {
    if (!el || el.dataset.split) return [];
    el.dataset.split = '1';
    var label = el.textContent;
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          Array.from(n.textContent).forEach(function (ch) {
            if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span');
            s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
            frag.appendChild(s); out.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    el.setAttribute('aria-label', label.replace(/\s+/g, ' ').trim());
    return out;
  }

  /* 淡入結束後還原，讓原本的滑過效果正常 */
  function settle(els) {
    els.forEach(function (e) { e.classList.remove('reveal'); e.classList.add('in'); });
    gsap.set(els, { clearProps: 'transform,opacity,visibility' });
  }

  var mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)',
           desktop: '(min-width: 900px) and (pointer: fine)' }, function (ctx) {
    var c = ctx.conditions;
    if (c.reduce) { settle($('.reveal')); return; }

    /* ---------- 首頁主視覺 ---------- */
    var hero = document.querySelector('.hero');
    if (hero) {
      var heroReveal = $('.reveal', hero);
      gsap.set(heroReveal, { autoAlpha: 0 });
      var words = $('.slogan .nw', hero);
      afterIntro(function () {
        var tl = gsap.timeline({ defaults: { ease: EASE }, onComplete: function () { settle(heroReveal); } });
        tl.fromTo('.hero-media', { autoAlpha: 0, scale: .92, filter: 'blur(8px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1.1 })
          .fromTo('.hero .eyebrow', { autoAlpha: 0, letterSpacing: '.8em' }, { autoAlpha: 1, letterSpacing: c.desktop ? '.38em' : '.22em', duration: 1 }, '-=.7')
          .set('.hero .slogan', { autoAlpha: 1 }, '<')
          .fromTo(words, { autoAlpha: 0, yPercent: 60, rotateX: -50 }, { autoAlpha: 1, yPercent: 0, rotateX: 0, duration: .8, stagger: .12, clearProps: 'transform' }, '<.1')
          .fromTo('.hero .hero-sub', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .6 }, '-=.4')
          .fromTo('.hero-cta', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .6 }, '-=.35')
          .add(function () { gsap.set('.hero .eyebrow', { clearProps: 'letterSpacing' }); });
      });

      /* 金色微粒緩慢飄浮 */
      var dust = document.createElement('div');
      dust.className = 'gold-dust'; dust.setAttribute('aria-hidden', 'true');
      var n = c.desktop ? 22 : 12;
      for (var i = 0; i < n; i++) {
        var p = document.createElement('i');
        p.style.left = gsap.utils.random(2, 98) + '%';
        p.style.top = gsap.utils.random(5, 95) + '%';
        var size = gsap.utils.random(2, 4.5);
        p.style.width = p.style.height = size + 'px';
        dust.appendChild(p);
      }
      hero.prepend(dust);
      $('i', dust).forEach(function (p) {
        gsap.fromTo(p, { autoAlpha: 0 }, {
          autoAlpha: gsap.utils.random(.25, .8), y: gsap.utils.random(-60, -140), x: gsap.utils.random(-30, 30),
          duration: gsap.utils.random(5, 9), delay: gsap.utils.random(0, 6), ease: 'sine.inOut',
          repeat: -1, repeatRefresh: true, yoyo: false, onRepeat: function () { gsap.set(p, { y: 0, x: 0 }); }
        });
      });

      /* 往下捲時 LOGO 微微上移、主視覺淡出（視差） */
      gsap.to('.hero-media', { yPercent: c.desktop ? -10 : -6, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 } });
      gsap.to(dust, { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'center top', end: 'bottom top', scrub: true } });

      /* 電腦版：LOGO 跟著滑鼠輕微傾斜 */
      if (c.desktop) {
        var media = hero.querySelector('.hero-media');
        var rx = gsap.quickTo(media, 'rotationX', { duration: .8, ease: EASE });
        var ry = gsap.quickTo(media, 'rotationY', { duration: .8, ease: EASE });
        gsap.set(media, { transformPerspective: 900 });
        var move = function (e) {
          var r = media.getBoundingClientRect();
          ry(gsap.utils.clamp(-7, 7, ((e.clientX - r.left) / r.width - .5) * 14));
          rx(gsap.utils.clamp(-7, 7, -((e.clientY - r.top) / r.height - .5) * 14));
        };
        var leave = function () { rx(0); ry(0); };
        hero.addEventListener('mousemove', move);
        hero.addEventListener('mouseleave', leave);
      }
    }

    /* ---------- 區塊標題：逐字浮現 + 裝飾線展開 ---------- */
    $('.section-title').forEach(function (t) {
      var chars = splitChars(t.querySelector('h2'));
      var tl = gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 85%', once: true },
                               onComplete: function () { settle([t]); } });
      tl.set(t, { autoAlpha: 1 })
        .from(t.querySelector('.en'), { autoAlpha: 0, y: 8, letterSpacing: '.6em', duration: .7, ease: EASE })
        .from(chars, { autoAlpha: 0, yPercent: 80, duration: .6, stagger: .08, ease: 'back.out(1.6)', clearProps: 'transform' }, '-=.4');
      var orn = t.querySelector('.ornament');
      if (orn) tl.from(orn, { scaleX: 0, autoAlpha: 0, duration: .7, ease: 'power2.inOut' }, '-=.3');
    });

    /* ---------- 特色：圖示線條描繪 ---------- */
    $('.feature').forEach(function (f, i) {
      var paths = $('svg path, svg rect, svg circle', f);
      paths.forEach(function (p) {
        var len = p.getTotalLength ? p.getTotalLength() : 60;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      var tl = gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 90%', once: true }, delay: i * .1,
                               onComplete: function () { settle([f]); gsap.set(paths, { clearProps: 'strokeDasharray,strokeDashoffset' }); } });
      tl.set(f, { autoAlpha: 1 })
        .from(f.querySelector('.ic'), { scale: .5, autoAlpha: 0, duration: .6, ease: 'back.out(2)' })
        .to(paths, { strokeDashoffset: 0, duration: 1, stagger: .12, ease: 'power2.inOut' }, '-=.3')
        .from($('strong, span', f), { autoAlpha: 0, y: 10, duration: .5, stagger: .08, ease: EASE }, '-=.9');
    });

    /* ---------- 預約流程：卡片依序出現、數字放大、連接金線 ---------- */
    var how = document.querySelector('.how-steps');
    if (how) {
      var steps = $('li', how);
      var line = document.createElement('span');
      line.className = 'how-line'; line.setAttribute('aria-hidden', 'true');
      how.appendChild(line);
      var tl = gsap.timeline({ scrollTrigger: { trigger: how, start: 'top 80%', once: true },
                               onComplete: function () { settle(steps); } });
      tl.set(steps, { autoAlpha: 1 })
        .from(steps, { autoAlpha: 0, y: 40, rotateX: -12, transformPerspective: 800, duration: .8, stagger: .18, ease: EASE })
        .from($('.how-ic', how), { scale: 0, rotate: -90, duration: .6, stagger: .18, ease: 'back.out(2)' }, '<.2')
        .from($('.how-no', how), { autoAlpha: 0, scale: 2.2, duration: .7, stagger: .18, ease: 'power2.out' }, '<')
        .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power2.inOut' }, '<');
    }

    /* ---------- 到店資訊：金光掃過 ---------- */
    var visit = document.querySelector('.visit');
    if (visit) {
      var sheen = document.createElement('span');
      sheen.className = 'visit-sheen'; sheen.setAttribute('aria-hidden', 'true');
      visit.appendChild(sheen);
      var tl2 = gsap.timeline({ scrollTrigger: { trigger: visit, start: 'top 80%', once: true },
                                onComplete: function () { settle([visit]); } });
      tl2.set(visit, { autoAlpha: 1 })
        .from(visit, { y: 40, scale: .97, autoAlpha: 0, duration: .9, ease: EASE })
        .from($('.visit h2, .visit .en, .visit-list li, .visit-cta > *', visit), { autoAlpha: 0, x: -16, duration: .5, stagger: .08, ease: EASE }, '-=.5')
        .fromTo(sheen, { xPercent: -120 }, { xPercent: 260, duration: 1.4, ease: 'power2.inOut' }, '-=.6');
    }

    /* ---------- 其他「.reveal」元素（服務項目等）：成批依序淡入 ---------- */
    var rest = $('.reveal').filter(function (e) { return !e.closest('.hero') && !e.closest('.how-steps') && !e.closest('.feature') && !e.classList.contains('section-title') && !e.classList.contains('visit') && !e.classList.contains('feature'); });
    gsap.set(rest, { autoAlpha: 0, x: -24 });
    ScrollTrigger.batch(rest, {
      start: 'top 92%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { autoAlpha: 1, x: 0, duration: .7, stagger: .07, ease: EASE, overwrite: true,
                         onComplete: function () { settle(batch); } });
      }
    });

    /* ---------- 內頁：列表與卡片依序進場 ---------- */
    var lists = [
      ['.coupon-list > .coupon', { y: 30, rotateX: -10, transformPerspective: 900 }],
      ['.booking-item', { x: -20 }],
      ['.msg-row', { x: -16 }],
      ['#booking-form > .step > h2, #booking-form > .step > p, #booking-form .date-strip, #booking-form #slots, #booking-form .coupon-pick', { y: 18 }],
      ['.cat-list:not(.home) > .cat, .cat-list:not(.home) > .cat-single', { x: -18 }],
      ['.stats > .stat', { y: 18, scale: .97 }],
      ['.auth-card', { y: 26, scale: .98 }]
    ];
    /* 每個項目「捲到畫面裡」才播放；同時進入畫面的會一起依序出現。
       （之前是一載入就全部播放，畫面下方的項目在捲到之前就播完了，看起來像沒有動畫） */
    var seen = new Set();
    lists.forEach(function (row) {
      var els = $(row[0]).filter(function (e) { return !seen.has(e); });
      if (!els.length) return;
      els.forEach(function (e) { seen.add(e); });
      var from = Object.assign({ autoAlpha: 0 }, row[1]);
      var props = Object.keys(from).filter(function (k) { return k !== 'transformPerspective'; });
      gsap.set(els, from);
      ScrollTrigger.batch(els, {
        start: 'top 95%', once: true,
        onEnter: function (batch) {
          var to = { duration: .65, stagger: .08, ease: EASE, overwrite: true, clearProps: 'transform,opacity,visibility' };
          props.forEach(function (k) { to[k] = k === 'autoAlpha' ? 1 : (k === 'scale' ? 1 : 0); });
          gsap.to(batch, to);
        }
      });
    });
    var authLogo = document.querySelector('.auth-logo');
    if (authLogo) gsap.from(authLogo, { autoAlpha: 0, y: -14, scale: .8, duration: .8, delay: .2, ease: 'back.out(1.8)' });

    /* ---------- 預約頁：日期與時段依序出現、選取時彈一下 ---------- */
    var strip = document.getElementById('date-strip');
    if (strip && strip.children.length) gsap.from(strip.children, { autoAlpha: 0, y: 14, duration: .45, stagger: .025, ease: EASE, delay: .3, clearProps: 'transform,opacity,visibility' });
    var slots = document.getElementById('slots');
    if (slots) {
      new MutationObserver(function () {
        var items = $('.slot', slots);
        if (items.length) gsap.fromTo(items, { autoAlpha: 0, y: 10, scale: .94 }, { autoAlpha: 1, y: 0, scale: 1, duration: .4, stagger: .02, ease: EASE, overwrite: true, clearProps: 'transform,opacity,visibility' });
        else gsap.fromTo(slots.children, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 });
      }).observe(slots, { childList: true });
    }
    var pop = function (e) {
      var t = e.target.closest('.slot:not(:disabled), .date-chip, .svc-option label, .cp-opt');
      if (t) gsap.fromTo(t, { scale: .93 }, { scale: 1, duration: .45, ease: 'back.out(3)', clearProps: 'transform' });
    };
    document.addEventListener('click', pop);
    var bar = document.querySelector('.summary-bar');
    if (bar) gsap.from(bar, { yPercent: 100, duration: .7, delay: .4, ease: EASE, clearProps: 'transform' });

    /* ---------- 服務項目展開：子項目依序滑入 ---------- */
    $('details.cat').forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        var items = $('.sub-list li, .svc-options.sub > *', d);
        gsap.fromTo(items, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: .4, stagger: .04, ease: EASE, overwrite: true, clearProps: 'transform,opacity,visibility' });
      });
    });

    /* ---------- 電腦版：大按鈕有磁吸感 ---------- */
    if (c.desktop) {
      $('.btn.lg').forEach(function (b) {
        var qx = gsap.quickTo(b, 'x', { duration: .5, ease: EASE });
        var qy = gsap.quickTo(b, 'y', { duration: .5, ease: EASE });
        b.addEventListener('mousemove', function (e) {
          var r = b.getBoundingClientRect();
          qx((e.clientX - r.left - r.width / 2) * .25); qy((e.clientY - r.top - r.height / 2) * .35);
        });
        b.addEventListener('mouseleave', function () { qx(0); qy(0); });
      });
    }

    /* ---------- 按鈕點擊：金色漣漪 ---------- */
    var ripple = function (e) {
      var b = e.target.closest('.btn');
      if (!b || b.disabled) return;
      var r = b.getBoundingClientRect();
      var s = document.createElement('span');
      s.className = 'ripple';
      var size = Math.max(r.width, r.height) * 2.2;
      s.style.width = s.style.height = size + 'px';
      s.style.left = (e.clientX - r.left - size / 2) + 'px';
      s.style.top = (e.clientY - r.top - size / 2) + 'px';
      b.appendChild(s);
      gsap.fromTo(s, { scale: 0, autoAlpha: .45 }, { scale: 1, autoAlpha: 0, duration: .7, ease: 'power2.out', onComplete: function () { s.remove(); } });
    };
    document.addEventListener('pointerdown', ripple);

    /* ---------- 前台 ⇄ 後台 切換：兩個箭頭交換位置、整個圖示轉一圈，再換頁 ---------- */
    var swBtn = document.querySelector('.switch-btn');
    var swGo = function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // 開新分頁時照常
      e.preventDefault();
      if (swBtn.dataset.busy) return;
      swBtn.dataset.busy = '1';
      var svg = swBtn.querySelector('svg');
      var ring = document.createElement('span');
      ring.className = 'switch-ring'; ring.setAttribute('aria-hidden', 'true');
      swBtn.appendChild(ring);
      var went = false, go = function () { if (!went) { went = true; location.href = swBtn.href; } };
      setTimeout(go, 1200);   // 保險：分頁在背景時動畫會暫停，最多 1.2 秒一定換頁
      gsap.timeline({ onComplete: go })
        .to(swBtn, { scale: .86, duration: .12, ease: 'power2.out' })
        .to(swBtn, { scale: 1.08, duration: .3, ease: 'back.out(3)' })
        .to(swBtn, { scale: 1, duration: .25, ease: 'power2.out' })
        .fromTo(svg, { rotation: 0 }, { rotation: 360, duration: .75, ease: 'power3.inOut', transformOrigin: '50% 50%' }, .05)
        .to(swBtn.querySelector('.sw-a'), { x: 5, duration: .28, ease: 'power2.inOut', yoyo: true, repeat: 1 }, .1)
        .to(swBtn.querySelector('.sw-b'), { x: -5, duration: .28, ease: 'power2.inOut', yoyo: true, repeat: 1 }, .1)
        .fromTo(ring, { scale: 1, autoAlpha: .7 }, { scale: 1.9, autoAlpha: 0, duration: .65, ease: 'power2.out' }, .1)
        .to(swBtn, { boxShadow: '0 0 26px rgba(212,175,105,.6)', duration: .25, yoyo: true, repeat: 1 }, .1);
    };
    if (swBtn) swBtn.addEventListener('click', swGo);
    /* 從另一邊切換過來時，按鈕轉回來迎接 */
    if (swBtn && sessionStorage.getItem('hr_switched')) {
      sessionStorage.removeItem('hr_switched');
      gsap.fromTo(swBtn.querySelector('svg'), { rotation: -180, scale: .6 }, { rotation: 0, scale: 1, duration: .7, ease: 'back.out(1.8)', transformOrigin: '50% 50%', clearProps: 'transform' });
    }
    if (swBtn) swBtn.addEventListener('click', function () { try { sessionStorage.setItem('hr_switched', '1'); } catch (er) {} });

    /* ---------- 頁尾 ---------- */
    var foot = document.querySelector('.site-footer');
    if (foot) gsap.from($('img, .tag, .foot-info li, .copy', foot), { autoAlpha: 0, y: 14, duration: .6, stagger: .08, ease: EASE,
      clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: foot, start: 'top 95%', once: true } });

    return function () {
      document.removeEventListener('click', pop);
      document.removeEventListener('pointerdown', ripple);
      if (swBtn) swBtn.removeEventListener('click', swGo);
    };
  });

  /* 字型、圖片載入後重新計算觸發位置 */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
