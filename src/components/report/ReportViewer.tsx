import React, { useState } from 'react';
import {
    ExternalLink,
    Clock,
    Cpu,
    Download,
    FileText,
    AlertTriangle,
    CheckCircle,
    Info,
    Lightbulb,
    Target,
    ChevronDown,
    ChevronRight,
    Layers,
    List,
    Eye,
    Ear,
    Hand,
    Brain,
    Keyboard,
    Search,
    Filter,
    X,
    Code,
    ExternalLink as LinkIcon,
    Sparkles,
    Copy,
    Bug,
    History,
    Trash2,
    Calendar,
    Globe
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';
import { createAgent } from '../../agents/accessibilityExpert';
import type { AccessibilityReport, IssueSeverity, AccessibilityIssue } from '../../types';

export const ReportViewer: React.FC = () => {
    const { t } = useTranslation();
    const {
        reports,
        currentReport,
        setCurrentReport,
        removeReport,
        clearReports,
        setActiveTab
    } = useAppStore();

    const [severityFilter, setSeverityFilter] = useState<IssueSeverity | 'all'>('all');
    const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
    const [searchTerm, setSearchTerm] = useState('');
    const [disabilityFilter, setDisabilityFilter] = useState<string | 'all'>('all');
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
    const { settings } = useAppStore();

    // AI Fix state
    const [aiFix, setAiFix] = useState<{ summary: string; description: string; remediationCode?: string } | null>(null);
    const [isGeneratingFix, setIsGeneratingFix] = useState(false);
    const [aiFixError, setAiFixError] = useState<string | null>(null);

    if (!currentReport) {
        if (reports.length > 0) {
            return (
                <ReportsHistory
                    reports={reports}
                    onSelect={setCurrentReport}
                    onDelete={removeReport}
                    onClearAll={clearReports}
                    onNewScan={() => setActiveTab('scanner')}
                />
            );
        }
        return <ReportEmpty onScanClick={() => setActiveTab('scanner')} />;
    }

    const filteredIssues = currentReport.issues.filter(issue => {
        // Severity filter
        if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;

        // Search term filter
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            const matchesDesc = issue.description.toLowerCase().includes(searchLower);
            const matchesSelector = (issue.selector || '').toLowerCase().includes(searchLower);
            const matchesCriterion = issue.criterion.name.toLowerCase().includes(searchLower);
            if (!matchesDesc && !matchesSelector && !matchesCriterion) return false;
        }

        // Disability group filter
        if (disabilityFilter !== 'all') {
            const groups = issue.criterion.affectedGroups || [];
            if (!groups.includes(disabilityFilter as any)) return false;
        }

        return true;
    });

    // Group issues by criterion
    const groupedIssues = filteredIssues.reduce((acc, issue) => {
        const key = issue.criterion.id;
        if (!acc[key]) {
            acc[key] = {
                criterion: issue.criterion,
                severity: issue.severity,
                issues: []
            };
        }
        acc[key].issues.push(issue);
        return acc;
    }, {} as Record<string, { criterion: typeof currentReport.issues[0]['criterion']; severity: IssueSeverity; issues: typeof currentReport.issues }>);

    const toggleGroup = (key: string) => {
        const newExpanded = new Set(expandedGroups);
        if (newExpanded.has(key)) {
            newExpanded.delete(key);
        } else {
            newExpanded.add(key);
        }
        setExpandedGroups(newExpanded);
    };

    const getScoreColor = (score: number) => {
        if (score >= 90) return 'text-green-400';
        if (score >= 70) return 'text-lime-400';
        if (score >= 50) return 'text-amber-400';
        if (score >= 30) return 'text-orange-400';
        return 'text-red-400';
    };

    const getSeverityColor = (severity: IssueSeverity) => {
        switch (severity) {
            case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'serious': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
            case 'moderate': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
            case 'minor': return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
        }
    };

    const handleGenerateAiFix = async (issue: AccessibilityIssue) => {
        if (!settings.selectedModel) {
            setAiFixError('Please select an AI model in settings first.');
            return;
        }

        setIsGeneratingFix(true);
        setAiFixError(null);
        setAiFix(null);

        try {
            const agent = createAgent(settings.selectedModel);
            const fix = await agent.generateJiraFix(issue);
            setAiFix(fix);
        } catch (err: any) {
            console.error('AI Fix Error:', err);
            setAiFixError(err.message || 'Failed to generate AI fix.');
        } finally {
            setIsGeneratingFix(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // Could add a toast here
    };

    const exportReport = (format: 'json' | 'html') => {
        const content = format === 'json'
            ? JSON.stringify(currentReport, null, 2)
            : generateHtmlReport(currentReport);
        const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `accessibility-report-${Date.now()}.${format}`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6 animate-fade-in pb-20">
            {/* Header */}
            <div className="glass p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setCurrentReport(null)}
                            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-slate-400 group"
                            title={t('reports.backToHistory')}
                            aria-label={t('reports.backToHistory')}
                        >
                            <ChevronRight className="rotate-180 group-hover:-translate-x-1 transition-transform" size={24} />
                        </button>
                        <div>
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                {new URL(currentReport.url).hostname}
                                <a
                                    href={currentReport.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary-400 hover:text-primary-300"
                                    aria-label={t('reports.openUrl')}
                                >
                                    <ExternalLink size={18} />
                                </a>
                            </h2>
                            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-400">
                                <span className="flex items-center gap-1">
                                    <Clock size={14} />
                                    {new Date(currentReport.timestamp).toLocaleString()}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Cpu size={14} />
                                    {currentReport.modelUsed}
                                </span>
                                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-300 border border-primary-500/30">
                                    <Target size={14} />
                                    Level {currentReport.level}
                                </span>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => exportReport('json')}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors"
                            >
                                <Download size={16} />
                                JSON
                            </button>
                            <button
                                onClick={() => exportReport('html')}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors"
                            >
                                <FileText size={16} />
                                HTML
                            </button>
                        </div>
                    </div>
                </div>

                {/* Score */}
                <div className="flex items-center gap-6 mt-6 pt-6 border-t border-white/10">
                    <div className="relative w-28 h-28">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                            <circle
                                cx="50" cy="50" r="42"
                                className="fill-none stroke-slate-800"
                                strokeWidth="8"
                            />
                            <circle
                                cx="50" cy="50" r="42"
                                className={`fill-none ${getScoreColor(currentReport.overallScore).replace('text-', 'stroke-')}`}
                                strokeWidth="8"
                                strokeLinecap="round"
                                strokeDasharray={`${(currentReport.overallScore / 100) * 264} 264`}
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className={`text-3xl font-bold ${getScoreColor(currentReport.overallScore)}`}>
                                {currentReport.overallScore}
                            </span>
                            <span className="text-xs text-slate-500">/ 100</span>
                        </div>
                    </div>
                    <div className="flex-1">
                        <p className="text-slate-300">{currentReport.summary}</p>
                        <div className="flex gap-4 mt-3">
                            <span className="flex items-center gap-1 text-sm text-red-400">
                                <AlertTriangle size={14} />
                                {currentReport.issues.length} {t('reports.issueCount')}
                            </span>
                            <span className="flex items-center gap-1 text-sm text-green-400">
                                <CheckCircle size={14} />
                                {currentReport.passedCriteria.length} {t('reports.passed')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Accessibility Options */}
            <div className="glass p-4">
                <h3 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                    <Keyboard size={16} />
                    {t('reports.accessibilityFeatures')}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/50">
                        <Eye size={18} className="text-blue-400" />
                        <div>
                            <p className="text-xs text-slate-400">Visual</p>
                            <p className="text-sm font-medium">{currentReport.issues.filter(i => i.criterion.id.startsWith('1.')).length} issues</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/50">
                        <Ear size={18} className="text-purple-400" />
                        <div>
                            <p className="text-xs text-slate-400">Hearing</p>
                            <p className="text-sm font-medium">{currentReport.issues.filter(i => i.criterion.id.startsWith('1.2')).length} issues</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/50">
                        <Hand size={18} className="text-orange-400" />
                        <div>
                            <p className="text-xs text-slate-400">Motor</p>
                            <p className="text-sm font-medium">{currentReport.issues.filter(i => i.criterion.id.startsWith('2.')).length} issues</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/50">
                        <Brain size={18} className="text-green-400" />
                        <div>
                            <p className="text-xs text-slate-400">Cognitive</p>
                            <p className="text-sm font-medium">{currentReport.issues.filter(i => i.criterion.id.startsWith('3.')).length} issues</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Category Scores */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {currentReport.categoryScores.map((cat) => (
                    <div key={cat.principle} className="glass-sm p-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-slate-300">{cat.principle}</span>
                            <span className={`text-lg font-bold ${getScoreColor(cat.score)}`}>{cat.score}%</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${getScoreColor(cat.score).replace('text-', 'bg-')}`}
                                style={{ width: `${cat.score}%` }}
                            />
                        </div>
                        <div className="flex justify-between mt-2 text-xs text-slate-500">
                            <span>{cat.passed} {t('reports.passed')}</span>
                            <span>{cat.issues} {t('reports.issueCount')}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Recommendations */}
            {currentReport.recommendations.length > 0 && (
                <div className="glass p-6">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Lightbulb size={20} className="text-amber-400" />
                        {t('reports.topRecommendations')}
                    </h3>
                    <div className="space-y-3">
                        {currentReport.recommendations.slice(0, 5).map((rec, i) => (
                            <div key={i} className="flex gap-3 items-start">
                                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-500/20 text-primary-400 text-sm font-medium flex items-center justify-center">
                                    {i + 1}
                                </span>
                                <p className="text-slate-300 text-sm">{rec}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Issues Section */}
            <div className="glass p-6">
                <div className="flex flex-col gap-6 mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <h3 className="text-lg font-semibold text-white">
                            {t('reports.issues')} ({filteredIssues.length})
                        </h3>
                        <div className="flex rounded-lg overflow-hidden border border-slate-700">
                            <button
                                onClick={() => setViewMode('grouped')}
                                className={`flex items-center gap-1 px-3 py-1.5 text-sm ${viewMode === 'grouped' ? 'bg-primary-500 text-white' : 'bg-slate-800 text-slate-400'}`}
                                aria-pressed={viewMode === 'grouped'}
                            >
                                <Layers size={14} />
                                {t('reports.grouped')}
                            </button>
                            <button
                                onClick={() => setViewMode('flat')}
                                className={`flex items-center gap-1 px-3 py-1.5 text-sm ${viewMode === 'flat' ? 'bg-primary-500 text-white' : 'bg-slate-800 text-slate-400'}`}
                                aria-pressed={viewMode === 'flat'}
                            >
                                <List size={14} />
                                {t('reports.flat')}
                            </button>
                        </div>
                    </div>

                    {/* Search and Filters Bar */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                        <div className="relative lg:col-span-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                type="text"
                                placeholder={t('reports.searchPlaceholder')}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Filter size={16} className="text-slate-500" />
                            <select
                                value={disabilityFilter}
                                onChange={(e) => setDisabilityFilter(e.target.value)}
                                className="flex-1 px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                            >
                                <option value="all">{t('reports.allGroups')}</option>
                                <option value="visual">{t('reports.disabilityGroups.visual')}</option>
                                <option value="hearing">{t('reports.disabilityGroups.hearing')}</option>
                                <option value="motor">{t('reports.disabilityGroups.motor')}</option>
                                <option value="cognitive">{t('reports.disabilityGroups.cognitive')}</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <AlertTriangle size={16} className="text-slate-500" />
                            <select
                                value={severityFilter}
                                onChange={(e) => setSeverityFilter(e.target.value as any)}
                                className="flex-1 px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                            >
                                <option value="all">{t('reports.allSeverities')}</option>
                                <option value="critical">{t('reports.severity.critical')}</option>
                                <option value="serious">{t('reports.severity.serious')}</option>
                                <option value="moderate">{t('reports.severity.moderate')}</option>
                                <option value="minor">{t('reports.severity.minor')}</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center justify-between py-2 px-3 bg-slate-800/30 rounded-lg border border-slate-700/30">
                        <span className="text-xs text-slate-400">
                            {t('reports.showing')} <span className="text-primary-400 font-medium">{filteredIssues.length}</span> {t('reports.of')} <span className="text-white font-medium">{currentReport.issues.length}</span> {t('reports.issueCount')}
                        </span>
                        {(searchTerm || severityFilter !== 'all' || disabilityFilter !== 'all') && (
                            <button
                                onClick={() => {
                                    setSearchTerm('');
                                    setSeverityFilter('all');
                                    setDisabilityFilter('all');
                                }}
                                className="text-xs text-primary-400 hover:text-primary-300 transition-colors font-medium"
                            >
                                {t('reports.clearFilters')}
                            </button>
                        )}
                    </div>
                </div>

                {viewMode === 'grouped' ? (
                    <div className="space-y-3">
                        {Object.entries(groupedIssues).map(([key, group]) => (
                            <div key={key} className="border border-slate-700/50 rounded-lg overflow-hidden">
                                <button
                                    onClick={() => toggleGroup(key)}
                                    className="w-full flex items-center justify-between p-4 bg-slate-800/50 hover:bg-slate-800 transition-colors text-left"
                                    aria-expanded={expandedGroups.has(key)}
                                >
                                    <div className="flex items-center gap-3">
                                        {expandedGroups.has(key) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getSeverityColor(group.severity)}`}>
                                            {group.severity}
                                        </span>
                                        <span className="font-medium text-white">{group.criterion.id}</span>
                                        <span className="text-slate-400">{group.criterion.name}</span>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 text-sm">
                                        {group.issues.length}
                                    </span>
                                </button>
                                {expandedGroups.has(key) && (
                                    <div className="p-4 space-y-3 border-t border-slate-700/50">
                                        {group.issues.map((issue, i) => (
                                            <div key={i} className="pl-4 border-l-2 border-slate-700">
                                                <p className="text-slate-300 text-sm">{issue.description}</p>
                                                <div className="mt-2 flex items-center gap-3">
                                                    <button
                                                        onClick={() => setSelectedIssue(issue)}
                                                        className="text-xs text-primary-400 hover:text-primary-300 transition-colors flex items-center gap-1"
                                                    >
                                                        <Info size={12} />
                                                        {t('reports.viewDetails')}
                                                    </button>
                                                    {issue.selector && (
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-500 font-mono border border-slate-700/50">
                                                            {issue.selector}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-3" role="list">
                        {filteredIssues.map((issue) => (
                            <article key={issue.id} className="p-4 border border-slate-700/50 rounded-lg" role="listitem">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-sm font-medium text-slate-300">{issue.criterion.id}</span>
                                            <span className="text-slate-500">•</span>
                                            <span className="text-sm text-slate-400">{issue.criterion.name}</span>
                                        </div>
                                        <p className="text-slate-300">{issue.description}</p>
                                    </div>
                                    <span className={`flex-shrink-0 px-2 py-0.5 rounded text-xs font-medium border ${getSeverityColor(issue.severity)}`}>
                                        {issue.severity}
                                    </span>
                                </div>
                                <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between">
                                    <button
                                        onClick={() => setSelectedIssue(issue)}
                                        className="text-sm text-primary-400 hover:text-primary-300 transition-colors flex items-center gap-1 font-medium"
                                    >
                                        <Info size={14} />
                                        View Details & Recommendation
                                    </button>
                                    <span className="text-[10px] text-slate-500 font-mono">{issue.criterion.id}</span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {filteredIssues.length === 0 && (
                    <p className="text-center text-slate-500 py-8">
                        No issues found for this filter.
                    </p>
                )}
            </div>

            {/* Issue Modal */}
            {selectedIssue && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
                    <div className="glass w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-scale-up">
                        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-900/50">
                            <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold border ${getSeverityColor(selectedIssue.severity)}`}>
                                    {selectedIssue.severity.toUpperCase()}
                                </span>
                                <span className="text-sm font-semibold text-white">{selectedIssue.criterion.id}</span>
                            </div>
                            <button
                                onClick={() => {
                                    setSelectedIssue(null);
                                    setAiFix(null);
                                    setAiFixError(null);
                                }}
                                className="p-1 hover:bg-white/10 rounded-full transition-colors"
                                aria-label={t('common.close')}
                            >
                                <X size={20} className="text-slate-400" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-6">
                            <div>
                                <h3 className="text-xl font-bold text-white mb-2">{selectedIssue.criterion.name}</h3>
                                <p className="text-slate-300 leading-relaxed">{selectedIssue.description}</p>
                            </div>

                            <div className="p-4 rounded-lg bg-primary-500/10 border border-primary-500/20">
                                <h4 className="text-sm font-bold text-primary-400 flex items-center gap-2 mb-2">
                                    <Lightbulb size={16} />
                                    {t('reports.howToFix')}
                                </h4>
                                <p className="text-slate-200 text-sm leading-relaxed">{selectedIssue.recommendation}</p>
                            </div>

                            {/* AI Fix Generator Button */}
                            {!aiFix && !isGeneratingFix && (
                                <button
                                    onClick={() => handleGenerateAiFix(selectedIssue)}
                                    className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all border border-indigo-400/30"
                                >
                                    <Sparkles size={18} />
                                    {t('reports.generateAiFix')}
                                </button>
                            )}

                            {isGeneratingFix && (
                                <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center gap-4">
                                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                    <p className="text-slate-400 text-sm animate-pulse">{t('reports.consultingAi')}</p>
                                </div>
                            )}

                            {aiFixError && (
                                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                    {aiFixError}
                                </div>
                            )}

                            {aiFix && (
                                <div className="space-y-4 animate-fade-in">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-bold text-indigo-400 flex items-center gap-2">
                                            <Bug size={16} />
                                            {t('reports.jiraRecommendation')}
                                        </h4>
                                        <button
                                            onClick={() => copyToClipboard(`Summary: ${aiFix.summary}\n\nDescription:\n${aiFix.description}`)}
                                            className="text-[10px] text-slate-500 hover:text-white flex items-center gap-1 transition-colors bg-slate-800 px-2 py-1 rounded"
                                        >
                                            <Copy size={12} />
                                            {t('reports.copyJira')}
                                        </button>
                                    </div>

                                    <div className="glass-sm p-4 space-y-4 border-indigo-500/20">
                                        <div>
                                            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{t('reports.issueSummary')}</p>
                                            <p className="text-white font-medium text-sm">{aiFix.summary}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{t('reports.issueDescription')}</p>
                                            <div className="text-slate-300 text-sm whitespace-pre-wrap font-mono bg-slate-900 p-3 rounded border border-slate-800">
                                                {aiFix.description}
                                            </div>
                                        </div>
                                        {aiFix.remediationCode && (
                                            <div>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{t('reports.remediationCode')}</p>
                                                <div className="relative group">
                                                    <pre className="p-3 bg-slate-950 rounded border border-slate-800 text-xs text-green-400 font-mono overflow-x-auto">
                                                        {aiFix.remediationCode}
                                                    </pre>
                                                    <button
                                                        onClick={() => copyToClipboard(aiFix.remediationCode || '')}
                                                        className="absolute top-2 right-2 p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <Copy size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-4">
                                <div>
                                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                                        <Code size={14} />
                                        {t('reports.technicalDetails')}
                                    </h4>
                                    <div className="space-y-3">
                                        {selectedIssue.selector && (
                                            <div>
                                                <p className="text-[10px] text-slate-500 mb-1">{t('reports.cssSelector')}</p>
                                                <code className="block p-2 bg-slate-900 rounded border border-slate-800 text-xs text-blue-400 font-mono">
                                                    {selectedIssue.selector}
                                                </code>
                                            </div>
                                        )}
                                        {selectedIssue.codeSnippet && (
                                            <div>
                                                <p className="text-[10px] text-slate-500 mb-1">{t('reports.codeSnippet')}</p>
                                                <pre className="block p-3 bg-slate-900 rounded border border-slate-800 text-xs text-slate-400 font-mono overflow-x-auto">
                                                    {selectedIssue.codeSnippet}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                                        <LinkIcon size={14} />
                                        {t('reports.wcagReference')}
                                    </h4>
                                    <div className="p-3 rounded-lg bg-slate-900/50 border border-slate-800 flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-slate-200">{t('reports.criterion')} {selectedIssue.criterion.id}</p>
                                            <p className="text-xs text-slate-500">{t('reports.level')} {selectedIssue.criterion.level} • {selectedIssue.criterion.principle}</p>
                                        </div>
                                        <a
                                            href={`https://www.w3.org/WAI/WCAG22/quickref/#${selectedIssue.criterion.id.toLowerCase().replace(/\./g, '-')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-primary-400"
                                            aria-label={t('reports.viewWcagRef')}
                                        >
                                            <ExternalLink size={18} />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-white/10 bg-slate-900/50 flex justify-end">
                            <button
                                onClick={() => setSelectedIssue(null)}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors"
                            >
                                {t('reports.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Empty State
const ReportEmpty: React.FC<{ onScanClick: () => void }> = ({ onScanClick }) => {
    const { t } = useTranslation();
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-20 h-20 rounded-2xl bg-slate-800 flex items-center justify-center mb-6">
                <FileText size={40} className="text-slate-600" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">{t('reports.noReport')}</h2>
            <p className="text-slate-400 mb-6 max-w-md">
                {t('reports.noReportDesc')}
            </p>
            <button
                onClick={onScanClick}
                className="px-6 py-3 bg-gradient-to-r from-primary-500 to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
            >
                {t('reports.startScan')}
            </button>
        </div>
    );
};

// History List Component
const ReportsHistory: React.FC<{
    reports: AccessibilityReport[];
    onSelect: (report: AccessibilityReport) => void;
    onDelete: (id: string) => void;
    onClearAll: () => void;
    onNewScan: () => void;
}> = ({ reports, onSelect, onDelete, onClearAll, onNewScan }) => {
    const { t } = useTranslation();

    return (
        <div className="p-6">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <History size={24} className="text-primary-400" />
                        {t('reports.historyTitle') || 'Report History'}
                    </h1>
                    <p className="text-slate-400 mt-1">
                        {t('reports.historyDesc') || 'Access all your previous WCAG audits'}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={onClearAll}
                        className="px-4 py-2 text-red-400 hover:bg-red-400/10 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                    >
                        <Trash2 size={16} />
                        {t('reports.clearAll') || 'Clear All'}
                    </button>
                    <button
                        onClick={onNewScan}
                        className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                        {t('reports.newScan') || 'New Scan'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reports.map((report) => (
                    <div
                        key={report.id}
                        className="bg-slate-800/50 border border-white/5 rounded-2xl p-6 hover:border-primary-500/30 transition-all group relative"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg
                                ${report.overallScore >= 90 ? 'bg-green-500/10 text-green-400' :
                                    report.overallScore >= 70 ? 'bg-primary-500/10 text-primary-400' :
                                        'bg-red-500/10 text-red-400'}`}
                            >
                                {report.overallScore}
                            </div>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (window.confirm(t('reports.deleteConfirm'))) {
                                        onDelete(report.id);
                                    }
                                }}
                                className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors opacity-70 hover:opacity-100 focus-visible:opacity-100"
                                aria-label={`${t('reports.deleteReport')}: ${new URL(report.url).hostname}`}
                                title={`${t('reports.deleteReport')}: ${new URL(report.url).hostname}`}
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>

                        <div className="mb-4">
                            <h3 className="text-white font-semibold truncate flex items-center gap-2" title={report.url}>
                                <Globe size={14} className="text-slate-500" />
                                {new URL(report.url).hostname}
                            </h3>
                            <p className="text-slate-400 text-sm mt-1 flex items-center gap-2">
                                <Calendar size={14} />
                                {new Date(report.timestamp).toLocaleDateString()}
                            </p>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-500 mb-6">
                            <span className="flex items-center gap-1">
                                <AlertTriangle size={12} className="text-red-400" />
                                {report.issues.length} {t('reports.issues') || 'Issues'}
                            </span>
                            <span className="flex items-center gap-1">
                                <Target size={12} className="text-primary-400" />
                                {report.level}
                            </span>
                        </div>

                        <button
                            onClick={() => onSelect(report)}
                            className="w-full py-2.5 bg-slate-700 hover:bg-primary-600 text-white rounded-xl text-sm font-medium transition-all"
                        >
                            {t('reports.viewDetails') || 'View Details'}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

// HTML Report Generator
function generateHtmlReport(report: AccessibilityReport): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Accessibility Report - ${report.url}</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-900 text-slate-100 p-8">
  <div class="max-w-4xl mx-auto">
    <header class="mb-8">
      <h1 class="text-3xl font-bold">Accessibility Report</h1>
      <p class="text-slate-400 mt-2">URL: ${report.url}</p>
      <p class="text-slate-400">Date: ${new Date(report.timestamp).toLocaleString()}</p>
      <p class="text-slate-400">WCAG Level: ${report.level}</p>
      <div class="text-5xl font-bold mt-4 ${report.overallScore >= 70 ? 'text-green-400' : report.overallScore >= 50 ? 'text-amber-400' : 'text-red-400'}">${report.overallScore}/100</div>
    </header>
    
    <section class="mb-8">
      <h2 class="text-xl font-semibold mb-4">Summary</h2>
      <p class="text-slate-300">${report.summary}</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-xl font-semibold mb-4">Issues (${report.issues.length})</h2>
      ${report.issues.map(issue => `
        <div class="p-4 mb-3 rounded-lg border border-slate-700 ${issue.severity === 'critical' ? 'border-l-4 border-l-red-500' : issue.severity === 'serious' ? 'border-l-4 border-l-amber-500' : ''}">
          <div class="font-medium">${issue.criterion.id} - ${issue.criterion.name}</div>
          <div class="text-sm text-slate-400 mt-1">Severity: ${issue.severity}</div>
          <p class="mt-2">${issue.description}</p>
          <p class="mt-2 text-primary-400 text-sm">${issue.recommendation}</p>
        </div>
      `).join('')}
    </section>
    
    <section>
      <h2 class="text-xl font-semibold mb-4">Recommendations</h2>
      <ol class="list-decimal list-inside space-y-2">
        ${report.recommendations.map(rec => `<li class="text-slate-300">${rec}</li>`).join('')}
      </ol>
    </section>
  </div>
</body>
</html>`;
}

export default ReportViewer;
