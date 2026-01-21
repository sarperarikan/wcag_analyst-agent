import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';
import { WCAG_CRITERIA, criteriaToGroups, SEVERITY_WEIGHTS } from './wcagCriteria.js';
import { WCAG_TRANSLATIONS_TR } from './wcagTranslationsTr.js';
import { exportJSON, saveJSONToFile } from './exporters/jsonExporter.js';
import exportHTML from './exporters/htmlExporter.js';
import exportPDF from './exporters/pdfExporter.js';
import { parseSitemap, getHighPriorityUrls } from './sitemapParser.js';
import simulateEnhancedNVDA from './enhancedNVDA.js';
import { captureAnnotatedScreenshot } from './screenshotAnnotator.js';

const app = express();
const PORT = 3001;

app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST'],
}));

app.use(express.json({ limit: '50mb' }));

let browser = null;

async function getBrowser() {
    if (!browser) {
        console.log('[Agent] 🚀 Launching browser...');
        browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--window-size=1920,1080',
                '--disable-blink-features=AutomationControlled',
                '--disable-infobars',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ],
        });
    }
    return browser;
}

function delay(min = 500, max = 1500) {
    return new Promise(r => setTimeout(r, Math.floor(Math.random() * (max - min + 1)) + min));
}

/**
 * Dismiss cookie consent banners and popups
 */
async function dismissCookieConsent(page) {
    console.log('[Agent] 🍪 Checking for cookie consent...');

    try {
        await page.evaluate(() => {
            // Common cookie consent button selectors
            const selectors = [
                // Accept buttons
                'button[id*="accept"]',
                'button[class*="accept"]',
                'button[id*="cookie"]',
                'button[class*="cookie"]',
                'button[id*="consent"]',
                'button[class*="consent"]',
                'a[id*="accept"]',
                'a[class*="accept"]',
                // Turkish sites
                'button:contains("Kabul")',
                'button:contains("Tüm Çerezleri Kabul")',
                'button:contains("Çerezleri Kabul Et")',
                // Common class names
                '.cookie-accept',
                '.accept-cookies',
                '.cookie-consent-accept',
                '.cc-accept',
                '.cc-dismiss',
                '#accept-cookies',
                '#cookie-accept',
                // Data attributes
                '[data-action="accept"]',
                '[data-cookie-accept]',
                // Generic close buttons on overlays
                '.modal-close',
                '.popup-close',
                '.overlay-close'
            ];

            for (const selector of selectors) {
                const elements = document.querySelectorAll(selector);
                for (const el of elements) {
                    if (el && el.offsetParent !== null) {
                        el.click();
                        return true;
                    }
                }
            }

            // Also try clicking any visible button that contains accept/kabul text
            const buttons = document.querySelectorAll('button, a.btn, a.button');
            for (const btn of buttons) {
                const text = btn.textContent?.toLowerCase() || '';
                if ((text.includes('accept') || text.includes('kabul') || text.includes('agree') || text.includes('onay'))
                    && btn.offsetParent !== null) {
                    btn.click();
                    return true;
                }
            }

            return false;
        });

        await delay(500, 1000);
    } catch (e) {
        // Ignore errors
    }
}

/**
 * Set up page with anti-detection measures
 */
async function setupPage(page) {
    // Set realistic viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Set realistic user agent
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Add some extra headers
    await page.setExtraHTTPHeaders({
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
    });

    // Prevent detection of automation
    await page.evaluateOnNewDocument(() => {
        // Override the webdriver property
        Object.defineProperty(navigator, 'webdriver', { get: () => false });

        // Override plugins
        Object.defineProperty(navigator, 'plugins', {
            get: () => [1, 2, 3, 4, 5]
        });

        // Override languages
        Object.defineProperty(navigator, 'languages', {
            get: () => ['tr-TR', 'tr', 'en-US', 'en']
        });

        // Override chrome object
        window.chrome = { runtime: {} };
    });
}

// ============================================================
// VISION-BASED NAVIGATION - AI Screenshot Analysis
// ============================================================

const OLLAMA_BASE_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const VISION_MODELS = ['llava', 'bakllava', 'llava:13b', 'llava:7b', 'minicpm-v'];
let availableVisionModel = null;

/**
 * Check which vision models are available in Ollama
 */
async function checkAvailableVisionModels() {
    if (availableVisionModel) return availableVisionModel;

    try {
        const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
        if (!response.ok) {
            console.log('[Vision] ⚠️ Ollama not available at', OLLAMA_BASE_URL);
            return null;
        }

        const data = await response.json();
        const installedModels = data.models?.map(m => m.name) || [];

        // Find first available vision model
        for (const model of VISION_MODELS) {
            if (installedModels.some(installed => installed.startsWith(model))) {
                availableVisionModel = model;
                console.log(`[Vision] ✅ Using vision model: ${model}`);
                return model;
            }
        }

        console.log('[Vision] ⚠️ No vision models found. Install with: ollama pull llava');
        return null;
    } catch (error) {
        console.log('[Vision] ⚠️ Could not connect to Ollama:', error.message);
        return null;
    }
}

/**
 * Analyze page screenshot with AI vision to find clickable elements
 */
async function analyzePageWithVision(page, purpose = 'navigation') {
    console.log('[Vision] 🔍 Starting vision-based link discovery...');

    // Check if vision model is available
    const model = await checkAvailableVisionModels();
    if (!model) {
        console.log('[Vision] ⚠️ No vision model available, skipping vision analysis');
        return null;
    }

    try {
        console.log('[Vision] 📸 Taking screenshot for AI analysis...');
        const screenshot = await page.screenshot({ encoding: 'base64', fullPage: false });

        const prompt = purpose === 'navigation'
            ? `You are analyzing a webpage screenshot. Identify ALL clickable navigation elements (menu items, links, buttons) that would lead to other pages.

For each element, provide:
1. Text/label of the element
2. Position: use grid (top-left, top-center, top-right, middle-left, middle-center, middle-right, bottom-left, bottom-center, bottom-right)
3. Type: nav-link, button, menu-item, logo-link, footer-link, card-link

Return ONLY a JSON array like this:
[
  {"text": "Products", "position": "top-center", "type": "nav-link"},
  {"text": "About Us", "position": "top-right", "type": "nav-link"},
  {"text": "Featured Item", "position": "middle-center", "type": "card-link"}
]

Focus on main navigation links that lead to different pages. Ignore: search boxes, social icons, login buttons.`
            : `Analyze this webpage screenshot for accessibility issues. Look for:
- Missing text on buttons/links
- Poor color contrast
- Elements that look unclickable but should be
- Navigation structure issues

Return a JSON object with your findings.`;

        console.log(`[Vision] 🤖 Sending to Ollama vision model (${model})...`);

        const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: model,
                prompt: prompt,
                images: [screenshot],
                stream: false,
                options: {
                    temperature: 0.1,
                    num_predict: 1000
                }
            })
        });

        if (!response.ok) {
            console.log(`[Vision] ⚠️ Ollama vision request failed: ${response.status} ${response.statusText}`);
            return null;
        }

        const result = await response.json();
        const text = result.response || '';

        // Try to extract JSON from response
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            try {
                const elements = JSON.parse(jsonMatch[0]);
                console.log(`[Vision] ✅ Found ${elements.length} navigation elements`);
                return elements;
            } catch (e) {
                console.log('[Vision] ⚠️ Could not parse AI response as JSON');
                console.log('[Vision] Raw response:', text.substring(0, 200));
                return null;
            }
        }

        console.log('[Vision] ⚠️ No JSON array found in response');
        return null;
    } catch (error) {
        console.log('[Vision] ❌ Vision analysis error:', error.message);
        return null;
    }
}

/**
 * Map position descriptions to screen coordinates
 */
function positionToCoordinates(position, viewportWidth = 1920, viewportHeight = 1080) {
    const positions = {
        'top-left': { x: viewportWidth * 0.15, y: viewportHeight * 0.08 },
        'top-center': { x: viewportWidth * 0.5, y: viewportHeight * 0.08 },
        'top-right': { x: viewportWidth * 0.85, y: viewportHeight * 0.08 },
        'middle-left': { x: viewportWidth * 0.15, y: viewportHeight * 0.45 },
        'middle-center': { x: viewportWidth * 0.5, y: viewportHeight * 0.45 },
        'middle-right': { x: viewportWidth * 0.85, y: viewportHeight * 0.45 },
        'bottom-left': { x: viewportWidth * 0.15, y: viewportHeight * 0.85 },
        'bottom-center': { x: viewportWidth * 0.5, y: viewportHeight * 0.85 },
        'bottom-right': { x: viewportWidth * 0.85, y: viewportHeight * 0.85 }
    };

    return positions[position] || positions['middle-center'];
}

/**
 * Find actual DOM element near the specified coordinates
 */
