(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = document.getElementById('frame');
  const scroller = document.getElementById('frame-scroll');
  const inner = document.getElementById('frame-inner');
  const nav = document.getElementById('site-nav');
  const toggle = document.querySelector('.nav-toggle');
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const hasLenis = !!window.Lenis;

  if (!scroller) return;

  const setSolid = (y) => {
    if (nav) nav.classList.toggle('is-solid', y > 24);
  };
  setSolid(scroller.scrollTop);

  const closeMenu = () => {
    if (!nav) return;
    nav.classList.remove('nav-open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  };

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1020) closeMenu();
  });

  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  if (hasLenis && !reduce) {
    lenis = new window.Lenis({
      wrapper: scroller,
      content: inner || scroller,
      lerp: 0.1,
      wheelMultiplier: 1,
      touchMultiplier: 1.6,
      autoRaf: false
    });
    lenis.on('scroll', (e) => {
      const y = e && typeof e.scroll === 'number' ? e.scroll : scroller.scrollTop;
      setSolid(y);
      if (hasGsap) ScrollTrigger.update();
    });
    if (hasGsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      ScrollTrigger.scrollerProxy(scroller, {
        scrollTop(value) {
          if (arguments.length) lenis.scrollTo(value, { immediate: true });
          return typeof lenis.scroll === 'number' ? lenis.scroll : scroller.scrollTop;
        },
        getBoundingClientRect() {
          const r = scroller.getBoundingClientRect();
          return { top: r.top, left: r.left, width: r.width, height: r.height };
        },
        pinType: 'transform'
      });
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    scroller.addEventListener('scroll', () => setSolid(scroller.scrollTop), { passive: true });
  }

  if (hasGsap && !reduce) ScrollTrigger.defaults({ scroller });

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (ev) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      ev.preventDefault();
      closeMenu();
      if (lenis) {
        lenis.scrollTo(target, { offset: -74, duration: 1.2 });
      } else {
        const base = scroller.getBoundingClientRect().top;
        const top = target.getBoundingClientRect().top - base + scroller.scrollTop - 74;
        scroller.scrollTo({ top: Math.max(top, 0), behavior: reduce ? 'auto' : 'smooth' });
      }
    });
  });

  const mapBoard = document.getElementById('map-board');
  const mapTip = document.getElementById('map-tip');
  if (mapBoard) {
    const modeBtns = Array.from(document.querySelectorAll('[data-map-mode]'));
    const statCards = Array.from(document.querySelectorAll('.ms-card'));
    statCards.forEach((card) => {
      const strong = card.querySelector('strong .count');
      const small = card.querySelector('small');
      if (!strong || !small) return;
      card.dataset.predN = strong.textContent;
      card.dataset.predT = small.textContent;
      card.dataset.labelN = '28';
      card.dataset.labelT = card.classList.contains('ms-layak') ? 'Label BPS · Layak' : 'Label BPS · Tidak Layak';
    });
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const isLabel = btn.getAttribute('data-map-mode') === 'label';
        mapBoard.classList.toggle('mode-label', isLabel);
        modeBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', String(on));
        });
        statCards.forEach((card) => {
          const strong = card.querySelector('strong .count');
          const small = card.querySelector('small');
          if (!strong || !small) return;
          strong.textContent = isLabel ? card.dataset.labelN : card.dataset.predN;
          small.textContent = isLabel ? card.dataset.labelT : card.dataset.predT;
        });
      });
    });
    if (mapTip) {
      const fmt = (v) => (v || '').replace('.', ',');
      const hideTip = () => mapTip.classList.remove('is-on');
      const tagCls = (t) => (t === 'Layak' ? 'layak' : 'tidak');
      mapBoard.addEventListener('mousemove', (e) => {
        const reg = e.target && e.target.closest ? e.target.closest('.map-reg') : null;
        if (!reg) {
          hideTip();
          return;
        }
        const d = reg.dataset;
        mapTip.innerHTML =
          '<strong>' + d.name + '</strong><small>' + d.prov + '</small>' +
          '<dl><dt>Penduduk miskin</dt><dd>' + fmt(d.miskin) + '%</dd>' +
          '<dt>IPM</dt><dd>' + fmt(d.ipm) + '</dd>' +
          '<dt>TPT</dt><dd>' + fmt(d.tpt) + '%</dd>' +
          '<dt>Cakupan bansos</dt><dd>' + fmt(d.cakupan) + '%</dd></dl>' +
          '<div class="mt-tags"><span class="mt-tag ' + tagCls(d.labelTxt) + '">Label: ' + d.labelTxt + '</span>' +
          '<span class="mt-tag ' + tagCls(d.predTxt) + '">Prediksi: ' + d.predTxt + '</span>' +
          (d.mm === '1' ? '<span class="mt-tag flag">Beda dari label</span>' : '') + '</div>';
        const w = 252;
        const h = mapTip.offsetHeight || 190;
        let x = e.clientX + 18;
        let y = e.clientY + 18;
        if (x + w > window.innerWidth - 12) x = e.clientX - w - 14;
        if (y + h > window.innerHeight - 12) y = e.clientY - h - 14;
        mapTip.style.left = Math.max(12, x) + 'px';
        mapTip.style.top = Math.max(12, y) + 'px';
        mapTip.classList.add('is-on');
      });
      mapBoard.addEventListener('mouseleave', hideTip);
      window.addEventListener('scroll', hideTip, true);
    }
  }

  const treeScroll = document.querySelector('.tree-scroll');
  const treeRoot = document.querySelector('.tree-svg .tn-root');
  if (treeScroll && treeRoot) {
    const centerRoot = () => {
      const svg = treeScroll.querySelector('svg');
      const max = treeScroll.scrollWidth - treeScroll.clientWidth;
      if (!svg || max <= 2) {
        treeScroll.scrollLeft = 0;
        return;
      }
      const vb = svg.viewBox.baseVal;
      const box = treeRoot.getBBox();
      const ratio = svg.getBoundingClientRect().width / vb.width;
      const target = (box.x + box.width / 2) * ratio - treeScroll.clientWidth / 2;
      treeScroll.scrollLeft = Math.max(0, Math.min(max, target));
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(centerRoot);
    window.addEventListener('load', centerRoot);
  }

  const lapPhone = document.getElementById('lap-phone');
  if (lapPhone) {
    const shots = [
      ['01-upload-data.jpeg', 'Data', 'Memuat CSV mentah lewat <code>files.upload()</code> di Colab'],
      ['02-head-data.jpeg', 'Data', '<code>df.head()</code> — lima baris pertama dan 17 kolom'],
      ['03-head-info.jpeg', 'Data', '<code>df.info()</code> — 56 baris, tipe data, 0 nilai kosong'],
      ['04-tail-duplikat.jpeg', 'Data', '<code>df.tail()</code> dan cek duplikat — 0 duplikat'],
      ['05-provinsi-jenis.jpeg', 'Data', 'Sebaran daerah: Sulsel 24, Sultra 17, Sulut 15; 47 kabupaten, 9 kota'],
      ['06-kosong-negatif.jpeg', 'Data', 'Cek data kosong dan nilai negatif — keduanya 0'],
      ['07-rentang-nilai.jpeg', 'Data', 'Rentang nilai: persen, IPM, dan TPT semuanya di 0–100'],
      ['08-konsistensi-pdf.jpeg', 'Data', 'Konsistensi total KPM dan penduduk miskin vs PDF BPS'],
      ['09-outlier-iqr.jpeg', 'Data', 'Deteksi outlier metode IQR — tidak dibuang'],
      ['10-kolom-baru.jpeg', 'Data', 'Kolom turunan: <code>cakupan_bansos</code>, <code>selisih_ipm</code>, <code>selisih_miskin</code>'],
      ['11-setup-visual.jpeg', 'Visual', 'Setup matplotlib &amp; seaborn'],
      ['12-top10-miskin.jpeg', 'Visual', 'Top 10 persentase penduduk miskin (Maret 2025)'],
      ['13-boxplot-provinsi.jpeg', 'Visual', 'Boxplot persentase miskin per provinsi'],
      ['14-tren-ipm.jpeg', 'Visual', 'Tren rata-rata IPM 2022–2025 per provinsi'],
      ['15-distribusi-miskin.jpeg', 'Visual', 'Histogram &amp; boxplot distribusi persen miskin'],
      ['16-kabupaten-kota.jpeg', 'Visual', 'Kabupaten vs kota: persen miskin &amp; IPM'],
      ['17-scatter-miskin-ipm.jpeg', 'Visual', 'Scatter kemiskinan vs IPM (2025)'],
      ['18-heatmap-korelasi.jpeg', 'Visual', 'Heatmap korelasi variabel numerik'],
      ['19-descriptive-stat.jpeg', 'Visual', 'Descriptive analytics &amp; ringkasan angka kunci'],
      ['20-pembuatan-label.jpeg', 'Label', 'Label median 8,64% → 28 Layak, 28 Tidak Layak; crosstab per provinsi'],
      ['21-seleksi-fitur.jpeg', 'Label', 'Empat fitur, split 42/14, baseline akurasi 0,5'],
      ['22-cart-cv-uji.jpeg', 'Model', 'Pemilihan depth CART (CV) &amp; evaluasi data uji (0,857)'],
      ['23-confusion-matrix.jpeg', 'Model', 'Confusion matrix CART: [[7, 0], [2, 5]]'],
      ['24-visual-pohon.jpeg', 'Model', 'Visualisasi pohon keputusan CART (depth 3)'],
      ['25-aturan-importance.jpeg', 'Model', 'Aturan pohon (teks) &amp; kepentingan fitur'],
      ['26-c45-chefboost.jpeg', 'Model', 'C4.5 chefboost — akurasi data uji 0,786'],
      ['27-c45-aturan-model.jpeg', 'Model', 'Aturan C4.5 &amp; perbandingan CV: CART 0,895 vs C4.5 0,824'],
      ['28-ablasi-prediksi.jpeg', 'Model', 'Uji ablasi (0,847 → 0,711) &amp; 2 daerah salah klasifikasi'],
      ['29-hasil-csv.jpeg', 'Model', 'Tabel hasil prediksi &amp; ekspor CSV']
    ].map(([file, stage, cap]) => ({
      src: 'assets/laporan/' + file,
      stage,
      cap,
      alt: cap.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
    }));
    const img = document.getElementById('lap-img');
    const link = document.getElementById('lap-link');
    const cap = document.getElementById('lap-cap');
    const tag = document.getElementById('lap-stage');
    const num = document.getElementById('lap-num');
    const bar = document.getElementById('lap-bar');
    const prev = document.getElementById('lap-prev');
    const next = document.getElementById('lap-next');
    const tabs = Array.from(document.querySelectorAll('.ph-tabs button'));
    let idx = 0;
    const pad = (n) => String(n).padStart(2, '0');
    const show = (i) => {
      idx = (i + shots.length) % shots.length;
      const s = shots[idx];
      img.src = s.src;
      img.alt = s.alt;
      link.href = s.src;
      cap.innerHTML = s.cap;
      tag.textContent = s.stage;
      num.textContent = pad(idx + 1);
      bar.style.width = (((idx + 1) / shots.length) * 100).toFixed(2) + '%';
      tabs.forEach((t) => t.classList.toggle('is-on', t.dataset.stage === s.stage));
    };
    if (prev) prev.addEventListener('click', () => show(idx - 1));
    if (next) next.addEventListener('click', () => show(idx + 1));
    tabs.forEach((t) => {
      t.addEventListener('click', () => {
        const first = shots.findIndex((s) => s.stage === t.dataset.stage);
        if (first >= 0) show(first);
      });
    });
    const stage = link;
    if (stage) {
      let sx = null;
      stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (sx === null) return;
        const dx = e.changedTouches[0].clientX - sx;
        sx = null;
        if (Math.abs(dx) > 36) show(idx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
    show(0);
  }

  if (!hasGsap || reduce) return;

  window.addEventListener('load', () => ScrollTrigger.refresh());

  const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  heroTl
    .from('.hero-title .line-in', { yPercent: 114, rotate: 1.5, duration: 1.15, stagger: 0.1 }, 0.05)
    .from('.hero-sub', { y: 18, autoAlpha: 0, duration: 0.8 }, '-=0.72')
    .from('.hero-pill', { y: 18, autoAlpha: 0, scale: 0.94, duration: 0.8, ease: 'back.out(1.6)', clearProps: 'transform,opacity,visibility' }, '-=0.6')
    .from('.hero-logos .logo-item', { y: 10, autoAlpha: 0, duration: 0.6, stagger: 0.045, ease: 'power2.out' }, '-=0.5')
    .from('.hs', { autoAlpha: 0, scale: 0.82, duration: 1.25, stagger: 0.05, ease: 'expo.out' }, 0.1);

  [
    ['.hs-l-blue-blur', -14],
    ['.hs-l-gray-blur', 8],
    ['.hs-l-coral', -8],
    ['.hs-l-white', 16],
    ['.hs-r-blue-blur', -14],
    ['.hs-r-gray-blur', 8],
    ['.hs-r-coral', -8],
    ['.hs-r-white', 16]
  ].forEach((item) => {
    gsap.to(item[0], {
      yPercent: item[1],
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  });

  const statementText = document.querySelector('.statement-text');
  if (statementText) {
    gsap.from(statementText, {
      y: 34,
      autoAlpha: 0,
      filter: 'blur(7px)',
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: statementText, start: 'top 84%', once: true },
      clearProps: 'transform,opacity,visibility,filter'
    });
    gsap.from('.stat-pill', {
      scale: 0.4,
      autoAlpha: 0,
      duration: 0.7,
      ease: 'back.out(1.9)',
      scrollTrigger: { trigger: statementText, start: 'top 76%', once: true }
    });
    gsap.from('.stat-ico', {
      scale: 0.3,
      rotation: -50,
      autoAlpha: 0,
      duration: 0.75,
      ease: 'back.out(1.8)',
      scrollTrigger: { trigger: statementText, start: 'top 74%', once: true }
    });
    gsap.from('.stat-thumb', {
      scale: 0.5,
      rotation: -8,
      autoAlpha: 0,
      duration: 0.75,
      ease: 'back.out(1.8)',
      scrollTrigger: { trigger: statementText, start: 'top 74%', once: true }
    });
  }

  gsap.from('.st-card', {
    autoAlpha: 0,
    y: 34,
    scale: 0.95,
    duration: 0.9,
    stagger: 0.1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.statement', start: 'top 72%', once: true },
    clearProps: 'transform,opacity,visibility'
  });
  gsap.utils.toArray('.stc-in').forEach((el, i) => {
    gsap.to(el, {
      y: i % 2 ? 9 : -9,
      duration: 3 + i * 0.4,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: 1 + i * 0.2
    });
  });
  gsap.from('.st-mini', {
    autoAlpha: 0,
    scale: 0.6,
    duration: 0.7,
    ease: 'back.out(1.8)',
    stagger: 0.12,
    scrollTrigger: { trigger: '.statement', start: 'top 65%', once: true }
  });

  document.querySelectorAll('.sec-head').forEach((head) => {
    const pill = head.querySelector('.pill');
    const lines = head.querySelectorAll('.line-in');
    const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 86%', once: true } });
    if (pill) tl.from(pill, { y: 14, autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 0);
    if (lines.length) tl.from(lines, { yPercent: 112, duration: 1.05, ease: 'expo.out', stagger: 0.09 }, 0.05);
  });

  const cards = gsap.utils.toArray('.bcard');
  if (cards.length) {
    gsap.set(cards, { y: 48, autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: '.bento',
      start: 'top 84%',
      once: true,
      onEnter: () => {
        gsap.to(cards, {
          y: 0,
          autoAlpha: 1,
          duration: 0.95,
          ease: 'power3.out',
          stagger: 0.09,
          clearProps: 'transform,opacity,visibility'
        });
      }
    });
  }

  ScrollTrigger.create({
    trigger: '.bento',
    start: 'top 78%',
    once: true,
    onEnter: () => {
      gsap.from('.b-shot img', { scale: 1.12, duration: 1.3, ease: 'power3.out', stagger: 0.08 });
      gsap.from('.b-step', { autoAlpha: 0, y: 8, duration: 0.5, delay: 0.25, stagger: 0.08, ease: 'power2.out' });
    }
  });


  const treeCard = document.querySelector('.tree-card');
  if (treeCard) {
    gsap.from('.tree-head', {
      y: 14, autoAlpha: 0, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: '.tree', start: 'top 80%', once: true }
    });
    gsap.from('.tree .t-line, .tree .t-branch', {
      autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: 'power2.out',
      scrollTrigger: { trigger: treeCard, start: 'top 76%', once: true }
    });
    gsap.from('.tnode', {
      autoAlpha: 0, y: 16, scale: 0.94, duration: 0.7, stagger: 0.07, ease: 'power3.out',
      scrollTrigger: { trigger: treeCard, start: 'top 76%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.tree-fact', {
      y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.tree-facts', start: 'top 90%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
  }

  if (document.querySelector('.mapsec')) {
    gsap.from('.map-bar', {
      y: 14, autoAlpha: 0, duration: 0.7, ease: 'power2.out',
      scrollTrigger: { trigger: '.map-board', start: 'top 86%', once: true }
    });
    gsap.from('.map-panel', {
      y: 30, autoAlpha: 0, duration: 0.85, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.map-board', start: 'top 82%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.map-reg', {
      autoAlpha: 0, duration: 0.55, ease: 'power1.out',
      stagger: { each: 0.006, from: 'random' },
      scrollTrigger: { trigger: '.map-board', start: 'top 76%', once: true },
      clearProps: 'opacity,visibility'
    });
    gsap.from('.ms-card', {
      y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out',
      scrollTrigger: { trigger: '.map-side', start: 'top 84%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.map-note, .map-hint', {
      y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.map-side', start: 'top 86%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.fromTo('.map-dot-halo',
      { scale: 0.6, transformOrigin: '50% 50%' },
      { scale: 1.25, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.3 });
  }

  document.querySelectorAll('.count').forEach((el) => {
    const target = parseFloat(el.getAttribute('data-target'));
    if (isNaN(target)) return;
    const dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const state = { v: 0 };
    const render = () => {
      el.textContent =
        state.v.toLocaleString('id-ID', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
    };
    render();
    if (!el.getClientRects().length) {
      state.v = target;
      render();
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        gsap.to(state, { v: target, duration: 1.8, ease: 'power3.out', onUpdate: render });
      }
    });
  });

  const mtTitle = document.querySelector('.metrics-title');
  if (mtTitle) {
    gsap.from(mtTitle, {
      y: 30,
      autoAlpha: 0,
      filter: 'blur(7px)',
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: mtTitle, start: 'top 84%', once: true },
      clearProps: 'transform,opacity,visibility,filter'
    });
    gsap.from('.mt-ico', {
      scale: 0.3,
      rotation: -50,
      autoAlpha: 0,
      duration: 0.75,
      ease: 'back.out(1.8)',
      scrollTrigger: { trigger: mtTitle, start: 'top 78%', once: true }
    });
  }

  const ring = document.getElementById('donut-ring');
  if (ring) {
    const radius = ring.r.baseVal.value;
    const circ = 2 * Math.PI * radius;
    ring.style.strokeDasharray = circ.toFixed(2);
    ring.style.strokeDashoffset = circ.toFixed(2);
    if (ring.getClientRects().length) {
      ScrollTrigger.create({
        trigger: '.donut-card',
        start: 'top 88%',
        once: true,
        onEnter: () => {
          gsap.to(ring, { strokeDashoffset: circ * (1 - 0.895), duration: 1.7, ease: 'power3.out' });
        }
      });
      gsap.from('.donut-card', {
        autoAlpha: 0,
        y: 24,
        scale: 0.9,
        duration: 0.9,
        ease: 'back.out(1.5)',
        scrollTrigger: { trigger: '.metrics', start: 'top 80%', once: true }
      });
      gsap.from('.trophy-card', {
        autoAlpha: 0,
        scale: 0.6,
        duration: 0.8,
        ease: 'back.out(1.8)',
        scrollTrigger: { trigger: '.metrics', start: 'top 76%', once: true }
      });
    } else {
      ring.style.strokeDashoffset = (circ * (1 - 0.895)).toFixed(2);
    }
  }

  gsap.utils.toArray('.row').forEach((row) => {
    gsap.from(row, {
      y: 40,
      autoAlpha: 0,
      duration: 0.95,
      ease: 'power3.out',
      scrollTrigger: { trigger: row, start: 'top 88%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
  });

  const notesLayout = document.querySelector('.notes-layout');
  if (notesLayout) {
    gsap.from('.phone-board', {
      y: 40,
      autoAlpha: 0,
      duration: 0.95,
      ease: 'power3.out',
      scrollTrigger: { trigger: notesLayout, start: 'top 82%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.note-card', {
      y: 28,
      autoAlpha: 0,
      duration: 0.85,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: notesLayout, start: 'top 82%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
  }

  const closingSection = document.querySelector('.closing');
  if (closingSection) {
    gsap.from('.closing-head', {
      y: 30,
      autoAlpha: 0,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: closingSection, start: 'top 84%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.concl-grid', {
      y: 34,
      autoAlpha: 0,
      duration: 0.95,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.concl-grid', start: 'top 88%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.concl-card', {
      y: 24,
      autoAlpha: 0,
      duration: 0.8,
      stagger: 0.07,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.concl-grid', start: 'top 86%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
    gsap.from('.closing-actions a', {
      y: 16,
      autoAlpha: 0,
      duration: 0.7,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.closing-actions', start: 'top 92%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
  }

  const ctaTitle = document.querySelector('.cta-title');
  if (ctaTitle) {
    gsap.from(ctaTitle, {
      y: 30,
      autoAlpha: 0,
      filter: 'blur(7px)',
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: ctaTitle, start: 'top 86%', once: true },
      clearProps: 'transform,opacity,visibility,filter'
    });
    gsap.from('.cta .pill', {
      y: 14,
      autoAlpha: 0,
      duration: 0.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: ctaTitle, start: 'top 90%', once: true }
    });
    gsap.from('.cta-sub', {
      y: 16,
      autoAlpha: 0,
      duration: 0.7,
      ease: 'power3.out',
      scrollTrigger: { trigger: ctaTitle, start: 'top 84%', once: true }
    });
    gsap.from('.cta-actions a', {
      y: 16,
      autoAlpha: 0,
      duration: 0.7,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.cta-actions', start: 'top 92%', once: true },
      clearProps: 'transform,opacity,visibility'
    });
  }

  gsap.fromTo(
    '.cta-clay-l',
    { yPercent: 26 },
    { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom bottom', scrub: true } }
  );
  gsap.fromTo(
    '.cta-clay-r',
    { yPercent: 32 },
    { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom bottom', scrub: true } }
  );
})();
