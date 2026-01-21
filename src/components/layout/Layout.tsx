import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { useAppStore } from '../../store/appStore';

interface LayoutProps {
    children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    const { t } = useTranslation();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { activeTab } = useAppStore();

    const pageTitles: Record<string, string> = {
        scanner: t('nav.scanner'),
        reports: t('reports.title'),
        settings: t('settings.title'),
        help: t('nav.help'),
        about: t('nav.about'),
    };

    const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
    const closeSidebar = () => setSidebarOpen(false);

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

            <main
                id="main-content"
                role="main"
                tabIndex={-1}
                className="flex-1 ml-0 lg:ml-[280px] transition-all duration-300 flex flex-col"
            >
                <Header
                    onMenuClick={toggleSidebar}
                    title={pageTitles[activeTab]}
                />

                <div className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full animate-fade-in">
                    {children}
                    <Footer />
                </div>
            </main>
        </div>
    );
};
