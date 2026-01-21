// Accessibility Expert Agent
import { ollamaClient } from '../services/ollamaClient';
import { SYSTEM_PROMPT, ANALYSIS_PROMPT, QUICK_SCAN_PROMPT, JIRA_FIX_PROMPT } from './prompts';
import { getCriterionById } from './wcagCriteria';
import type { AccessibilityReport, AccessibilityIssue, CategoryScore, WCAGLevel, IssueSeverity } from '../types';

interface AnalysisResult {
    overallScore: number;
    summary: string;
    categoryScores: {
        perceivable: { score: number; issues: number; passed: number };
        operable: { score: number; issues: number; passed: number };
        understandable: { score: number; issues: number; passed: number };
        robust: { score: number; issues: number; passed: number };
    };
    issues: Array<{
        criterion: string;
        severity: string;
        description: string;
        element?: string;
        selector?: string;
        recommendation: string;
        codeSnippet?: string;
    }>;
    passedCriteria: string[];
    recommendations: string[];
}

export class AccessibilityExpertAgent {
    private model: string;
    private onProgress?: (status: string, progress: number) => void;

    constructor(model: string, onProgress?: (status: string, progress: number) => void) {
        this.model = model;
        this.onProgress = onProgress;
    }

    private updateProgress(status: string, progress: number) {
        this.onProgress?.(status, progress);
    }

