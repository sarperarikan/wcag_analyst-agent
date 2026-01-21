import React from 'react';
import { Menu, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';

interface HeaderProps {
    onMenuClick: () => void;
    title: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick, title }) => {
    const { t } = useTranslation();
    const { isConnected } = useAppStore();

    return (
        <header
            role="banner"
            className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 md:px-6 bg-slate-900/80 backdrop-blur-xl border-b border-white/10"
        >
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-slate-400 transition-colors"
                    aria-label={t('nav.toggleNav')}
                >
                    <Menu size={24} />
                </button>
                <h1 className="text-lg md:text-xl font-semibold text-white">
                    {title}
                </h1>
            </div>

            <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800">
                    <span
                        className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}
                        aria-hidden="true"
                    />
                    <span className="text-sm text-slate-400">
                        {isConnected ? t('header.ollamaReady') : t('common.offline')}
                    </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary-500/20 to-purple-500/20 border border-primary-500/30">
                    <Zap size={14} className="text-primary-400" />
                    <span className="text-sm font-medium text-primary-300">WCAG 2.2</span>
                </div>
            </div>
        </header>
    );
};