async function findElementAtPosition(page, position) {
    const coords = positionToCoordinates(position);

    const element = await page.evaluate((x, y) => {
        const el = document.elementFromPoint(x, y);
        if (!el) return null;

        // Look for clickable parent
        let clickable = el.closest('a, button, [role="button"], [role="link"], [onclick]');
        if (!clickable) clickable = el;

        const rect = clickable.getBoundingClientRect();
        return {
            tagName: clickable.tagName,
            text: clickable.textContent?.trim().substring(0, 50) || '',
            href: clickable.href || null,
            x: rect.x + rect.width / 2,
            y: rect.y + rect.height / 2
        };
    }, coords.x, coords.y);

    return element;
}

/**
 * Vision-based link discovery - uses AI to find navigation elements
 */
async function visionBasedLinkDiscovery(page, baseHost, visitedPaths) {
    console.log('[Vision] 🔍 Starting vision-based link discovery...');

    const visionElements = await analyzePageWithVision(page, 'navigation');
    if (!visionElements || visionElements.length === 0) {
        console.log('[Vision] ⚠️ No elements found via vision');
        return [];
    }

    const links = [];

    for (const ve of visionElements) {
        // Try to find actual element at this position
        const element = await findElementAtPosition(page, ve.position);

        if (element && element.href) {
            try {
                const u = new URL(element.href);
                const normalizeHost = (h) => h.replace(/^www\./, '').toLowerCase();

                if (normalizeHost(u.hostname) === normalizeHost(baseHost)) {
                    if (!visitedPaths.includes(u.pathname)) {
                        links.push({
                            href: element.href,
                            pathname: u.pathname,
                            text: ve.text || element.text,
                            position: ve.position,
                            type: ve.type,
                            coordinates: { x: element.x, y: element.y }
                        });
                        console.log(`[Vision] 📍 Found: "${ve.text}" at ${ve.position} -> ${u.pathname}`);
                    }
                }
            } catch (e) { }
        }
    }

    console.log(`[Vision] ✅ Discovered ${links.length} valid navigation links`);
    return links;
}

/**
 * Click on element using coordinates (for dynamic/JS-heavy sites)
 */
async function clickByCoordinates(page, x, y, description = '') {
    console.log(`[Vision] 🖱️ Clicking at (${Math.round(x)}, ${Math.round(y)})${description ? ': ' + description : ''}`);

    try {
        // Move mouse to position first (human-like)
        await page.mouse.move(x, y, { steps: 10 });
        await delay(100, 200);

        // Click
        await page.mouse.click(x, y);
        await delay(500, 1000);

        return true;
    } catch (error) {
        console.log('[Vision] ❌ Click failed:', error.message);
        return false;
    }
}

/**
 * Hybrid navigation - tries DOM first, then vision as fallback
 */
async function hybridLinkDiscovery(page, baseHost, visitedPaths, useVision = false) {
    // First try DOM-based discovery
    const domLinks = await smartLinkDiscovery(page, baseHost, visitedPaths, 20);

    if (domLinks.length > 0) {
        console.log(`[Hybrid] ✅ DOM discovery found ${domLinks.length} links`);
        return { links: domLinks, method: 'dom' };
    }

    // If DOM fails and vision is enabled, try vision-based
    if (useVision) {
        console.log('[Hybrid] 🔄 DOM discovery failed, trying vision...');
        const visionLinks = await visionBasedLinkDiscovery(page, baseHost, visitedPaths);

        if (visionLinks.length > 0) {
            return { links: visionLinks, method: 'vision' };
        }
    }

    console.log('[Hybrid] ⚠️ No links found via any method');
    return { links: [], method: 'none' };
}


// ============================================================
// ENTERPRISE WCAG CRAWLER - Human-like Navigation Functions
// ============================================================

/**
 * Smart Link Discovery - Finds all internal links on the page
 * Enhanced to handle SPAs and dynamic sites
 */
async function smartLinkDiscovery(page, baseHost, visitedPaths, maxLinks = 20) {
    console.log('[Agent] 🔍 Smart Link Discovery...');

    // Get current page URL info
    const currentPageUrl = page.url();
    const currentHostname = new URL(currentPageUrl).hostname.replace(/^www\./, '').toLowerCase();
    const currentPath = new URL(currentPageUrl).pathname;

    console.log(`[LinkDiscovery] Current: ${currentHostname}${currentPath}`);
    console.log(`[LinkDiscovery] Base host: ${baseHost}`);

    const links = await page.evaluate((visitedList, currPath) => {
        const results = [];
        const seenPaths = new Set(visitedList);
        seenPaths.add(currPath);

        // Get ALL anchor elements
        const allAnchors = document.querySelectorAll('a[href]');

        allAnchors.forEach(a => {
            try {
                const href = a.href;
                if (!href) return;

                // Parse URL
                const url = new URL(href);
                const pathname = url.pathname;

                // Skip if already seen
                if (seenPaths.has(pathname)) return;
                seenPaths.add(pathname);

                // Skip non-http protocols
                if (!url.protocol.startsWith('http')) return;

                // Skip hash-only links
                if (href === '#' || (url.hash && url.pathname === currPath)) return;

                results.push({
                    href: href,
                    pathname: pathname,
                    hostname: url.hostname,
                    text: (a.textContent?.trim() || a.title || a.getAttribute('aria-label') || '').substring(0, 50)
                });

            } catch (e) { }
        });

        return results;
    }, visitedPaths, currentPath);

    console.log(`[LinkDiscovery] Found ${links.length} total anchors`);

    // Filter server-side for internal links
    const normalizeHost = (h) => h.replace(/^www\./, '').toLowerCase();
    const baseHostNorm = normalizeHost(baseHost);

    const internalLinks = links.filter(link => {
        const linkHostNorm = normalizeHost(link.hostname);
        return linkHostNorm === baseHostNorm || linkHostNorm === currentHostname;
    });

    console.log(`[LinkDiscovery] Internal links: ${internalLinks.length}`);

    // Limit and return
    const result = internalLinks.slice(0, maxLinks);

    if (result.length > 0) {
        console.log(`[Agent] 📋 Sample: ${result.slice(0, 3).map(l => l.pathname).join(', ')}`);
    }

    return result;
}




/**
 * Explore Interactive Elements - Expands menus, accordions, tabs
 */
async function exploreInteractiveElements(page) {
    console.log('[Agent] 🖱️  Exploring interactive elements...');

    const explored = await page.evaluate(async () => {
        const results = { menus: 0, accordions: 0, tabs: 0, dropdowns: 0, modals: 0 };
        const wait = (ms) => new Promise(r => setTimeout(r, ms));

        // Expand navigation menus (hover to reveal dropdowns)
        const navItems = document.querySelectorAll('nav li, [role="navigation"] li, .nav-item, .menu-item');
        for (const item of Array.from(navItems).slice(0, 10)) {
            const submenu = item.querySelector('ul, [role="menu"]');
            if (submenu && window.getComputedStyle(submenu).display === 'none') {
                // Trigger mouseenter
                item.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                await wait(100);
                results.menus++;
            }
        }

        // Click on accordion/collapsible buttons
        const accordionButtons = document.querySelectorAll(
            '[data-toggle="collapse"], [aria-expanded="false"], .accordion-button:not(.collapsed), ' +
            'button[aria-controls], details:not([open]) > summary'
        );
        for (const btn of Array.from(accordionButtons).slice(0, 5)) {
            try {
                btn.click();
                await wait(150);
                results.accordions++;
            } catch (e) { }
        }

        // Activate tab panels
        const tabs = document.querySelectorAll('[role="tab"]:not([aria-selected="true"])');
        for (const tab of Array.from(tabs).slice(0, 3)) {
            try {
                tab.click();
                await wait(150);
                results.tabs++;
            } catch (e) { }
        }

        // Expand select dropdowns briefly
        const selects = document.querySelectorAll('select');
        for (const select of Array.from(selects).slice(0, 3)) {
            select.focus();
            results.dropdowns++;
        }

        // Check for modal triggers
        const modalTriggers = document.querySelectorAll('[data-toggle="modal"], [data-bs-toggle="modal"]');
        results.modals = modalTriggers.length;

        return results;
    });

    console.log(`[Agent] 🖱️  Explored: ${explored.menus} menus, ${explored.accordions} accordions, ${explored.tabs} tabs`);

    return explored;
}

/**
 * Deep Scroll with Lazy-Load Detection
 */
