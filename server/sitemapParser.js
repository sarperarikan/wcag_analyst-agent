// Sitemap Parser Module
// Fetches and parses sitemap.xml files to discover URLs

/**
 * Parse sitemap.xml and extract URLs
 * @param {string} baseUrl - Base URL of the website
 * @returns {Array} Array of URLs with priorities
 */
export async function parseSitemap(baseUrl) {
    const sitemapUrls = [
        `${baseUrl}/sitemap.xml`,
        `${baseUrl}/sitemap_index.xml`,
        `${baseUrl}/sitemap-index.xml`,
        `${baseUrl}/sitemap1.xml`
    ];

    console.log('[Sitemap] 🗺️  Searching for sitemap...');

    for (const sitemapUrl of sitemapUrls) {
        try {
            const response = await fetch(sitemapUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; AccessiMind-WCAG-Bot/1.0)'
                }
            });

            if (!response.ok) continue;

            const xml = await response.text();
            console.log(`[Sitemap] ✅ Found sitemap at ${sitemapUrl}`);

            // Check if it's a sitemap index
            if (xml.includes('<sitemapindex')) {
                return await parseSitemapIndex(xml, baseUrl);
            }

            // Parse regular sitemap
            return parseSitemapXML(xml, baseUrl);
        } catch (error) {
            // Continue to next sitemap URL
            continue;
        }
    }

    console.log('[Sitemap] ⚠️  No sitemap found');
    return [];
}

/**
 * Parse sitemap index and fetch all sitemaps
 */
async function parseSitemapIndex(xml, baseUrl) {
    const sitemapRegex = /<(?:[^\s>]*?:)?loc[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?loc>/gi;
    const sitemapUrls = [];
    let match;

    while ((match = sitemapRegex.exec(xml)) !== null) {
        sitemapUrls.push(match[1]);
    }

    console.log(`[Sitemap] 📚 Found ${sitemapUrls.length} sitemaps in index`);

    const allUrls = [];
    for (const sitemapUrl of sitemapUrls.slice(0, 5)) { // Limit to 5 sitemaps
        try {
            const response = await fetch(sitemapUrl);
            if (!response.ok) continue;

            const sitemapXml = await response.text();
            const urls = parseSitemapXML(sitemapXml, baseUrl);
            allUrls.push(...urls);
        } catch (error) {
            console.log(`[Sitemap] ⚠️  Failed to fetch ${sitemapUrl}`);
        }
    }

    return allUrls;
}

/**
 * Parse sitemap XML and extract URLs with priorities
 */
function parseSitemapXML(xml, baseUrl) {
    const urlPattern = /<(?:[^\s>]*?:)?url[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?url>/gi;
    const urls = [];
    let match;

    while ((match = urlPattern.exec(xml)) !== null) {
        const urlBlock = match[1];

        // Extract loc
        const locMatch = urlBlock.match(/<(?:[^\s>]*?:)?loc[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?loc>/i);
        if (!locMatch) continue;

        let urlValue = locMatch[1].trim();
        if (urlValue.startsWith('<![CDATA[')) {
            urlValue = urlValue.substring(9, urlValue.length - 3);
        }

        // Extract priority (default 0.5)
        const priorityMatch = urlBlock.match(/<(?:[^\s>]*?:)?priority[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?priority>/i);
        const priority = priorityMatch ? parseFloat(priorityMatch[1]) : 0.5;

        // Extract changefreq
        const changefreqMatch = urlBlock.match(/<(?:[^\s>]*?:)?changefreq[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?changefreq>/i);
        const changefreq = changefreqMatch ? changefreqMatch[1].trim() : 'monthly';

        // Extract lastmod
        const lastmodMatch = urlBlock.match(/<(?:[^\s>]*?:)?lastmod[\s>]([\s\S]*?)<\/(?:[^\s>]*?:)?lastmod>/i);
        const lastmod = lastmodMatch ? lastmodMatch[1].trim() : null;

        // Only include URLs from the same domain
        try {
            const urlObj = new URL(url);
            const baseUrlObj = new URL(baseUrl);

            if (urlObj.hostname === baseUrlObj.hostname) {
                urls.push({
                    url: urlValue,
                    priority,
                    changefreq,
                    lastmod,
                    pathname: urlObj.pathname
                });
            }
        } catch (e) {
            // Invalid URL, skip
        }
    }

    // Sort by priority (highest first)
    urls.sort((a, b) => b.priority - a.priority);

    console.log(`[Sitemap] 📄 Extracted ${urls.length} URLs`);
    return urls;
}

/**
 * Get high-priority URLs from sitemap
 * @param {string} baseUrl - Base URL
 * @param {number} maxUrls - Maximum URLs to return
 * @returns {Array} Array of high-priority URLs
 */
export async function getHighPriorityUrls(baseUrl, maxUrls = 20) {
    const sitemapUrls = await parseSitemap(baseUrl);

    if (sitemapUrls.length === 0) {
        return [];
    }

    // Filter and prioritize
    const prioritized = sitemapUrls
        .filter(item => {
            // Exclude common non-content pages
            const path = item.pathname.toLowerCase();
            return !path.includes('/tag/') &&
                !path.includes('/category/') &&
                !path.includes('/author/') &&
                !path.includes('/page/') &&
                !path.match(/\d{4}\/\d{2}\/\d{2}/); // Date-based URLs
        })
        .slice(0, maxUrls);

    console.log(`[Sitemap] 🎯 Selected ${prioritized.length} high-priority URLs`);
    return prioritized.map(item => item.url);
}

export default {
    parseSitemap,
    getHighPriorityUrls
};
