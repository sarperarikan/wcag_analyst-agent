// HTML Export Module
// Generates professional, interactive HTML reports

import { WCAG_CRITERIA } from '../wcagCriteria.js';

/**
 * Generate professional HTML report
 * @param {Object} results - Scan results
 * @param {Object} options - Export options
 * @returns {string} Complete HTML document
 */
export function exportHTML(results, options = {}) {
    const {
        includeScreenshots = true,
        includeCharts = true,
        theme = 'light'
    } = options;

    const summary = results.summary || {};
    const pages = results.pages || [];
    const groupedIssues = results.groupedIssues || [];
    const roadmap = results.roadmap || [];

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WCAG 2.2 Accessibility Audit Report - ${results.baseUrl}</title>
    ${getStyles(theme)}
</head>
<body>
    <div class="container">
        ${generateHeader(results)}
        ${generateExecutiveSummary(summary, results)}
        ${includeCharts ? generateCharts(summary, results) : ''}
        ${generateIssuesByPage(pages, includeScreenshots)}
        ${generateGroupedIssues(groupedIssues)}
        ${generateRemediationRoadmap(roadmap)}
        ${generateCriteriaCompliance(summary)}
        ${generateFooter()}
    </div>
    ${getScripts()}
</body>
</html>`;
}

/**
 * Generate CSS styles
 */
function getStyles(theme) {
    return `<style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        :root {
            --primary: #0066cc;
            --success: #10b981;
            --warning: #f59e0b;
            --error: #ef4444;
            --critical: #dc2626;
            --bg: #ffffff;
            --text: #1f2937;
            --border: #e5e7eb;
            --card-bg: #f9fafb;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: var(--text);
            background: var(--bg);
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
        }

        header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 3rem 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }

        header h1 {
            font-size: 2.5rem;
            margin-bottom: 0.5rem;
        }

        header p {
            font-size: 1.1rem;
            opacity: 0.9;
        }

        .meta-info {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-top: 1.5rem;
        }

        .meta-item {
            background: rgba(255,255,255,0.1);
            padding: 1rem;
            border-radius: 8px;
        }

        .meta-item strong {
            display: block;
            font-size: 0.875rem;
            opacity: 0.8;
            margin-bottom: 0.25rem;
        }

        .meta-item span {
            font-size: 1.25rem;
            font-weight: 600;
        }

        section {
            background: white;
            border-radius: 12px;
            padding: 2rem;
            margin-bottom: 2rem;
            box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        h2 {
            font-size: 1.875rem;
            margin-bottom: 1.5rem;
            color: var(--primary);
            border-bottom: 3px solid var(--primary);
            padding-bottom: 0.5rem;
        }

        h3 {
            font-size: 1.5rem;
            margin: 1.5rem 0 1rem;
            color: var(--text);
        }

        .score-card {
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            padding: 2rem;
            background: var(--card-bg);
            border-radius: 12px;
            margin-bottom: 2rem;
        }

        .score-circle {
            width: 200px;
            height: 200px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 4rem;
            font-weight: 700;
            margin-bottom: 1rem;
            position: relative;
        }

        .score-circle::before {
            content: '';
            position: absolute;
            inset: -10px;
            border-radius: 50%;
            padding: 10px;
            background: linear-gradient(135deg, var(--score-color) 0%, var(--score-color-dark) 100%);
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask-composite: exclude;
        }

        .score-label {
            font-size: 1.25rem;
            color: #6b7280;
            font-weight: 500;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1.5rem;
            margin: 2rem 0;
        }

        .stat-card {
            padding: 1.5rem;
            border-radius: 8px;
            border-left: 4px solid;
        }

        .stat-card.critical {
            background: #fef2f2;
            border-color: var(--critical);
        }

        .stat-card.serious {
            background: #fff7ed;
            border-color: var(--warning);
        }

        .stat-card.moderate {
            background: #fefce8;
            border-color: #eab308;
        }

        .stat-card.minor {
            background: #f0fdf4;
            border-color: var(--success);
        }

        .stat-card h4 {
            font-size: 0.875rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 0.5rem;
            opacity: 0.7;
        }

        .stat-card .value {
            font-size: 2.5rem;
            font-weight: 700;
        }

        .issue-group {
            border: 1px solid var(--border);
            border-radius: 8px;
            margin-bottom: 1rem;
            overflow: hidden;
        }

        .issue-header {
            padding: 1rem 1.5rem;
            background: var(--card-bg);
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
            transition: background 0.2s;
        }

        .issue-header:hover {
            background: #f3f4f6;
        }

        .issue-title {
            font-weight: 600;
            font-size: 1.125rem;
        }

        .issue-badge {
            display: inline-block;
            padding: 0.25rem 0.75rem;
            border-radius: 999px;
            font-size: 0.875rem;
            font-weight: 600;
            margin-left: 0.5rem;
        }

        .badge-critical {
            background: #fee2e2;
            color: #991b1b;
        }

        .badge-serious {
            background: #fed7aa;
            color: #9a3412;
        }

        .badge-moderate {
            background: #fef3c7;
            color: #92400e;
        }

        .issue-count {
            background: var(--primary);
            color: white;
            padding: 0.25rem 0.75rem;
            border-radius: 999px;
            font-weight: 600;
        }

        .issue-body {
            padding: 1.5rem;
            border-top: 1px solid var(--border);
            display: none;
        }

        .issue-body.expanded {
            display: block;
        }

        .wcag-info {
            background: #eff6ff;
            border-left: 4px solid var(--primary);
            padding: 1rem;
            border-radius: 4px;
            margin-bottom: 1rem;
        }

        .wcag-info h4 {
            color: var(--primary);
            margin-bottom: 0.5rem;
        }

        .fix-steps {
            background: #f0fdf4;
            border-left: 4px solid var(--success);
            padding: 1rem;
            border-radius: 4px;
            margin-top: 1rem;
        }

        .fix-steps h4 {
            color: var(--success);
            margin-bottom: 0.5rem;
        }

        .fix-steps ol {
            margin-left: 1.5rem;
        }

        .code-example {
            background: #1f2937;
            color: #f9fafb;
            padding: 1rem;
            border-radius: 4px;
            overflow-x: auto;
            margin: 1rem 0;
            font-family: 'Courier New', monospace;
            font-size: 0.875rem;
        }

        .code-example .bad {
            color: #fca5a5;
        }

        .code-example .good {
            color: #86efac;
        }

        .instance-list {
            margin-top: 1rem;
        }

        .instance-item {
            background: var(--card-bg);
            padding: 1rem;
            border-radius: 4px;
            margin-bottom: 0.5rem;
            font-size: 0.875rem;
        }

        .instance-item code {
            background: #e5e7eb;
            padding: 0.125rem 0.375rem;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
        }

        .roadmap-item {
            display: flex;
            gap: 1.5rem;
            padding: 1.5rem;
            border: 1px solid var(--border);
            border-radius: 8px;
            margin-bottom: 1rem;
        }

        .priority-badge {
            flex-shrink: 0;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 1.5rem;
            color: white;
        }

        .priority-1 {
            background: var(--critical);
        }

        .priority-2 {
            background: var(--warning);
        }

        .priority-3 {
            background: #3b82f6;
        }

        .roadmap-content {
            flex: 1;
        }

        .roadmap-content h4 {
            font-size: 1.125rem;
            margin-bottom: 0.5rem;
        }

        .roadmap-meta {
            display: flex;
            gap: 1rem;
            margin-top: 0.5rem;
            font-size: 0.875rem;
            color: #6b7280;
        }

        .criteria-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
            gap: 1rem;
        }

        .criterion-card {
            padding: 1rem;
            border-radius: 8px;
            border: 2px solid;
        }

        .criterion-card.passed {
            background: #f0fdf4;
            border-color: var(--success);
        }

        .criterion-card.failed {
            background: #fef2f2;
            border-color: var(--error);
        }

        .criterion-card h4 {
            font-size: 0.875rem;
            margin-bottom: 0.25rem;
        }

        .criterion-card p {
            font-size: 0.75rem;
            opacity: 0.8;
        }

        .screenshot {
            max-width: 100%;
            border-radius: 8px;
            margin: 1rem 0;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        footer {
            text-align: center;
            padding: 2rem;
            color: #6b7280;
            font-size: 0.875rem;
        }

        @media print {
            body {
                background: white;
            }
            .container {
                max-width: 100%;
                padding: 0;
            }
            section {
                break-inside: avoid;
                box-shadow: none;
                border: 1px solid var(--border);
            }
            .issue-body {
                display: block !important;
            }
        }

        @media (max-width: 768px) {
            .container {
                padding: 1rem;
            }
            header h1 {
                font-size: 1.875rem;
            }
            .stats-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>`;
}

/**
 * Generate header section
 */
function generateHeader(results) {
    const date = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    return `
    <header>
        <h1>🔍 WCAG 2.2 Accessibility Audit Report</h1>
        <p>${escapeHtml(results.baseUrl)}</p>
        <div class="meta-info">
            <div class="meta-item">
                <strong>Report Date</strong>
                <span>${date}</span>
            </div>
            <div class="meta-item">
                <strong>Pages Scanned</strong>
                <span>${results.pages?.length || 0}</span>
            </div>
            <div class="meta-item">
                <strong>Total Issues</strong>
                <span>${results.totalIssues || 0}</span>
            </div>
            <div class="meta-item">
                <strong>WCAG Level</strong>
                <span>AA</span>
            </div>
        </div>
    </header>`;
}

/**
 * Generate executive summary
 */
function generateExecutiveSummary(summary, results) {
    const score = summary.overallScore || 0;
    const scoreColor = getScoreColor(score);
    const scoreLabel = getScoreLabel(score);

    return `
    <section>
        <h2>📊 Executive Summary</h2>
        <div class="score-card" style="--score-color: ${scoreColor}; --score-color-dark: ${darkenColor(scoreColor)};">
            <div class="score-circle">${score}</div>
            <div class="score-label">${scoreLabel}</div>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card critical">
                <h4>Critical Issues</h4>
                <div class="value">${summary.critical || 0}</div>
            </div>
            <div class="stat-card serious">
                <h4>Serious Issues</h4>
                <div class="value">${summary.serious || 0}</div>
            </div>
            <div class="stat-card moderate">
                <h4>Moderate Issues</h4>
                <div class="value">${summary.moderate || 0}</div>
            </div>
            <div class="stat-card minor">
                <h4>Minor Issues</h4>
                <div class="value">${summary.minor || 0}</div>
            </div>
        </div>

        <p style="margin-top: 2rem; font-size: 1.125rem; line-height: 1.8;">
            This accessibility audit analyzed <strong>${results.pages?.length || 0} pages</strong> 
            and identified <strong>${results.totalIssues || 0} accessibility issues</strong>. 
            The site achieved an overall score of <strong>${score}/100</strong>, 
            with <strong>${summary.passedCriteria?.length || 0} out of ${(summary.passedCriteria?.length || 0) + (summary.failedCriteria?.length || 0)} 
            WCAG 2.2 criteria</strong> passing.
        </p>
    </section>`;
}

/**
 * Generate charts section
 */
function generateCharts(summary, results) {
    // Simple text-based visualization for now
    // In a real implementation, you'd use Chart.js or similar
    return `
    <section>
        <h2>📈 Issue Distribution</h2>
        <div style="margin: 2rem 0;">
            <h3>By Severity</h3>
            ${generateBarChart([
        { label: 'Critical', value: summary.critical || 0, color: '#dc2626' },
        { label: 'Serious', value: summary.serious || 0, color: '#f59e0b' },
        { label: 'Moderate', value: summary.moderate || 0, color: '#eab308' },
        { label: 'Minor', value: summary.minor || 0, color: '#10b981' }
    ])}
        </div>
    </section>`;
}

/**
 * Generate simple bar chart
 */
function generateBarChart(data) {
    const max = Math.max(...data.map(d => d.value), 1);

    return `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
        ${data.map(item => `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <div style="width: 100px; font-weight: 600;">${item.label}</div>
                <div style="flex: 1; background: #f3f4f6; border-radius: 4px; height: 30px; position: relative;">
                    <div style="background: ${item.color}; height: 100%; width: ${(item.value / max) * 100}%; border-radius: 4px; display: flex; align-items: center; padding: 0 0.5rem; color: white; font-weight: 600; min-width: 40px;">
                        ${item.value}
                    </div>
                </div>
            </div>
        `).join('')}
    </div>`;
}

/**
 * Generate issues by page section
 */
function generateIssuesByPage(pages, includeScreenshots) {
    if (!pages || pages.length === 0) return '';

    return `
    <section>
        <h2>📄 Issues by Page</h2>
        ${pages.map((page, index) => `
            <div class="issue-group">
                <div class="issue-header" onclick="toggleSection('page-${index}')">
                    <div>
                        <span class="issue-title">${escapeHtml(page.title || page.url)}</span>
                        <span class="issue-badge badge-${getSeverityClass(page.breakdown)}">
                            Score: ${page.score}/100
                        </span>
                    </div>
                    <span class="issue-count">${page.issueCount} issues</span>
                </div>
                <div class="issue-body" id="page-${index}">
                    <p><strong>URL:</strong> <a href="${escapeHtml(page.url)}" target="_blank">${escapeHtml(page.url)}</a></p>
                    <p><strong>Elements Analyzed:</strong> ${page.totalElements || 0}</p>
                    <p><strong>Focusable Elements:</strong> ${page.totalFocusable || 0}</p>
                    
                    ${includeScreenshots && page.screenshot ? `
                        <img src="${page.screenshot}" alt="Screenshot of ${escapeHtml(page.title)}" class="screenshot">
                    ` : ''}
                    
                    <div class="stats-grid" style="margin-top: 1rem;">
                        <div class="stat-card critical">
                            <h4>Critical</h4>
                            <div class="value">${page.breakdown?.critical || 0}</div>
                        </div>
                        <div class="stat-card serious">
                            <h4>Serious</h4>
                            <div class="value">${page.breakdown?.serious || 0}</div>
                        </div>
                        <div class="stat-card moderate">
                            <h4>Moderate</h4>
                            <div class="value">${page.breakdown?.moderate || 0}</div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('')}
    </section>`;
}

/**
 * Generate grouped issues section
 */
function generateGroupedIssues(groupedIssues) {
    if (!groupedIssues || groupedIssues.length === 0) return '';

    return `
    <section>
        <h2>🔍 Detailed Issues</h2>
        <p style="margin-bottom: 1.5rem;">Issues are grouped by type. Click on each group to see details and remediation guidance.</p>
        ${groupedIssues.map((group, index) => {
        const wcagInfo = WCAG_CRITERIA[group.criterion];
        return `
            <div class="issue-group">
                <div class="issue-header" onclick="toggleSection('issue-${index}')">
                    <div>
                        <span class="issue-title">${escapeHtml(group.title)}</span>
                        <span class="issue-badge badge-${group.severity}">${group.severity}</span>
                        <span class="issue-badge" style="background: #e0e7ff; color: #3730a3;">
                            WCAG ${group.criterion}
                        </span>
                    </div>
                    <span class="issue-count">${group.count} instances</span>
                </div>
                <div class="issue-body" id="issue-${index}">
                    ${wcagInfo ? `
                        <div class="wcag-info">
                            <h4>${wcagInfo.name} (${wcagInfo.level})</h4>
                            <p><strong>Guideline:</strong> ${wcagInfo.guideline}</p>
                            <p>${wcagInfo.description}</p>
                            <p><strong>Affected Groups:</strong> ${wcagInfo.affectedGroups?.join(', ') || 'N/A'}</p>
                        </div>
                        
                        <div class="fix-steps">
                            <h4>✅ How to Fix</h4>
                            <div>${formatHowToFix(wcagInfo.howToFix)}</div>
                        </div>
                        
                        ${wcagInfo.examples ? `
                            <div style="margin-top: 1rem;">
                                <h4>Code Examples</h4>
                                <div class="code-example">
                                    <div class="bad">❌ Bad: ${escapeHtml(wcagInfo.examples.bad)}</div>
                                    <div class="good" style="margin-top: 0.5rem;">✅ Good: ${escapeHtml(wcagInfo.examples.good)}</div>
                                </div>
                            </div>
                        ` : ''}
                    ` : ''}
                    
                    <div class="instance-list">
                        <h4>Affected Elements (showing up to 5):</h4>
                        ${group.instances?.slice(0, 5).map(instance => `
                            <div class="instance-item">
                                <div><strong>Selector:</strong> <code>${escapeHtml(instance.selector || 'N/A')}</code></div>
                                <div><strong>Page:</strong> ${escapeHtml(instance.page || 'N/A')}</div>
                                <div><strong>Region:</strong> ${instance.region || 'N/A'}</div>
                            </div>
                        `).join('') || '<p>No instance details available</p>'}
                        ${group.count > 5 ? `<p style="margin-top: 0.5rem; font-style: italic;">... and ${group.count - 5} more instances</p>` : ''}
                    </div>
                </div>
            </div>
        `}).join('')}
    </section>`;
}

/**
 * Generate remediation roadmap
 */
function generateRemediationRoadmap(roadmap) {
    if (!roadmap || roadmap.length === 0) return '';

    return `
    <section>
        <h2>🛠️ Remediation Roadmap</h2>
        <p style="margin-bottom: 1.5rem;">Prioritized action items to improve accessibility. Start with Priority 1 (Critical) issues.</p>
        ${roadmap.slice(0, 10).map(item => `
            <div class="roadmap-item">
                <div class="priority-badge priority-${item.priority}">
                    ${item.priority}
                </div>
                <div class="roadmap-content">
                    <h4>${escapeHtml(item.title)}</h4>
                    <p>${escapeHtml(item.description)}</p>
                    <div class="roadmap-meta">
                        <span><strong>WCAG:</strong> ${item.criterion}</span>
                        <span><strong>Severity:</strong> ${item.severity}</span>
                        <span><strong>Instances:</strong> ${item.issueCount}</span>
                        <span><strong>Effort:</strong> ${item.estimatedEffort}</span>
                    </div>
                </div>
            </div>
        `).join('')}
    </section>`;
}

/**
 * Generate criteria compliance section
 */
function generateCriteriaCompliance(summary) {
    const passed = summary.passedCriteria || [];
    const failed = summary.failedCriteria || [];

    return `
    <section>
        <h2>✓ WCAG Criteria Compliance</h2>
        
        <h3 style="color: var(--success);">Passed Criteria (${passed.length})</h3>
        <div class="criteria-grid">
            ${passed.map(criterion => {
        const info = WCAG_CRITERIA[criterion];
        return info ? `
                    <div class="criterion-card passed">
                        <h4>${criterion} - ${info.name}</h4>
                        <p>${info.level} - ${info.principle}</p>
                    </div>
                ` : '';
    }).join('')}
        </div>
        
        <h3 style="color: var(--error); margin-top: 2rem;">Failed Criteria (${failed.length})</h3>
        <div class="criteria-grid">
            ${failed.map(criterion => {
        const info = WCAG_CRITERIA[criterion];
        return info ? `
                    <div class="criterion-card failed">
                        <h4>${criterion} - ${info.name}</h4>
                        <p>${info.level} - ${info.principle}</p>
                    </div>
                ` : '';
    }).join('')}
        </div>
    </section>`;
}

/**
 * Generate footer
 */
function generateFooter() {
    return `
    <footer>
        <p>Generated by <strong>AccessiMind AI WCAG Analyst</strong></p>
        <p>WCAG 2.2 Level AA Compliance Report</p>
        <p>${new Date().toISOString()}</p>
    </footer>`;
}

/**
 * Generate interactive scripts
 */
function getScripts() {
    return `
    <script>
        function toggleSection(id) {
            const element = document.getElementById(id);
            if (element) {
                element.classList.toggle('expanded');
            }
        }
        
        // Auto-expand first few issues
        window.addEventListener('DOMContentLoaded', () => {
            const firstIssues = document.querySelectorAll('.issue-body');
            firstIssues.forEach((el, i) => {
                if (i < 3) el.classList.add('expanded');
            });
        });
    </script>`;
}

/**
 * Helper functions
 */
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

function getScoreColor(score) {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#3b82f6';
    if (score >= 40) return '#f59e0b';
    return '#ef4444';
}

function getScoreLabel(score) {
    if (score >= 80) return 'Good Accessibility';
    if (score >= 60) return 'Needs Improvement';
    if (score >= 40) return 'Poor Accessibility';
    return 'Critical Issues';
}

function darkenColor(color) {
    // Simple color darkening
    return color.replace(/[0-9a-f]{2}/gi, match => {
        const val = parseInt(match, 16);
        return Math.max(0, val - 30).toString(16).padStart(2, '0');
    });
}

function getSeverityClass(breakdown) {
    if (!breakdown) return 'moderate';
    if (breakdown.critical > 0) return 'critical';
    if (breakdown.serious > 0) return 'serious';
    return 'moderate';
}

function formatHowToFix(text) {
    if (!text) return '';
    // Convert numbered list to HTML
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.every(l => /^\d+\./.test(l.trim()))) {
        return '<ol>' + lines.map(l => `<li>${escapeHtml(l.replace(/^\d+\.\s*/, ''))}</li>`).join('') + '</ol>';
    }
    return '<p>' + escapeHtml(text) + '</p>';
}

export default exportHTML;