async function deepScrollWithLazyLoad(page) {
    console.log('[Agent] 📜 Deep scroll with lazy-load detection...');

    const scrollResult = await page.evaluate(async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        const results = { scrolls: 0, lazyImages: 0, infiniteScroll: false };

        const initialHeight = document.body.scrollHeight;
        const viewportHeight = window.innerHeight;
        let lastHeight = 0;
        let currentY = 0;
        const maxScrolls = 20;

        // Scroll down in increments
        while (currentY < document.body.scrollHeight && results.scrolls < maxScrolls) {
            window.scrollTo({ top: currentY, behavior: 'smooth' });
            await wait(300);

            // Check for lazy-loaded images
            const lazyImages = document.querySelectorAll('img[loading="lazy"], img[data-src], img.lazy');
            results.lazyImages = lazyImages.length;

            currentY += viewportHeight * 0.8;
            results.scrolls++;

            // Detect infinite scroll
            if (document.body.scrollHeight > lastHeight + 500) {
                results.infiniteScroll = true;
            }
            lastHeight = document.body.scrollHeight;

            // Safety limit
            if (document.body.scrollHeight > 30000) break;
        }

        // Scroll back to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
        await wait(500);

        return results;
    });

    console.log(`[Agent] 📜 Scrolled ${scrollResult.scrolls} times, found ${scrollResult.lazyImages} lazy images`);

    return scrollResult;
}

/**
 * Analyze Carousel/Swiper Components
 */
async function analyzeCarousels(page, pageUrl) {
    console.log('[Agent] 🎠 Analyzing carousels and swipers...');

    const carouselData = await page.evaluate((url) => {
        const issues = [];
        const carousels = document.querySelectorAll(
            '.swiper, .carousel, .slider, .slick-slider, [class*="carousel"], [class*="slider"], ' +
            '[role="region"][aria-roledescription*="carousel"], [data-carousel], .owl-carousel'
        );

        carousels.forEach((carousel, idx) => {
            // Check for accessible controls
            const prevBtn = carousel.querySelector('[class*="prev"], [aria-label*="previous"], .swiper-button-prev');
            const nextBtn = carousel.querySelector('[class*="next"], [aria-label*="next"], .swiper-button-next');
            const pagination = carousel.querySelector('.swiper-pagination, .carousel-indicators, [role="tablist"]');

            // Check ARIA attributes
            if (!carousel.getAttribute('aria-label') && !carousel.getAttribute('aria-labelledby')) {
                issues.push({
                    type: 'carousel-no-label',
                    criterion: '1.1.1',
                    severity: 'serious',
                    description: `Carousel ${idx + 1} has no accessible label`,
                    element: carousel.outerHTML.substring(0, 100),
                    selector: carousel.className ? `.${carousel.className.split(' ')[0]}` : 'carousel',
                    region: 'main',
                    page: url
                });
            }

            // Check navigation buttons
            if (prevBtn && !prevBtn.getAttribute('aria-label') && !prevBtn.textContent?.trim()) {
                issues.push({
                    type: 'carousel-btn-no-label',
                    criterion: '4.1.2',
                    severity: 'critical',
                    description: 'Carousel previous button has no accessible name',
                    element: prevBtn.outerHTML.substring(0, 100),
                    selector: prevBtn.className || 'button',
                    region: 'main',
                    page: url
                });
            }

            if (nextBtn && !nextBtn.getAttribute('aria-label') && !nextBtn.textContent?.trim()) {
                issues.push({
                    type: 'carousel-btn-no-label',
                    criterion: '4.1.2',
                    severity: 'critical',
                    description: 'Carousel next button has no accessible name',
                    element: nextBtn.outerHTML.substring(0, 100),
                    selector: nextBtn.className || 'button',
                    region: 'main',
                    page: url
                });
            }

            // Check if slides are keyboard accessible
            const slides = carousel.querySelectorAll('.swiper-slide, .carousel-item, .slide');
            slides.forEach((slide, sIdx) => {
                const focusables = slide.querySelectorAll('a, button, input, [tabindex]');
                if (focusables.length === 0 && slide.textContent?.trim()) {
                    issues.push({
                        type: 'carousel-slide-not-focusable',
                        criterion: '2.1.1',
                        severity: 'moderate',
                        description: `Carousel slide ${sIdx + 1} content may not be keyboard accessible`,
                        element: slide.outerHTML.substring(0, 100),
                        selector: `.slide-${sIdx}`,
                        region: 'main',
                        page: url
                    });
                }
            });

            // Check for auto-play without controls
            if (carousel.hasAttribute('data-autoplay') || carousel.className.includes('autoplay')) {
                const pauseBtn = carousel.querySelector('[class*="pause"], [aria-label*="pause"]');
                if (!pauseBtn) {
                    issues.push({
                        type: 'carousel-no-pause',
                        criterion: '2.2.2',
                        severity: 'critical',
                        description: 'Auto-playing carousel has no pause button',
                        element: carousel.outerHTML.substring(0, 100),
                        selector: carousel.className || 'carousel',
                        region: 'main',
                        page: url
                    });
                }
            }
        });

        return { count: carousels.length, issues };
    }, pageUrl);

    console.log(`[Agent] 🎠 Found ${carouselData.count} carousels, ${carouselData.issues.length} issues`);

    return carouselData;
}


// Note: SEVERITY_WEIGHTS and criteriaToGroups are now imported from wcagCriteria.js


