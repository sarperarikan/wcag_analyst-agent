// Enhanced NVDA Screen Reader Simulation
// Simulates advanced screen reader navigation patterns

/**
 * Enhanced NVDA simulation with landmark navigation
 * @param {Page} page - Puppeteer page
 * @param {string} pageUrl - Current page URL
 * @param {Object} options - Simulation options
 * @returns {Object} NVDA findings and issues
 */
export async function simulateEnhancedNVDA(page, pageUrl, options = {}) {
    const {
        maxElements = 200,
        testLandmarks = true,
        testHeadings = true,
        testLinks = true,
        testForms = true,
        testARIALive = true
    } = options;

    console.log('[NVDA] 🔊 Starting enhanced screen reader simulation...');

    const results = {
        tabNavigation: [],
        landmarkNavigation: [],
        headingNavigation: [],
        linkNavigation: [],
        formNavigation: [],
        ariaLiveRegions: [],
        issues: [],
        totalFocusable: 0
    };

    // 1. Tab Navigation (existing functionality)
    if (maxElements > 0) {
        const tabResults = await simulateTabNavigation(page, pageUrl, maxElements);
        results.tabNavigation = tabResults.findings;
        results.issues.push(...tabResults.issues);
        results.totalFocusable = tabResults.totalFocusable;
    }

    // 2. Landmark Navigation (D key)
    if (testLandmarks) {
        const landmarkResults = await simulateLandmarkNavigation(page, pageUrl);
        results.landmarkNavigation = landmarkResults.landmarks;
        results.issues.push(...landmarkResults.issues);
    }

    // 3. Heading Navigation (H key)
    if (testHeadings) {
        const headingResults = await simulateHeadingNavigation(page, pageUrl);
        results.headingNavigation = headingResults.headings;
        results.issues.push(...headingResults.issues);
    }

    // 4. Link Navigation (K key)
    if (testLinks) {
        const linkResults = await simulateLinkNavigation(page, pageUrl);
        results.linkNavigation = linkResults.links;
        results.issues.push(...linkResults.issues);
    }

    // 5. Form Navigation (F key)
    if (testForms) {
        const formResults = await simulateFormNavigation(page, pageUrl);
        results.formNavigation = formResults.forms;
        results.issues.push(...formResults.issues);
    }

    // 6. ARIA Live Regions
    if (testARIALive) {
        const liveResults = await testARIALiveRegions(page, pageUrl);
        results.ariaLiveRegions = liveResults.regions;
        results.issues.push(...liveResults.issues);
    }

    console.log(`[NVDA] ✅ Enhanced simulation complete: ${results.issues.length} issues found`);
    return results;
}

/**
 * Simulate Tab navigation (existing functionality enhanced)
 */
