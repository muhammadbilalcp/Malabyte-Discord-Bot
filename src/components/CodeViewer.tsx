import { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Search, X } from 'lucide-react';
import { BotConfig, estimateRamUsageMb } from '../lib/botGenerator';
import { TokenKind, tokenizePythonLine } from '../lib/highlightPython';

interface CodeViewerProps {
  config: BotConfig;
  mainPy: string;
  requirementsTxt: string;
  onDownload: (filename: string, content: string) => void;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'text-[#E6EDF3]',
  comment: 'text-[#7D8590] italic',
  string: 'text-[#A5D6FF]',
  keyword: 'text-[#FF7B72]',
  decorator: 'text-[#D2A8FF]',
  number: 'text-[#79C0FF]',
  builtin: 'text-[#FFA657]',
};

export function CodeViewer({ config, mainPy, requirementsTxt, onDownload }: CodeViewerProps) {
  const [activeFile, setActiveFile] = useState<'main.py' | 'requirements.txt'>('main.py');
  const [copied, setCopied] = useState(false);
  const [query, setQuery] = useState('');
  const codeContainerRef = useRef<HTMLDivElement>(null);

  const activeContent = activeFile === 'main.py' ? mainPy : requirementsTxt;
  const lines = useMemo(() => activeContent.split('\n'), [activeContent]);

  const highlightedLines = useMemo(() => {
    if (activeFile !== 'main.py') {
      return lines.map((line) => [{ kind: 'plain' as TokenKind, text: line }]);
    }
    let inTriple = false;
    return lines.map((line) => {
      const result = tokenizePythonLine(line, inTriple);
      inTriple = result.inTripleString;
      return result.tokens;
    });
  }, [activeFile, lines]);

  const sections = useMemo(() => {
    if (activeFile !== 'main.py') return [];
    const anchors = [
      { label: 'Credentials', needle: 'CONFIGURATION & CREDENTIALS' },
      { label: 'AI Client', needle: 'GEMINI AI CLIENT' },
      { label: 'Ticket Views', needle: 'PERSISTENT TICKET VIEWS' },
      { label: 'Mini-Games', needle: 'ENTERTAINMENT DATA' },
      { label: 'Server Builder', needle: '1. SERVER BUILDER' },
      { label: 'AI Chat', needle: '2. AI CHAT' },
      { label: 'Tickets', needle: '3. TICKET MANAGEMENT' },
      { label: 'Moderation', needle: '5. MODERATION COMMANDS' },
    ];
    return anchors
      .map((anchor) => ({
        label: anchor.label,
        lineIndex: lines.findIndex((l) => l.includes(anchor.needle)),
      }))
      .filter((a) => a.lineIndex >= 0);
  }, [activeFile, lines]);

  const matchIndices = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return new Set<number>();
    const set = new Set<number>();
    lines.forEach((line, idx) => {
      if (line.toLowerCase().includes(trimmed)) set.add(idx);
    });
    return set;
  }, [lines, query]);

  const ram = useMemo(() => estimateRamUsageMb(config), [config]);
  const ramPctHigh = Math.min(100, Math.round((ram.totalHigh / 300) * 100));
  const ramPctLow = Math.min(100, Math.round((ram.totalLow / 300) * 100));

  const byteSize = useMemo(() => new Blob([activeContent]).size, [activeContent]);
  const kbLabel = `${(byteSize / 1024).toFixed(1)} KB`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = activeContent;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const scrollToLine = (lineIndex: number) => {
    const el = codeContainerRef.current?.querySelector(`[data-line="${lineIndex}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Lightweight RAM Budget Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border border-[#1E2633] bg-[#151B24] rounded-lg p-5">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#9AA6B8]">Estimated Container RAM</div>
          <div className="text-2xl font-semibold text-[#E6EDF3] font-mono tabular-nums">
            {ram.totalLow}–{ram.totalHigh} MB
          </div>
          <div className="text-xs text-[#7D8590]">Out of 300 MB Pterodactyl allocation</div>
        </div>
        <div className="md:col-span-2 flex flex-col justify-center gap-2.5">
          <div className="flex items-center justify-between text-xs text-[#9AA6B8]">
            <span>
              Python {ram.basePython} MB · discord.py {ram.discordPy} MB
              {ram.googleGenai > 0 ? ` · google-genai ${ram.googleGenai} MB` : ''} · cache{' '}
              {ram.cacheOverhead} MB
            </span>
            <span className="font-mono tabular-nums text-[#E6EDF3]">{ramPctHigh}% peak ceiling</span>
          </div>
          <div className="relative h-2 w-full bg-[#0D1117] rounded-sm overflow-hidden border border-[#1E2633]">
            <div
              className="absolute inset-y-0 left-0 bg-[#5865F2]/35 transition-all duration-200"
              style={{ width: `${ramPctHigh}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#5865F2] transition-all duration-200"
              style={{ width: `${ramPctLow}%` }}
            />
          </div>
          <div className="text-xs text-[#7D8590]">
            No Pillow, NumPy, FFmpeg, or audio extras. Presences and startup guild chunking are disabled to stay lightweight.
          </div>
        </div>
      </div>

      {/* File Switcher + Actions + Code Surface */}
      <div className="border border-[#1E2633] bg-[#0F141B] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 border-b border-[#1E2633] bg-[#151B24]">
          <div className="flex items-center gap-1 p-1 bg-[#0D1117] rounded-md border border-[#1E2633]">
            {(['main.py', 'requirements.txt'] as const).map((file) => (
              <button
                key={file}
                type="button"
                onClick={() => {
                  setActiveFile(file);
                  setQuery('');
                }}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFile === file
                    ? 'bg-[#212A38] text-[#E6EDF3]'
                    : 'text-[#9AA6B8] hover:text-[#E6EDF3]'
                }`}
              >
                {file}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7D8590] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find in file"
                aria-label="Find in file"
                className="w-44 pl-8 pr-7 py-1.5 text-xs bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] placeholder:text-[#7D8590] focus:outline-none focus:border-[#5865F2]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7D8590] hover:text-[#E6EDF3] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1D2430] hover:bg-[#263040] border border-[#2B3444] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#3FB950]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>

            <button
              type="button"
              onClick={() => onDownload(activeFile, activeContent)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download {activeFile}
            </button>
          </div>
        </div>

        {/* Jump-to-section strip + unboxed file metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#1E2633] bg-[#12171F] text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#9AA6B8]">
            {sections.length > 0 ? (
              sections.map((section) => (
                <button
                  key={section.label}
                  type="button"
                  onClick={() => scrollToLine(section.lineIndex)}
                  className="hover:text-[#E6EDF3] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {section.label}
                </button>
              ))
            ) : (
              <span>Exact pip dependencies for Orion Hosting / Pterodactyl</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[#7D8590] font-mono tabular-nums whitespace-nowrap shrink-0">
            <span>{lines.length} lines</span>
            <span aria-hidden="true">·</span>
            <span>{kbLabel}</span>
            {query.trim() && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#E6EDF3]">{matchIndices.size} matches</span>
              </>
            )}
          </div>
        </div>

        {/* Code Viewport */}
        <div
          ref={codeContainerRef}
          className="overflow-auto max-h-[620px] py-3 font-mono text-[13px] leading-[1.6] select-text"
        >
          <table className="w-full border-collapse">
            <tbody>
              {highlightedLines.map((tokens, idx) => {
                const isMatch = matchIndices.has(idx);
                return (
                  <tr
                    key={idx}
                    data-line={idx}
                    className={isMatch ? 'bg-[#5865F2]/20' : 'hover:bg-[#161D27]'}
                  >
                    <td className="w-14 pr-4 pl-4 text-right text-[#566070] select-none align-top tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="pr-6 whitespace-pre align-top">
                      {tokens.length === 0 ? (
                        ' '
                      ) : (
                        tokens.map((tok, tIdx) => (
                          <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.text}
                          </span>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