// Comprehensive element-level accessibility checks
async function checkAllElements(page, pageUrl, elementTypes) {
    const result = await page.evaluate((url, types) => {
        const issues = [];
        let totalElements = 0;
        const criteriaResults = {};

        const trackCriteria = (criterion, passed) => {
            if (!criteriaResults[criterion]) {
                criteriaResults[criterion] = { tested: 0, passed: 0, failed: 0 };
            }
            criteriaResults[criterion].tested++;
            if (passed) {
                criteriaResults[criterion].passed++;
            } else {
                criteriaResults[criterion].failed++;
            }
        };

        const addIssue = (type, criterion, severity, desc, el, region) => {
            trackCriteria(criterion, false);

            // Generate better CSS selector
            let selector = '';
            let xpath = '';

            if (el) {
                // Try to generate unique selector
                if (el.id) {
                    selector = `#${el.id}`;
                } else if (el.className) {
                    const cn = typeof el.className === 'string' ? el.className : (el.className.baseVal || '');
                    const classes = cn.trim().split(/\s+/).filter(c => c);
                    if (classes.length > 0) {
                        selector = `${el.tagName.toLowerCase()}.${classes[0]}`;
                    } else {
                        selector = el.tagName.toLowerCase();
                    }
                } else {
                    selector = el.tagName.toLowerCase();
                }

                // Add nth-child if needed for uniqueness
                if (el.parentElement) {
                    const siblings = Array.from(el.parentElement.children).filter(
                        child => child.tagName === el.tagName
                    );
                    if (siblings.length > 1) {
                        const index = siblings.indexOf(el) + 1;
                        selector += `:nth-child(${index})`;
                    }
                }

                // Generate XPath
                const getXPath = (element) => {
                    if (element.id) return `//*[@id="${element.id}"]`;
                    if (element === document.body) return '/html/body';

                    let ix = 0;
                    const siblings = element.parentNode?.childNodes || [];
                    for (let i = 0; i < siblings.length; i++) {
                        const sibling = siblings[i];
                        if (sibling === element) {
                            const tagName = element.tagName.toLowerCase();
                            return `${getXPath(element.parentNode)}/${tagName}[${ix + 1}]`;
                        }
                        if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
                            ix++;
                        }
                    }
                };

                try {
                    xpath = getXPath(el);
                } catch (e) {
                    xpath = '';
                }
            }

            // Extract code snippet with context
            let codeSnippet = '';
            if (el?.outerHTML) {
                codeSnippet = el.outerHTML.substring(0, 200);
                // Add parent context if available
                if (el.parentElement && el.parentElement.tagName !== 'BODY') {
                    const parentTag = el.parentElement.tagName.toLowerCase();
                    const parentClass = el.parentElement.className ?
                        ` class="${el.parentElement.className.split(' ')[0]}"` : '';
                    codeSnippet = `<${parentTag}${parentClass}>...\n  ${codeSnippet}\n</${parentTag}>`;
                }
            }

            issues.push({
                type,
                criterion,
                severity,
                description: desc,
                element: el?.outerHTML?.substring(0, 120) || '',
                selector,
                xpath,
                codeSnippet,
                region: region || 'other',
                page: url
            });
        };

        const addPass = (criterion) => {
            trackCriteria(criterion, true);
        };

        const getRegion = (el) => {
            if (!el) return 'other';
            if (el.closest('header, [role="banner"]')) return 'header';
            if (el.closest('nav, [role="navigation"]')) return 'navigation';
            if (el.closest('main, [role="main"]')) return 'main';
            if (el.closest('footer, [role="contentinfo"]')) return 'footer';
            if (el.closest('form')) return 'form';
            return 'other';
        };

        // ========== IMAGES (1.1.1) ==========
        if (types.images) {
            document.querySelectorAll('img').forEach(img => {
                totalElements++;
                const alt = img.getAttribute('alt');
                const isDecorative = alt === '' && (img.getAttribute('role') === 'presentation' || img.getAttribute('aria-hidden') === 'true');

                if (alt === null) {
                    addIssue('img-no-alt', '1.1.1', 'critical', 'Image missing alt attribute', img, getRegion(img));
                } else if (alt === '' && !isDecorative) {
                    addIssue('img-empty-alt-not-decorative', '1.1.1', 'serious', 'Image has empty alt but not marked as decorative', img, getRegion(img));
                } else if (alt && (alt.toLowerCase().includes('.jpg') || alt.toLowerCase().includes('.png') || alt === 'image')) {
                    addIssue('img-bad-alt', '1.1.1', 'serious', 'Alt text is filename or generic "image"', img, getRegion(img));
                } else {
                    addPass('1.1.1');
                }
            });

            document.querySelectorAll('svg:not([aria-hidden="true"])').forEach(svg => {
                totalElements++;
                if (!svg.getAttribute('aria-label') && !svg.getAttribute('role') && !svg.querySelector('title')) {
                    addIssue('svg-no-accessible-name', '1.1.1', 'serious', 'SVG has no accessible name', svg, getRegion(svg));
                } else {
                    addPass('1.1.1');
                }
            });
        }

        // ========== LINKS (2.4.4) ==========
        if (types.links) {
            document.querySelectorAll('a[href]').forEach(link => {
                totalElements++;
                const text = (link.textContent?.trim() || '').toLowerCase();
                const ariaLabel = link.getAttribute('aria-label');
                const title = link.getAttribute('title');
                const imgAlt = link.querySelector('img')?.getAttribute('alt');

                const accessibleName = text || ariaLabel || title || imgAlt || '';

                if (!accessibleName) {
                    addIssue('link-empty', '2.4.4', 'critical', 'Link has no accessible name', link, getRegion(link));
                } else if (['click here', 'here', 'read more', 'more', 'learn more', 'devamı', 'tıklayın', 'buraya tıklayın', 'detay'].includes(accessibleName)) {
                    addIssue('link-generic', '2.4.4', 'serious', `Link text "${accessibleName}" is not descriptive`, link, getRegion(link));
                } else {
                    addPass('2.4.4');
                }

                if (link.getAttribute('target') === '_blank' && !ariaLabel?.toLowerCase().includes('new') && !title?.toLowerCase().includes('new')) {
                    addIssue('link-new-window-no-warning', '3.2.5', 'moderate', 'Link opens new window without warning', link, getRegion(link));
                }
            });
        }

        // ========== BUTTONS (4.1.2) ==========
        if (types.buttons) {
            document.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"]').forEach(btn => {
                totalElements++;
                const text = btn.textContent?.trim();
                const ariaLabel = btn.getAttribute('aria-label');
                const value = btn.value?.trim();
                const title = btn.getAttribute('title');

                if (!text && !ariaLabel && !value && !title) {
                    addIssue('btn-no-name', '4.1.2', 'critical', 'Button has no accessible name', btn, getRegion(btn));
                } else if (!text && (btn.querySelector('svg, i, [class*="icon"]') || btn.className.includes('icon'))) {
                    if (!ariaLabel && !title) {
                        addIssue('btn-icon-only-no-label', '4.1.2', 'critical', 'Icon-only button has no accessible name', btn, getRegion(btn));
                    } else {
                        addPass('4.1.2');
                    }
                } else {
                    addPass('4.1.2');
                }
            });
        }

        // ========== FORM FIELDS (1.3.1, 3.3.2) ==========
        if (types.forms) {
            document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), select, textarea').forEach(input => {
                totalElements++;
                const id = input.id;
                const hasLabel = id && document.querySelector(`label[for="${id}"]`);
                const hasAriaLabel = input.hasAttribute('aria-label') || input.hasAttribute('aria-labelledby');
                const hasTitle = input.hasAttribute('title');
                const hasPlaceholder = input.hasAttribute('placeholder');

                if (!hasLabel && !hasAriaLabel && !hasTitle) {
                    if (hasPlaceholder) {
                        addIssue('input-placeholder-only', '3.3.2', 'serious', 'Input uses only placeholder as label', input, 'form');
                    } else {
                        addIssue('input-no-label', '1.3.1', 'critical', 'Input has no accessible label', input, 'form');
                    }
                } else {
                    addPass('1.3.1');
                    addPass('3.3.2');
                }

                const type = input.getAttribute('type');
                const name = (input.getAttribute('name') || '').toLowerCase();
                if ((type === 'password' || name.includes('password') || type === 'email' || name.includes('email')) && !input.hasAttribute('autocomplete')) {
                    addIssue('input-no-autocomplete', '1.3.5', 'moderate', 'Login field missing autocomplete attribute', input, 'form');
                }
            });
        }

        // ========== HEADINGS (1.3.1) ==========
        if (types.headings) {
            const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
            let lastLevel = 0;
            const h1s = document.querySelectorAll('h1');

            if (h1s.length === 0) {
                addIssue('page-no-h1', '1.3.1', 'serious', 'Page has no h1 heading', null, 'main');
            } else if (h1s.length > 1) {
                addIssue('page-multiple-h1', '1.3.1', 'moderate', `Page has ${h1s.length} h1 headings`, null, 'main');
            } else {
                addPass('1.3.1');
            }

            headings.forEach((h, i) => {
                totalElements++;
                const level = parseInt(h.tagName[1]);

                if (i === 0 && level !== 1) {
                    addIssue('heading-first-not-h1', '1.3.1', 'serious', `First heading is h${level}, should be h1`, h, getRegion(h));
                }

                if (lastLevel > 0 && level > lastLevel + 1) {
                    addIssue('heading-skip-level', '1.3.1', 'moderate', `Heading skips from h${lastLevel} to h${level}`, h, getRegion(h));
                }

                if (!h.textContent?.trim()) {
                    addIssue('heading-empty', '1.3.1', 'critical', `Empty h${level} heading`, h, getRegion(h));
                }

                lastLevel = level;
            });
        }

        // ========== TABLES (1.3.1) ==========
        if (types.tables) {
            document.querySelectorAll('table').forEach(table => {
                totalElements++;
                const hasHeaders = table.querySelector('th');

                if (!hasHeaders) {
                    addIssue('table-no-headers', '1.3.1', 'critical', 'Data table has no header cells', table, getRegion(table));
                } else {
                    let hasScope = true;
                    table.querySelectorAll('th').forEach(th => {
                        if (!th.hasAttribute('scope') && !th.hasAttribute('id')) {
                            hasScope = false;
                        }
                    });
                    if (!hasScope) {
                        addIssue('table-th-no-scope', '1.3.1', 'moderate', 'Table headers missing scope attribute', table, getRegion(table));
                    } else {
                        addPass('1.3.1');
                    }
                }
            });
        }

        // ========== IFRAMES (2.4.1) ==========
        if (types.iframes) {
            document.querySelectorAll('iframe').forEach(iframe => {
                totalElements++;
                const title = iframe.getAttribute('title');

                if (!title || title.trim() === '') {
                    addIssue('iframe-no-title', '2.4.1', 'critical', 'Iframe missing title attribute', iframe, getRegion(iframe));
                } else {
                    addPass('2.4.1');
                }
            });
        }

        // ========== MEDIA (1.2.1, 1.2.2, 1.4.2) ==========
        if (types.media) {
            document.querySelectorAll('video').forEach(video => {
                totalElements++;
                if (!video.querySelector('track[kind="captions"]') && !video.querySelector('track[kind="subtitles"]')) {
                    addIssue('video-no-captions', '1.2.2', 'critical', 'Video has no captions track', video, getRegion(video));
                } else {
                    addPass('1.2.2');
                }

                if (video.hasAttribute('autoplay') && !video.hasAttribute('muted')) {
                    addIssue('video-autoplay-sound', '1.4.2', 'critical', 'Video autoplays with sound', video, getRegion(video));
                }

                if (!video.hasAttribute('controls')) {
                    addIssue('video-no-controls', '2.1.1', 'serious', 'Video has no visible controls', video, getRegion(video));
                }
            });

            document.querySelectorAll('audio').forEach(audio => {
                totalElements++;
                if (audio.hasAttribute('autoplay') && !audio.hasAttribute('muted')) {
                    addIssue('audio-autoplay', '1.4.2', 'critical', 'Audio autoplays', audio, getRegion(audio));
                } else {
                    addPass('1.4.2');
                }
            });
        }

        // ========== LANDMARKS (1.3.1, 2.4.1) ==========
        if (types.landmarks) {
            totalElements += 3;
            if (!document.querySelector('main, [role="main"]')) {
                addIssue('no-main-landmark', '1.3.1', 'critical', 'Page has no main landmark', null, 'other');
            } else {
                addPass('1.3.1');
            }

            if (!document.querySelector('nav, [role="navigation"]')) {
                addIssue('no-nav-landmark', '1.3.1', 'serious', 'Page has no navigation landmark', null, 'other');
            } else {
                addPass('1.3.1');
            }

            const skipLink = document.querySelector('a[href^="#main"], a[href^="#content"], a[href^="#icerik"], .skip-link, [class*="skip"]');
            if (!skipLink) {
                addIssue('no-skip-link', '2.4.1', 'serious', 'No skip navigation link found', null, 'header');
            } else {
                addPass('2.4.1');
            }
        }

        // ========== FOCUS ORDER (2.4.3) ==========
        if (types.focusOrder) {
            document.querySelectorAll('[tabindex]').forEach(el => {
                totalElements++;
                const val = parseInt(el.getAttribute('tabindex'));
                if (val > 0) {
                    addIssue('positive-tabindex', '2.4.3', 'critical', `Positive tabindex="${val}" disrupts focus order`, el, getRegion(el));
                } else {
                    addPass('2.4.3');
                }
            });
        }

        // ========== LANGUAGE (3.1.1) ==========
        if (types.language) {
            totalElements += 2;
            const lang = document.documentElement.getAttribute('lang');
            if (!lang) {
                addIssue('html-no-lang', '3.1.1', 'critical', 'Page missing lang attribute', null, 'other');
            } else if (lang.length < 2) {
                addIssue('html-invalid-lang', '3.1.1', 'serious', `Invalid lang value: "${lang}"`, null, 'other');
            } else {
                addPass('3.1.1');
            }

            if (!document.title || document.title.trim().length === 0) {
                addIssue('page-no-title', '2.4.2', 'critical', 'Page has no title', null, 'other');
            } else {
                addPass('2.4.2');
            }
        }

        // ========== LISTS (1.3.1) ==========
        // Check for proper list markup
        const lists = document.querySelectorAll('ul, ol, dl');
        lists.forEach(list => {
            totalElements++;
            if (list.tagName === 'DL') {
                const dt = list.querySelectorAll('dt');
                const dd = list.querySelectorAll('dd');
                if (dt.length === 0 || dd.length === 0) {
                    addIssue('dl-missing-dt-dd', '1.3.1', 'moderate', 'Definition list missing dt or dd elements', list, getRegion(list));
                } else {
                    addPass('1.3.1');
                }
            } else {
                const items = list.querySelectorAll(':scope > li');
                if (items.length === 0) {
                    addIssue('list-no-items', '1.3.1', 'moderate', 'List has no li children', list, getRegion(list));
                } else {
                    addPass('1.3.1');
                }
            }
        });

        // ========== FIGURES (1.1.1) ==========
        document.querySelectorAll('figure').forEach(figure => {
            totalElements++;
            const img = figure.querySelector('img');
            const figcaption = figure.querySelector('figcaption');

            if (img && !figcaption && !img.getAttribute('alt')) {
                addIssue('figure-no-caption-no-alt', '1.1.1', 'serious', 'Figure image has no caption or alt text', figure, getRegion(figure));
            } else if (img && img.getAttribute('alt') === '' && !figcaption) {
                addIssue('figure-empty-alt-no-caption', '1.1.1', 'moderate', 'Figure has empty alt and no caption', figure, getRegion(figure));
            } else {
                addPass('1.1.1');
            }
        });

        // ========== DETAILS/SUMMARY (4.1.2) ==========
        document.querySelectorAll('details').forEach(details => {
            totalElements++;
            const summary = details.querySelector(':scope > summary');
            if (!summary) {
                addIssue('details-no-summary', '4.1.2', 'critical', 'Details element missing summary', details, getRegion(details));
            } else if (!summary.textContent?.trim()) {
                addIssue('summary-empty', '4.1.2', 'serious', 'Summary element is empty', summary, getRegion(summary));
            } else {
                addPass('4.1.2');
            }
        });

        // ========== DIALOGS/MODALS (4.1.2) ==========
        document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog').forEach(modal => {
            totalElements++;
            const label = modal.getAttribute('aria-label') || modal.getAttribute('aria-labelledby');
            if (!label) {
                addIssue('modal-no-label', '4.1.2', 'critical', 'Modal dialog has no accessible label', modal, getRegion(modal));
            } else {
                addPass('4.1.2');
            }

            // Check for focus trap
            if (window.getComputedStyle(modal).display !== 'none') {
                const focusables = modal.querySelectorAll('button, a, input, select, textarea, [tabindex]');
                if (focusables.length === 0) {
                    addIssue('modal-no-focusable', '2.1.2', 'serious', 'Visible modal has no focusable elements', modal, getRegion(modal));
                }
            }
        });

        // ========== FORM VALIDATION (3.3.1, 3.3.3) ==========
        if (types.forms) {
            document.querySelectorAll('form').forEach(form => {
                totalElements++;
                const requiredFields = form.querySelectorAll('[required], [aria-required="true"]');
                requiredFields.forEach(field => {
                    const errorMsg = form.querySelector(`#${field.getAttribute('aria-describedby')}`);
                    if (field.getAttribute('aria-invalid') === 'true' && !errorMsg) {
                        addIssue('form-error-no-description', '3.3.1', 'serious', 'Invalid field has no error description', field, 'form');
                    }
                });

                // Check for form without submit button
                const submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
                if (!submitBtn) {
                    addIssue('form-no-submit', '3.2.2', 'moderate', 'Form has no submit button', form, 'form');
                }
            });
        }

        // ========== COLOR CONTRAST INDICATORS (1.4.3) ==========
        if (types.colorContrast) {
            // Check for very light or dark text that might have contrast issues
            const textElements = document.querySelectorAll('p, span, a, li, td, th, label, h1, h2, h3, h4, h5, h6');
            let contrastChecked = 0;
            textElements.forEach(el => {
                if (contrastChecked > 20) return; // Limit checks
                const styles = window.getComputedStyle(el);
                const color = styles.color;
                const bg = styles.backgroundColor;

                // Very basic check: warn about light gray text
                if (color && color.includes('rgb')) {
                    const match = color.match(/\d+/g);
                    if (match) {
                        const [r, g, b] = match.map(Number);
                        // Light gray text (might fail contrast)
                        if (r > 150 && g > 150 && b > 150 && r < 200) {
                            totalElements++;
                            contrastChecked++;
                            addIssue('potential-low-contrast', '1.4.3', 'moderate', 'Text may have insufficient contrast (light gray)', el, getRegion(el));
                        }
                    }
                }
            });
        }

        return { issues, totalElements, criteriaResults };
    }, pageUrl, elementTypes);

    // Enrich issues with WCAG criterion info (can't do this inside page.evaluate)
    const { issues, totalElements, criteriaResults } = result;
    const enrichedIssues = issues.map(issue => ({
        ...issue,
        wcagInfo: WCAG_CRITERIA[issue.criterion] || null
    }));

    return { issues: enrichedIssues, totalElements, criteriaResults };
}