    async fetchPageContent(url: string): Promise<string> {
        this.updateProgress('Fetching page content...', 10);

        // Try local Puppeteer proxy first (best quality, bypasses bot detection)
        try {
            this.updateProgress('Connecting to browser proxy...', 12);

            const response = await fetch('http://localhost:3001/api/fetch-page', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url }),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success && data.html && data.html.length > 100) {
                    this.updateProgress('Page content retrieved via browser', 20);
                    return data.html;
                }
            }
        } catch (error) {
            console.warn('Local proxy not available, trying CORS proxies...', error);
        }

        // Fallback to CORS proxies
        this.updateProgress('Trying alternate fetch methods...', 15);

        const corsProxies = [
            (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
            (u: string) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
            (u: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
        ];

        let lastError: Error | null = null;

        for (let i = 0; i < corsProxies.length; i++) {
            const proxyUrl = corsProxies[i](url);
            this.updateProgress(`Fetching via proxy ${i + 1}/${corsProxies.length}...`, 15 + (i * 2));

            try {
                const response = await fetch(proxyUrl, {
                    headers: {
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    },
                });

                if (response.ok) {
                    const html = await response.text();
                    if (html && html.length > 100 && !html.includes('Access Denied')) {
                        this.updateProgress('Page content retrieved', 20);
                        return html;
                    }
                }
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));
                console.warn(`Proxy ${i + 1} failed:`, error);
            }
        }

        throw new Error(
            `Unable to fetch page content. Please ensure the proxy server is running (npm run dev). ` +
            `Error: ${lastError?.message || 'All fetch methods failed'}`
        );
    }

    async analyzeUrl(url: string, targetLevel: WCAGLevel = 'AA'): Promise<AccessibilityReport> {
        const startTime = Date.now();

        try {
            // Step 1: Fetch page content
            const htmlContent = await this.fetchPageContent(url);

            // Step 2: Prepare analysis
            this.updateProgress('Preparing AI analysis...', 30);

            const prompt = ANALYSIS_PROMPT(url, htmlContent, targetLevel);

            // Step 3: Run AI analysis
            this.updateProgress('AI expert analyzing content...', 40);

            const response = await ollamaClient.generate({
                model: this.model,
                prompt: prompt,
                system: SYSTEM_PROMPT,
                format: 'json',
                options: {
                    temperature: 0.3,
                    num_predict: 8192,
                },
            });

            this.updateProgress('Processing AI response...', 70);

            // Step 4: Parse response
            let analysisResult: AnalysisResult;
            try {
                analysisResult = JSON.parse(response);
            } catch {
                // Try to extract JSON from response
                const jsonMatch = response.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    analysisResult = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error('Invalid JSON response from AI');
                }
            }

            this.updateProgress('Building report...', 85);

            // Step 5: Build report
            const report = this.buildReport(url, analysisResult, targetLevel, startTime);

            this.updateProgress('Analysis complete!', 100);

            return report;
        } catch (error) {
            console.error('Analysis error:', error);
            throw error;
        }
    }

    async quickScan(url: string): Promise<{ score: number; issues: string[] }> {
        const htmlContent = await this.fetchPageContent(url);

        const response = await ollamaClient.generate({
            model: this.model,
            prompt: QUICK_SCAN_PROMPT(url, htmlContent),
            system: SYSTEM_PROMPT,
            format: 'json',
            options: {
                temperature: 0.3,
                num_predict: 2048,
            },
        });

        const result = JSON.parse(response);
        return {
            score: result.overallScore,
            issues: result.criticalIssues.map((i: { issue: string }) => i.issue),
        };
    }

    async generateJiraFix(issue: AccessibilityIssue): Promise<{ summary: string; description: string; remediationCode?: string }> {
        this.updateProgress('Generating Jira-compatible fix...', 50);

        const response = await ollamaClient.generate({
            model: this.model,
            prompt: JIRA_FIX_PROMPT(issue),
            system: SYSTEM_PROMPT,
            format: 'json',
            options: {
                temperature: 0.3,
                num_predict: 2048,
            },
        });

        const result = JSON.parse(response);
        return {
            summary: result.summary,
            description: result.description,
            remediationCode: result.remediationCode,
        };
    }

    async analyzeWithCrawlData(
        url: string,
        htmlContent: string,
        crawlIssues: Array<{
            criterion: string;
            severity: string;
            description: string;
            element?: string;
            selector?: string;
            type: string;
        }>,
        targetLevel: WCAGLevel = 'AA',
        crawlSummary: {
            pagesScanned: number;
            totalIssues: number;
            critical: number;
            major: number;
            minor: number;
            byType: Record<string, number>;
        }
    ): Promise<AccessibilityReport> {
        const startTime = Date.now();

        this.updateProgress('Preparing deep analysis...', 65);

        // Create enhanced prompt with crawl data
        const enhancedPrompt = `
You are analyzing a multi-page crawl of a website. The crawler has already performed automated element-level checks.

**Website URL:** ${url}
**Pages Scanned:** ${crawlSummary.pagesScanned}
**Automated Issues Found:** ${crawlSummary.totalIssues}
- Critical: ${crawlSummary.critical}
- Major: ${crawlSummary.major}
- Minor: ${crawlSummary.minor}

**Issue Types Detected:**
${Object.entries(crawlSummary.byType || {}).map(([type, count]) => `- ${type}: ${count}`).join('\n')}

**Pre-detected Issues (from automated crawl):**
${JSON.stringify(crawlIssues.slice(0, 50), null, 2)}

**Sample HTML Content:**
\`\`\`html
${htmlContent.slice(0, 30000)}
\`\`\`

Based on the automated crawl results and HTML content, provide a comprehensive WCAG 2.2 Level ${targetLevel} accessibility assessment.

Respond with JSON:
{
  "overallScore": <0-100, calculated based on crawl findings>,
  "summary": "<2-3 sentence executive summary incorporating crawl results>",
  "categoryScores": {
    "perceivable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "operable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "understandable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "robust": { "score": <0-100>, "issues": <count>, "passed": <count> }
  },
  "issues": [
    {
      "criterion": "<WCAG ID>",
      "severity": "<critical|major|minor|info>",
      "description": "<issue description>",
      "element": "<element info>",
      "selector": "<CSS selector>",
      "recommendation": "<how to fix>",
      "codeSnippet": "<fix example>"
    }
  ],
  "passedCriteria": ["<WCAG IDs that passed>"],
  "recommendations": ["<top 5 prioritized recommendations>"]
}

Important: Include the pre-detected automated issues and enhance them with AI insights. Add any additional issues you identify from the HTML.`;

        this.updateProgress('AI expert analyzing crawl data...', 75);

        const response = await ollamaClient.generate({
            model: this.model,
            prompt: enhancedPrompt,
            system: SYSTEM_PROMPT,
            format: 'json',
            options: {
                temperature: 0.3,
                num_predict: 8192,
            },
        });

        this.updateProgress('Processing AI response...', 90);

        let analysisResult: AnalysisResult;
        try {
            analysisResult = JSON.parse(response);
        } catch {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                analysisResult = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('Invalid JSON response from AI');
            }
        }

        // Merge crawl issues with AI issues
        const allIssues = [
            ...crawlIssues.map((ci) => ({
                criterion: ci.criterion,
                severity: ci.severity,
                description: ci.description,
                element: ci.element,
                selector: ci.selector,
                recommendation: `Fix the ${ci.type} issue`,
                codeSnippet: '',
            })),
            ...(analysisResult.issues || []),
        ];

        // Deduplicate by description
        const seenDescriptions = new Set<string>();
        const uniqueIssues = allIssues.filter(issue => {
            const key = issue.description.toLowerCase().substring(0, 50);
            if (seenDescriptions.has(key)) return false;
            seenDescriptions.add(key);
            return true;
        });

        analysisResult.issues = uniqueIssues;

        this.updateProgress('Building report...', 95);

        const report = this.buildReport(url, analysisResult, targetLevel, startTime);

        this.updateProgress('Deep analysis complete!', 100);

        return report;
    }

    private buildReport(
        url: string,
        analysis: AnalysisResult,
        level: WCAGLevel,
        startTime: number
    ): AccessibilityReport {
        const issues: AccessibilityIssue[] = analysis.issues.map((issue, index) => {
            const criterion = getCriterionById(issue.criterion);
            return {
                id: `issue-${index + 1}`,
                criterion: criterion || {
                    id: issue.criterion,
                    name: 'Unknown Criterion',
                    level: 'A' as WCAGLevel,
                    principle: 'Perceivable' as const,
                    guideline: 'Unknown',
                    description: '',
                },
                severity: issue.severity as IssueSeverity,
                element: issue.element,
                selector: issue.selector,
                description: issue.description,
                recommendation: issue.recommendation,
                codeSnippet: issue.codeSnippet,
            };
        });

        const categoryScores: CategoryScore[] = [
            {
                principle: 'Perceivable',
                score: analysis.categoryScores.perceivable.score,
                maxScore: 100,
                issues: analysis.categoryScores.perceivable.issues,
                passed: analysis.categoryScores.perceivable.passed,
            },
            {
                principle: 'Operable',
                score: analysis.categoryScores.operable.score,
                maxScore: 100,
                issues: analysis.categoryScores.operable.issues,
                passed: analysis.categoryScores.operable.passed,
            },
            {
                principle: 'Understandable',
                score: analysis.categoryScores.understandable.score,
                maxScore: 100,
                issues: analysis.categoryScores.understandable.issues,
                passed: analysis.categoryScores.understandable.passed,
            },
            {
                principle: 'Robust',
                score: analysis.categoryScores.robust.score,
                maxScore: 100,
                issues: analysis.categoryScores.robust.issues,
                passed: analysis.categoryScores.robust.passed,
            },
        ];

        return {
            id: `report-${Date.now()}`,
            url,
            timestamp: new Date(),
            overallScore: analysis.overallScore,
            level,
            categoryScores,
            issues,
            passedCriteria: analysis.passedCriteria,
            summary: analysis.summary,
            recommendations: analysis.recommendations,
            scanDuration: Date.now() - startTime,
            modelUsed: this.model,
        };
    }
}

export const createAgent = (
    model: string,
    onProgress?: (status: string, progress: number) => void
) => {
    return new AccessibilityExpertAgent(model, onProgress);
};