async function simulateTabNavigation(page, pageUrl, maxElements) {
    const findings = [];
    const visitedElements = new Set();
    const issues = [];
    let tabCount = 0;

    await page.keyboard.press('Tab');
    await delay(200, 300);

    while (tabCount < maxElements) {
        tabCount++;

        const elementInfo = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return null;

            const tagName = el.tagName.toLowerCase();
            const role = el.getAttribute('role') || '';
            const ariaLabel = el.getAttribute('aria-label') || '';
            const text = el.textContent?.trim().substring(0, 100) || '';
            const id = el.id || '';
            const type = el.getAttribute('type') || '';

            let className = '';
            if (el.className) {
                className = typeof el.className === 'string'
                    ? el.className
                    : (el.className.baseVal || '');
            }

            // Calculate accessible name
            let accessibleName = ariaLabel;
            if (!accessibleName) {
                const labelledBy = el.getAttribute('aria-labelledby');
                if (labelledBy) {
                    const labelEl = document.getElementById(labelledBy);
                    accessibleName = labelEl?.textContent?.trim() || '';
                }
            }
            if (!accessibleName) {
                accessibleName = el.getAttribute('title') || text;
            }

            // Check for issues
            const elementIssues = [];

            // Missing accessible name
            if (!accessibleName && ['a', 'button', 'input', 'select', 'textarea'].includes(tagName)) {
                elementIssues.push({
                    criterion: '4.1.2',
                    severity: 'critical',
                    description: 'Focused element has no accessible name',
                    type: 'nvda-no-accessible-name'
                });
            }

            // Generic link text
            if (tagName === 'a') {
                const linkText = accessibleName.toLowerCase();
                if (['click here', 'here', 'read more', 'more', 'learn more'].includes(linkText)) {
                    elementIssues.push({
                        criterion: '2.4.4',
                        severity: 'serious',
                        description: `Link text is not descriptive: "${linkText}"`,
                        type: 'nvda-generic-link-text'
                    });
                }
            }

            // Focus visibility
            const styles = window.getComputedStyle(el);
            const hasOutline = styles.outlineStyle !== 'none' && styles.outlineWidth !== '0px';
            const hasBorder = styles.borderStyle !== 'none';
            const hasBoxShadow = styles.boxShadow !== 'none';
            if (!hasOutline && !hasBorder && !hasBoxShadow) {
                elementIssues.push({
                    criterion: '2.4.7',
                    severity: 'serious',
                    description: 'Focus indicator may not be visible',
                    type: 'nvda-focus-not-visible'
                });
            }

            // Form field without label
            if (['input', 'select', 'textarea'].includes(tagName)) {
                const hasLabel = id && document.querySelector(`label[for="${id}"]`);
                const hasAriaLabel = ariaLabel || el.getAttribute('aria-labelledby');
                if (!hasLabel && !hasAriaLabel && !el.getAttribute('title')) {
                    elementIssues.push({
                        criterion: '1.3.1',
                        severity: 'critical',
                        description: 'Form field has no associated label',
                        type: 'nvda-form-no-label'
                    });
                }
            }

            return {
                tagName,
                role,
                accessibleName,
                id,
                className: className.split(' ')[0] || '',
                issues: elementIssues,
                html: el.outerHTML.substring(0, 150)
            };
        });

        if (!elementInfo) break;

        const elementKey = elementInfo.id || elementInfo.className || elementInfo.tagName + tabCount;
        if (visitedElements.has(elementKey)) {
            console.log('[NVDA] 🔄 Returned to start, ending tab navigation');
            break;
        }
        visitedElements.add(elementKey);

        findings.push({
            tabIndex: tabCount,
            element: elementInfo.tagName,
            role: elementInfo.role,
            accessibleName: elementInfo.accessibleName,
            issues: elementInfo.issues,
            selector: elementInfo.id ? `#${elementInfo.id}` : `.${elementInfo.className}`,
            html: elementInfo.html
        });

        // Collect issues
        elementInfo.issues.forEach(issue => {
            issues.push({
                ...issue,
                element: elementInfo.html,
                selector: elementInfo.id ? `#${elementInfo.id}` : `.${elementInfo.className}`,
                page: pageUrl,
                region: 'other'
            });
        });

        await page.keyboard.press('Tab');
        await delay(150, 250);
    }

    return { findings, issues, totalFocusable: tabCount };
}

/**
 * Simulate landmark navigation (D key in NVDA)
 */
