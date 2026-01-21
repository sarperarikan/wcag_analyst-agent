// Zustand Store for Application State
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AccessibilityReport, OllamaModel, DisabilityGroupSettings } from '../types';
import { stripHeavyData, MAX_STORED_REPORTS } from './storageUtils';

// Element types to scan
export interface ElementScanSettings {
    images: boolean;        // <img> alt text, decorative images
    links: boolean;         // <a> accessible names, purpose
    buttons: boolean;       // <button> accessible names
    forms: boolean;         // <input>, <select>, <textarea> labels
    headings: boolean;      // Heading hierarchy h1-h6
    tables: boolean;        // <table> headers, captions
    iframes: boolean;       // <iframe> titles
    media: boolean;         // <video>, <audio> captions, controls
    landmarks: boolean;     // ARIA landmarks, regions
    focusOrder: boolean;    // Tab order, focus visibility
    colorContrast: boolean; // Text contrast ratios
    language: boolean;      // Lang attributes
}

interface AppSettings {
    // Ollama Settings
    baseUrl: string;
    selectedModel: string;
    temperature: number;
    maxTokens: number;
    // Scan Settings
    disabilityGroups: DisabilityGroupSettings;
    elementTypes: ElementScanSettings;
    maxPagesToScan: number;
    wcagVersion: '2.1' | '2.2';
    includeRegionAnalysis: boolean;
    generateRoadmap: boolean;
    strictScoring: boolean; // More realistic scoring
}

interface AppState {
    // Settings
    settings: AppSettings;
    updateSettings: (settings: Partial<AppSettings>) => void;
    updateDisabilityGroups: (groups: Partial<DisabilityGroupSettings>) => void;
    updateElementTypes: (types: Partial<ElementScanSettings>) => void;
    saveSettings: () => void;
    clearCache: () => void;
    settingsSaved: boolean;
    cacheCleared: boolean;

    // Ollama Models
    models: OllamaModel[];
    setModels: (models: OllamaModel[]) => void;
    isLoadingModels: boolean;
    setIsLoadingModels: (loading: boolean) => void;
    modelsError: string | null;
    setModelsError: (error: string | null) => void;

    // Connection Status
    isConnected: boolean;
    setIsConnected: (connected: boolean) => void;

    // Scanning State
    isScanning: boolean;
    setIsScanning: (scanning: boolean) => void;
    scanProgress: number;
    setScanProgress: (progress: number) => void;
    scanStatus: string;
    setScanStatus: (status: string) => void;
    currentUrl: string;
    setCurrentUrl: (url: string) => void;

    // Reports
    reports: AccessibilityReport[];
    addReport: (report: AccessibilityReport) => void;
    removeReport: (id: string) => void;
    clearReports: () => void;
    currentReport: AccessibilityReport | null;
    setCurrentReport: (report: AccessibilityReport | null) => void;

    // UI State
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
    activeTab: 'scanner' | 'reports' | 'settings' | 'help' | 'about';
    setActiveTab: (tab: 'scanner' | 'reports' | 'settings' | 'help' | 'about') => void;

    // Database Sync
    loadReportsFromDb: () => Promise<void>;
}

export const defaultElementTypes: ElementScanSettings = {
    images: true,
    links: true,
    buttons: true,
    forms: true,
    headings: true,
    tables: true,
    iframes: true,
    media: true,
    landmarks: true,
    focusOrder: true,
    colorContrast: true,
    language: true,
};

