// Screenshot Annotation Module
// Captures and annotates screenshots with highlighted accessibility issues

/**
 * Capture annotated screenshot with highlighted issues
 * @param {Page} page - Puppeteer page
 * @param {Array} issues - Array of issues with selectors
 * @param {Object} options - Annotation options
 * @returns {Promise<string>} Base64 encoded screenshot
 */
export async function captureAnnotatedScreenshot(page, issues, options = {}) {
    const {
        fullPage = false,
        shouldHighlight = true,
        showLabels = true,
        cropToIssues = false
    } = options;

    if (!shouldHighlight || issues.length === 0) {
        // Return regular screenshot if no highlighting needed
        return await page.screenshot({ encoding: 'base64', fullPage });
    }

    try {
        // Inject highlighting styles and draw overlays
        await injectHighlightStyles(page);
        const highlightedElements = await highlightIssues(page, issues, showLabels);

        // Capture screenshot
        const screenshot = await page.screenshot({
            encoding: 'base64',
            fullPage
        });

        // Clean up highlights
        await removeHighlights(page);

        return screenshot;
    } catch (error) {
        console.log('[Screenshot] ⚠️ Annotation failed:', error.message);
        // Fallback to regular screenshot
        return await page.screenshot({ encoding: 'base64', fullPage });
    }
}

/**
 * Inject CSS styles for highlighting
 */
async function injectHighlightStyles(page) {
    await page.evaluate(() => {
        if (document.getElementById('wcag-highlight-styles')) return;

        const style = document.createElement('style');
        style.id = 'wcag-highlight-styles';
        style.textContent = `
            .wcag-highlight {
                position: relative !important;
                outline-offset: 2px !important;
                z-index: 999999 !important;
            }
            .wcag-highlight-critical {
                outline: 3px solid #dc2626 !important;
                box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.2) !important;
            }
            .wcag-highlight-serious {
                outline: 3px solid #f59e0b !important;
                box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.2) !important;
            }
            .wcag-highlight-moderate {
                outline: 3px solid #3b82f6 !important;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2) !important;
            }
            .wcag-highlight-minor {
                outline: 2px solid #6b7280 !important;
                box-shadow: 0 0 0 2px rgba(107, 114, 128, 0.2) !important;
            }
            .wcag-label {
                position: absolute !important;
                top: -30px !important;
                left: 0 !important;
                background: #1f2937 !important;
                color: white !important;
                padding: 4px 8px !important;
                border-radius: 4px !important;
                font-size: 12px !important;
                font-family: monospace !important;
                font-weight: bold !important;
                z-index: 1000000 !important;
                white-space: nowrap !important;
                pointer-events: none !important;
            }
            .wcag-label-critical {
                background: #dc2626 !important;
            }
            .wcag-label-serious {
                background: #f59e0b !important;
            }
            .wcag-label-moderate {
                background: #3b82f6 !important;
            }
            .wcag-label-minor {
                background: #6b7280 !important;
            }
        `;
        document.head.appendChild(style);
    });
}

/**
 * Highlight issues on the page
 */
async function highlightIssues(page, issues, showLabels) {
    return await page.evaluate((issuesData, labels) => {
        const highlighted = [];

        issuesData.forEach((issue, index) => {
            if (!issue.selector) return;

            try {
                // Try to find element by selector
                let element = null;

                // Try CSS selector first
                if (issue.selector) {
                    element = document.querySelector(issue.selector);
                }

                // Fallback to XPath if CSS selector fails
                if (!element && issue.xpath) {
                    const result = document.evaluate(
                        issue.xpath,
                        document,
                        null,
                        XPathResult.FIRST_ORDERED_NODE_TYPE,
                        null
                    );
                    element = result.singleNodeValue;
                }

                if (!element) return;

                // Add highlight class
                element.classList.add('wcag-highlight');
                element.classList.add(`wcag-highlight-${issue.severity}`);

                // Add label if requested
                if (labels) {
                    const label = document.createElement('div');
                    label.className = `wcag-label wcag-label-${issue.severity}`;
                    label.textContent = `${issue.criterion} #${index + 1}`;
                    label.style.position = 'absolute';

                    // Position label above element
                    const rect = element.getBoundingClientRect();
                    label.style.top = `${rect.top + window.scrollY - 30}px`;
                    label.style.left = `${rect.left + window.scrollX}px`;

                    document.body.appendChild(label);
                    highlighted.push({ element, label });
                } else {
                    highlighted.push({ element, label: null });
                }
            } catch (e) {
                console.log('Failed to highlight:', issue.selector, e.message);
            }
        });

        return highlighted.length;
    }, issues, showLabels);
}