async function simulateLandmarkNavigation(page, pageUrl) {
    console.log('[NVDA] 🏛️  Testing landmark navigation...');

    const result = await page.evaluate((url) => {
        const landmarks = [];
        const issues = [];

        // Find all landmarks
        const landmarkSelectors = [
            { selector: 'header, [role="banner"]', name: 'banner' },
            { selector: 'nav, [role="navigation"]', name: 'navigation' },
            { selector: 'main, [role="main"]', name: 'main' },
            { selector: 'aside, [role="complementary"]', name: 'complementary' },
            { selector: 'footer, [role="contentinfo"]', name: 'contentinfo' },
            { selector: '[role="search"]', name: 'search' },
            { selector: '[role="form"]', name: 'form' },
            { selector: '[role="region"][aria-labelledby], [role="region"][aria-label]', name: 'region' }
        ];

        landmarkSelectors.forEach(({ selector, name }) => {
            const elements = document.querySelectorAll(selector);
            elements.forEach((el, index) => {
                const ariaLabel = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '';
                const id = el.id || '';

                landmarks.push({
                    type: name,
                    label: ariaLabel,
                    selector: id ? `#${id}` : selector,
                    hasLabel: !!ariaLabel
                });

                // Check for missing labels on multiple landmarks of same type
                if (elements.length > 1 && !ariaLabel) {
                    issues.push({
                        criterion: '2.4.1',
                        severity: 'moderate',
                        description: `Multiple ${name} landmarks without unique labels`,
                        type: 'nvda-landmark-no-label',
                        element: el.outerHTML.substring(0, 150),
                        selector: id ? `#${id}` : selector,
                        page: url,
                        region: name
                    });
                }
            });
        });

        // Check for missing main landmark
        if (!document.querySelector('main, [role="main"]')) {
            issues.push({
                criterion: '1.3.1',
                severity: 'critical',
                description: 'Page has no main landmark',
                type: 'nvda-no-main-landmark',
                page: url,
                region: 'other'
            });
        }

        return { landmarks, issues };
    }, pageUrl);

    console.log(`[NVDA] Found ${result.landmarks.length} landmarks`);
    return result;
}

/**
 * Simulate heading navigation (H key in NVDA)
 */
async function simulateHeadingNavigation(page, pageUrl) {
    console.log('[NVDA] 📋 Testing heading navigation...');

    const result = await page.evaluate((url) => {
        const headings = [];
        const issues = [];

        const headingElements = document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]');
        let previousLevel = 0;

        headingElements.forEach((heading, index) => {
            const level = heading.tagName ? parseInt(heading.tagName.charAt(1)) :
                parseInt(heading.getAttribute('aria-level') || '1');
            const text = heading.textContent?.trim() || '';
            const id = heading.id || '';

            headings.push({
                level,
                text: text.substring(0, 100),
                selector: id ? `#${id}` : `${heading.tagName.toLowerCase()}:nth-of-type(${index + 1})`
            });

            // Check for empty headings
            if (!text) {
                issues.push({
                    criterion: '2.4.6',
                    severity: 'serious',
                    description: 'Heading is empty',
                    type: 'nvda-empty-heading',
                    element: heading.outerHTML.substring(0, 150),
                    selector: id ? `#${id}` : heading.tagName.toLowerCase(),
                    page: url,
                    region: 'other'
                });
            }

            // Check for skipped heading levels
            if (previousLevel > 0 && level > previousLevel + 1) {
                issues.push({
                    criterion: '1.3.1',
                    severity: 'moderate',
                    description: `Heading level skipped from H${previousLevel} to H${level}`,
                    type: 'nvda-heading-skip',
                    element: heading.outerHTML.substring(0, 150),
                    selector: id ? `#${id}` : heading.tagName.toLowerCase(),
                    page: url,
                    region: 'other'
                });
            }

            previousLevel = level;
        });

        // Check for missing H1
        if (!document.querySelector('h1, [role="heading"][aria-level="1"]')) {
            issues.push({
                criterion: '2.4.6',
                severity: 'serious',
                description: 'Page has no H1 heading',
                type: 'nvda-no-h1',
                page: url,
                region: 'other'
            });
        }

        return { headings, issues };
    }, pageUrl);

    console.log(`[NVDA] Found ${result.headings.length} headings`);
    return result;
}

/**
 * Simulate link navigation (K key in NVDA)
 */
