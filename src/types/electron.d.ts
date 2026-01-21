export { };

declare global {
    interface Window {
        electronAPI: {
            onNavigate: (callback: (tab: 'scanner' | 'reports' | 'settings') => void) => () => void;
            onUpdateSettings: (callback: (params: { type: 'settings' | 'disabilityGroups' | 'elementTypes', data: any }) => void) => () => void;
            saveAppStorage: (data: any) => Promise<boolean>;
            loadAppStorage: () => Promise<any>;

            // SQLite3 Database
            saveReport: (report: any) => Promise<boolean>;
            getAllReports: () => Promise<any[]>;
            deleteReport: (id: string) => Promise<boolean>;
            clearReports: () => Promise<boolean>;
        };
    }
}