/**
 * Remove all highlights from the page
 */
async function removeHighlights(page) {
    await page.evaluate(() => {
        // Remove highlight classes
        document.querySelectorAll('.wcag-highlight').forEach(el => {
            el.classList.remove('wcag-highlight');
            el.classList.remove('wcag-highlight-critical');
            el.classList.remove('wcag-highlight-serious');
            el.classList.remove('wcag-highlight-moderate');
            el.classList.remove('wcag-highlight-minor');
        });

        // Remove labels
        document.querySelectorAll('.wcag-label').forEach(label => {
            label.remove();
        });

        // Remove styles
        const styles = document.getElementById('wcag-highlight-styles');
        if (styles) styles.remove();
    });
}

/**
 * Capture element-focused screenshot
 * Crops screenshot to show only the problematic element with context
 */
export async function captureElementScreenshot(page, selector, padding = 20) {
    try {
        const element = await page.$(selector);
        if (!element) {
            console.log('[Screenshot] Element not found:', selector);
            return null;
        }

        // Get element bounding box
        const box = await element.boundingBox();
        if (!box) {
            console.log('[Screenshot] Could not get element bounds');
            return null;
        }

        // Add padding
        const clip = {
            x: Math.max(0, box.x - padding),
            y: Math.max(0, box.y - padding),
            width: box.width + (padding * 2),
            height: box.height + (padding * 2)
        };

        // Capture cropped screenshot
        const screenshot = await page.screenshot({
            encoding: 'base64',
            clip
        });

        return screenshot;
    } catch (error) {
        console.log('[Screenshot] Element capture failed:', error.message);
        return null;
    }
}

/**
 * Generate comparison screenshots (before/after fix)
 */
export async function generateComparisonScreenshots(page, issues) {
    const comparisons = [];

    for (const issue of issues.slice(0, 5)) { // Limit to 5 comparisons
        if (!issue.selector) continue;

        try {
            // Capture "before" (with issue highlighted)
            await highlightIssues(page, [issue], true);
            const before = await captureElementScreenshot(page, issue.selector);
            await removeHighlights(page);

            if (before) {
                comparisons.push({
                    issue: issue.description,
                    criterion: issue.criterion,
                    severity: issue.severity,
                    selector: issue.selector,
                    before,
                    // "after" would be generated after fix is applied
                    after: null
                });
            }
        } catch (error) {
            console.log('[Screenshot] Comparison failed:', error.message);
        }
    }

    return comparisons;
}

/**
 * Create annotated screenshot with issue markers
 * Uses canvas overlay for precise positioning
 */
export async function createAnnotatedScreenshotWithCanvas(page, issues) {
    try {
        // Take base screenshot
        const baseScreenshot = await page.screenshot({
            encoding: 'base64',
            fullPage: false
        });

        // Get element positions
        const positions = await page.evaluate((issuesData) => {
            return issuesData.map(issue => {
                if (!issue.selector) return null;

                try {
                    const el = document.querySelector(issue.selector);
                    if (!el) return null;

                    const rect = el.getBoundingClientRect();
                    return {
                        x: rect.left,
                        y: rect.top,
                        width: rect.width,
                        height: rect.height,
                        severity: issue.severity,
                        criterion: issue.criterion
                    };
                } catch (e) {
                    return null;
                }
            }).filter(p => p !== null);
        }, issues);

        // Return both screenshot and positions for client-side rendering
        return {
            screenshot: baseScreenshot,
            markers: positions
        };
    } catch (error) {
        console.log('[Screenshot] Canvas annotation failed:', error.message);
        return null;
    }
}

export default {
    captureAnnotatedScreenshot,
    captureElementScreenshot,
    generateComparisonScreenshots,
    createAnnotatedScreenshotWithCanvas
};
