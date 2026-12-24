(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  $('#year').textContent = new Date().getFullYear();

  /* ---------- nav ---------- */
  const nav = $('.nav'), menu = $('#menu'), menuBtn = $('.menu-btn');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* ---------- scroll: progress, active link, timeline ---------- */
  const bar = $('.progress'), timeline = $('.timeline'), trace = $('.trace');
  const sections = $$('main section[id]');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    nav.classList.toggle('scrolled', scrollY > 30);
    const r = timeline.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .65 - r.top) / r.height));
    trace.style.setProperty('--p', p);
    $$('.timeline > li').forEach(li => li.classList.toggle('lit', li.getBoundingClientRect().top < innerHeight * .65));
    const current = sections.filter(s => s.getBoundingClientRect().top < innerHeight * .4).pop();
    $$('#menu a').forEach(a => a.classList.toggle('active', !!current && a.hash === '#' + current.id && !a.classList.contains('nav-cta')));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- reveal + counters ---------- */
  const count = el => {
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = (end * (1 - (1 - k) ** 3)).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => entries.forEach((e, i) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.style.transitionDelay = `${i * 70}ms`;
    el.classList.add('in');
    // drop the stagger delay so later hover effects respond immediately
    setTimeout(() => el.style.transitionDelay = '', 1200);
    const n = $('[data-count]', el);
    if (n && !still) count(n);
    io.unobserve(el);
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- marquee: duplicate once for a seamless loop ---------- */
  const track = $('[data-marquee]');
  track.innerHTML += track.innerHTML;

  /* ---------- typing ---------- */
  const words = ['embedded systems', 'STM32 peripherals', 'Verilog & RTL', 'test automation', 'Salesforce', 'IoT builds'];
  const typed = $('#typed');
  if (!still) {
    let w = 0, n = words[0].length, dir = -1;
    const type = () => {
      n += dir;
      typed.textContent = words[w].slice(0, n);
      let wait = dir > 0 ? 70 : 35;
      if (dir > 0 && n === words[w].length) { dir = -1; wait = 1700; }
      else if (dir < 0 && n === 0) { dir = 1; w = (w + 1) % words.length; wait = 250; }
      setTimeout(type, wait);
    };
    setTimeout(type, 2200);
  }

  /* ---------- pointer effects ---------- */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
  if (fine && !still) {
    const glow = $('.cursor-glow');
    addEventListener('pointermove', e => {
      glow.style.opacity = 1;
      glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }, { passive: true });
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), max = +el.dataset.tilt;
        el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * max}deg`);
        el.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * max}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
  }

  /* ---------- copy email ---------- */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied ✓'; }
    catch { copy.textContent = copy.dataset.email; }
    setTimeout(() => copy.textContent = 'Copy email', 2200);
  });

  /* ---------- canvas helper: DPR-aware, only animates while on screen ---------- */
  function stage(canvas, init, draw) {
    const ctx = canvas.getContext('2d');
    const s = { ctx, w: 0, h: 0, mouse: null };
    let raf = 0, visible = false;
    const resize = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      if (!r.width || (r.width === s.w && r.height === s.h)) return;
      s.w = r.width; s.h = r.height;
      canvas.width = r.width * d; canvas.height = r.height * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      init(s);
      draw(s, performance.now() / 1000);
    };
    const loop = t => { draw(s, t / 1000); raf = requestAnimationFrame(loop); };
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !still && s.w) raf = requestAnimationFrame(loop);
    }).observe(canvas);
    const host = canvas.closest('section.hero, .stellar, .visual');
    host.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      s.mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    host.addEventListener('pointerleave', () => s.mouse = null);
  }

  /* ---------- hero: PCB traces with travelling pulses ---------- */
  stage($('#circuit'), s => {
    const g = 44;
    s.traces = Array.from({ length: Math.round(s.w / 55) }, () => {
      let x = Math.round(rand(0, s.w) / g) * g, y = Math.round(rand(0, s.h) / g) * g;
      const pts = [[x, y]];
      let horiz = Math.random() < .5;
      for (let i = 0; i < 4; i++) {
        const d = g * Math.round(rand(1, 4)) * (Math.random() < .5 ? -1 : 1);
        horiz ? x += d : y += d;
        horiz = !horiz;
        pts.push([x, y]);
      }
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return { pts, len, speed: rand(50, 120), off: rand(0, 1000), color: ['#5cf2c7', '#6c8cff', '#c46bff'][Math.random() * 3 | 0] };
    });
  }, (s, t) => {
    const { ctx, w, h, mouse } = s;
    ctx.clearRect(0, 0, w, h);
    for (const tr of s.traces) {
      const [first] = tr.pts, last = tr.pts[tr.pts.length - 1];
      const near = mouse && tr.pts.some(p => Math.hypot(p[0] - mouse.x, p[1] - mouse.y) < 130);
      ctx.beginPath();
      tr.pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = near ? 'rgba(140,165,255,.45)' : 'rgba(140,165,255,.09)';
      ctx.stroke();
      ctx.setLineDash([26, tr.len + 220]);
      ctx.lineDashOffset = -((t * tr.speed + tr.off) % (tr.len + 246)) + 26;
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = .75;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.fillStyle = near ? tr.color : 'rgba(140,165,255,.25)';
      for (const p of [first, last]) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, TAU); ctx.fill(); }
    }
  });

  /* ---------- project visuals ---------- */
  const label = (ctx, text, x, y, color = '#98a0b8', size = 11, align = 'center') => {
    ctx.fillStyle = color;
    ctx.font = `500 ${size}px 'JetBrains Mono', monospace`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  };
  const dot = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  const viz = {
    // particle swarm optimisation chasing a target
    swarm: [s => {
      s.p = Array.from({ length: 46 }, () => {
        const x = rand(0, s.w), y = rand(0, s.h);
        return { x, y, vx: rand(-1, 1), vy: rand(-1, 1), bx: x, by: y };
      });
      s.restart = 0;
    }, (s, t) => {
      const { ctx, w, h, p } = s;
      const slot = Math.floor(t / 5);
      const goal = s.mouse || { x: w * (.5 + .3 * Math.sin(slot * 2.4)), y: h * (.47 + .24 * Math.cos(slot * 1.7)) };
      if (slot !== s.restart || s.mouse) { p.forEach(a => { a.bx = a.x; a.by = a.y; }); s.restart = slot; }
      const d = (x, y) => Math.hypot(x - goal.x, y - goal.y);
      let g = p[0];
      for (const a of p) if (d(a.bx, a.by) < d(g.bx, g.by)) g = a;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(92,242,199,.3)';
      for (const r of [14, 34, 58]) { ctx.beginPath(); ctx.arc(goal.x, goal.y, r + Math.sin(t * 3) * 2, 0, TAU); ctx.stroke(); }
      for (const a of p) {
        a.vx = a.vx * .94 + (a.bx - a.x) * .006 * Math.random() + (g.bx - a.x) * .006 * Math.random() + rand(-.25, .25);
        a.vy = a.vy * .94 + (a.by - a.y) * .006 * Math.random() + (g.by - a.y) * .006 * Math.random() + rand(-.25, .25);
        const v = Math.hypot(a.vx, a.vy);
        if (v > 3.5) { a.vx *= 3.5 / v; a.vy *= 3.5 / v; }
        a.x += a.vx; a.y += a.vy;
        if (d(a.x, a.y) < d(a.bx, a.by)) { a.bx = a.x; a.by = a.y; }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < p.length; i++) {
        for (let j = i + 1; j < p.length; j++) {
          const q = Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y);
          if (q < 60) {
            ctx.strokeStyle = `rgba(108,140,255,${(1 - q / 60) * .45})`;
            ctx.beginPath(); ctx.moveTo(p[i].x, p[i].y); ctx.lineTo(p[j].x, p[j].y); ctx.stroke();
          }
        }
        dot(ctx, p[i].x, p[i].y, 2.6, i % 3 ? '#6c8cff' : '#c46bff');
      }
    }],

    // fingerprint scan, then passkey, then unlock
    finger: [() => {}, (s, t) => {
      const { ctx, w, h } = s;
      const c = still ? 5.2 : t % 6;
      const scanned = c > 2.4, open = c > 4.4;
      const cx = w / 2, cy = h * .4, R = Math.min(w, h) * .25;
      ctx.clearRect(0, 0, w, h);
      const scanY = cy - R + (Math.min(c, 2.4) / 2.4) * R * 2;
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      const ridges = lit => {
        ctx.strokeStyle = lit;
        for (let i = 1; i <= 8; i++) {
          const r = (R * i) / 8;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * .78, r, 0, Math.PI * (.75 + .1 * Math.sin(i * 7)), Math.PI * (2.25 + .15 * Math.cos(i * 5)));
          ctx.stroke();
        }
      };
      ridges('rgba(152,160,184,.25)');
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, scanned ? h : scanY); ctx.clip();
      ridges(open ? '#5cf2c7' : '#6c8cff');
      ctx.restore();
      if (!scanned) {
        ctx.strokeStyle = '#5cf2c7'; ctx.shadowColor = '#5cf2c7'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(cx - R, scanY); ctx.lineTo(cx + R, scanY); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      const keys = Math.max(0, Math.min(4, Math.floor((c - 2.4) / .45)));
      for (let i = 0; i < 4; i++) dot(ctx, cx - 33 + i * 22, h * .74, 5, i < keys ? (open ? '#5cf2c7' : '#c46bff') : 'rgba(152,160,184,.25)');
      label(ctx, open ? 'ACCESS GRANTED' : scanned ? 'ENTER PASSKEY' : 'SCANNING FINGERPRINT', cx, h * .85, open ? '#5cf2c7' : '#eef1f8', 12);
    }],

    // parking bays filling and emptying
    parking: [s => { s.bays = [1, 0, 1, 1, 0, 1, 0, 0].map(v => ({ on: v, a: v })); s.next = 0; }, (s, t) => {
      const { ctx, w, h, bays } = s;
      if (t > s.next) { const b = bays[Math.random() * bays.length | 0]; b.on = b.on ? 0 : 1; s.next = t + 1.1; }
      ctx.clearRect(0, 0, w, h);
      const pad = w * .08, bw = (w - pad * 2) / 4, bh = h * .28;
      bays.forEach((b, i) => {
        b.a += (b.on - b.a) * (still ? 1 : .07);
        const col = i % 4, top = i < 4;
        const x = pad + col * bw, y = top ? h * .1 : h * .58;
        ctx.strokeStyle = 'rgba(152,160,184,.3)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 4, y, bw - 8, bh);
        if (b.a > .02) {
          const cw = bw * .52, ch = bh * .74;
          const carY = y + bh * .13 + (top ? 1 : -1) * (1 - b.a) * h * .14;
          ctx.globalAlpha = b.a;
          ctx.fillStyle = i % 3 === 0 ? '#c46bff' : '#6c8cff';
          ctx.beginPath(); ctx.roundRect(x + (bw - cw) / 2, carY, cw, ch, 10); ctx.fill();
          ctx.fillStyle = 'rgba(5,6,10,.55)';
          ctx.fillRect(x + (bw - cw) / 2 + 5, carY + ch * .22, cw - 10, ch * .2);
          ctx.fillRect(x + (bw - cw) / 2 + 5, carY + ch * .66, cw - 10, ch * .14);
          ctx.globalAlpha = 1;
        }
        dot(ctx, x + bw / 2, top ? y - 9 : y + bh + 9, 3.5, b.on ? '#ff6b81' : '#5cf2c7');
      });
      ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 20; ctx.strokeStyle = 'rgba(152,160,184,.3)';
      ctx.beginPath(); ctx.moveTo(pad, h * .48); ctx.lineTo(w - pad, h * .48); ctx.stroke();
      ctx.setLineDash([]);
      const free = bays.filter(b => !b.on).length;
      label(ctx, `${free} / ${bays.length} SLOTS FREE`, w - 16, h - 14, '#5cf2c7', 11, 'right');
    }],

    // LED to photodiode link carrying a bit stream
    light: [() => {}, (s, t) => {
      const { ctx, w, h } = s;
      ctx.clearRect(0, 0, w, h);
      const lx = w * .5, ly = h * .12, ry = h * .56;
      const cone = ctx.createLinearGradient(0, ly, 0, ry);
      cone.addColorStop(0, 'rgba(92,242,199,.35)'); cone.addColorStop(1, 'rgba(108,140,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(lx - 14, ly); ctx.lineTo(lx + 14, ly); ctx.lineTo(lx + w * .2, ry); ctx.lineTo(lx - w * .2, ry); ctx.fill();
      for (let i = 0; i < 4; i++) {
        const k = (t * .45 + i / 4) % 1;
        ctx.strokeStyle = `rgba(92,242,199,${1 - k})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(lx, ly, k * (ry - ly), Math.PI * .3, Math.PI * .7); ctx.stroke();
      }
      dot(ctx, lx, ly, 14, '#eef1f8');
      label(ctx, 'LED TX', lx + 26, ly + 4, '#98a0b8', 11, 'left');
      ctx.fillStyle = '#6c8cff'; ctx.beginPath(); ctx.roundRect(lx - 30, ry, 60, 10, 4); ctx.fill();
      label(ctx, 'PHOTODIODE RX', lx + 40, ry + 9, '#98a0b8', 11, 'left');
      const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1];
      const wave = (noise, color, base) => {
        ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let x = 20; x <= w - 20; x += 2) {
          const bit = bits[Math.floor((x + t * 50) / 30) % bits.length];
          const y = base - bit * h * .09 + noise * (Math.sin(x * .9 + t * 31) + Math.sin(x * .37 - t * 17));
          x === 20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      wave(3.2, 'rgba(196,107,255,.65)', h * .73);
      wave(0, '#5cf2c7', h * .87);
      label(ctx, 'noisy', w - 20, h * .61, '#c46bff', 10, 'right');
      label(ctx, 'filtered', w - 20, h * .91, '#5cf2c7', 10, 'right');
    }]
  };
  $$('[data-viz]').forEach(c => stage(c, ...viz[c.dataset.viz]));

  /* ---------- starfield with constellations near the pointer ---------- */
  stage($('#stars'), s => {
    s.stars = Array.from({ length: Math.round(s.w * s.h / 4200) }, () => ({ x: rand(0, s.w), y: rand(0, s.h), r: rand(.3, 1.6), p: rand(0, TAU) }));
  }, (s, t) => {
    const { ctx, w, h, mouse } = s;
    ctx.clearRect(0, 0, w, h);
    const m = mouse || { x: w * (.72 + .1 * Math.sin(t * .3)), y: h * (.5 + .2 * Math.cos(t * .4)) };
    const near = [];
    for (const st of s.stars) {
      dot(ctx, st.x, st.y, st.r, `rgba(238,241,248,${.35 + .45 * Math.abs(Math.sin(t * .9 + st.p))})`);
      if (Math.hypot(st.x - m.x, st.y - m.y) < 110) near.push(st);
    }
    ctx.lineWidth = .8;
    near.forEach((a, i) => near.slice(i + 1).forEach(b => {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 75) { ctx.strokeStyle = `rgba(196,107,255,${1 - d / 75})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }));
    const k = (t % 5) / .9;
    if (k < 1 && !still) {
      const x = w * .35 + k * 220, y = h * .12 + k * 110;
      ctx.strokeStyle = `rgba(92,242,199,${1 - k})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 60, y - 30); ctx.stroke();
    }
  });
})();
