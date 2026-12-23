import { AlertTriangle, Check, Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';

export function DeployGuide() {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 1600);
  };

  const pipCmd = 'pip install --no-cache-dir -r requirements.txt';
  const runCmd = 'python main.py';

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-1 border-b border-[#1E2633] pb-5">
        <h2 className="text-xl font-semibold text-[#E6EDF3]">How to attach your Gemini API key & deploy</h2>
        <p className="text-sm text-[#9AA6B8]">
          Step-by-step instructions for setting up Orion Hosting (Pterodactyl), rotating a leaked Discord token, and supplying a Gemini API key safely.
        </p>
      </div>

      {/* Security reminder without ever showing any real secret */}
      <div className="border border-[#D29922]/40 bg-[#D29922]/10 rounded-lg p-5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#E3B341] shrink-0 mt-0.5" />
        <div className="space-y-1.5 text-sm">
          <div className="font-semibold text-[#E6EDF3]">Important: Reset your Discord bot token right away</div>
          <p className="text-[#C9D1D9] text-xs leading-relaxed">
            If you pasted a real Discord bot token in chat, anyone who sees that conversation can control your bot. Go to the Discord Developer Portal → your application → <strong>Bot</strong> → click <strong>Reset Token</strong>, and only use the new token inside your private host. This generated <code className="font-mono text-[#E6EDF3]">main.py</code> intentionally omits any pasted token and uses a safe placeholder instead.
          </p>
        </div>
      </div>

      {/* Step 1: Gemini API Key */}
      <section className="space-y-3 border-b border-[#1E2633] pb-7">
        <h3 className="text-base font-semibold text-[#E6EDF3]">01. Getting & passing your Gemini API key</h3>
        <p className="text-sm text-[#9AA6B8] leading-relaxed">
          Yes — you can grab a free-tier Gemini API key yourself and pass it into the bot without exposing it in public code:
        </p>
        <ol className="list-decimal list-inside space-y-2 text-sm text-[#C9D1D9] leading-relaxed">
          <li>
            Visit Google AI Studio at{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#8B9BE8] hover:underline"
            >
              aistudio.google.com/apikey
              <ExternalLink className="w-3.5 h-3.5" />
            </a>{' '}
            and sign in with your Google account.
          </li>
          <li>Click <strong>Create API key</strong> and copy it. Never paste the real key into public chats, GitHub repos, or Discord channels.</li>
          <li>
            <strong>Best way on Orion Hosting (Pterodactyl):</strong> open your server&apos;s <strong>Startup</strong> tab (or environment variables panel) and add:
            <div className="mt-2 bg-[#0F141B] border border-[#1E2633] rounded-md p-3 font-mono text-xs text-[#E6EDF3] space-y-1">
              <div>DISCORD_TOKEN = &lt;your freshly reset Discord token&gt;</div>
              <div>GEMINI_API_KEY = &lt;your Google AI Studio API key&gt;</div>
            </div>
          </li>
          <li>
            <strong>Alternative (private file only):</strong> if your free Pterodactyl plan doesn&apos;t show custom env var slots, open <code className="font-mono text-[#E6EDF3]">main.py</code> in the panel&apos;s File Manager and replace <code className="font-mono text-[#E6EDF3]">PASTE_YOUR_DISCORD_TOKEN</code> and <code className="font-mono text-[#E6EDF3]">PASTE_YOUR_GEMINI_KEY</code> directly—and never share that file.
          </li>
        </ol>
      </section>

      {/* Step 2: Discord Developer Portal */}
      <section className="space-y-3 border-b border-[#1E2633] pb-7">
        <h3 className="text-base font-semibold text-[#E6EDF3]">02. Discord Developer Portal setup</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-4 space-y-2">
            <div className="text-sm font-medium text-[#E6EDF3]">Privileged Gateway Intents</div>
            <p className="text-[#9AA6B8] leading-relaxed">
              Under <strong>Bot</strong>, turn ON:
            </p>
            <ul className="space-y-1 text-[#C9D1D9] font-mono">
              <li>• Message Content Intent (for @mention AI)</li>
              <li>• Server Members Intent (for mod & roles)</li>
            </ul>
            <p className="text-[#7D8590]">Leave Presence Intent OFF to save RAM.</p>
          </div>

          <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-4 space-y-2">
            <div className="text-sm font-medium text-[#E6EDF3]">OAuth2 Invite URL</div>
            <p className="text-[#9AA6B8] leading-relaxed">
              Under <strong>OAuth2 → URL Generator</strong>, check:
            </p>
            <ul className="space-y-1 text-[#C9D1D9] font-mono">
              <li>• Scopes: bot, applications.commands</li>
              <li>• Bot Perms: Administrator (or Manage Channels, Manage Roles, Manage Messages, Kick, Ban, Moderate Members)</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Step 3: Orion Hosting / Pterodactyl */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-[#E6EDF3]">03. Deploy on Orion Hosting (300 MB RAM)</h3>
        <ol className="list-decimal list-inside space-y-3 text-sm text-[#C9D1D9] leading-relaxed">
          <li>Download <code className="font-mono text-[#E6EDF3]">main.py</code> and <code className="font-mono text-[#E6EDF3]">requirements.txt</code> from the Code tab.</li>
          <li>Upload both files to the root directory (<code className="font-mono text-[#E6EDF3]">/home/container</code>) in your Pterodactyl File Manager.</li>
          <li>
            Select a <strong>Python 3.11</strong> or <strong>3.12</strong> Docker image on the Startup tab. Set the startup file to <code className="font-mono text-[#E6EDF3]">main.py</code>.
          </li>
          <li>
            Pterodactyl installs <code className="font-mono text-[#E6EDF3]">requirements.txt</code> automatically on start. If installing manually in a shell, pass <code className="font-mono text-[#E6EDF3]">--no-cache-dir</code> to avoid spiking RAM during pip install:
          </li>
        </ol>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4 bg-[#0F141B] border border-[#1E2633] rounded-md px-4 py-2.5">
            <code className="font-mono text-xs text-[#E6EDF3] overflow-x-auto">{pipCmd}</code>
            <button
              type="button"
              onClick={() => copyText('pip', pipCmd)}
              className="inline-flex items-center gap-1 text-xs text-[#9AA6B8] hover:text-[#E6EDF3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCmd === 'pip' ? <Check className="w-3.5 h-3.5 text-[#3FB950]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCmd === 'pip' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 bg-[#0F141B] border border-[#1E2633] rounded-md px-4 py-2.5">
            <code className="font-mono text-xs text-[#E6EDF3] overflow-x-auto">{runCmd}</code>
            <button
              type="button"
              onClick={() => copyText('run', runCmd)}
              className="inline-flex items-center gap-1 text-xs text-[#9AA6B8] hover:text-[#E6EDF3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCmd === 'run' ? <Check className="w-3.5 h-3.5 text-[#3FB950]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCmd === 'run' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
