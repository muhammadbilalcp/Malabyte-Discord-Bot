/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Code2, Download, PlayCircle, Sliders } from 'lucide-react';
import { BotConfigurator } from './components/BotConfigurator';
import { CodeViewer } from './components/CodeViewer';
import { DeployGuide } from './components/DeployGuide';
import { InteractivePreview } from './components/InteractivePreview';
import {
  BotConfig,
  DEFAULT_BOT_CONFIG,
  generateMainPy,
  generateRequirementsTxt,
} from './lib/botGenerator';

type TabId = 'code' | 'configure' | 'preview' | 'deploy';

const STORAGE_KEY = 'malabyte_studio_config_v1';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Code2 }[] = [
  { id: 'code', label: 'Code & Files', icon: Code2 },
  { id: 'configure', label: 'Configure', icon: Sliders },
  { id: 'preview', label: 'Preview', icon: PlayCircle },
  { id: 'deploy', label: 'Deploy Guide', icon: BookOpen },
];

const TAB_TITLES: Record<TabId, string> = {
  code: 'Code & Files',
  configure: 'Configure',
  preview: 'Interactive Preview',
  deploy: 'Deploy & API Guide',
};

function loadSavedConfig(): BotConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BOT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BotConfig>;
    return { ...DEFAULT_BOT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_BOT_CONFIG;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('code');
  const [config, setConfig] = useState<BotConfig>(loadSavedConfig);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const mainPy = useMemo(() => generateMainPy(config), [config]);
  const requirementsTxt = useMemo(() => generateRequirementsTxt(config), [config]);

  const triggerDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeModuleCount = [
    config.includeServerBuilder,
    config.includeAiChat,
    config.includeTickets,
    config.includeFunGames,
    config.includeModeration,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#E6EDF3] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-[#1E2633] bg-[#0F141B]">
        <div className="h-14 px-5 flex items-center border-b border-[#1E2633]">
          <span className="font-display text-base font-semibold tracking-tight text-[#E6EDF3] whitespace-nowrap shrink-0">
            Malabyte
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1A222E] text-[#E6EDF3]'
                    : 'text-[#9AA6B8] hover:text-[#E6EDF3] hover:bg-[#151B24]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#8B9BE8]' : 'text-[#7D8590]'}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-[#1E2633] space-y-1.5 text-xs text-[#7D8590]">
          <div className="text-[#C9D1D9] font-medium">300 MB Pterodactyl Target</div>
          <div>Single-file main.py</div>
          <div>discord.py v2.3+ · google-genai</div>
          <div className="font-mono tabular-nums pt-1 text-[#9AA6B8]">
            {activeModuleCount} / 5 modules enabled
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-60 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-8 border-b border-[#1E2633] bg-[#0D1117]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="md:hidden font-display font-semibold text-[#E6EDF3] whitespace-nowrap shrink-0">
              Malabyte
            </span>
            <span className="hidden md:inline text-[#7D8590] whitespace-nowrap shrink-0">
              Malabyte
            </span>
            <span className="text-[#566070]" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-[#E6EDF3] truncate">
              {TAB_TITLES[activeTab]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerDownload('requirements.txt', requirementsTxt)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#151B24] hover:bg-[#1E2633] border border-[#2B3444] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              requirements.txt
            </button>
            <button
              type="button"
              onClick={() => triggerDownload('main.py', mainPy)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download main.py
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <nav
          className="md:hidden flex items-center gap-1 px-4 py-2 border-b border-[#1E2633] bg-[#0F141B] overflow-x-auto"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-[#1E2633] text-[#E6EDF3]' : 'text-[#9AA6B8] hover:text-[#E6EDF3]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-8">
          <div className="mb-7 space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#E6EDF3] text-balance">
              Lightweight Discord.py &amp; Gemini bot, ready to upload
            </h1>
            <p className="text-sm text-[#9AA6B8] max-w-3xl">
              Single-file <span className="font-mono text-[#C9D1D9]">main.py</span> and{' '}
              <span className="font-mono text-[#C9D1D9]">requirements.txt</span> engineered for 300 MB Pterodactyl hosting—with persistent ticket buttons, slash commands, server builder, moderation, mini-games, and Gemini AI replies under 1,900 characters.
            </p>
          </div>

          {activeTab === 'code' && (
            <CodeViewer
              config={config}
              mainPy={mainPy}
              requirementsTxt={requirementsTxt}
              onDownload={triggerDownload}
            />
          )}

          {activeTab === 'configure' && (
            <BotConfigurator
              config={config}
              onChange={setConfig}
              onViewCode={() => setActiveTab('code')}
            />
          )}

          {activeTab === 'preview' && <InteractivePreview config={config} />}

          {activeTab === 'deploy' && <DeployGuide />}
        </main>
      </div>
    </div>
  );
}