async function simulateLinkNavigation(page, pageUrl) {
    console.log('[NVDA] 🔗 Testing link navigation...');

    const result = await page.evaluate((url) => {
        const links = [];
        const issues = [];

        const linkElements = document.querySelectorAll('a[href]');

        linkElements.forEach((link, index) => {
            const href = link.href;
            const text = link.textContent?.trim() || '';
            const ariaLabel = link.getAttribute('aria-label') || '';
            const title = link.getAttribute('title') || '';
            const id = link.id || '';

            const accessibleName = ariaLabel || title || text;

            links.push({
                text: accessibleName.substring(0, 100),
                href,
                selector: id ? `#${id}` : `a:nth-of-type(${index + 1})`
            });

            // Check for links without text
            if (!accessibleName) {
                issues.push({
                    criterion: '2.4.4',
                    severity: 'critical',
                    description: 'Link has no accessible text',
                    type: 'nvda-link-no-text',
                    element: link.outerHTML.substring(0, 150),
                    selector: id ? `#${id}` : 'a',
                    page: url,
                    region: 'other'
                });
            }
        });

        return { links, issues };
    }, pageUrl);

    console.log(`[NVDA] Found ${result.links.length} links`);
    return result;
}

/**
 * Simulate form navigation (F key in NVDA)
 */
async function simulateFormNavigation(page, pageUrl) {
    console.log('[NVDA] 📝 Testing form navigation...');

    const result = await page.evaluate((url) => {
        const forms = [];
        const issues = [];

        const formElements = document.querySelectorAll('input, select, textarea, button');

        formElements.forEach((field, index) => {
            const tagName = field.tagName.toLowerCase();
            const type = field.getAttribute('type') || 'text';
            const id = field.id || '';
            const name = field.getAttribute('name') || '';
            const ariaLabel = field.getAttribute('aria-label') || '';

            // Find associated label
            let label = '';
            if (id) {
                const labelEl = document.querySelector(`label[for="${id}"]`);
                label = labelEl?.textContent?.trim() || '';
            }

            const accessibleName = ariaLabel || label || field.getAttribute('placeholder') || '';

            forms.push({
                type: `${tagName}${type !== 'text' ? `[${type}]` : ''}`,
                label: accessibleName.substring(0, 100),
                name,
                selector: id ? `#${id}` : `${tagName}:nth-of-type(${index + 1})`
            });

            // Check for form fields without labels
            if (['input', 'select', 'textarea'].includes(tagName) && !accessibleName) {
                issues.push({
                    criterion: '3.3.2',
                    severity: 'critical',
                    description: 'Form field has no label',
                    type: 'nvda-form-field-no-label',
                    element: field.outerHTML.substring(0, 150),
                    selector: id ? `#${id}` : tagName,
                    page: url,
                    region: 'form'
                });
            }
        });

        return { forms, issues };
    }, pageUrl);

    console.log(`[NVDA] Found ${result.forms.length} form fields`);
    return result;
}

/**
 * Test ARIA live regions
 */
async function testARIALiveRegions(page, pageUrl) {
    console.log('[NVDA] 📢 Testing ARIA live regions...');

    const result = await page.evaluate((url) => {
        const regions = [];
        const issues = [];

        const liveElements = document.querySelectorAll('[aria-live], [role="status"], [role="alert"], [role="log"]');

        liveElements.forEach((el, index) => {
            const ariaLive = el.getAttribute('aria-live') ||
                (el.getAttribute('role') === 'alert' ? 'assertive' : 'polite');
            const ariaAtomic = el.getAttribute('aria-atomic') || 'false';
            const id = el.id || '';

            regions.push({
                politeness: ariaLive,
                atomic: ariaAtomic,
                role: el.getAttribute('role') || 'live region',
                selector: id ? `#${id}` : `[aria-live]:nth-of-type(${index + 1})`
            });

            // Check for live regions without proper labels
            if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
                issues.push({
                    criterion: '4.1.3',
                    severity: 'moderate',
                    description: 'ARIA live region has no accessible label',
                    type: 'nvda-live-region-no-label',
                    element: el.outerHTML.substring(0, 150),
                    selector: id ? `#${id}` : '[aria-live]',
                    page: url,
                    region: 'other'
                });
            }
        });

        return { regions, issues };
    }, pageUrl);

    console.log(`[NVDA] Found ${result.regions.length} ARIA live regions`);
    return result;
}

function delay(min, max) {
    return new Promise(r => setTimeout(r, Math.floor(Math.random() * (max - min + 1)) + min));
}

export default simulateEnhancedNVDA;
