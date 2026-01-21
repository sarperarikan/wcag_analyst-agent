import React from 'react';
import { useTranslation } from 'react-i18next';
import { Layout } from './components/layout';
import { ScannerPage } from './components/scanner';
import { ReportViewer } from './components/report';
import { SettingsPanel } from './components/settings';
import { HelpCenter } from './components/help';
import { AboutPanel } from './components/about';
import { useAppStore } from './store/appStore';
import './styles/index.css';

const App: React.FC = () => {
    const { t } = useTranslation();
    const {
        activeTab,
        setActiveTab,
        updateSettings,
        updateDisabilityGroups,
        updateElementTypes,
        loadReportsFromDb
    } = useAppStore();

    // Load reports from SQLite on startup
    React.useEffect(() => {
        loadReportsFromDb();
    }, [loadReportsFromDb]);

    React.useEffect(() => {
        if (window.electronAPI) {
            const cleanupNav = window.electronAPI.onNavigate((tab) => {
                setActiveTab(tab);
                if (tab === 'reports') {
                    useAppStore.getState().setCurrentReport(null);
                }
            });

            const cleanupSettings = window.electronAPI.onUpdateSettings(({ type, data }) => {
                switch (type) {
                    case 'settings':
                        updateSettings(data);
                        break;
                    case 'disabilityGroups':
                        updateDisabilityGroups(data);
                        break;
                    case 'elementTypes':
                        updateElementTypes(data);
                        break;
                }
            });

            return () => {
                cleanupNav();
                cleanupSettings();
            };
        }
    }, [setActiveTab, updateSettings, updateDisabilityGroups, updateElementTypes]);

    const renderContent = () => {
        switch (activeTab) {
            case 'scanner':
                return <ScannerPage />;
            case 'reports':
                return <ReportViewer />;
            case 'settings':
                return <SettingsPanel />;
            case 'help':
                return <HelpCenter />;
            case 'about':
                return <AboutPanel />;
            default:
                return <ScannerPage />;
        }
    };

    return (
        <>
            {/* WCAG 2.4.1 - Skip Links */}
            <a href="#main-content" className="skip-link">
                {t('nav.skipToMain')}
            </a>
            <a href="#main-nav" className="skip-link" style={{ left: '180px' }}>
                {t('nav.skipToNav')}
            </a>

            <Layout>
                {renderContent()}
            </Layout>
        </>
    );
};

export default App;
