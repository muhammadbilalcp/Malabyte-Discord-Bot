import { RotateCcw } from 'lucide-react';
import { BotConfig, DEFAULT_BOT_CONFIG } from '../lib/botGenerator';

interface BotConfiguratorProps {
  config: BotConfig;
  onChange: (next: BotConfig) => void;
  onViewCode: () => void;
}

interface ModuleOption {
  key: keyof Pick<
    BotConfig,
    | 'includeServerBuilder'
    | 'includeAiChat'
    | 'includeTickets'
    | 'includeFunGames'
    | 'includeModeration'
  >;
  title: string;
  commands: string;
  detail: string;
}

const MODULES: ModuleOption[] = [
  {
    key: 'includeServerBuilder',
    title: 'Server Builder',
    commands: '/build_server',
    detail: 'Creates Admin, Moderator, and Member roles plus organized categories and text/voice channels.',
  },
  {
    key: 'includeAiChat',
    title: 'Gemini AI Chat',
    commands: '/ai · @mention',
    detail: 'Calls Gemini via google-genai in a worker thread with replies clamped under 1,900 characters.',
  },
  {
    key: 'includeTickets',
    title: 'Ticket Management',
    commands: '/ticket_panel · Open / Close buttons',
    detail: 'Persistent views survive bot restarts and keep one open ticket-username channel per member.',
  },
  {
    key: 'includeFunGames',
    title: 'Entertainment & Mini-Games',
    commands: '/8ball · /coinflip · /roast · /rps · /trivia',
    detail: 'Zero-memory built-in responses with interactive Rock Paper Scissors and Trivia buttons.',
  },
  {
    key: 'includeModeration',
    title: 'Moderation Basics',
    commands: '/kick · /ban · /timeout · /clear',
    detail: 'Includes permission checks, role hierarchy guards, and friendly ephemeral error messages.',
  },
];

export function BotConfigurator({ config, onChange, onViewCode }: BotConfiguratorProps) {
  const update = <K extends keyof BotConfig>(key: K, value: BotConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-5">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-xl font-semibold text-[#E6EDF3]">Customize your generated main.py</h2>
          <p className="text-sm text-[#9AA6B8]">
            Changes update the Python script and requirements.txt immediately. Credentials stay as safe placeholders here—never enter real API keys or tokens in this browser app.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_BOT_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9AA6B8] hover:text-[#E6EDF3] border border-[#1E2633] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={onViewCode}
            className="px-4 py-2 text-xs font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            View Updated Code
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: General & AI Settings */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-5">
            <h3 className="text-base font-semibold text-[#E6EDF3]">Identity & Hosting</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">Bot display name</span>
                <input
                  type="text"
                  value={config.botName}
                  onChange={(e) => update('botName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">Discord status activity</span>
                <input
                  type="text"
                  value={config.activityText}
                  onChange={(e) => update('activityText', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">Ticket category name</span>
                <input
                  type="text"
                  value={config.ticketCategoryName}
                  onChange={(e) => update('ticketCategoryName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">
                  Message cache limit ({config.maxMessagesCache})
                </span>
                <input
                  type="range"
                  min={25}
                  max={300}
                  step={25}
                  value={config.maxMessagesCache}
                  onChange={(e) => update('maxMessagesCache', Number(e.target.value))}
                  className="w-full accent-[#5865F2] mt-2 cursor-pointer"
                />
                <div className="text-xs text-[#7D8590]">Lower values save RAM on 300 MB containers.</div>
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1E2633]">
              <span className="text-xs font-medium text-[#9AA6B8]">Credential variable format in main.py</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => update('credentialStyle', 'env_with_placeholder')}
                  className={`px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    config.credentialStyle === 'env_with_placeholder'
                      ? 'bg-[#5865F2]/15 border-[#5865F2] text-[#E6EDF3]'
                      : 'bg-[#0D1117] border-[#1E2633] text-[#9AA6B8] hover:text-[#E6EDF3]'
                  }`}
                >
                  Environment variable + placeholder
                </button>
                <button
                  type="button"
                  onClick={() => update('credentialStyle', 'plain_placeholder')}
                  className={`px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    config.credentialStyle === 'plain_placeholder'
                      ? 'bg-[#5865F2]/15 border-[#5865F2] text-[#E6EDF3]'
                      : 'bg-[#0D1117] border-[#1E2633] text-[#9AA6B8] hover:text-[#E6EDF3]'
                  }`}
                >
                  Plain placeholder string
                </button>
              </div>
              <p className="text-xs text-[#7D8590]">
                Environment variables let you set DISCORD_TOKEN and GEMINI_API_KEY in Pterodactyl Startup Variables without pasting secrets into code.
              </p>
            </div>

            <label className="flex items-start gap-3 pt-2 border-t border-[#1E2633] cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableOwnerSyncHint}
                onChange={(e) => update('enableOwnerSyncHint', e.target.checked)}
                className="mt-1 accent-[#5865F2] cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-[#E6EDF3]">Include /sync_here admin command</div>
                <div className="text-xs text-[#7D8590]">
                  Handy when testing: copies global slash commands into the current server immediately instead of waiting for global propagation.
                </div>
              </div>
            </label>
          </div>

          <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-5">
            <h3 className="text-base font-semibold text-[#E6EDF3]">Gemini AI Configuration</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">Model ID</span>
                <select
                  value={config.geminiModel}
                  onChange={(e) =>
                    update(
                      'geminiModel',
                      e.target.value as BotConfig['geminiModel'],
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2]"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended)</option>
                  <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite (Fastest)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Higher reasoning)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#9AA6B8]">
                  Per-user cooldown ({config.aiCooldownSeconds}s)
                </span>
                <input
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={config.aiCooldownSeconds}
                  onChange={(e) => update('aiCooldownSeconds', Number(e.target.value))}
                  className="w-full accent-[#5865F2] mt-2 cursor-pointer"
                />
                <div className="text-xs text-[#7D8590]">Protects your API quota from spam mentions.</div>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#9AA6B8]">System instruction</span>
              <textarea
                rows={3}
                value={config.systemInstruction}
                onChange={(e) => update('systemInstruction', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2] resize-y"
              />
            </label>
          </div>
        </div>

        {/* Right: Feature Modules */}
        <div className="lg:col-span-5">
          <div className="border border-[#1E2633] bg-[#151B24] rounded-lg divide-y divide-[#1E2633]">
            <div className="p-5">
              <h3 className="text-base font-semibold text-[#E6EDF3]">Included Modules</h3>
              <p className="text-xs text-[#7D8590] mt-1">
                Disable any module you don&apos;t need to shrink main.py and memory usage.
              </p>
            </div>
            {MODULES.map((mod) => {
              const checked = config[mod.key];
              return (
                <label
                  key={mod.key}
                  className="flex items-start justify-between gap-4 p-5 hover:bg-[#1A222E] transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-[#E6EDF3]">{mod.title}</div>
                    <div className="text-xs font-mono text-[#8B9BE8]">{mod.commands}</div>
                    <div className="text-xs text-[#9AA6B8] leading-relaxed">{mod.detail}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => update(mod.key, e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#5865F2] shrink-0 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