const defaultSettings: AppSettings = {
    baseUrl: 'http://accessiai.org:11434',
    selectedModel: '',
    temperature: 0.3, // Lower for more consistent results
    maxTokens: 8192,
    disabilityGroups: {
        visual: true,
        hearing: true,
        motor: true,
        cognitive: true,
    },
    elementTypes: defaultElementTypes,
    maxPagesToScan: 5,
    wcagVersion: '2.2',
    includeRegionAnalysis: true,
    generateRoadmap: true,
    strictScoring: true, // Realistic scoring by default
};

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            // Settings
            settings: defaultSettings,
            settingsSaved: false,
            updateSettings: (newSettings) =>
                set((state) => ({
                    settings: { ...state.settings, ...newSettings },
                    settingsSaved: false,
                })),
            updateDisabilityGroups: (groups) =>
                set((state) => ({
                    settings: {
                        ...state.settings,
                        disabilityGroups: { ...state.settings.disabilityGroups, ...groups },
                    },
                    settingsSaved: false,
                })),
            updateElementTypes: (types) =>
                set((state) => ({
                    settings: {
                        ...state.settings,
                        elementTypes: { ...state.settings.elementTypes, ...types },
                    },
                    settingsSaved: false,
                })),
            saveSettings: () => {
                set({ settingsSaved: true });
                setTimeout(() => set({ settingsSaved: false }), 2000);
            },
            cacheCleared: false,
            clearCache: () => {
                // Clear localStorage
                localStorage.removeItem('accessimind-storage');
                // Reset to defaults
                set({
                    settings: defaultSettings,
                    reports: [],
                    currentReport: null,
                    cacheCleared: true,
                });
                setTimeout(() => {
                    set({ cacheCleared: false });
                    window.location.reload();
                }, 1500);
            },

            // Ollama Models
            models: [],
            setModels: (models) => set({ models }),
            isLoadingModels: false,
            setIsLoadingModels: (isLoadingModels) => set({ isLoadingModels }),
            modelsError: null,
            setModelsError: (modelsError) => set({ modelsError }),

            // Connection Status
            isConnected: false,
            setIsConnected: (isConnected) => set({ isConnected }),

            // Scanning State
            isScanning: false,
            setIsScanning: (isScanning) => set({ isScanning }),
            scanProgress: 0,
            setScanProgress: (scanProgress) => set({ scanProgress }),
            scanStatus: '',
            setScanStatus: (scanStatus) => set({ scanStatus }),
            currentUrl: '',
            setCurrentUrl: (currentUrl) => set({ currentUrl }),

            // Reports
            reports: [],
            addReport: async (report) => {
                const strippedReport = stripHeavyData(report);
                if (window.electronAPI) {
                    await window.electronAPI.saveReport(strippedReport);
                }
                set((state) => ({
                    reports: [strippedReport, ...state.reports].slice(0, MAX_STORED_REPORTS),
                }));
            },
            removeReport: async (id) => {
                if (window.electronAPI) {
                    await window.electronAPI.deleteReport(id);
                }
                set((state) => ({
                    reports: state.reports.filter((r) => r.id !== id),
                }));
            },
            clearReports: async () => {
                if (window.electronAPI) {
                    await window.electronAPI.clearReports();
                }
                set({ reports: [], currentReport: null });
            },
            currentReport: null,
            setCurrentReport: (currentReport) => set({ currentReport }),

            // UI State
            sidebarOpen: true,
            setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
            activeTab: 'scanner',
            setActiveTab: (activeTab) => set({ activeTab }),

            // Database Load
            loadReportsFromDb: async () => {
                if (window.electronAPI) {
                    const reports = await window.electronAPI.getAllReports();
                    set({ reports: reports.map(stripHeavyData) });
                }
            },
        }),
        {
            name: 'accessimind-storage',
            storage: createJSONStorage(() => ({
                getItem: async (name) => {
                    console.log(`[Store] Fetching ${name} from storage...`);
                    if (window.electronAPI) {
                        const data = await window.electronAPI.loadAppStorage();
                        console.log(`[Store] Data loaded from Electron:`, data ? 'Success' : 'Empty');
                        return data ? data[name] || null : null;
                    }
                    return localStorage.getItem(name);
                },
                setItem: async (name, value) => {
                    console.log(`[Store] Saving ${name} to storage...`);
                    if (window.electronAPI) {
                        const currentData = await window.electronAPI.loadAppStorage() || {};
                        currentData[name] = value;
                        const success = await window.electronAPI.saveAppStorage(currentData);
                        console.log(`[Store] Save result:`, success ? 'Success' : 'Failed');
                    } else {
                        localStorage.setItem(name, value);
                    }
                },
                removeItem: async (name) => {
                    console.log(`[Store] Removing ${name} from storage...`);
                    if (window.electronAPI) {
                        const currentData = await window.electronAPI.loadAppStorage() || {};
                        delete currentData[name];
                        await window.electronAPI.saveAppStorage(currentData);
                    } else {
                        localStorage.removeItem(name);
                    }
                }
            })),
            partialize: (state) => ({
                settings: state.settings,
                // reports are now handled by SQLite
            } as any),
        }
    )
);