// NVDA Screen Reader Simulation with Tab/Shift+Tab Navigation
async function simulateNVDANavigation(page, pageUrl, maxElements = 50) {
    console.log('[NVDA] 🔊 Starting screen reader simulation...');

    const nvdaFindings = [];
    const visitedElements = new Set();
    let tabCount = 0;

    // Focus at the start of the page
    await page.keyboard.press('Tab');
    await delay(200, 300);

    while (tabCount < maxElements) {
        tabCount++;

        // Get currently focused element info
        const elementInfo = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) {
                return null;
            }

            const tagName = el.tagName.toLowerCase();
            const role = el.getAttribute('role') || '';
            const ariaLabel = el.getAttribute('aria-label') || '';
            const ariaLabelledBy = el.getAttribute('aria-labelledby') || '';
            const ariaDescribedBy = el.getAttribute('aria-describedby') || '';
            const title = el.getAttribute('title') || '';
            const text = el.textContent ? el.textContent.trim().substring(0, 100) : '';
            const id = el.id || '';
            const type = el.getAttribute('type') || '';

            // Get className safely
            let className = '';
            if (el.className) {
                className = typeof el.className === 'string'
                    ? el.className
                    : (el.className.baseVal || '');
            }

            // Calculate accessible name
            let accessibleName = ariaLabel;
            if (!accessibleName && ariaLabelledBy) {
                const labelEl = document.getElementById(ariaLabelledBy);
                accessibleName = labelEl ? labelEl.textContent.trim() : '';
            }
            if (!accessibleName) {
                accessibleName = title || text;
            }

            // Check for WCAG issues on this element
            const issues = [];

            // 4.1.2 - Name, Role, Value
            if (!accessibleName && ['a', 'button', 'input', 'select', 'textarea'].includes(tagName)) {
                issues.push({
                    criterion: '4.1.2',
                    severity: 'critical',
                    description: 'Focused element has no accessible name',
                    type: 'nvda-no-accessible-name'
                });
            }

            // 2.4.4 - Link Purpose
            if (tagName === 'a') {
                const linkText = accessibleName.toLowerCase();
                if (['click here', 'here', 'read more', 'more', 'learn more'].includes(linkText)) {
                    issues.push({
                        criterion: '2.4.4',
                        severity: 'serious',
                        description: 'Link text is not descriptive: "' + linkText + '"',
                        type: 'nvda-generic-link-text'
                    });
                }
            }

            // 2.4.7 - Focus Visible
            const styles = window.getComputedStyle(el);
            const hasOutline = styles.outlineStyle !== 'none' && styles.outlineWidth !== '0px';
            const hasBorder = styles.borderStyle !== 'none';
            const hasBoxShadow = styles.boxShadow !== 'none';
            if (!hasOutline && !hasBorder && !hasBoxShadow) {
                issues.push({
                    criterion: '2.4.7',
                    severity: 'serious',
                    description: 'Focus indicator may not be visible',
                    type: 'nvda-focus-not-visible'
                });
            }

            // 1.3.1 - For form fields without labels
            if (['input', 'select', 'textarea'].includes(tagName)) {
                const hasLabel = id && document.querySelector('label[for="' + id + '"]');
                const hasAriaLabel = ariaLabel || ariaLabelledBy;
                if (!hasLabel && !hasAriaLabel && !title) {
                    issues.push({
                        criterion: '1.3.1',
                        severity: 'critical',
                        description: 'Form field has no associated label',
                        type: 'nvda-form-no-label'
                    });
                }
            }

            // ARIA role validation
            if (role) {
                const validRoles = ['button', 'link', 'menuitem', 'tab', 'checkbox', 'radio', 'textbox', 'combobox', 'listbox', 'option', 'menu', 'menubar', 'tablist', 'tabpanel', 'dialog', 'alert', 'alertdialog', 'navigation', 'main', 'banner', 'contentinfo', 'complementary', 'search', 'form', 'region', 'tree', 'treeitem', 'grid', 'gridcell', 'row', 'rowgroup', 'columnheader', 'rowheader', 'presentation', 'none', 'img', 'figure', 'article', 'group', 'separator', 'slider', 'spinbutton', 'switch', 'progressbar', 'scrollbar', 'status', 'timer', 'log', 'marquee', 'tooltip', 'list', 'listitem', 'definition', 'term', 'document', 'application', 'directory', 'note', 'math', 'heading'];
                if (!validRoles.includes(role)) {
                    issues.push({
                        criterion: '4.1.2',
                        severity: 'moderate',
                        description: 'Unknown ARIA role: "' + role + '"',
                        type: 'nvda-invalid-role'
                    });
                }
            }

            // Generate NVDA announcement simulation
            let announcement = '';
            if (tagName === 'a') {
                announcement = accessibleName + ', link';
            } else if (tagName === 'button' || role === 'button') {
                announcement = accessibleName + ', button';
            } else if (tagName === 'input') {
                const inputType = type || 'text';
                if (inputType === 'checkbox') {
                    const checked = el.checked ? 'checked' : 'not checked';
                    announcement = accessibleName + ', checkbox, ' + checked;
                } else if (inputType === 'radio') {
                    const checked = el.checked ? 'selected' : 'not selected';
                    announcement = accessibleName + ', radio button, ' + checked;
                } else {
                    announcement = accessibleName + ', edit, ' + inputType;
                }
            } else if (tagName === 'select') {
                const selectedOption = el.options[el.selectedIndex];
                announcement = accessibleName + ', combo box, ' + (selectedOption ? selectedOption.text : '');
            } else if (role) {
                announcement = accessibleName + ', ' + role;
            } else {
                announcement = accessibleName + ', ' + tagName;
            }

            return {
                tagName,
                role,
                accessibleName,
                announcement: announcement.trim(),
                id,
                className: className.split(' ')[0] || '',
                issues,
                html: el.outerHTML.substring(0, 150)
            };
        });

        if (!elementInfo) {
            console.log('[NVDA] ⚠️ No more focusable elements');
            break;
        }

        // Create unique key for element
        const elementKey = elementInfo.id || elementInfo.className || elementInfo.tagName + tabCount;
        if (visitedElements.has(elementKey)) {
            console.log('[NVDA] 🔄 Returned to start, ending navigation');
            break;
        }
        visitedElements.add(elementKey);

        // Log NVDA announcement
        console.log('[NVDA] 📢 ' + elementInfo.announcement);

        // Collect findings
        nvdaFindings.push({
            tabIndex: tabCount,
            element: elementInfo.tagName,
            role: elementInfo.role,
            accessibleName: elementInfo.accessibleName,
            announcement: elementInfo.announcement,
            issues: elementInfo.issues,
            selector: elementInfo.id ? '#' + elementInfo.id : '.' + elementInfo.className,
            html: elementInfo.html
        });

        // Press Tab to move to next element
        await page.keyboard.press('Tab');
        await delay(150, 250);
    }

    // Collect all issues from navigation
    const allNVDAIssues = nvdaFindings.flatMap(f =>
        f.issues.map(issue => ({
            ...issue,
            element: f.html,
            selector: f.selector,
            page: pageUrl,
            region: 'other',
            nvdaAnnouncement: f.announcement
        }))
    );

    console.log('[NVDA] ✅ Navigation complete: ' + tabCount + ' elements, ' + allNVDAIssues.length + ' issues');

    return {
        findings: nvdaFindings,
        issues: allNVDAIssues,
        totalFocusable: tabCount
    };
}


