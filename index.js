// =====================================================================
//  CASCADE CREATIONS — index.js  (Performance-Optimised)
//  Key fixes:
//   1. AOD uses CSS transition-delay (no setTimeout per-element)
//   2. Canvas: fewer points (32 vs 48), lower framerate target on bg canvases
//   3. Work tiles: height-based expand with GPU-composited opacity
//   4. IntersectionObserver with rootMargin pre-fires elements
// =====================================================================

(function () {
    'use strict';

    // ── Utility: rAF throttle ──────────────────────────────────────────
    function makeLoop(drawFn, fps) {
        // fps = target frames per second (0 = unlimited / 60fps)
        let animId = null;
        let last = 0;
        const interval = fps ? 1000 / fps : 0;

        function tick(now) {
            if (!interval || now - last >= interval) {
                last = now;
                drawFn(now);
            }
            animId = requestAnimationFrame(tick);
        }

        return {
            start() { if (!animId) animId = requestAnimationFrame(tick); },
            stop()  { if (animId) { cancelAnimationFrame(animId); animId = null; } },
            isRunning() { return !!animId }
        };
    }

    // ─────────────────────────────────────────────────────────────────────
    //  LOADER
    // ─────────────────────────────────────────────────────────────────────
    const loadingScreen = document.getElementById('loadingScreen');
    const loaderPct     = document.getElementById('loaderPct');
    let pct = 0;

    const pctTimer = setInterval(() => {
        pct = Math.min(pct + Math.random() * 5 + 1.5, 99);
        if (loaderPct) loaderPct.textContent = Math.floor(pct) + '%';
    }, 50);

    window.addEventListener('load', () => {
        clearInterval(pctTimer);
        if (loaderPct) loaderPct.textContent = '100%';
        setTimeout(() => {
            if (loadingScreen) loadingScreen.classList.add('hidden');
            // Trigger AOD for hero elements after loader hides
            initAOD();
        }, 380);
    });


    // ─────────────────────────────────────────────────────────────────────
    //  HERO CANVAS  (full 60fps — always visible)
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const canvas = document.getElementById('heroCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: false });
        let W, H, t = 0;

        function resize() {
            W = canvas.width  = canvas.offsetWidth;
            H = canvas.height = canvas.offsetHeight;
        }

        const PALETTE_DEG = [190, 198, 208, 218, 200, 185, 20, 195];
        const PALETTE_SAT = [80, 75, 70, 68, 78, 82, 90, 72];
        const PALETTE_LIT = [65, 60, 55, 58, 62, 68, 60, 56];

        function waveColor(index, t, alpha) {
            const i = index % PALETTE_DEG.length;
            const h = PALETTE_DEG[i] + Math.sin(t * 0.4 + index * 0.5) * 10;
            return `hsla(${h},${PALETTE_SAT[i]}%,${PALETTE_LIT[i]}%,${alpha})`;
        }

        function draw() {
            const bg = ctx.createLinearGradient(0, 0, W * 0.7, H);
            bg.addColorStop(0, '#020a14');
            bg.addColorStop(0.5, '#050f1c');
            bg.addColorStop(1, '#030810');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            const cx = W * 0.62, cy = H * 0.48;
            const NUM = 12, PTS = 32; // Reduced from 48 points

            for (let r = NUM; r >= 0; r--) {
                const prog  = r / NUM;
                const phase = prog * Math.PI * 2.8 + t * 0.45;
                const rx    = W * (0.18 + prog * 0.15);
                const ry    = H * (0.27 + prog * 0.10);
                const thick = 16 + Math.sin(prog * Math.PI) * 30;
                const alpha = 0.1 + Math.sin(prog * Math.PI) * 0.25;

                ctx.beginPath();
                for (let i = 0; i <= PTS; i++) {
                    const a = (i / PTS) * Math.PI * 2;
                    const x = cx + Math.cos(a) * rx + Math.cos(a * 1.8 + phase * 0.7) * W * 0.04;
                    const y = cy + Math.sin(a) * ry + Math.sin(a * 2.5 + phase)       * H * 0.055;
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.closePath();

                const grad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
                grad.addColorStop(0,   waveColor(r,   t, alpha * 0.5));
                grad.addColorStop(0.3, waveColor(r+2, t, alpha));
                grad.addColorStop(0.6, waveColor(r+4, t, alpha * 1.1));
                grad.addColorStop(1,   waveColor(r+6, t, alpha * 0.5));

                ctx.strokeStyle = grad;
                ctx.lineWidth   = thick;
                ctx.lineCap     = 'round';
                ctx.lineJoin    = 'round';
                ctx.stroke();
            }

            // Central glow
            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.4);
            glow.addColorStop(0, 'rgba(0,180,216,0.12)');
            glow.addColorStop(0.5, 'rgba(0,119,182,0.05)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);

            // Orange accent orb
            const ox = cx - W * 0.18 + Math.sin(t * 0.6) * W * 0.04;
            const oy = cy - H * 0.20 + Math.cos(t * 0.5) * H * 0.03;
            const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, W * 0.06);
            og.addColorStop(0, 'rgba(255,107,43,0.45)');
            og.addColorStop(0.5, 'rgba(255,107,43,0.12)');
            og.addColorStop(1, 'transparent');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.arc(ox, oy, W * 0.06, 0, Math.PI * 2);
            ctx.fill();

            t += 0.048;
        }

        const loop = makeLoop(draw, 0); // unlimited (hero is always in view)

        resize();
        loop.start();

        document.addEventListener('visibilitychange', () => {
            document.hidden ? loop.stop() : loop.start();
        });

        let rt;
        window.addEventListener('resize', () => {
            clearTimeout(rt);
            rt = setTimeout(() => { resize(); }, 150);
        }, { passive: true });
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  LIGHT SECTION CANVASES  (why-us, timelines)  — throttled to ~30fps
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const CONFIGS = [
            { id: 'whyUsCanvas',  sel: '#why-us',    cx: 0.72, cy: 0.5  },
            { id: 'etaCanvas',    sel: '#timelines', cx: 0.5,  cy: 0.48 },
        ];

        const PAL_DEG = [190, 200, 210, 185, 20, 195, 205, 180];
        const PAL_SAT = [65, 60, 55, 68, 75, 62, 58, 70];
        const PAL_LIT = [42, 38, 45, 40, 52, 44, 36, 48];

        function lightColor(i, t, a) {
            const idx = i % PAL_DEG.length;
            const h   = PAL_DEG[idx] + Math.sin(t * 0.38 + i * 0.5) * 10;
            return `hsla(${h},${PAL_SAT[idx]}%,${PAL_LIT[idx]}%,${a})`;
        }

        CONFIGS.forEach(({ id, sel, cx: relCx, cy: relCy }) => {
            const canvas  = document.getElementById(id);
            const section = document.querySelector(sel);
            if (!canvas || !section) return;

            const ctx = canvas.getContext('2d');
            let W, H, t = 0;

            function resize() {
                W = canvas.width  = section.offsetWidth;
                H = canvas.height = section.offsetHeight;
            }

            function draw() {
                ctx.clearRect(0, 0, W, H);
                const cx = W * relCx, cy = H * relCy;
                const NUM = 10, PTS = 28;

                for (let r = NUM; r >= 0; r--) {
                    const prog  = r / NUM;
                    const phase = prog * Math.PI * 2.8 + t * 0.45;
                    const rx    = W * (0.16 + prog * 0.18);
                    const ry    = H * (0.24 + prog * 0.14);
                    const thick = 14 + Math.sin(prog * Math.PI) * 28;
                    const alpha = 0.04 + Math.sin(prog * Math.PI) * 0.09;

                    ctx.beginPath();
                    for (let i = 0; i <= PTS; i++) {
                        const a = (i / PTS) * Math.PI * 2;
                        const x = cx + Math.cos(a) * rx + Math.cos(a * 1.8 + phase * 0.7) * W * 0.038;
                        const y = cy + Math.sin(a) * ry + Math.sin(a * 2.5 + phase)       * H * 0.05;
                        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                    }
                    ctx.closePath();

                    const grad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
                    grad.addColorStop(0,   lightColor(r,   t, alpha * 0.5));
                    grad.addColorStop(0.3, lightColor(r+2, t, alpha));
                    grad.addColorStop(0.6, lightColor(r+4, t, alpha * 1.1));
                    grad.addColorStop(1,   lightColor(r+6, t, alpha * 0.5));

                    ctx.strokeStyle = grad;
                    ctx.lineWidth   = thick;
                    ctx.lineCap     = 'round';
                    ctx.lineJoin    = 'round';
                    ctx.stroke();
                }

                // Subtle glow
                const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.45);
                glow.addColorStop(0,   'rgba(0,119,182,0.04)');
                glow.addColorStop(0.5, 'rgba(0,180,216,0.02)');
                glow.addColorStop(1,   'transparent');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, W, H);

                t += 0.038;
            }

            const loop = makeLoop(draw, 30); // 30fps is plenty for bg decoration

            const io = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    e.isIntersecting ? loop.start() : loop.stop();
                });
            }, { threshold: 0.05 });
            io.observe(section);

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) loop.stop();
            });

            let rt;
            window.addEventListener('resize', () => {
                clearTimeout(rt);
                rt = setTimeout(resize, 150);
            }, { passive: true });

            resize();
        });
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  ALEX PORTFOLIO CANVAS  — throttled, corner placement
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const canvas = document.getElementById('alexPortfolioCanvas');
        if (!canvas) return;

        const section = canvas.parentElement;
        const ctx = canvas.getContext('2d');
        let W, H, t = 0;

        function resize() {
            W = canvas.width  = section.offsetWidth;
            H = canvas.height = section.offsetHeight;
        }

        function draw() {
            ctx.clearRect(0, 0, W, H);
            const cx = W * 0.88, cy = H * 0.12;
            const NUM = 9, PTS = 28;

            for (let r = NUM; r >= 0; r--) {
                const prog  = r / NUM;
                const phase = prog * Math.PI * 2.6 + t * 0.42;
                const rx    = W * (0.12 + prog * 0.22);
                const ry    = H * (0.18 + prog * 0.14);
                const thick = 10 + Math.sin(prog * Math.PI) * 22;
                const alpha = 0.08 + Math.sin(prog * Math.PI) * 0.22;
                const isOrange = r === Math.floor(NUM * 0.4);
                const hsl = isOrange
                    ? `hsla(20,90%,60%,${alpha})`
                    : `hsla(${190 + r * 3},78%,62%,${alpha})`;

                ctx.beginPath();
                for (let i = 0; i <= PTS; i++) {
                    const a = (i / PTS) * Math.PI * 2;
                    const x = cx + Math.cos(a) * rx + Math.cos(a * 1.8 + phase * 0.65) * W * 0.035;
                    const y = cy + Math.sin(a) * ry + Math.sin(a * 2.4 + phase)        * H * 0.045;
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.strokeStyle = hsl;
                ctx.lineWidth   = thick;
                ctx.lineCap     = 'round';
                ctx.stroke();
            }

            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.38);
            glow.addColorStop(0, 'rgba(0,180,216,0.13)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);

            t += 0.09;
        }

        const loop = makeLoop(draw, 30);

        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                e.isIntersecting ? loop.start() : loop.stop();
            });
        }, { threshold: 0.05 });
        io.observe(section);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) loop.stop();
        });

        let rt;
        window.addEventListener('resize', () => {
            clearTimeout(rt);
            rt = setTimeout(resize, 150);
        }, { passive: true });

        resize();
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  NAVBAR SCROLL
    // ─────────────────────────────────────────────────────────────────────
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    navbar.classList.toggle('scrolled', window.scrollY > 50);
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });
    }


    // ─────────────────────────────────────────────────────────────────────
    //  AOD — Animate On (scroll into) view
    //  Uses CSS transition-delay via a CSS custom property for zero-JS delay.
    //  This is faster because the browser handles timing in the compositor.
    // ─────────────────────────────────────────────────────────────────────
    function initAOD() {
        const items = document.querySelectorAll('.aod-item');
        if (!items.length) return;

        // Write delay as CSS var so transition-delay is handled by the browser
        items.forEach(el => {
            const delay = parseFloat(el.getAttribute('data-aod-delay') || '0');
            el.style.setProperty('--aod-delay', delay + 'ms');
        });

        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('aod-in');
                    entry.target.classList.remove('aod-out');
                } else {
                    if (entry.target.classList.contains('aod-in')) {
                        entry.target.classList.remove('aod-in');
                        // Brief delay so out-animation doesn't also use the entry delay
                        entry.target.style.setProperty('--aod-delay', '0ms');
                        entry.target.classList.add('aod-out');
                        // Restore delay for next entry
                        const delay = parseFloat(entry.target.getAttribute('data-aod-delay') || '0');
                        requestAnimationFrame(() => {
                            entry.target.style.setProperty('--aod-delay', delay + 'ms');
                        });
                    }
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -40px 0px' // Fire slightly earlier = feels snappier
        });

        items.forEach(el => io.observe(el));
    }

    // If page is already loaded (e.g. cached), init immediately
    if (document.readyState === 'complete') initAOD();
    // Otherwise initAOD is called in the load handler above


    // ─────────────────────────────────────────────────────────────────────
    //  WORK SECTION — Click-to-reveal tiles
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const bgSlides = Array.from(document.querySelectorAll('.work-bg-slide'));
        const tiles    = Array.from(document.querySelectorAll('.work-tile'));
        if (!tiles.length) return;

        let activeIdx = 0;

        function activate(idx) {
            if (idx === activeIdx) return;
            activeIdx = idx;

            // GPU-composited cross-fade
            bgSlides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
            tiles.forEach((t, i)    => t.classList.toggle('is-active', i === idx));
        }

        tiles.forEach((tile, idx) => {
            tile.addEventListener('click', () => activate(idx));
            tile.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate(idx);
                }
            });
        });
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  ACTIVE NAV LINK on scroll
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const sections = Array.from(document.querySelectorAll('section[id]'));
        const navLinks = document.querySelectorAll('.nav-link');

        let scrollTick = false;
        window.addEventListener('scroll', () => {
            if (scrollTick) return;
            scrollTick = true;
            requestAnimationFrame(() => {
                let current = '';
                sections.forEach(sec => {
                    if (window.scrollY >= sec.offsetTop - 160) current = sec.id;
                });
                navLinks.forEach(link => {
                    const href = link.getAttribute('href');
                    link.classList.toggle('active', href === `#${current}`);
                });
                scrollTick = false;
            });
        }, { passive: true });
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  ETA DURATION BARS — animate width when scrolled into view
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const etaGrid = document.querySelector('.eta-grid');
        if (!etaGrid) return;

        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.querySelectorAll('.eta-dur-bar').forEach(bar => {
                    bar.style.width = bar.style.getPropertyValue('--bar-w');
                });
                io.unobserve(entry.target);
            });
        }, { threshold: 0.2 });
        io.observe(etaGrid);
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  SKILL BAR ANIMATIONS
    // ─────────────────────────────────────────────────────────────────────
    (function () {
        const block = document.querySelector('.ap-skills-block');
        if (!block) return;

        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.querySelectorAll('.ap-sb-fill').forEach(bar => {
                    bar.style.width = bar.getAttribute('data-width') + '%';
                });
                io.unobserve(entry.target);
            });
        }, { threshold: 0.15 });
        io.observe(block);
    })();


    // ─────────────────────────────────────────────────────────────────────
    //  SMOOTH SCROLL for anchor links
    // ─────────────────────────────────────────────────────────────────────
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            const top = target.getBoundingClientRect().top + window.scrollY - 80;
            window.scrollTo({ top, behavior: 'smooth' });
            // Close mobile nav if open
            const collapse = document.querySelector('.navbar-collapse.show');
            if (collapse) document.querySelector('.navbar-toggler')?.click();
        });
    });


    // ─────────────────────────────────────────────────────────────────────
    //  CURRENT YEAR
    // ─────────────────────────────────────────────────────────────────────
    const yearEl = document.getElementById('currentYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

})();


// ── Suppress noisy ResizeObserver errors (harmless browser bug in some versions) ──
window.addEventListener('error', e => {
    if (e.message && e.message.includes('ResizeObserver')) e.preventDefault();
}, true);