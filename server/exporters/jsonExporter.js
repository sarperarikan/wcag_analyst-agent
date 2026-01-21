// JSON Export Module
// Generates comprehensive JSON reports with full scan metadata

import { WCAG_CRITERIA } from '../wcagCriteria.js';

/**
 * Export scan results as comprehensive JSON
 * @param {Object} results - Scan results from agentic-crawl
 * @param {Object} options - Export options
 * @returns {Object} Formatted JSON export
 */
export function exportJSON(results, options = {}) {
    const {
        includeMetadata = true,
        includeScreenshots = true,
        includeHTML = false,
        includeNVDAFindings = true
    } = options;

    const exportData = {
        version: '1.0.0',
        exportDate: new Date().toISOString(),
        scan: {
            baseUrl: results.baseUrl,
            timestamp: new Date().toISOString(),
            pagesScanned: results.pages?.length || 0,
            totalIssues: results.totalIssues || 0,
            overallScore: results.summary?.overallScore || 0
        }
    };

    // Add metadata if requested
    if (includeMetadata) {
        exportData.metadata = {
            tool: 'AccessiMind AI WCAG Analyst',
            wcagVersion: '2.2',
            conformanceLevel: 'AA',
            scanDuration: calculateScanDuration(results),
            settings: {
                maxPages: results.pages?.length || 0,
                visionEnabled: true,
                disabilityGroups: results.summary?.disabilityGroups || {
                    visual: true,
                    hearing: true,
                    motor: true,
                    cognitive: true
                }
            }
        };
    }

    // Summary statistics
    exportData.summary = {
        overallScore: results.summary?.overallScore || 0,
        totalIssues: results.totalIssues || 0,
        issuesByseverity: {
            critical: results.summary?.critical || 0,
            serious: results.summary?.serious || 0,
            moderate: results.summary?.moderate || 0,
            minor: results.summary?.minor || 0
        },
        criteriaCompliance: {
            passed: results.summary?.passedCriteria || [],
            failed: results.summary?.failedCriteria || [],
            total: (results.summary?.passedCriteria?.length || 0) + (results.summary?.failedCriteria?.length || 0),
            passRate: calculatePassRate(results.summary)
        },
        pagesScanned: results.pages?.length || 0,
        totalElements: results.summary?.totalElements || 0
    };

    // Region breakdown
    if (results.regionBreakdown) {
        exportData.regionAnalysis = Object.entries(results.regionBreakdown).map(([region, data]) => ({
            region,
            issueCount: data.count || 0,
            critical: data.critical || 0,
            serious: data.serious || 0
        }));
    }

    // Disability group impact
    if (results.disabilityGroupImpact) {
        exportData.disabilityImpact = Object.entries(results.disabilityGroupImpact).map(([group, data]) => ({
            group,
            issueCount: data.issueCount || 0,
            criticalCount: data.criticalCount || 0,
            affectedCriteria: getAffectedCriteria(results, group)
        }));
    }

    // Remediation roadmap
    if (results.roadmap) {
        exportData.roadmap = results.roadmap.map(item => ({
            priority: item.priority,
            title: item.title,
            description: item.description,
            criterion: item.criterion,
            severity: item.severity,
            issueCount: item.issueCount,
            estimatedEffort: item.estimatedEffort,
            wcagInfo: WCAG_CRITERIA[item.criterion] || null
        }));
    }

    // Grouped issues with WCAG details
    if (results.groupedIssues) {
        exportData.groupedIssues = results.groupedIssues.map(group => ({
            type: group.type,
            title: group.title,
            criterion: group.criterion,
            severity: group.severity,
            description: group.description,
            count: group.count,
            instances: group.instances,
            wcagInfo: WCAG_CRITERIA[group.criterion] || null
        }));
    }

    // Page-by-page details
    exportData.pages = results.pages?.map(page => {
        const pageData = {
            url: page.url,
            title: page.title,
            score: page.score,
            issueCount: page.issueCount,
            breakdown: page.breakdown,
            totalElements: page.totalElements,
            totalFocusable: page.totalFocusable,
            carouselsFound: page.carouselsFound
        };

        // Add screenshot if requested
        if (includeScreenshots && page.screenshot) {
            pageData.screenshot = page.screenshot;
        }

        // Add HTML if requested
        if (includeHTML && page.html) {
            pageData.html = page.html;
        }

        // Add NVDA findings if requested
        if (includeNVDAFindings && page.nvdaFindings) {
            pageData.nvdaFindings = page.nvdaFindings;
        }

        // Add issues with enhanced details
        pageData.issues = page.issues?.map(issue => enhanceIssue(issue)) || [];

        return pageData;
    }) || [];

    return exportData;
}

/**
 * Enhance issue with WCAG criterion details
 */
function enhanceIssue(issue) {
    const wcagInfo = WCAG_CRITERIA[issue.criterion];

    return {
        type: issue.type,
        criterion: issue.criterion,
        severity: issue.severity,
        description: issue.description,
        element: issue.element,
        selector: issue.selector,
        page: issue.page,
        region: issue.region,
        wcag: wcagInfo ? {
            name: wcagInfo.name,
            level: wcagInfo.level,
            principle: wcagInfo.principle,
            guideline: wcagInfo.guideline,
            description: wcagInfo.description,
            howToFix: wcagInfo.howToFix,
            affectedGroups: wcagInfo.affectedGroups,
            techniques: wcagInfo.techniques,
            examples: wcagInfo.examples
        } : null
    };
}

/**
 * Calculate scan duration from results
 */
function calculateScanDuration(results) {
    // Estimate based on pages scanned (rough estimate)
    const pagesScanned = results.pages?.length || 0;
    const avgTimePerPage = 15; // seconds
    return pagesScanned * avgTimePerPage;
}

/**
 * Calculate pass rate from summary
 */
function calculatePassRate(summary) {
    if (!summary) return 0;
    const passed = summary.passedCriteria?.length || 0;
    const failed = summary.failedCriteria?.length || 0;
    const total = passed + failed;
    return total > 0 ? Math.round((passed / total) * 100) : 0;
}

/**
 * Get affected criteria for a disability group
 */
function getAffectedCriteria(results, group) {
    const criteria = new Set();

    results.pages?.forEach(page => {
        page.issues?.forEach(issue => {
            const wcagInfo = WCAG_CRITERIA[issue.criterion];
            if (wcagInfo && wcagInfo.affectedGroups?.includes(group)) {
                criteria.add(issue.criterion);
            }
        });
    });

    return Array.from(criteria);
}

/**
 * Save JSON to file
 */
export function saveJSONToFile(data, filename = 'wcag-report.json') {
    const jsonString = JSON.stringify(data, null, 2);
    return {
        filename,
        content: jsonString,
        size: Buffer.byteLength(jsonString, 'utf8')
    };
}