// Industry-standard WCAG scoring (Refined Enterprise Model)
function calculateIndustryScore(issues, totalElements, criteriaResults) {
    if (issues.length === 0) return 100;

    // 1. Group issues by unique criterion to handle frequency scaling
    const issuesByCriterion = {};
    issues.forEach(issue => {
        if (!issuesByCriterion[issue.criterion]) {
            issuesByCriterion[issue.criterion] = [];
        }
        issuesByCriterion[issue.criterion].push(issue);
    });

    // 2. Calculate weighted penalty with diminishing returns for repeated instances
    // This prevents a single pattern (e.g. 50 missing alt tags on icons) from zeroing the score
    let totalPenalty = 0;

    Object.entries(issuesByCriterion).forEach(([criterion, instances]) => {
        const severity = instances[0].severity || 'moderate';
        const baseWeight = SEVERITY_WEIGHTS[severity] || 5;

        // Use logarithmic scaling for multiple instances of the same issue type
        // Total Penalty per criterion = BaseWeight + (log2(count) * BaseWeight * 0.5)
        const count = instances.length;
        const frequencyMultiplier = 1 + (Math.log2(count) * 0.4);
        const criterionPenalty = baseWeight * frequencyMultiplier;

        totalPenalty += criterionPenalty;
    });

    // 3. Normalize by element density (WAVE/Axe style)
    // We assume an extremely "graceful" max penalty density
    const elementComplexityFactor = Math.max(totalElements / 30, 1);
    const normalizedPenalty = (totalPenalty / elementComplexityFactor) * 0.8;

    // 4. Calculate base score (before bonus/caps)
    let score = 100 - normalizedPenalty;

    // 5. Apply "Real World Usability" modifiers (Maximum Grace Enterprise Standard)
    const uniqueCriticalCriteria = new Set(issues.filter(i => i.severity === 'critical').map(i => i.criterion)).size;

    // Any unique critical criterion takes a very small 2% off the remaining score (down from 5%)
    if (uniqueCriticalCriteria > 0) {
        const debtMultiplier = Math.pow(0.98, uniqueCriticalCriteria);
        score *= debtMultiplier;
    }

    // 6. Criteria compliance bonus (reward for fully passing criteria)
    const testedCriteria = Object.values(criteriaResults).filter(c => c.tested > 0);
    const passedCriteria = testedCriteria.filter(c => c.failed === 0).length;

    if (testedCriteria.length > 0) {
        const complianceRate = passedCriteria / testedCriteria.length;
        // Up to 10 points bonus for passing a high percentage of tested criteria
        const bonus = complianceRate * 10;
        score = Math.min(100, score + bonus);
    }

    // Final result: Minimum 0, Maximum 100
    return Math.round(Math.max(0, score));
}

// ============================================================
// RETRY LOGIC & ERROR HANDLING
// ============================================================

/**
 * Retry a page load with exponential backoff
 * @param {Page} page - Puppeteer page
 * @param {string} url - URL to load
 * @param {number} maxRetries - Maximum retry attempts
 * @returns {Promise<boolean>} Success status
 */
async function retryPageLoad(page, url, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`[Retry] Attempt ${attempt}/${maxRetries} for ${url}`);

            await page.goto(url, {
                waitUntil: 'networkidle2',
                timeout: 45000
            });

            await delay(2000, 3000);
            console.log(`[Retry] ✅ Success on attempt ${attempt}`);
            return true;
        } catch (error) {
            console.log(`[Retry] ⚠️ Attempt ${attempt} failed: ${error.message}`);

            if (attempt < maxRetries) {
                // Exponential backoff: 2s, 4s, 8s
                const waitTime = Math.pow(2, attempt) * 1000;
                console.log(`[Retry] ⏳ Waiting ${waitTime}ms before retry...`);
                await delay(waitTime, waitTime + 500);
            }
        }
    }

    console.log(`[Retry] ❌ Failed after ${maxRetries} attempts`);
    return false;
}

