document.addEventListener("DOMContentLoaded", () => {
    const navbarContainer = document.getElementById("navbar");
    if (!navbarContainer) return;

    if (window.lucide) {
        lucide.createIcons();
    }
    initNavbarLogic();
    highlightActiveLink();
    document.dispatchEvent(new Event("navbarLoaded"));

    function highlightActiveLink() {
        const path = window.location.pathname;
        const page = path.split("/").pop() || "index.html";
        
        const navItems = document.querySelectorAll(".nav-item");
        navItems.forEach(item => {
            item.classList.remove("active");
            const href = item.getAttribute("href");
            if (href) {
                const hrefPage = href.split("#")[0];
                if (hrefPage === page && page !== "index.html") {
                    item.classList.add("active");
                }
            }
        });
    }

    function initNavbarLogic() {
        const navbar = document.getElementById('navbar');
        const menuToggle = document.getElementById('menuToggle');
        const navLinks = document.getElementById('navLinks');
        const navBackdrop = document.getElementById('navBackdrop');
        const navCloseBtn = document.getElementById('navCloseBtn');
        
        // Scroll Logic
        if (navbar) {
            let lastScrollY = window.scrollY;
            
            window.addEventListener('scroll', () => {
                const currentScrollY = window.scrollY;
                
                // Toggle scrolled state (background blur)
                navbar.classList.toggle('scrolled', currentScrollY > 60);
                
                // Hide/show logic based on scroll direction
                if (currentScrollY > lastScrollY && currentScrollY > 100) {
                    // Scrolling down & past header -> hide
                    navbar.classList.add('nav-hidden');
                } else {
                    // Scrolling up -> show
                    navbar.classList.remove('nav-hidden');
                }
                
                lastScrollY = currentScrollY;
            });
            // trigger once on load
            navbar.classList.toggle('scrolled', window.scrollY > 60);
        }

        // Mobile Menu Logic
        if (menuToggle && navLinks && navBackdrop && navCloseBtn) {
            menuToggle.setAttribute('aria-expanded', 'false');

            function openMenu() {
                navLinks.classList.add('open');
                navBackdrop.classList.add('open'); // Some files use 'open', some use 'visible'
                navBackdrop.classList.add('visible'); 
                menuToggle.setAttribute('aria-expanded', 'true');
                document.body.style.overflow = 'hidden';
            }

            function closeMenu() {
                navLinks.classList.remove('open');
                navBackdrop.classList.remove('open');
                navBackdrop.classList.remove('visible');
                menuToggle.setAttribute('aria-expanded', 'false');
                document.body.style.overflow = '';
            }

            menuToggle.addEventListener('click', () => {
                navLinks.classList.contains('open') ? closeMenu() : openMenu();
            });

            navCloseBtn.addEventListener('click', closeMenu);
            navBackdrop.addEventListener('click', closeMenu);
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && navLinks.classList.contains('open')) {
                    closeMenu();
                }
            });

            document.querySelectorAll('.mobile-menu-links a, .mobile-hire-btn').forEach(link => {
                link.addEventListener('click', closeMenu);
            });
        }

        // Desktop Dropdown Keyboard/Touch Support
        const isTouchLike = window.matchMedia('(hover: none), (pointer: coarse)').matches;
        document.querySelectorAll('.nav-dropdown').forEach(dd => {
            const trigger = dd.querySelector('.nav-dropdown-toggle');
            if (!trigger) return;
            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('click', (e) => {
                if (isTouchLike && !dd.classList.contains('open')) {
                    e.preventDefault();
                    document.querySelectorAll('.nav-dropdown.open').forEach(other => {
                        if (other !== dd) {
                            other.classList.remove('open');
                            const ot = other.querySelector('.nav-dropdown-toggle');
                            if (ot) ot.setAttribute('aria-expanded', 'false');
                        }
                    });
                    dd.classList.add('open');
                    trigger.setAttribute('aria-expanded', 'true');
                }
            });
            dd.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    dd.classList.remove('open');
                    trigger.setAttribute('aria-expanded', 'false');
                    trigger.blur();
                }
            });
        });
        document.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-dropdown.open').forEach(dd => {
                if (!dd.contains(e.target)) {
                    dd.classList.remove('open');
                    const tr = dd.querySelector('.nav-dropdown-toggle');
                    if (tr) tr.setAttribute('aria-expanded', 'false');
                }
            });
        });

        // Device Theme Matching Logic (Device Default)
        const htmlEl = document.documentElement;
        try { localStorage.removeItem('theme'); } catch(e){}
        
        function applyDeviceTheme(e) {
            const isDark = e ? e.matches : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
            if (isDark) {
                htmlEl.setAttribute('data-theme', 'dark');
            } else {
                htmlEl.removeAttribute('data-theme');
            }
            const activeTheme = isDark ? 'dark' : 'light';
            
            if (typeof Cal !== 'undefined' && Cal.ns && Cal.ns["free-audit"]) {
                Cal.ns["free-audit"]("ui", { "theme": activeTheme });
            }
            
            document.querySelectorAll('[data-cal-namespace="free-audit"]').forEach(btn => {
                try {
                    let config = JSON.parse(btn.getAttribute('data-cal-config') || '{}');
                    config.theme = activeTheme;
                    btn.setAttribute('data-cal-config', JSON.stringify(config));
                } catch(err) {}
            });
        }
        
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            applyDeviceTheme(mediaQuery);
            if (mediaQuery.addEventListener) {
                mediaQuery.addEventListener('change', applyDeviceTheme);
            } else if (mediaQuery.addListener) {
                mediaQuery.addListener(applyDeviceTheme);
            }
        }

        // Cal.com Logic
        (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if(typeof namespace === "string"){cal.ns[namespace] = cal.ns[namespace] || api;p(cal.ns[namespace], ar);p(cal, ["initNamespace", namespace]);} else p(cal, ar); return;} p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
        Cal("init", "free-audit", {origin:"https://app.cal.com"});
        Cal.config = Cal.config || {};
        Cal.config.forwardQueryParams = true;
        
        const initialTheme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
        
        Cal.ns["free-audit"]("ui", {"theme": initialTheme, "cssVarsPerTheme":{"light":{"cal-brand":"#0d1b2a"},"dark":{"cal-brand":"#c8a96e"}},"hideEventTypeDetails":false,"layout":"month_view"});
        
        document.querySelectorAll('[data-cal-namespace="free-audit"]').forEach(btn => {
            try {
                let config = JSON.parse(btn.getAttribute('data-cal-config') || '{}');
                config.theme = initialTheme;
                btn.setAttribute('data-cal-config', JSON.stringify(config));
            } catch(e) {}
        });
    }

    // --- Sitewide Features (Cursor, Scroll Progress & Cookie Banner) ---
    function initSitewideFeatures() {
        // 0. Custom Cursor
        let cursor = document.getElementById('cursor');
        let cursorRing = document.getElementById('cursorRing');
        
        if (!cursor) {
            cursor = document.createElement('div');
            cursor.className = 'cursor';
            cursor.id = 'cursor';
            document.body.appendChild(cursor);
        }
        if (!cursorRing) {
            cursorRing = document.createElement('div');
            cursorRing.className = 'cursor-ring';
            cursorRing.id = 'cursorRing';
            document.body.appendChild(cursorRing);
        }

        const useCustomCursor = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (useCustomCursor) {
            let mouseX = -100, mouseY = -100, ringX = -100, ringY = -100, cursorVisible = false;
            document.addEventListener('mousemove', (e) => {
                mouseX = e.clientX;
                mouseY = e.clientY;
                if (!cursorVisible) {
                    cursorVisible = true;
                    ringX = mouseX;
                    ringY = mouseY;
                    cursor.style.opacity = '1';
                    cursorRing.style.opacity = '1';
                }
                cursor.style.left = mouseX + 'px';
                cursor.style.top = mouseY + 'px';
            });
            function animateRing() {
                if (cursorVisible) {
                    ringX += (mouseX - ringX) * 0.12;
                    ringY += (mouseY - ringY) * 0.12;
                    cursorRing.style.left = ringX + 'px';
                    cursorRing.style.top = ringY + 'px';
                }
                requestAnimationFrame(animateRing);
            }
            animateRing();

            // Delegate hover events for performance
            document.addEventListener('mouseover', (e) => {
                const target = e.target.closest('a, button, .service-card, .project-card, .t-card, .exp-card, .hl-card, .photo-frame, .about-photo-wrap, .error-btn, .svc-card, .svc-crosslink');
                if (target) cursorRing.classList.add('hover');
            });
            document.addEventListener('mouseout', (e) => {
                const target = e.target.closest('a, button, .service-card, .project-card, .t-card, .exp-card, .hl-card, .photo-frame, .about-photo-wrap, .error-btn, .svc-card, .svc-crosslink');
                if (target) cursorRing.classList.remove('hover');
            });
        } else {
            cursor.style.display = 'none';
            cursorRing.style.display = 'none';
            document.body.style.cursor = 'auto';
        }

        // 1. Scroll Progress Bar
        const progressBar = document.createElement('div');
        progressBar.id = 'scroll-progress';
        document.body.appendChild(progressBar);

        window.addEventListener('scroll', () => {
            const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
            const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            // Prevent division by zero on very short pages
            const scrollPercent = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
            progressBar.style.width = scrollPercent + '%';
        });

        function loadGoogleAnalytics() {
            if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
            const script1 = document.createElement('script');
            script1.async = true;
            script1.src = 'https://www.googletagmanager.com/gtag/js?id=G-TRY624F47L';
            document.head.appendChild(script1);

            window.dataLayer = window.dataLayer || [];
            window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            window.gtag('config', 'G-TRY624F47L');
        }

        // Consent-gated GA4 custom event helper (used by navbar.js and index.js)
        window.trackEvent = function(eventName, params) {
            if (localStorage.getItem('cookieConsent') !== 'accepted') return;
            if (typeof window.gtag !== 'function') return;
            window.gtag('event', eventName, params || {});
        };

        function getAuditLocation(el) {
            if (el.id === 'navFreeAuditBtn' || el.closest('#navbar')) return 'nav';
            if (el.closest('.mobile-menu')) return 'mobile_menu';
            if (el.id === 'freeAuditBtn' || el.classList.contains('sticky-cta')) return 'sticky_cta';
            if (el.closest('#hero')) return 'hero';
            if (el.closest('.case-study-cta-box')) return 'case_study_cta';
            if (el.closest('.svc-cta-box')) return 'service_cta';
            if (el.closest('.svc-hero')) return 'service_hero';
            return 'page_cta';
        }

        // Sitewide delegated click tracking (only sends after cookie consent)
        document.addEventListener('click', (e) => {
            const target = e.target;
            if (!target || typeof target.closest !== 'function') return;

            const calEl = target.closest('[data-cal-link]');
            if (calEl) {
                window.trackEvent('book_audit_click', {
                    location: getAuditLocation(calEl),
                    page_path: window.location.pathname
                });
                return;
            }

            const linkEl = target.closest('a[href]');
            if (!linkEl) return;
            const href = (linkEl.getAttribute('href') || '').trim();
            const lower = href.toLowerCase();

            if (lower.includes('analytics.zoho.')) {
                window.trackEvent('live_demo_click', {
                    link_url: href,
                    page_path: window.location.pathname
                });
                return;
            }

            let platform = '';
            if (lower.startsWith('mailto:')) platform = 'email';
            else if (lower.includes('linkedin.com/')) platform = 'linkedin';
            else if (lower.includes('upwork.com/')) platform = 'upwork';
            else if (lower.includes('github.com/')) platform = 'github';

            if (platform) {
                window.trackEvent('outbound_contact_click', {
                    platform,
                    page_path: window.location.pathname
                });
            }
        });

        // 2. Cookie Consent Banner
        const consentState = localStorage.getItem('cookieConsent');
        if (consentState === 'accepted' || consentState === 'true') {
            loadGoogleAnalytics();
            // Upgrade old 'true' state to 'accepted'
            if (consentState === 'true') localStorage.setItem('cookieConsent', 'accepted');
        } else if (!consentState) {
            const cookieBanner = document.createElement('div');
            cookieBanner.id = 'cookie-banner';
            cookieBanner.innerHTML = `
                <div class="cookie-content">
                    <p>Grab a cookie! 🍪 We use them just to make sure the site is working nicely for you.</p>
                    <div class="cookie-buttons">
                        <button id="cookieAcceptBtn" class="cookie-btn cookie-accept">I love cookies! 🍪</button>
                        <button id="cookieRejectBtn" class="cookie-btn cookie-reject">I'm on a diet</button>
                    </div>
                </div>
            `;
            document.body.appendChild(cookieBanner);

            document.getElementById('cookieAcceptBtn').addEventListener('click', () => {
                localStorage.setItem('cookieConsent', 'accepted');
                loadGoogleAnalytics();
                closeBanner();
            });

            const rejectBtn = document.getElementById('cookieRejectBtn');
            if (rejectBtn) {
                rejectBtn.addEventListener('click', () => {
                    localStorage.setItem('cookieConsent', 'rejected');
                    closeBanner();
                });
            }

            function closeBanner() {
                cookieBanner.style.opacity = '0';
                cookieBanner.style.transform = 'translateY(20px)';
                setTimeout(() => cookieBanner.remove(), 300);
            }
        }
    }
    
    initSitewideFeatures();
});
