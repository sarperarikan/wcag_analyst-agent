import React from 'react';
import { Scan, FileText, Settings, Cpu, Zap, X, HelpCircle, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const { activeTab, setActiveTab, settings, isConnected } = useAppStore();

    const menuItems = [
        { id: 'scanner' as const, label: t('nav.scanner'), icon: Scan, description: t('nav.scannerDesc') },
        { id: 'reports' as const, label: t('nav.reports'), icon: FileText, description: t('nav.reportsDesc') },
        { id: 'settings' as const, label: t('nav.settings'), icon: Settings, description: t('nav.settingsDesc') },
        { id: 'help' as const, label: t('nav.help'), icon: HelpCircle, description: t('nav.helpDesc') },
        { id: 'about' as const, label: t('nav.about'), icon: Info, description: t('nav.aboutDesc') },
    ];

    const handleNavClick = (tab: 'scanner' | 'reports' | 'settings' | 'help' | 'about') => {
        setActiveTab(tab);
        onClose();
    };

    return (
        <>
            {/* Overlay for mobile */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                id="main-nav"
                role="navigation"
                aria-label={t('nav.mainNav')}
                className={`
                    fixed top-0 left-0 z-50 h-screen w-[280px]
                    bg-slate-900/95 backdrop-blur-xl border-r border-white/10
                    flex flex-col
                    transition-transform duration-300 ease-out
                    ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                `}
            >
                {/* Header */}
                <header className="flex items-center justify-between p-6 border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center">
                            <Zap size={22} className="text-white" />
                        </div>
                        <div>
                            <span className="block text-lg font-bold text-white">{t('brand.name')}</span>
                            <span className="text-xs text-slate-400">{t('brand.tagline')}</span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-slate-400"
                        aria-label={t('nav.closeNav')}
                    >
                        <X size={20} />
                    </button>
                </header>

                {/* Navigation */}
                <nav className="flex-1 p-4 overflow-y-auto" aria-label="Primary">
                    <p className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        {t('nav.navigation')}
                    </p>
                    <ul role="menubar" className="space-y-1">
                        {menuItems.map((item) => (
                            <li key={item.id} role="none">
                                <button
                                    role="menuitem"
                                    onClick={() => handleNavClick(item.id)}
                                    aria-current={activeTab === item.id ? 'page' : undefined}
                                    className={`
                                        w-full flex items-center gap-3 px-4 py-3 rounded-xl
                                        text-left font-medium transition-all duration-200
                                        focus-visible:outline-2 focus-visible:outline-primary-400 focus-visible:outline-offset-2
                                        ${activeTab === item.id
                                            ? 'bg-primary-500/20 text-primary-300 shadow-lg shadow-primary-500/10'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                        }
                                    `}
                                >
                                    <item.icon size={20} aria-hidden="true" />
                                    <span>{item.label}</span>
                                </button>
                                <span className="sr-only">{item.description}</span>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* Footer */}
                <footer className="p-4 border-t border-white/10">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50">
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center">
                                <Cpu size={18} className="text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                    {settings.selectedModel || t('header.noModel')}
                                </p>
                                <p className="text-xs flex items-center gap-1.5">
                                    <span
                                        className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}
                                        aria-hidden="true"
                                    />
                                    <span className={isConnected ? 'text-green-400' : 'text-slate-500'}>
                                        {isConnected ? t('common.connected') : t('common.offline')}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                </footer>
            </aside>
        </>
    );
};