/**
 * Get URLs to crawl using multiple strategies
 * @param {string} baseUrl - Base URL
 * @param {number} maxPages - Maximum pages to crawl
 * @returns {Promise<Array>} Array of URLs to crawl
 */
async function getUrlsToCrawl(baseUrl, maxPages) {
    const urls = [baseUrl]; // Always start with base URL
    const visited = new Set();
    visited.add(baseUrl);

    // Try sitemap first
    console.log('[Crawler] 🗺️  Checking for sitemap...');
    try {
        const sitemapUrls = await getHighPriorityUrls(baseUrl, maxPages - 1);
        if (sitemapUrls && sitemapUrls.length > 0) {
            console.log(`[Crawler] ✅ Found ${sitemapUrls.length} URLs from sitemap`);
            for (const url of sitemapUrls) {
                if (!visited.has(url) && urls.length < maxPages) {
                    urls.push(url);
                    visited.add(url);
                }
            }
            return urls;
        }
    } catch (error) {
        console.log('[Crawler] ⚠️ Sitemap parsing failed:', error.message);
    }

    console.log('[Crawler] 📍 Will use DOM-based discovery during crawl');
    return urls;
}

// Translate issue descriptions based on language preference
function translateIssue(issue, language) {
    if (language !== 'tr') return issue;

    const translations = WCAG_TRANSLATIONS_TR;
    const translatedIssue = { ...issue };

    // Translate issue type
    if (issue.type && translations.issueTypes[issue.type]) {
        translatedIssue.description = translations.issueTypes[issue.type];
    }

    // Translate severity
    if (issue.severity && translations.severities[issue.severity]) {
        translatedIssue.severityLabel = translations.severities[issue.severity];
    }

    // Translate region
    if (issue.region && translations.regions[issue.region]) {
        translatedIssue.regionLabel = translations.regions[issue.region];
    }

    return translatedIssue;
}

