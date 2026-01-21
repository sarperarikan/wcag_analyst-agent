import React from 'react';
import { Sparkles, Mail, Zap, Shield, Award } from 'lucide-react';

export const AboutPanel: React.FC = () => {

    const stats = [
        { label: 'Version', value: '2.0.0-agentic', icon: Zap },
        { label: 'Release', value: 'Jan 2026', icon: Award },
        { label: 'License', value: 'Enterprise', icon: Shield },
    ];

    return (
        <div className="space-y-8 animate-fade-in pb-20">
            {/* Hero Card */}
            <div className="glass overflow-hidden relative group">
                {/* Decorative Background */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 blur-[100px] -z-10 group-hover:bg-primary-500/20 transition-all duration-700" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 blur-[100px] -z-10 group-hover:bg-purple-500/20 transition-all duration-700" />

                <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-10">
                    {/* Logo Section */}
                    <div className="relative">
                        <div className="w-32 h-32 md:w-40 md:h-40 rounded-3xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-primary-500/20 animate-float">
                            <Zap size={64} className="text-white" />
                        </div>
                        <div className="absolute -bottom-2 -right-2 w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center shadow-xl">
                            <Sparkles size={24} className="text-amber-400" />
                        </div>
                    </div>

                    {/* Text Section */}
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-2 tracking-tight">
                            AccessiMind <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">AI</span>
                        </h1>
                        <p className="text-lg text-slate-400 mb-6 font-medium">World-Class Agentic WCAG 2.2 Analysis System</p>

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                            <div className="px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-semibold">
                                Developed by Sarper Arıkan
                            </div>
                            <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-slate-400 text-sm font-medium">
                                © 2026 All Rights Reserved
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats/Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat) => (
                    <div key={stat.label} className="glass-sm p-6 flex items-center gap-4 hover:border-primary-500/30 transition-all duration-300 group">
                        <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center group-hover:bg-primary-500/20 transition-colors">
                            <stat.icon size={24} className="text-primary-400" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{stat.label}</p>
                            <p className="text-lg font-bold text-white tracking-wide">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Content Section */}
            <div className="grid lg:grid-cols-2 gap-8">
                {/* Mission */}
                <div className="glass p-8">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                        <Shield className="text-primary-400" size={24} />
                        Our Mission
                    </h2>
                    <p className="text-slate-400 leading-relaxed text-base">
                        AccessiMind AI was built with a single goal: to make the digital world accessible to everyone.
                        By leveraging advanced AI agents and cutting-edge accessibility standards, we provide automated,
                        human-level audits that help developers fix issues before they reach users.
                    </p>
                </div>

                {/* Contact & Support */}
                <div className="glass p-8">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                        <Mail className="text-purple-400" size={24} />
                        Contact & Support
                    </h2>
                    <p className="text-slate-400 mb-6 text-base">
                        Have questions or need enterprise support? Feel free to reach out to the lead developer.
                    </p>

                    <div className="space-y-4">
                        <a
                            href="mailto:sarperarikan@gmail.com"
                            className="flex items-center gap-4 p-4 rounded-xl bg-slate-800/50 border border-white/5 hover:border-primary-500/50 hover:bg-slate-800 transition-all group"
                        >
                            <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center group-hover:bg-primary-500/20">
                                <Mail size={20} className="text-primary-400" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Email Developer</p>
                                <p className="text-white font-medium">sarperarikan@gmail.com</p>
                            </div>
                        </a>
                    </div>
                </div>
            </div>

            {/* Footer Tag */}
            <div className="text-center py-8">
                <p className="text-slate-500 text-sm flex items-center justify-center gap-2">
                    Built for excellence in web accessibility.
                </p>
            </div>
        </div>
    );
};

export default AboutPanel;
