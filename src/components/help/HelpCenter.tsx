import React, { useState } from 'react';
import {
    HelpCircle,
    Book,
    ChevronRight,
    Search,
    Zap,
    Monitor,
    FileText,
    Settings,
    Info,
    MessageSquare,
    AlertCircle,
    Shield
} from 'lucide-react';

interface HelpTopic {
    id: string;
    title: string;
    icon: any;
    content: React.ReactNode;
}

export const HelpCenter: React.FC = () => {
    const [activeTopic, setActiveTopic] = useState('intro');
    const [searchQuery, setSearchQuery] = useState('');

    const topics: HelpTopic[] = [
        {
            id: 'intro',
            title: 'Welcome to Help Center',
            icon: HelpCircle,
            content: (
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white tracking-tight">Getting Started</h2>
                    <p className="text-lg text-slate-300 leading-relaxed">
                        Welcome to the AccessiMind AI User Guide. This guide is designed to help you navigate through the features
                        of our agentic accessibility analysis tool.
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 mt-8">
                        <div className="p-6 rounded-2xl bg-primary-500/10 border border-primary-500/20">
                            <h3 className="text-white font-bold mb-2 flex items-center gap-2">
                                <Zap size={18} className="text-primary-400" />
                                Interactive Help
                            </h3>
                            <p className="text-sm text-slate-400">Everything you need to know about scanning and fixing WCAG issues.</p>
                        </div>
                        <div className="p-6 rounded-2xl bg-purple-500/10 border border-purple-500/20">
                            <h3 className="text-white font-bold mb-2 flex items-center gap-2">
                                <Book size={18} className="text-purple-400" />
                                Accessibility Standards
                            </h3>
                            <p className="text-sm text-slate-400">Deep dive into WCAG 2.2 Level A, AA, and AAA conformance.</p>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'scanner',
            title: 'URL Scanner Basics',
            icon: Search,
            content: (
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white tracking-tight">Starting a Scan</h2>
                    <p className="text-slate-300">To analyze a website, follow these simple steps:</p>
                    <ul className="space-y-4">
                        {[
                            'Enter the target URL in the scanner box.',
                            'Select your target WCAG level (A, AA, or AAA).',
                            'Choose between "Deep Crawl" (multiple pages) or "Quick Scan" (single page).',
                            'Click "Start AI Analysis" and wait for the agent to complete.'
                        ].map((step, i) => (
                            <li key={i} className="flex gap-4 items-start">
                                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-800 text-primary-400 text-xs font-bold flex items-center justify-center border border-white/5">{i + 1}</span>
                                <span className="text-slate-300">{step}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-8 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex gap-4">
                        <AlertCircle className="text-amber-400 flex-shrink-0" size={24} />
                        <p className="text-sm text-amber-200/80 italic">Note: Deep crawls follow internal links automatically up to the limit set in Settings.</p>
                    </div>
                </div>
            )
        },
        {
            id: 'reports',
            title: 'Analyzing Reports',
            icon: FileText,
            content: (
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white tracking-tight">Understanding Results</h2>
                    <p className="text-slate-300">Once a scan is complete, you will see a detailed dashboard:</p>
                    <div className="space-y-4">
                        <div className="p-5 rounded-xl bg-slate-800/50 border border-white/5">
                            <h4 className="text-white font-bold mb-1 flex items-center gap-2">
                                <Monitor size={16} className="text-blue-400" />
                                Scoring Radar
                            </h4>
                            <p className="text-sm text-slate-400">The overall score represents your compliance level based on our strict AI scoring model.</p>
                        </div>
                        <div className="p-5 rounded-xl bg-slate-800/50 border border-white/5">
                            <h4 className="text-white font-bold mb-1 flex items-center gap-2">
                                <Shield size={16} className="text-green-400" />
                                Category Breakdown
                            </h4>
                            <p className="text-sm text-slate-400">See how you score in Perceivable, Operable, Understandable, and Robust principles.</p>
                        </div>
                        <div className="p-5 rounded-xl bg-slate-800/50 border border-white/5">
                            <h4 className="text-white font-bold mb-1 flex items-center gap-2">
                                <Zap size={16} className="text-purple-400" />
                                AI Fix Agent
                            </h4>
                            <p className="text-sm text-slate-400">Click on any issue to see technical details and ask our AI expert for a remediation plan.</p>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'settings',
            title: 'Advanced Settings',
            icon: Settings,
            content: (
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white tracking-tight">Configuration</h2>
                    <p className="text-slate-300">Tailor the application to your testing needs:</p>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <h4 className="text-primary-400 font-bold text-sm uppercase">Ollama Integration</h4>
                            <p className="text-xs text-slate-500">Configure your local or remote Ollama server and select the AI model for analysis.</p>
                        </div>
                        <div className="space-y-2">
                            <h4 className="text-primary-400 font-bold text-sm uppercase">Crawl Depth</h4>
                            <p className="text-xs text-slate-500">Set the maximum number of pages the agent should navigate during a deep crawl.</p>
                        </div>
                        <div className="space-y-2">
                            <h4 className="text-primary-400 font-bold text-sm uppercase">Element Filtering</h4>
                            <p className="text-xs text-slate-500">Toggle specific tests like Color Contrast, Tables, or Forms focus.</p>
                        </div>
                        <div className="space-y-2">
                            <h4 className="text-primary-400 font-bold text-sm uppercase">Storage</h4>
                            <p className="text-xs text-slate-500">Clear your local report history or server cache to start fresh.</p>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'faq',
            title: 'FAQ & Troubleshooting',
            icon: MessageSquare,
            content: (
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white tracking-tight">Common Questions</h2>
                    <div className="space-y-4">
                        <details className="group glass-sm p-4 rounded-xl cursor-pointer">
                            <summary className="text-white font-medium flex items-center justify-between list-none">
                                Why is my score lower than other tools?
                                <ChevronRight className="group-open:rotate-90 transition-transform" />
                            </summary>
                            <p className="text-sm text-slate-400 mt-3 pl-2 border-l-2 border-primary-500/50">
                                AccessiMind uses strict agentic scoring that simulates real user struggle. We prioritize impact on end-users over theoretical compliance checks.
                            </p>
                        </details>
                        <details className="group glass-sm p-4 rounded-xl cursor-pointer">
                            <summary className="text-white font-medium flex items-center justify-between list-none">
                                How can I update the AI model?
                                <ChevronRight className="group-open:rotate-90 transition-transform" />
                            </summary>
                            <p className="text-sm text-slate-400 mt-3 pl-2 border-l-2 border-primary-500/50">
                                Go to Settings &gt; AI Settings. Ensure your Ollama server is running, then click the refresh icon next to the model selector.
                            </p>
                        </details>
                    </div>
                </div>
            )
        }
    ];

    const filteredTopics = topics.filter(t =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] bg-slate-900/50 rounded-3xl border border-white/10 overflow-hidden animate-fade-in shadow-2xl">
            {/* Toolbar */}
            <div className="p-4 border-b border-white/5 bg-slate-900/80 flex items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input
                        type="text"
                        placeholder="Search help guide..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                    />
                </div>
                <div className="hidden md:flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Book size={14} /> User Guide</span>
                    <span className="flex items-center gap-1"><Info size={14} /> v2.0.0</span>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Left Sidebar (Topics) */}
                <nav
                    className="w-72 border-r border-white/5 bg-slate-900/20 overflow-y-auto p-4 space-y-2"
                    aria-label="Help Topics Navigation"
                >
                    <p className="px-3 mb-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Chapters</p>
                    {filteredTopics.map((topic) => (
                        <button
                            key={topic.id}
                            onClick={() => setActiveTopic(topic.id)}
                            className={`
                                w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200
                                ${activeTopic === topic.id
                                    ? 'bg-primary-500/10 text-primary-300 border border-primary-500/20'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'}
                            `}
                            aria-current={activeTopic === topic.id ? 'true' : undefined}
                        >
                            <topic.icon size={18} className={activeTopic === topic.id ? 'text-primary-400' : 'text-slate-500'} />
                            <span className="text-sm font-medium">{topic.title}</span>
                            {activeTopic === topic.id && <ChevronRight size={14} className="ml-auto opacity-50" />}
                        </button>
                    ))}

                    {filteredTopics.length === 0 && (
                        <div className="text-center py-6">
                            <p className="text-xs text-slate-500">No matching topics found.</p>
                        </div>
                    )}
                </nav>

                {/* Right Content Area */}
                <main
                    className="flex-1 overflow-y-auto bg-slate-900/40 p-8 md:p-12 lg:p-16 scroll-smooth"
                    aria-label="Help Content"
                >
                    <div className="max-w-3xl mx-auto">
                        {topics.find(t => t.id === activeTopic)?.content}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default HelpCenter;
