import React, { useState, useEffect } from 'react';
import {
    Search,
    Sparkles,
    Shield,
    Zap,
    ExternalLink,
    Layers,
    MousePointer,
    Loader2,
    AlertCircle,
    CheckCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';
import type { AccessibilityReport, WCAGLevel } from '../../types';

export const ScannerPage: React.FC = () => {
    const { t, i18n } = useTranslation();
    const {
        settings,
        addReport,
        setCurrentReport,
        setActiveTab
    } = useAppStore();

    const [url, setUrl] = useState('');
    const [targetLevel, setTargetLevel] = useState<WCAGLevel>('AA');
    const [scanMode, setScanMode] = useState<'deep' | 'quick'>('deep');

    // Sync maxPages with settings
    const [maxPages, setMaxPages] = useState(settings.maxPagesToScan || 5);

    // Sync with settings when they change
    useEffect(() => {
        setMaxPages(settings.maxPagesToScan || 5);
    }, [settings.maxPagesToScan]);

    const [isScanning, setIsScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);
    const [scanStatus, setScanStatus] = useState('');
    const [error, setError] = useState('');

    // Get active element types from settings
    const activeElementTypes = Object.entries(settings.elementTypes || {})
        .filter(([, value]) => value)
        .map(([key]) => key);

    const handleDeepCrawl = async (urlToScan: string) => {
        setScanStatus(`🤖 ${scanMode === 'deep' ? t('scanner.aiStartingDeep') : t('scanner.aiStartingQuick')}`);
        setScanProgress(5);

        const response = await fetch('http://localhost:3001/api/agentic-crawl', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: urlToScan,
                maxPages: scanMode === 'quick' ? 1 : maxPages, // Quick scan = 1 page only
                disabilityGroups: settings.disabilityGroups,
                elementTypes: settings.elementTypes,
                strictScoring: settings.strictScoring ?? true,
                includeRegionAnalysis: settings.includeRegionAnalysis,
                generateRoadmap: settings.generateRoadmap,
                language: i18n.language.startsWith('tr') ? 'tr' : 'en', // Pass language preference
            }),
        });

        if (!response.ok) {
            throw new Error('Agentic crawl failed. Is the proxy server running?');
        }

        const crawlData = await response.json();
        console.log('[Deep Crawl] Server response:', crawlData);

        setScanStatus(`Analyzed ${crawlData.pages?.length || 0} pages...`);
        setScanProgress(60);

        const crawlIssues = crawlData.pages?.flatMap((p: {
            issues?: Array<{
                criterion: string;
                severity: string;
                description: string;
                element?: string;
                selector?: string;
                type: string;
            }>
        }) => p.issues || []) || [];

        console.log('[Deep Crawl] Total issues from server:', crawlIssues.length);

        const report: AccessibilityReport = {
            id: `report-${Date.now()}`,
            url: urlToScan,
            timestamp: new Date(),
            overallScore: crawlData.summary?.overallScore || 0,
            level: targetLevel,
            categoryScores: (() => {
                const principles = [
                    { name: 'Perceivable', prefix: '1.' },
                    { name: 'Operable', prefix: '2.' },
                    { name: 'Understandable', prefix: '3.' },
                    { name: 'Robust', prefix: '4.' }
                ];

                return principles.map(p => {
                    const catIssues = crawlIssues.filter((i: any) => i.criterion.startsWith(p.prefix));
                    const catPassedCount = (crawlData.summary?.passedCriteria || []).filter((c: string) => c.startsWith(p.prefix)).length;
                    const catTestedCount = catIssues.length + catPassedCount;

                    // Calculate a simple sub-score for each category
                    let catPenalty = 0;
                    const issuesByCrit: Record<string, number> = {};
                    catIssues.forEach((i: any) => {
                        issuesByCrit[i.criterion] = (issuesByCrit[i.criterion] || 0) + 1;
                    });

                    Object.entries(issuesByCrit).forEach(([, count]) => {
                        // Very basic penalty estimation for categories
                        const basePenalty = 15; // Average penalty
                        catPenalty += basePenalty * (1 + Math.log2(count) * 0.3);
                    });

                    const catScore = catTestedCount === 0 ? 100 : Math.max(0, 100 - (catPenalty / Math.max(catTestedCount / 5, 1)));

                    return {
                        principle: p.name as any,
                        score: Math.round(catScore),
                        maxScore: 100,
                        issues: catIssues.length,
                        passed: catPassedCount
                    };
                });
            })(),
            issues: crawlIssues.map((issue: {
                criterion: string;
                severity: string;
                description: string;
                element?: string;
                selector?: string;
                type: string;
                page?: string;
            }, index: number) => ({
                id: `issue-${index + 1}`,
                criterion: {
                    id: issue.criterion,
                    name: `WCAG ${issue.criterion}`,
                    level: 'A' as const,
                    principle: 'Perceivable' as const,
                    guideline: 'Accessibility',
                    description: issue.description,
                },
                severity: issue.severity as import('../../types').IssueSeverity,
                element: issue.element || '',
                selector: issue.selector || '',
                description: issue.description,
                recommendation: `Fix the ${issue.type.replace(/-/g, ' ')} issue`,
                codeSnippet: issue.element || '',
                page: issue.page,
            })),
            passedCriteria: crawlData.summary?.passedCriteria || [],
            summary: `Scanned ${crawlData.summary?.pagesScanned || 0} pages. Found ${crawlData.summary?.totalIssues || 0} issues (${crawlData.summary?.critical || 0} critical, ${crawlData.summary?.serious || 0} serious).`,
            recommendations: crawlData.roadmap?.slice(0, 5).map((r: { title: string; description: string }) => `${r.title}: ${r.description}`) || [],
            scanDuration: 0,
            modelUsed: 'Element Scanner',
        };

        setScanProgress(100);
        setScanStatus('Deep scan complete!');

        return report;
    };

    const handleScan = async () => {
        const urlToScan = url.startsWith('http') ? url : `https://${url}`;

        try {
            new URL(urlToScan);
        } catch {
            setError('Please enter a valid URL');
            return;
        }

        setIsScanning(true);
        setError('');
        setScanProgress(0);
        setScanStatus('Initializing...');

        try {
            const report = await handleDeepCrawl(urlToScan);
            addReport(report);
            setCurrentReport(report);
            setActiveTab('reports');
        } catch (err) {
            console.error('Scan error:', err);
            setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
        } finally {
            setIsScanning(false);
            setScanProgress(0);
            setScanStatus('');
        }
    };



    return (
        <div className="space-y-6">
            {/* Scanner Card */}
            <div className="glass p-6 md:p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center">
                        <Search size={24} className="text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">{t('scanner.title')}</h2>
                        <p className="text-sm text-slate-400">{t('scanner.subtitle')}</p>
                    </div>
                </div>

                {/* URL Input */}
                <div className="space-y-4">
                    <div className="relative">
                        <input
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder={t('scanner.urlPlaceholder')}
                            className="w-full px-4 py-3 pl-12 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                            disabled={isScanning}
                            onKeyDown={(e) => e.key === 'Enter' && !isScanning && handleScan()}
                        />
                        <ExternalLink size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                    </div>

                    {/* Scan Mode Selection */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-slate-400">{t('scanner.scanMode')}:</span>
                            <div className="flex rounded-xl overflow-hidden border-2 border-slate-700">
                                <button
                                    onClick={() => setScanMode('deep')}
                                    className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-all ${scanMode === 'deep'
                                        ? 'bg-gradient-to-r from-primary-500 to-purple-500 text-white shadow-lg'
                                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                        }`}
                                    aria-pressed={scanMode === 'deep'}
                                >
                                    <Layers size={18} />
                                    {t('scanner.deepCrawl')}
                                    {scanMode === 'deep' && <CheckCircle size={14} className="ml-1" />}
                                </button>
                                <button
                                    onClick={() => setScanMode('quick')}
                                    className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-all ${scanMode === 'quick'
                                        ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg'
                                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                        }`}
                                    aria-pressed={scanMode === 'quick'}
                                >
                                    <MousePointer size={18} />
                                    {t('scanner.quickScan')}
                                    {scanMode === 'quick' && <CheckCircle size={14} className="ml-1" />}
                                </button>
                            </div>
                        </div>

                        {/* Scan mode description */}
                        <p className="text-xs text-slate-500">
                            {scanMode === 'deep'
                                ? `🕷️ ${t('scanner.deepCrawlDesc', { count: maxPages })}`
                                : `⚡ ${t('scanner.quickScanDesc')}`
                            }
                        </p>
                    </div>

                    {/* Options Row */}
                    <div className="flex flex-wrap gap-3 items-center">
                        <div className="flex items-center gap-2">
                            <label className="text-sm text-slate-400">{t('scanner.level')}:</label>
                            <select
                                value={targetLevel}
                                onChange={(e) => setTargetLevel(e.target.value as WCAGLevel)}
                                className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                                aria-label="WCAG conformance level"
                            >
                                <option value="A">{t('scanner.wcagLevels.a')}</option>
                                <option value="AA">{t('scanner.wcagLevels.aa')}</option>
                                <option value="AAA">{t('scanner.wcagLevels.aaa')}</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="text-sm text-slate-400">{t('scanner.pages')}:</label>
                            <select
                                value={maxPages}
                                onChange={(e) => setMaxPages(Number(e.target.value))}
                                className={`px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white transition-opacity ${scanMode === 'quick' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                aria-label="Maximum pages to scan"
                                disabled={scanMode === 'quick'}
                            >
                                <option value={1}>1 page</option>
                                <option value={3}>3 pages</option>
                                <option value={5}>5 pages</option>
                                <option value={10}>10 pages</option>
                                <option value={20}>20 pages</option>
                            </select>
                        </div>

                        {/* Active element types indicator */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700">
                            <span className="text-xs text-slate-400">{t('scanner.scanning')}:</span>
                            <span className="text-xs font-medium text-primary-400">
                                {activeElementTypes.length} {t('scanner.elementTypes')}
                            </span>
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Scan Button */}
                    <button
                        onClick={handleScan}
                        disabled={isScanning || !url.trim()}
                        className="w-full py-4 bg-gradient-to-r from-primary-500 to-purple-500 hover:from-primary-400 hover:to-purple-400 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isScanning ? (
                            <>
                                <Loader2 size={20} className="animate-spin" />
                                {scanStatus}
                            </>
                        ) : (
                            <>
                                <Sparkles size={20} />
                                {t('scanner.startAnalysis')}
                            </>
                        )}
                    </button>

                    {/* Progress Bar */}
                    {isScanning && (
                        <div className="space-y-2">
                            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-primary-500 to-purple-500 transition-all duration-300"
                                    style={{ width: `${scanProgress}%` }}
                                />
                            </div>
                            <p className="text-sm text-slate-400 text-center">{t('scanner.percentComplete', { percent: scanProgress })}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Features */}
            <div className="grid md:grid-cols-3 gap-4">
                <div className="glass-sm p-5 flex gap-4">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <Shield size={20} className="text-blue-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">{t('scanner.features.wcagTitle')}</h3>
                        <p className="text-sm text-slate-400 mt-1">{t('scanner.features.wcagDesc')}</p>
                    </div>
                </div>
                <div className="glass-sm p-5 flex gap-4">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                        <Zap size={20} className="text-purple-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">{t('scanner.features.nvdaTitle')}</h3>
                        <p className="text-sm text-slate-400 mt-1">{t('scanner.features.nvdaDesc')}</p>
                    </div>
                </div>
                <div className="glass-sm p-5 flex gap-4">
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
                        <Sparkles size={20} className="text-green-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">{t('scanner.features.aiTitle')}</h3>
                        <p className="text-sm text-slate-400 mt-1">{t('scanner.features.aiDesc')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ScannerPage;
