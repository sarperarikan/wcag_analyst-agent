import React, { useEffect } from 'react';
import {
    Save,
    Trash2,
    CheckCircle,
    Eye,
    Ear,
    Hand,
    Brain,
    Image,
    Link,
    MousePointer,
    FileText,
    Heading,
    Table,
    Frame,
    Video,
    Compass,
    Keyboard,
    Palette,
    Globe,
    Settings as SettingsIcon,
    Bot,
    Thermometer,
    Hash,
    RefreshCw,
    AlertCircle,
    Languages
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languages, type LanguageCode } from '../../i18n';
import { useAppStore } from '../../store/appStore';
import { ollamaClient } from '../../services/ollamaClient';

export const SettingsPanel: React.FC = () => {
    const { t, i18n } = useTranslation();
    const {
        settings,
        updateDisabilityGroups,
        updateElementTypes,
        updateSettings,
        saveSettings,
        settingsSaved,
        clearCache,
        cacheCleared,
        clearReports,
        reports,
        models,
        setModels,
        isLoadingModels,
        setIsLoadingModels,
        modelsError,
        setModelsError,
        isConnected,
        setIsConnected
    } = useAppStore();

    const changeLanguage = (lng: LanguageCode) => {
        i18n.changeLanguage(lng);
    };

    // Fetch models on component mount
    useEffect(() => {
        fetchModels();
    }, []);

    const fetchModels = async () => {
        setIsLoadingModels(true);
        setModelsError(null);
        try {
            const modelList = await ollamaClient.listModels();
            setModels(modelList);
            setIsConnected(true);
            // Auto-select first model if none selected
            if (!settings.selectedModel && modelList.length > 0) {
                updateSettings({ selectedModel: modelList[0].name });
            }
        } catch (error) {
            setModelsError('Failed to connect to Ollama server');
            setIsConnected(false);
        } finally {
            setIsLoadingModels(false);
        }
    };

    const disabilityGroupOptions = [
        { key: 'visual', label: t('settings.groups.visual'), icon: Eye, description: t('settings.groups.visualDesc') },
        { key: 'hearing', label: t('settings.groups.hearing'), icon: Ear, description: t('settings.groups.hearingDesc') },
        { key: 'motor', label: t('settings.groups.motor'), icon: Hand, description: t('settings.groups.motorDesc') },
        { key: 'cognitive', label: t('settings.groups.cognitive'), icon: Brain, description: t('settings.groups.cognitiveDesc') },
    ];

    const elementTypeOptions = [
        { key: 'images', label: t('settings.elements.images'), icon: Image },
        { key: 'links', label: t('settings.elements.links'), icon: Link },
        { key: 'buttons', label: t('settings.elements.buttons'), icon: MousePointer },
        { key: 'forms', label: t('settings.elements.forms'), icon: FileText },
        { key: 'headings', label: t('settings.elements.headings'), icon: Heading },
        { key: 'tables', label: t('settings.elements.tables'), icon: Table },
        { key: 'iframes', label: t('settings.elements.iframes'), icon: Frame },
        { key: 'media', label: t('settings.elements.media'), icon: Video },
        { key: 'landmarks', label: t('settings.elements.landmarks'), icon: Compass },
        { key: 'focusOrder', label: t('settings.elements.focusOrder'), icon: Keyboard },
        { key: 'colorContrast', label: t('settings.elements.colorContrast'), icon: Palette },
        { key: 'language', label: t('settings.elements.language'), icon: Globe },
    ];

    return (
        <div className="space-y-6 max-w-4xl">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center">
                    <SettingsIcon size={24} className="text-white" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-white">{t('settings.title')}</h2>
                    <p className="text-sm text-slate-400">{t('settings.subtitle')}</p>
                </div>
            </div>

            {/* ===== LANGUAGE SECTION ===== */}
            <div className="glass p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Languages size={20} className="text-primary-400" />
                    <h3 className="text-lg font-semibold text-white">{t('settings.language')}</h3>
                </div>
                <p className="text-sm text-slate-400 mb-4">{t('settings.languageDesc')}</p>
                <div className="flex gap-3">
                    {(Object.keys(languages) as LanguageCode[]).map((lng) => (
                        <button
                            key={lng}
                            onClick={() => changeLanguage(lng)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 transition-all ${i18n.language === lng || (i18n.language.startsWith(lng))
                                ? 'border-primary-500 bg-primary-500/20 text-primary-300'
                                : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                }`}
                        >
                            <span className="text-lg">{languages[lng].flag}</span>
                            <span className="font-medium">{languages[lng].name}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ===== AI SETTINGS SECTION ===== */}
            <div className="glass p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Bot size={20} className="text-primary-400" />
                    <h3 className="text-lg font-semibold text-white">{t('settings.aiSettings')}</h3>
                    <span className={`ml-auto text-xs px-2 py-1 rounded-full ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {isConnected ? t('common.connected') : t('common.disconnected')}
                    </span>
                </div>
                <p className="text-sm text-slate-400 mb-4">{t('settings.aiSettingsDesc')}</p>

                <div className="space-y-4">
                    {/* Model Selection */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="font-medium text-white flex items-center gap-2 min-w-32">
                            <Bot size={16} className="text-slate-400" />
                            AI Model
                        </label>
                        <div className="flex-1 flex gap-2">
                            <select
                                value={settings.selectedModel}
                                onChange={(e) => updateSettings({ selectedModel: e.target.value })}
                                className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                                disabled={isLoadingModels}
                            >
                                {isLoadingModels ? (
                                    <option>Loading models...</option>
                                ) : models.length === 0 ? (
                                    <option value="">No models available</option>
                                ) : (
                                    models.map((model) => (
                                        <option key={model.name} value={model.name}>
                                            {model.name}
                                        </option>
                                    ))
                                )}
                            </select>
                            <button
                                onClick={fetchModels}
                                disabled={isLoadingModels}
                                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                title="Refresh models"
                            >
                                <RefreshCw size={18} className={isLoadingModels ? 'animate-spin' : ''} />
                            </button>
                        </div>
                    </div>

                    {modelsError && (
                        <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg">
                            <AlertCircle size={16} />
                            {modelsError}
                        </div>
                    )}

                    {/* Temperature */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="font-medium text-white flex items-center gap-2 min-w-32">
                            <Thermometer size={16} className="text-slate-400" />
                            Temperature
                        </label>
                        <div className="flex-1 flex items-center gap-3">
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={settings.temperature}
                                onChange={(e) => updateSettings({ temperature: parseFloat(e.target.value) })}
                                className="flex-1 accent-primary-500"
                            />
                            <span className="text-white w-12 text-center bg-slate-800 px-2 py-1 rounded">
                                {settings.temperature.toFixed(1)}
                            </span>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 ml-0 sm:ml-36">Lower values give more consistent results, higher values more creative.</p>

                    {/* Max Tokens */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="font-medium text-white flex items-center gap-2 min-w-32">
                            <Hash size={16} className="text-slate-400" />
                            Max Tokens
                        </label>
                        <select
                            value={settings.maxTokens}
                            onChange={(e) => updateSettings({ maxTokens: Number(e.target.value) })}
                            className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        >
                            <option value={2048}>2048 (Fast)</option>
                            <option value={4096}>4096 (Balanced)</option>
                            <option value={8192}>8192 (Detailed)</option>
                            <option value={16384}>16384 (Maximum)</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* ===== DISABILITY GROUPS SECTION ===== */}
            <div className="glass p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Eye size={20} className="text-primary-400" />
                    <h3 className="text-lg font-semibold text-white">{t('settings.disabilityGroups')}</h3>
                </div>
                <p className="text-sm text-slate-400 mb-4">{t('settings.disabilityGroupsDesc')}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {disabilityGroupOptions.map(({ key, label, icon: Icon, description }) => (
                        <button
                            key={key}
                            onClick={() => updateDisabilityGroups({ [key]: !settings.disabilityGroups[key as keyof typeof settings.disabilityGroups] })}
                            className={`p-4 rounded-xl border-2 transition-all text-left ${settings.disabilityGroups[key as keyof typeof settings.disabilityGroups]
                                ? 'border-primary-500 bg-primary-500/20'
                                : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                                }`}
                            aria-pressed={settings.disabilityGroups[key as keyof typeof settings.disabilityGroups]}
                        >
                            <Icon size={24} className={settings.disabilityGroups[key as keyof typeof settings.disabilityGroups] ? 'text-primary-400' : 'text-slate-500'} />
                            <p className="mt-2 font-medium text-white">{label}</p>
                            <p className="text-xs text-slate-400">{description}</p>
                        </button>
                    ))}
                </div>
            </div>

            {/* ===== ELEMENT TYPES SECTION ===== */}
            <div className="glass p-6">
                <div className="flex items-center gap-2 mb-4">
                    <FileText size={20} className="text-primary-400" />
                    <h3 className="text-lg font-semibold text-white">{t('settings.elementTypes')}</h3>
                </div>
                <p className="text-sm text-slate-400 mb-4">{t('settings.elementTypesDesc')}</p>
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                    {elementTypeOptions.map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            onClick={() => updateElementTypes({ [key]: !settings.elementTypes[key as keyof typeof settings.elementTypes] })}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all text-sm ${settings.elementTypes[key as keyof typeof settings.elementTypes]
                                ? 'border-primary-500 bg-primary-500/20 text-primary-300'
                                : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                }`}
                            aria-pressed={settings.elementTypes[key as keyof typeof settings.elementTypes]}
                        >
                            <Icon size={16} />
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ===== SCAN SETTINGS SECTION ===== */}
            <div className="glass p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Compass size={20} className="text-primary-400" />
                    <h3 className="text-lg font-semibold text-white">{t('settings.scanSettings')}</h3>
                </div>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-white">{t('settings.strictScoring')}</p>
                            <p className="text-sm text-slate-400">{t('settings.strictScoringDesc')}</p>
                        </div>
                        <button
                            onClick={() => updateSettings({ strictScoring: !settings.strictScoring })}
                            className={`w-12 h-6 rounded-full transition-colors ${settings.strictScoring ? 'bg-primary-500' : 'bg-slate-700'}`}
                            role="switch"
                            aria-checked={settings.strictScoring}
                        >
                            <span className={`block w-5 h-5 rounded-full bg-white transform transition-transform ${settings.strictScoring ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </button>
                    </div>

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-white">{t('settings.regionAnalysis')}</p>
                            <p className="text-sm text-slate-400">{t('settings.regionAnalysisDesc')}</p>
                        </div>
                        <button
                            onClick={() => updateSettings({ includeRegionAnalysis: !settings.includeRegionAnalysis })}
                            className={`w-12 h-6 rounded-full transition-colors ${settings.includeRegionAnalysis ? 'bg-primary-500' : 'bg-slate-700'}`}
                            role="switch"
                            aria-checked={settings.includeRegionAnalysis}
                        >
                            <span className={`block w-5 h-5 rounded-full bg-white transform transition-transform ${settings.includeRegionAnalysis ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </button>
                    </div>

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-white">{t('settings.generateRoadmap')}</p>
                            <p className="text-sm text-slate-400">{t('settings.generateRoadmapDesc')}</p>
                        </div>
                        <button
                            onClick={() => updateSettings({ generateRoadmap: !settings.generateRoadmap })}
                            className={`w-12 h-6 rounded-full transition-colors ${settings.generateRoadmap ? 'bg-primary-500' : 'bg-slate-700'}`}
                            role="switch"
                            aria-checked={settings.generateRoadmap}
                        >
                            <span className={`block w-5 h-5 rounded-full bg-white transform transition-transform ${settings.generateRoadmap ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <label className="font-medium text-white">{t('settings.maxPages')}</label>
                        <select
                            value={settings.maxPagesToScan || 5}
                            onChange={(e) => updateSettings({ maxPagesToScan: Number(e.target.value) })}
                            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        >
                            <option value={1}>{t('scanner.pageOptions.1')}</option>
                            <option value={3}>{t('scanner.pageOptions.3')}</option>
                            <option value={5}>{t('scanner.pageOptions.5')}</option>
                            <option value={10}>{t('scanner.pageOptions.10')}</option>
                            <option value={20}>{t('scanner.pageOptions.20')}</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3">
                <button
                    onClick={clearReports}
                    disabled={reports.length === 0}
                    className="flex items-center gap-2 px-6 py-3 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 font-medium rounded-xl border border-orange-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Trash2 size={18} />
                    {t('settings.clearReports')} ({reports.length})
                </button>
                <button
                    onClick={clearCache}
                    className="flex items-center gap-2 px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-medium rounded-xl border border-red-500/30 transition-colors"
                >
                    {cacheCleared ? <CheckCircle size={18} /> : <Trash2 size={18} />}
                    {cacheCleared ? t('settings.cleared') : t('settings.clearCache')}
                </button>
                <button
                    onClick={saveSettings}
                    className="flex items-center gap-2 px-6 py-3 bg-primary-500 hover:bg-primary-400 text-white font-medium rounded-xl transition-colors"
                >
                    {settingsSaved ? <CheckCircle size={18} /> : <Save size={18} />}
                    {settingsSaved ? t('common.saved') : t('settings.saveSettings')}
                </button>
            </div>
        </div >
    );
};

export default SettingsPanel;