// Agentic crawl endpoint
app.post('/api/agentic-crawl', async (req, res) => {
    const {
        url,
        maxPages = 5,
        useVision = true,  // Enable vision-based navigation as fallback
        disabilityGroups = { visual: true, hearing: true, motor: true, cognitive: true },
        elementTypes = { images: true, links: true, buttons: true, forms: true, headings: true, tables: true, iframes: true, media: true, landmarks: true, focusOrder: true, colorContrast: true, language: true },
        strictScoring = true,
        includeRegionAnalysis = true,
        generateRoadmap = true,
        language = 'en'  // Language for issue descriptions (en/tr)
    } = req.body;

    if (!url) return res.status(400).json({ error: 'URL is required' });

    console.log(`\n[Agent] ════════════════════════════════════════`);
    console.log(`[Agent] 🤖 WCAG 2.2 Accessibility Audit`);
    console.log(`[Agent] 📊 Max Pages: ${maxPages}`);
    console.log(`[Agent] 👁️  Vision Mode: ${useVision ? 'ENABLED' : 'Disabled'}`);
    console.log(`[Agent] 🌐 URL: ${url}`);
    console.log(`[Agent] ════════════════════════════════════════\n`);

    const results = {
        baseUrl: url,
        pages: [],
        totalIssues: 0,
        regionBreakdown: {},
        disabilityGroupImpact: {},
        roadmap: [],
    };

    try {
        const browserInstance = await getBrowser();
        const page = await browserInstance.newPage();

        // Use enhanced page setup with anti-detection
        await setupPage(page);

        // Get URLs to crawl (sitemap + DOM discovery)
        const urlQueue = await getUrlsToCrawl(url, maxPages);
        console.log(`[Agent] 📋 URL Queue: ${urlQueue.length} URLs`);

        const visitedPaths = [];
        const visitedUrls = new Set();
        const failedUrls = []; // Track failed URLs
        let allIssues = [];
        let allCriteriaResults = {};
        let totalElementsAll = 0;
        let urlIndex = 0;

        for (let i = 0; i < maxPages && urlIndex < urlQueue.length; i++) {
            const currentUrl = urlQueue[urlIndex];
            urlIndex++;

            console.log(`\n[Agent] ════════════════════════════════════════`);
            console.log(`[Agent] 📖 Page ${i + 1}/${maxPages}: ${currentUrl}`);
            console.log(`[Agent] ════════════════════════════════════════`);

            // Skip if already visited
            if (visitedUrls.has(currentUrl)) {
                console.log(`[Agent] ⏭️  Already visited, skipping...`);
                continue;
            }

            try {
                // Use retry logic for page load
                const loadSuccess = await retryPageLoad(page, currentUrl);

                if (!loadSuccess) {
                    console.log(`[Agent] ❌ Failed to load page after retries`);
                    failedUrls.push({ url: currentUrl, reason: 'Load timeout' });
                    continue;
                }

                // Track visited
                visitedUrls.add(currentUrl);
                visitedPaths.push(new URL(currentUrl).pathname);

                // Dismiss cookie consent on first page
                if (i === 0) {
                    await dismissCookieConsent(page);
                    await delay(500, 1000);
                }


                // Enterprise: Deep scroll with lazy-load detection
                await deepScrollWithLazyLoad(page);

                // Enterprise: Explore interactive elements (menus, accordions, tabs)
                await exploreInteractiveElements(page);

                // Wait for any dynamically loaded content
                await delay(500, 1000);

                console.log(`[Agent] ♿ Running WCAG 2.2 element checks...`);
                const { issues, totalElements, criteriaResults } = await checkAllElements(page, currentUrl, elementTypes);

                // Enterprise: Analyze carousels and swipers
                const carouselResult = await analyzeCarousels(page, currentUrl);

                // Run Enhanced NVDA simulation
                console.log(`[Agent] 🔊 Running Enhanced NVDA simulation...`);
                const nvdaResult = await simulateEnhancedNVDA(page, currentUrl, {
                    maxElements: 100,
                    testLandmarks: true,
                    testHeadings: true,
                    testLinks: true,
                    testForms: true
                });

                // Combine all issues: element checks + carousels + NVDA
                const combinedIssues = [...issues, ...carouselResult.issues, ...nvdaResult.issues];

                // Merge criteria results
                Object.entries(criteriaResults).forEach(([criterion, data]) => {
                    if (!allCriteriaResults[criterion]) {
                        allCriteriaResults[criterion] = { tested: 0, passed: 0, failed: 0 };
                    }
                    allCriteriaResults[criterion].tested += data.tested;
                    allCriteriaResults[criterion].passed += data.passed;
                    allCriteriaResults[criterion].failed += data.failed;
                });

                totalElementsAll += totalElements;

                // Enrich all issues with WCAG criterion info
                const enrichedIssues = combinedIssues.map(issue => ({
                    ...issue,
                    wcagInfo: WCAG_CRITERIA[issue.criterion] || null
                }));

                // Filter by disability groups
                const filteredIssues = enrichedIssues.filter(issue => {
                    const groups = criteriaToGroups[issue.criterion] || [];
                    if (groups.length === 0) return true;
                    return groups.some(g => disabilityGroups[g]);
                }).map(issue => translateIssue(issue, language)); // Apply translations

                const pageScore = calculateIndustryScore(filteredIssues, totalElements, criteriaResults);

                const critical = filteredIssues.filter(i => i.severity === 'critical').length;
                const serious = filteredIssues.filter(i => i.severity === 'serious').length;
                const moderate = filteredIssues.filter(i => i.severity === 'moderate').length;
                const minor = filteredIssues.filter(i => i.severity === 'minor').length;

                console.log(`[Agent] 📊 Score: ${pageScore}/100 | Critical: ${critical} | Serious: ${serious} | Moderate: ${moderate}`);

                console.log(`[Agent] 📸 Capturing annotated screenshot...`);
                const annotatedScreenshot = await captureAnnotatedScreenshot(page, filteredIssues, {
                    fullPage: false,
                    showLabels: true
                });

                const title = await page.title();
                const html = await page.content();

                results.pages.push({
                    url: currentUrl,
                    title,
                    screenshot: `data:image/png;base64,${annotatedScreenshot}`,
                    issues: filteredIssues,
                    issueCount: filteredIssues.length,
                    score: pageScore,
                    totalElements,
                    totalFocusable: nvdaResult.totalFocusable,
                    nvdaFindings: {
                        tabNavigation: nvdaResult.tabNavigation,
                        landmarkNavigation: nvdaResult.landmarkNavigation,
                        headingNavigation: nvdaResult.headingNavigation,
                        linkNavigation: nvdaResult.linkNavigation,
                        formNavigation: nvdaResult.formNavigation,
                        ariaLiveRegions: nvdaResult.ariaLiveRegions
                    },
                    carouselsFound: carouselResult.count,
                    breakdown: { critical, serious, moderate, minor },
                    html: html.substring(0, 30000),
                });

                allIssues = [...allIssues, ...filteredIssues];
                results.totalIssues += filteredIssues.length;

                // Hybrid Link Discovery: DOM first, vision fallback
                // Add discovered links to queue if we haven't reached maxPages
                if (urlQueue.length < maxPages * 2) { // Allow queue to grow up to 2x maxPages
                    console.log(`[Agent] 🔍 Finding more pages to crawl...`);

                    const discovery = await hybridLinkDiscovery(
                        page,
                        new URL(url).hostname,
                        visitedPaths,
                        useVision
                    );

                    if (discovery.links.length > 0) {
                        // Add unvisited links to queue
                        const newLinks = discovery.links
                            .filter(l => !visitedUrls.has(l.href) && !urlQueue.includes(l.href))
                            .map(l => l.href);

                        if (newLinks.length > 0) {
                            urlQueue.push(...newLinks.slice(0, 5)); // Add up to 5 new links
                            const methodLabel = discovery.method === 'vision' ? '👁️ Vision' : '🔗 DOM';
                            console.log(`[Agent] ➡️  Added ${newLinks.length} URLs to queue [${methodLabel}]`);
                        }
                    }
                }

            } catch (err) {
                console.log(`[Agent] ⚠️ Page Error: ${err.message}`);
                failedUrls.push({ url: currentUrl, reason: err.message });
                // Continue with next URL in queue
            }

            await delay(1500, 2500);
        }

        await page.close();

        // Add failed URLs to results
        results.failedUrls = failedUrls;
        if (failedUrls.length > 0) {
            console.log(`\n[Agent] ⚠️  ${failedUrls.length} URLs failed to load:`);
            failedUrls.forEach(f => console.log(`  - ${f.url}: ${f.reason}`));
        }

        // Overall score
        const overallScore = calculateIndustryScore(allIssues, totalElementsAll, allCriteriaResults);

        // Region breakdown
        if (includeRegionAnalysis) {
            ['header', 'navigation', 'main', 'footer', 'form', 'other'].forEach(region => {
                const regionIssues = allIssues.filter(i => i.region === region);
                results.regionBreakdown[region] = {
                    count: regionIssues.length,
                    critical: regionIssues.filter(i => i.severity === 'critical').length,
                    serious: regionIssues.filter(i => i.severity === 'serious').length,
                };
            });
        }

        // Disability group impact
        Object.keys(disabilityGroups).forEach(group => {
            const groupIssues = allIssues.filter(issue => {
                const groups = criteriaToGroups[issue.criterion] || [];
                return groups.includes(group);
            });
            results.disabilityGroupImpact[group] = {
                issueCount: groupIssues.length,
                criticalCount: groupIssues.filter(i => i.severity === 'critical').length,
            };
        });

        // Generate roadmap
        if (generateRoadmap) {
            const issuesByType = {};
            allIssues.forEach(issue => {
                if (!issuesByType[issue.type]) {
                    issuesByType[issue.type] = { count: 0, severity: issue.severity, criterion: issue.criterion, desc: issue.description };
                }
                issuesByType[issue.type].count++;
            });

            results.roadmap = Object.entries(issuesByType)
                .map(([type, data]) => ({
                    priority: data.severity === 'critical' ? 1 : data.severity === 'serious' ? 2 : data.severity === 'moderate' ? 3 : 4,
                    title: type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    description: data.desc,
                    criterion: data.criterion,
                    severity: data.severity,
                    issueCount: data.count,
                    estimatedEffort: data.count > 10 ? 'high' : data.count > 3 ? 'medium' : 'low',
                }))
                .sort((a, b) => a.priority - b.priority || b.issueCount - a.issueCount);
        }

        // Criteria compliance summary
        const passedCriteria = Object.entries(allCriteriaResults)
            .filter(([_, v]) => v.failed === 0 && v.tested > 0)
            .map(([k, _]) => k);
        const failedCriteria = Object.entries(allCriteriaResults)
            .filter(([_, v]) => v.failed > 0)
            .map(([k, _]) => k);

        results.summary = {
            pagesScanned: results.pages.length,
            totalIssues: results.totalIssues,
            totalElements: totalElementsAll,
            overallScore,
            critical: allIssues.filter(i => i.severity === 'critical').length,
            serious: allIssues.filter(i => i.severity === 'serious').length,
            moderate: allIssues.filter(i => i.severity === 'moderate').length,
            minor: allIssues.filter(i => i.severity === 'minor').length,
            passedCriteria,
            failedCriteria,
            criteriaCompliance: `${passedCriteria.length}/${passedCriteria.length + failedCriteria.length}`,
        };

        // Group issues by type for easier display
        const groupedIssues = {};
        allIssues.forEach(issue => {
            const key = issue.type || issue.criterion;
            if (!groupedIssues[key]) {
                groupedIssues[key] = {
                    type: key,
                    title: key.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    criterion: issue.criterion,
                    severity: issue.severity,
                    description: issue.description,
                    count: 0,
                    instances: []
                };
            }
            groupedIssues[key].count++;
            if (groupedIssues[key].instances.length < 5) {
                groupedIssues[key].instances.push({
                    element: issue.element,
                    selector: issue.selector,
                    page: issue.page,
                    region: issue.region
                });
            }
        });

        // Sort groups by severity and count
        results.groupedIssues = Object.values(groupedIssues)
            .sort((a, b) => {
                const severityOrder = { critical: 0, serious: 1, moderate: 2, minor: 3 };
                const aSev = severityOrder[a.severity] ?? 4;
                const bSev = severityOrder[b.severity] ?? 4;
                if (aSev !== bSev) return aSev - bSev;
                return b.count - a.count;
            });

        console.log(`\n[Agent] ════════════════════════════════════════`);
        console.log(`[Agent] ✅ Audit Complete!`);
        console.log(`[Agent] 📊 Overall Score: ${overallScore}/100`);
        console.log(`[Agent] 🔴 Critical: ${results.summary.critical} | 🟠 Serious: ${results.summary.serious}`);
        console.log(`[Agent] 🟡 Moderate: ${results.summary.moderate} | 🟢 Minor: ${results.summary.minor}`);
        console.log(`[Agent] 📋 Criteria: ${results.summary.criteriaCompliance} passing`);
        console.log(`[Agent] ════════════════════════════════════════\n`);

        res.json(results);

    } catch (error) {
        console.error(`[Agent] Fatal:`, error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/deep-crawl', (req, res) => {
    req.url = '/api/agentic-crawl';
    app.handle(req, res);
});

app.post('/api/fetch-page', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL required' });

    try {
        const b = await getBrowser();
        const p = await b.newPage();
        await p.setViewport({ width: 1920, height: 1080 });
        await p.goto(url, { waitUntil: 'networkidle2', timeout: 25000 });
        await delay(1000);

        const html = await p.content();
        const screenshot = await p.screenshot({ encoding: 'base64' });
        const { issues } = await checkAllElements(p, url, { images: true, links: true, buttons: true, forms: true, headings: true, tables: true, iframes: true, media: true, landmarks: true, focusOrder: true, colorContrast: true, language: true });
        await p.close();

        res.json({ success: true, html, screenshot: `data:image/png;base64,${screenshot}`, elementIssues: issues });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ============================================================
// EXPORT ENDPOINTS
// ============================================================

// Export scan results as JSON
app.post('/api/export/json', async (req, res) => {
    try {
        const { results, options } = req.body;

        if (!results) {
            return res.status(400).json({ error: 'Scan results required' });
        }

        const exportData = exportJSON(results, options);
        const { filename, content } = saveJSONToFile(exportData);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(content);
    } catch (error) {
        console.error('[Export] JSON error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Export scan results as HTML
app.post('/api/export/html', async (req, res) => {
    try {
        const { results, options } = req.body;

        if (!results) {
            return res.status(400).json({ error: 'Scan results required' });
        }

        const htmlContent = exportHTML(results, options);
        const filename = `wcag-report-${new Date().toISOString().split('T')[0]}.html`;

        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(htmlContent);
    } catch (error) {
        console.error('[Export] HTML error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Export scan results as PDF
app.post('/api/export/pdf', async (req, res) => {
    try {
        const { results, options } = req.body;

        if (!results) {
            return res.status(400).json({ error: 'Scan results required' });
        }

        const browserInstance = await getBrowser();
        const page = await browserInstance.newPage();

        const pdfBuffer = await exportPDF(results, page, options);
        const filename = `wcag-report-${new Date().toISOString().split('T')[0]}.pdf`;

        await page.close();

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(pdfBuffer);
    } catch (error) {
        console.error('[Export] PDF error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

process.on('SIGINT', async () => { if (browser) await browser.close(); process.exit(0); });

app.listen(PORT, () => {
    console.log(`\n[Server] 🚀 WCAG Audit Server on http://localhost:${PORT}`);
    console.log(`[Server] 📊 Industry-standard scoring (axe-core + WAVE)\n`);
});
