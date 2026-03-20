document.addEventListener('DOMContentLoaded', function () {

    // ===== CINEMATIC LOADER =====
    const loadingScreen = document.getElementById('loadingScreen');
    const loaderPct = document.getElementById('loaderPct');
    let pct = 0;
    const pctTimer = setInterval(() => {
        pct = Math.min(pct + Math.random() * 4 + 1, 99);
        if (loaderPct) loaderPct.textContent = Math.floor(pct) + '%';
    }, 60);

    window.addEventListener('load', function () {
        clearInterval(pctTimer);
        if (loaderPct) loaderPct.textContent = '100%';
        setTimeout(() => {
            if (loadingScreen) loadingScreen.classList.add('hidden');
        }, 400);
    });


    // ===== HERO CANVAS =====
    const heroCanvas = document.getElementById('heroCanvas');
    if (heroCanvas) {
        const ctx = heroCanvas.getContext('2d');
        let W, H, t = 0, animId;

        function resizeCanvas() {
            W = heroCanvas.width = heroCanvas.offsetWidth;
            H = heroCanvas.height = heroCanvas.offsetHeight;
        }

        function waveColor(index, total, t, alpha) {
            const paletteDeg = [190, 198, 208, 218, 200, 185, 20, 195];
            const sat = [80, 75, 70, 68, 78, 82, 90, 72];
            const lit = [65, 60, 55, 58, 62, 68, 60, 56];
            const i = index % paletteDeg.length;
            const hShift = Math.sin(t * 0.4 + index * 0.5) * 10;
            return `hsla(${paletteDeg[i] + hShift}, ${sat[i]}%, ${lit[i]}%, ${alpha})`;
        }

        function drawScene() {
            ctx.clearRect(0, 0, W, H);
            const bg = ctx.createLinearGradient(0, 0, W * 0.7, H);
            bg.addColorStop(0, '#020a14');
            bg.addColorStop(0.5, '#050f1c');
            bg.addColorStop(1, '#030810');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            const cx = W * 0.62, cy = H * 0.48;
            const numRibbons = 12;
            for (let r = numRibbons; r >= 0; r--) {
                const progress = r / numRibbons;
                const phaseOffset = progress * Math.PI * 2.8 + t * 0.45;
                const radiusX = W * (0.18 + progress * 0.15);
                const radiusY = H * (0.27 + progress * 0.1);
                const thickness = 16 + Math.sin(progress * Math.PI) * 30;
                const pts = [];
                for (let i = 0; i <= 48; i++) {
                    const angle = (i / 48) * Math.PI * 2;
                    pts.push({
                        x: cx + Math.cos(angle) * radiusX + Math.cos(angle * 1.8 + phaseOffset * 0.7) * W * 0.04,
                        y: cy + Math.sin(angle) * radiusY + Math.sin(angle * 2.5 + phaseOffset) * H * 0.055
                    });
                }
                const alpha = 0.1 + Math.sin(progress * Math.PI) * 0.25;
                const grad = ctx.createLinearGradient(cx - radiusX, cy, cx + radiusX, cy);
                grad.addColorStop(0,   waveColor(r,   numRibbons, t, alpha * 0.5));
                grad.addColorStop(0.3, waveColor(r+2, numRibbons, t, alpha));
                grad.addColorStop(0.6, waveColor(r+4, numRibbons, t, alpha * 1.1));
                grad.addColorStop(1,   waveColor(r+6, numRibbons, t, alpha * 0.5));
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
                ctx.closePath();
                ctx.strokeStyle = grad;
                ctx.lineWidth = thickness;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
            }

            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.4);
            glow.addColorStop(0, 'rgba(0,180,216,0.12)');
            glow.addColorStop(0.5, 'rgba(0,119,182,0.05)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);

            const ox = cx - W * 0.18 + Math.sin(t * 0.6) * W * 0.04;
            const oy = cy - H * 0.2 + Math.cos(t * 0.5) * H * 0.03;
            const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, W * 0.06);
            og.addColorStop(0, 'rgba(255,107,43,0.45)');
            og.addColorStop(0.5, 'rgba(255,107,43,0.12)');
            og.addColorStop(1, 'transparent');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.arc(ox, oy, W * 0.06, 0, Math.PI * 2);
            ctx.fill();

            t += 0.050;
            animId = requestAnimationFrame(drawScene);
        }

        resizeCanvas();
        drawScene();

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { cancelAnimationFrame(animId); animId = null; }
            else if (!animId) drawScene();
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            cancelAnimationFrame(animId);
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => { resizeCanvas(); drawScene(); }, 150);
        });
    }


    // ===== LIGHT SECTION CANVASES (why-us + cta) =====
    (function () {
        const LIGHT_CANVASES = [
            { id: 'whyUsCanvas',  sectionSel: '#why-us',                 cx: 0.72, cy: 0.5  },
            { id: 'etaCanvas',    sectionSel: '#timelines',              cx: 0.5,  cy: 0.48 },
            { id: 'ctaCanvas',    sectionSel: '.portfolio-cta-section',  cx: 0.28, cy: 0.5  },
        ];

        function lightRibbonColor(index, t, alpha) {
            // Soft cyan/teal/orange palette — desaturated and dark enough to show on white
            const paletteDeg = [190, 200, 210, 185, 20, 195, 205, 180];
            const sat        = [65, 60, 55, 68, 75, 62, 58, 70];
            const lit        = [42, 38, 45, 40, 52, 44, 36, 48];
            const i = index % paletteDeg.length;
            const hShift = Math.sin(t * 0.38 + index * 0.5) * 10;
            return `hsla(${paletteDeg[i] + hShift}, ${sat[i]}%, ${lit[i]}%, ${alpha})`;
        }

        function initLightCanvas(canvasId, sectionSel, relCx, relCy) {
            const canvas  = document.getElementById(canvasId);
            const section = document.querySelector(sectionSel);
            if (!canvas || !section) return;

            const ctx = canvas.getContext('2d');
            let W, H, t = 0, animId = null, isVisible = false, frameCount = 0;

            function resize() {
                W = canvas.width  = section.offsetWidth;
                H = canvas.height = section.offsetHeight;
            }

            function draw() {
                ctx.clearRect(0, 0, W, H);

                const cx = W * relCx;
                const cy = H * relCy;
                const numRibbons = 12;

                for (let r = numRibbons; r >= 0; r--) {
                    const progress    = r / numRibbons;
                    const phaseOffset = progress * Math.PI * 2.8 + t * 0.45;
                    const radiusX     = W * (0.16 + progress * 0.18);
                    const radiusY     = H * (0.24 + progress * 0.14);
                    const thickness   = 14 + Math.sin(progress * Math.PI) * 28;
                    const pts = [];
                    for (let i = 0; i <= 48; i++) {
                        const angle = (i / 48) * Math.PI * 2;
                        pts.push({
                            x: cx + Math.cos(angle) * radiusX + Math.cos(angle * 1.8 + phaseOffset * 0.7) * W * 0.038,
                            y: cy + Math.sin(angle) * radiusY + Math.sin(angle * 2.5 + phaseOffset) * H * 0.05
                        });
                    }
                    // Keep alpha very low so ribbons are subtle on white
                    const alpha = 0.04 + Math.sin(progress * Math.PI) * 0.09;
                    const grad  = ctx.createLinearGradient(cx - radiusX, cy, cx + radiusX, cy);
                    grad.addColorStop(0,   lightRibbonColor(r,   t, alpha * 0.5));
                    grad.addColorStop(0.3, lightRibbonColor(r+2, t, alpha));
                    grad.addColorStop(0.6, lightRibbonColor(r+4, t, alpha * 1.1));
                    grad.addColorStop(1,   lightRibbonColor(r+6, t, alpha * 0.5));
                    ctx.beginPath();
                    ctx.moveTo(pts[0].x, pts[0].y);
                    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
                    ctx.closePath();
                    ctx.strokeStyle = grad;
                    ctx.lineWidth   = thickness;
                    ctx.lineCap     = 'round';
                    ctx.lineJoin    = 'round';
                    ctx.stroke();
                }

                // Subtle radial glow — teal tinted
                const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.45);
                glow.addColorStop(0,   'rgba(0,119,182,0.04)');
                glow.addColorStop(0.5, 'rgba(0,180,216,0.02)');
                glow.addColorStop(1,   'transparent');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, W, H);

                // Floating orange accent orb
                const ox = cx + Math.sin(t * 0.55) * W * 0.06;
                const oy = cy - H * 0.18 + Math.cos(t * 0.45) * H * 0.04;
                const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, W * 0.055);
                og.addColorStop(0,   'rgba(255,107,43,0.15)');
                og.addColorStop(0.5, 'rgba(255,107,43,0.05)');
                og.addColorStop(1,   'transparent');
                ctx.fillStyle = og;
                ctx.beginPath();
                ctx.arc(ox, oy, W * 0.055, 0, Math.PI * 2);
                ctx.fill();

                t += 0.045;
            }

            function loop() {
                if (!isVisible || document.hidden) { animId = null; return; }
                frameCount++;
                if (frameCount % 2 === 0) draw();
                animId = requestAnimationFrame(loop);
            }

            const observer = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    isVisible = e.isIntersecting;
                    if (isVisible && !animId) loop();
                });
            }, { threshold: 0.05 });
            observer.observe(section);

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && isVisible && !animId) loop();
            });

            let resizeTimer;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(resize, 150);
            }, { passive: true });

            resize();
        }

        LIGHT_CANVASES.forEach(({ id, sectionSel, cx, cy }) => {
            initLightCanvas(id, sectionSel, cx, cy);
        });
    })();


    // ===== SECTION PULSE CANVASES =====
    (function () {
        const SECTIONS = [
            { selector: '#work',  theme: 'dark', corner: 'topRight' },
            { selector: '#alex',  theme: 'dark', corner: 'bottomLeft' },
        ];

        function darkColor(index, total, t, alpha, isOrange) {
            if (isOrange) return `hsla(20, 90%, 60%, ${alpha})`;
            const degs = [190, 198, 208, 218, 200, 185];
            const i = index % degs.length;
            const hShift = Math.sin(t * 0.35 + index * 0.4) * 8;
            return `hsla(${degs[i] + hShift}, 78%, 62%, ${alpha})`;
        }

        function initPulse(sectionEl, theme, corner) {
            const canvas = document.createElement('canvas');
            canvas.className = 'section-pulse-canvas';
            sectionEl.insertBefore(canvas, sectionEl.firstChild);
            const ctx = canvas.getContext('2d');
            let W, H, t = 0, animId = null, isVisible = false, frameCount = 0;

            function resize() {
                W = canvas.width  = sectionEl.offsetWidth;
                H = canvas.height = sectionEl.offsetHeight;
            }

            const observer = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    isVisible = e.isIntersecting;
                    if (isVisible && !animId) loop();
                });
            }, { threshold: 0.05 });
            observer.observe(sectionEl);

            function getOrigin() {
                switch (corner) {
                    case 'topRight':    return { cx: W * 0.88, cy: H * 0.12 };
                    case 'topLeft':     return { cx: W * 0.12, cy: H * 0.12 };
                    case 'bottomRight': return { cx: W * 0.88, cy: H * 0.88 };
                    case 'bottomLeft':  return { cx: W * 0.12, cy: H * 0.88 };
                    default:            return { cx: W * 0.50, cy: H * 0.50 };
                }
            }

            function draw() {
                ctx.clearRect(0, 0, W, H);
                const { cx, cy } = getOrigin();
                const numRibbons = 10;

                for (let r = numRibbons; r >= 0; r--) {
                    const progress    = r / numRibbons;
                    const phaseOffset = progress * Math.PI * 2.6 + t * 0.42;
                    const radiusX     = W * (0.12 + progress * 0.22);
                    const radiusY     = H * (0.18 + progress * 0.14);
                    const thickness   = 10 + Math.sin(progress * Math.PI) * 22;
                    const pts = [];
                    for (let i = 0; i <= 48; i++) {
                        const angle = (i / 48) * Math.PI * 2;
                        pts.push({
                            x: cx + Math.cos(angle) * radiusX + Math.cos(angle * 1.8 + phaseOffset * 0.65) * W * 0.035,
                            y: cy + Math.sin(angle) * radiusY + Math.sin(angle * 2.4 + phaseOffset) * H * 0.045,
                        });
                    }
                    const baseAlpha = 0.08 + Math.sin(progress * Math.PI) * 0.22;
                    const isOrange = r === Math.floor(numRibbons * 0.4);
                    const grad = ctx.createLinearGradient(cx - radiusX, cy, cx + radiusX, cy);
                    grad.addColorStop(0,   darkColor(r,   numRibbons, t, baseAlpha * 0.4, false));
                    grad.addColorStop(0.3, darkColor(r+2, numRibbons, t, baseAlpha,       isOrange));
                    grad.addColorStop(0.6, darkColor(r+4, numRibbons, t, baseAlpha * 1.1, isOrange));
                    grad.addColorStop(1,   darkColor(r,   numRibbons, t, baseAlpha * 0.4, false));

                    ctx.beginPath();
                    ctx.moveTo(pts[0].x, pts[0].y);
                    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
                    ctx.closePath();
                    ctx.strokeStyle = grad;
                    ctx.lineWidth   = thickness;
                    ctx.lineCap     = 'round';
                    ctx.lineJoin    = 'round';
                    ctx.stroke();
                }

                const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.38);
                glow.addColorStop(0, 'rgba(0, 180, 216, 0.13)');
                glow.addColorStop(1, 'transparent');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, W, H);

                t += 0.100;
            }

            function loop() {
                if (!isVisible || document.hidden) { animId = null; return; }
                frameCount++;
                if (frameCount % 2 === 0) draw();
                animId = requestAnimationFrame(loop);
            }

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && isVisible && !animId) loop();
            });

            let resizeTimer;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(resize, 150);
            }, { passive: true });

            resize();
        }

        SECTIONS.forEach(({ selector, theme, corner }) => {
            const el = document.querySelector(selector);
            if (el) initPulse(el, theme, corner);
        });
    })();


    // ===== CTA CANVAS =====
    (function () {
        const canvas = document.getElementById('ctaCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let W, H, t = 0, animId = null, isVisible = false, frameCount = 0;

        function resize() {
            W = canvas.width = canvas.offsetWidth;
            H = canvas.height = canvas.offsetHeight;
        }

        const observer = new IntersectionObserver(entries => {
            entries.forEach(e => {
                isVisible = e.isIntersecting;
                if (isVisible && !animId) loop();
            });
        }, { threshold: 0.05 });
        observer.observe(canvas.parentElement);

        function draw() {
            ctx.clearRect(0, 0, W, H);
            const bg = ctx.createLinearGradient(0, 0, W, H);
            bg.addColorStop(0, '#030610');
            bg.addColorStop(1, '#050a16');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            const cx = W * 0.5, cy = H * 0.5;
            for (let r = 9; r >= 0; r--) {
                const progress = r / 9;
                const phaseOffset = progress * Math.PI * 2.4 + t * 0.38;
                const radiusX = W * (0.15 + progress * 0.2);
                const radiusY = H * (0.22 + progress * 0.18);
                const pts = [];
                for (let i = 0; i <= 48; i++) {
                    const angle = (i / 48) * Math.PI * 2;
                    pts.push({
                        x: cx + Math.cos(angle) * radiusX + Math.cos(angle * 1.7 + phaseOffset * 0.6) * W * 0.03,
                        y: cy + Math.sin(angle) * radiusY + Math.sin(angle * 2.3 + phaseOffset) * H * 0.04
                    });
                }
                const a = 0.07 + Math.sin(progress * Math.PI) * 0.2;
                const isOrange = r === 3;
                const hsl = isOrange
                    ? `hsla(20, 90%, 60%, ${a})`
                    : `hsla(${190 + r * 3}, 78%, 62%, ${a})`;
                const grad = ctx.createLinearGradient(cx - radiusX, cy, cx + radiusX, cy);
                grad.addColorStop(0, hsl);
                grad.addColorStop(1, hsl);
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
                ctx.closePath();
                ctx.strokeStyle = grad;
                ctx.lineWidth = 10 + Math.sin(progress * Math.PI) * 20;
                ctx.lineCap = 'round';
                ctx.stroke();
            }

            t += 0.1;
        }

        function loop() {
            if (!isVisible || document.hidden) { animId = null; return; }
            frameCount++;
            if (frameCount % 2 === 0) draw();
            animId = requestAnimationFrame(loop);
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && isVisible && !animId) loop();
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(resize, 150);
        }, { passive: true });

        resize();
    })();


    // ===== NAVBAR SCROLL =====
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 50) navbar.classList.add('scrolled');
        else navbar.classList.remove('scrolled');
    }, { passive: true });


    // ===== AOD SCROLL ANIMATIONS =====
    const aodElements = document.querySelectorAll('[data-aod]');
    if (aodElements.length) {
        const aodObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const el = entry.target;
                const delay = parseInt(el.getAttribute('data-aod-delay') || '0', 10);
                if (entry.isIntersecting) {
                    setTimeout(() => el.classList.add('aod-in'), delay);
                    el.classList.remove('aod-out');
                } else {
                    if (el.classList.contains('aod-in')) {
                        el.classList.add('aod-out');
                        el.classList.remove('aod-in');
                    }
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

        aodElements.forEach(el => aodObserver.observe(el));
    }


    // ===== STAT COUNTERS =====
    const statObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const target = parseInt(el.getAttribute('data-count'), 10);
            let current = 0;
            const duration = 1400;
            const step = target / (duration / 16);
            const timer = setInterval(() => {
                current = Math.min(current + step, target);
                el.textContent = Math.floor(current);
                if (current >= target) {
                    el.textContent = target;
                    clearInterval(timer);
                }
            }, 16);
            statObserver.unobserve(el);
        });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-count]').forEach(el => statObserver.observe(el));


    // ===== WORK SECTION — CLICK-TO-REVEAL =====
    (function () {
        const bgSlides = Array.from(document.querySelectorAll('.work-bg-slide'));
        const tiles    = Array.from(document.querySelectorAll('.work-tile'));

        if (!tiles.length) return;

        let activeIdx = 0; // project 0 is active on load

        function activate(idx) {
            if (idx === activeIdx) return;
            activeIdx = idx;

            // Cross-fade background
            bgSlides.forEach((s, i) => s.classList.toggle('is-active', i === idx));

            // Raise active tile, reset all others
            tiles.forEach((t, i) => t.classList.toggle('is-active', i === idx));
        }

        tiles.forEach((tile, idx) => {
            // Click
            tile.addEventListener('click', () => activate(idx));

            // Keyboard: Enter or Space
            tile.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate(idx);
                }
            });
        });
    })();



    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            if (scrollY >= section.offsetTop - 150) current = section.getAttribute('id');
        });
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) link.classList.add('active');
        });
    }, { passive: true });


    // ===== ETA DURATION BARS =====
    const etaBarObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.querySelectorAll('.eta-dur-bar').forEach(bar => {
                const target = bar.style.getPropertyValue('--bar-w');
                bar.style.width = target;
            });
            etaBarObserver.unobserve(entry.target);
        });
    }, { threshold: 0.25 });
    const etaGrid = document.querySelector('.eta-grid');
    if (etaGrid) etaBarObserver.observe(etaGrid);

    // ===== SKILL BAR ANIMATIONS =====
    const skillObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const block = entry.target;
            block.querySelectorAll('.ap-sb-fill').forEach(bar => {
                const target = bar.getAttribute('data-width');
                bar.style.width = target + '%';
            });
            skillObserver.unobserve(block);
        });
    }, { threshold: 0.2 });

    const skillsBlock = document.querySelector('.ap-skills-block');
    if (skillsBlock) skillObserver.observe(skillsBlock);


    // ===== SMOOTH SCROLL =====
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            const offset = 80;
            window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - offset, behavior: 'smooth' });
            const collapse = document.querySelector('.navbar-collapse.show');
            if (collapse) document.querySelector('.navbar-toggler').click();
        });
    });


    // ===== CURRENT YEAR =====
    const yearEl = document.getElementById('currentYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

});


// ===== GLOBAL ERROR HANDLERS =====
window.addEventListener('error', function (e) {
    if (e.message && e.message.includes('ResizeObserver')) e.preventDefault();
}, true);
window.addEventListener('unhandledrejection', function (e) {
    console.error('Unhandled rejection:', e.reason); e.preventDefault();
});