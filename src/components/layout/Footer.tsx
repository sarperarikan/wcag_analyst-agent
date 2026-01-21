import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
    const { t } = useTranslation();

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // Focus the header or main content for accessibility after scrolling
        document.getElementById('main-content')?.focus();
    };

    return (
        <footer className="mt-auto py-8 border-t border-white/5">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex flex-col items-center md:items-start gap-2">
                    <p className="text-sm text-slate-400">
                        {t('common.copyright')}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        Made with <Heart size={12} className="text-red-500 fill-red-500" /> for inclusive design
                        <span className="text-slate-700 mx-2">|</span>
                        {t('common.version')}
                    </p>
                </div>

                <button
                    onClick={scrollToTop}
                    className="group flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/50 hover:bg-primary-500/10 border border-slate-700 hover:border-primary-500/30 text-slate-400 hover:text-primary-400 transition-all duration-300"
                    aria-label={t('common.backToTop')}
                >
                    <span className="text-sm font-medium">{t('common.backToTop')}</span>
                    <div className="w-8 h-8 rounded-full bg-slate-900 group-hover:bg-primary-500 flex items-center justify-center transition-colors">
                        <ArrowUp size={16} className="group-hover:text-white transition-colors" />
                    </div>
                </button>
            </div>
        </footer>
    );
};
