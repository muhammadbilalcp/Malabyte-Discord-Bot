import { useState } from 'react';
import { Hash, Lock, Shield, Ticket, Volume2 } from 'lucide-react';
import { BotConfig } from '../lib/botGenerator';

interface InteractivePreviewProps {
  config: BotConfig;
}

const EIGHT_BALL = [
  'It is certain.',
  'Without a doubt.',
  'Outlook good.',
  'Signs point to yes.',
  'Reply hazy, try again.',
  'Ask again later.',
  "Don't count on it.",
  'My sources say no.',
  'Very doubtful.',
];

const ROASTS = [
  "You're the human equivalent of a loading bar stuck at 99%.",
  "I'd agree with you, but then we'd both be wrong.",
  'Your Wi-Fi signal has stronger connections than your arguments.',
  'You have the confidence of someone who skipped the tutorial and lost to the menu.',
  'Even autocorrect gives up halfway through reading your messages.',
  'I tried to run diagnostics on your logic and ran out of my 300 MB of RAM.',
];

const TRIVIA = [
  {
    q: 'Which programming language is discord.py written in?',
    options: ['Rust', 'JavaScript', 'Python', 'Go'],
    answer: 2,
  },
  {
    q: 'How many bits are in a single byte?',
    options: ['4', '8', '16', '32'],
    answer: 1,
  },
  {
    q: 'In what year was Discord publicly launched?',
    options: ['2013', '2015', '2017', '2018'],
    answer: 1,
  },
];

type RpsMove = 'Rock' | 'Paper' | 'Scissors';

export function InteractivePreview({ config }: InteractivePreviewProps) {
  // Ticket simulator state
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketClosing, setTicketClosing] = useState(false);

  // RPS state
  const [rpsState, setRpsState] = useState<{
    player: RpsMove;
    bot: RpsMove;
    result: string;
  } | null>(null);

  // Trivia state
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaPick, setTriviaPick] = useState<number | null>(null);

  // 8ball / coinflip / roast
  const [question, setQuestion] = useState('Will my bot stay under 300 MB?');
  const [eightBallReply, setEightBallReply] = useState<string>('Signs point to yes.');
  const [coinOutcome, setCoinOutcome] = useState<'Heads' | 'Tails'>('Heads');
  const [roastLine, setRoastLine] = useState<string>(ROASTS[0]);

  const currentTrivia = TRIVIA[triviaIdx];

  const handleOpenTicket = () => {
    setTicketClosing(false);
    setTicketOpen(true);
  };

  const handleCloseTicket = () => {
    setTicketClosing(true);
    setTimeout(() => {
      setTicketOpen(false);
      setTicketClosing(false);
    }, 900);
  };

  const handleRps = (move: RpsMove) => {
    const moves: RpsMove[] = ['Rock', 'Paper', 'Scissors'];
    const bot = moves[Math.floor(Math.random() * moves.length)];
    let result = "It's a tie!";
    if (
      (move === 'Rock' && bot === 'Scissors') ||
      (move === 'Paper' && bot === 'Rock') ||
      (move === 'Scissors' && bot === 'Paper')
    ) {
      result = 'You win!';
    } else if (move !== bot) {
      result = 'I win!';
    }
    setRpsState({ player: move, bot, result });
  };

  const nextTrivia = () => {
    setTriviaIdx((prev) => (prev + 1) % TRIVIA.length);
    setTriviaPick(null);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1 max-w-2xl border-b border-[#1E2633] pb-5">
        <h2 className="text-xl font-semibold text-[#E6EDF3]">Preview commands & interactive buttons</h2>
        <p className="text-sm text-[#9AA6B8]">
          Try the button workflows and server blueprint locally to verify how your Discord bot behaves before uploading it to Orion Hosting.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ticket Panel Flow */}
        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#E6EDF3] font-semibold">
              <Ticket className="w-4 h-4 text-[#8B9BE8]" />
              Ticket System Preview
            </div>
            <span className="text-xs font-mono text-[#7D8590]">/ticket_panel</span>
          </div>

          <div className="bg-[#0F141B] border border-[#1E2633] rounded-md p-4 space-y-3">
            <div className="text-sm font-semibold text-[#E6EDF3]">Need Help? Open a Ticket</div>
            <p className="text-xs text-[#9AA6B8] leading-relaxed">
              Click Open Ticket below to start a private conversation with staff. Only you and server moderators/admins can see the channel.
            </p>
            <button
              type="button"
              onClick={handleOpenTicket}
              disabled={ticketOpen}
              className="px-4 py-2 text-xs font-medium text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              Open Ticket
            </button>
          </div>

          {ticketOpen ? (
            <div className="bg-[#0F141B] border border-[#2B3444] rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#9AA6B8] border-b border-[#1E2633] pb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#E6EDF3]">
                  <Lock className="w-3.5 h-3.5 text-[#7D8590]" />
                  {config.ticketCategoryName} / #ticket-alex
                </span>
                <span>Private</span>
              </div>
              <div className="text-xs text-[#9AA6B8] leading-relaxed">
                {ticketClosing
                  ? 'Ticket closed. Channel will be deleted in 5 seconds...'
                  : 'Welcome @alex! Describe your issue below. Click Close Ticket when everything is resolved.'}
              </div>
              <button
                type="button"
                onClick={handleCloseTicket}
                disabled={ticketClosing}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#DA373C] hover:bg-[#B82D32] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {ticketClosing ? 'Closing...' : 'Close Ticket'}
              </button>
            </div>
          ) : (
            <div className="text-xs text-[#7D8590]">
              Click &ldquo;Open Ticket&rdquo; above to simulate creating a persistent private channel.
            </div>
          )}
        </div>

        {/* Server Builder Blueprint */}
        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#E6EDF3] font-semibold">
              <Shield className="w-4 h-4 text-[#8B9BE8]" />
              Server Builder Blueprint
            </div>
            <span className="text-xs font-mono text-[#7D8590]">/build_server</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-3">
              <div>
                <div className="text-[#7D8590] font-medium mb-1.5">INFORMATION (read-only)</div>
                <div className="space-y-1 text-[#C9D1D9] font-mono">
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />welcome</div>
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />rules</div>
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />announcements</div>
                </div>
              </div>
              <div>
                <div className="text-[#7D8590] font-medium mb-1.5">COMMUNITY</div>
                <div className="space-y-1 text-[#C9D1D9] font-mono">
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />general</div>
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />bot-commands</div>
                  <div className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-[#7D8590]" />media-and-memes</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-[#7D8590] font-medium mb-1.5">STAFF (hidden from @everyone)</div>
                <div className="space-y-1 text-[#C9D1D9] font-mono">
                  <div className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-[#7D8590]" />staff-chat</div>
                  <div className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-[#7D8590]" />mod-logs</div>
                </div>
              </div>
              <div>
                <div className="text-[#7D8590] font-medium mb-1.5">VOICE CHANNELS</div>
                <div className="space-y-1 text-[#C9D1D9]">
                  <div className="flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5 text-[#7D8590]" />General Voice</div>
                  <div className="flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5 text-[#7D8590]" />Gaming Squad</div>
                  <div className="flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5 text-[#7D8590]" />AFK / Chill</div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1E2633] text-xs text-[#9AA6B8]">
            Roles created: <span className="text-[#FF7B72] font-medium">Admin</span> ·{' '}
            <span className="text-[#79C0FF] font-medium">Moderator</span> ·{' '}
            <span className="text-[#3FB950] font-medium">Member</span>
          </div>
        </div>

        {/* RPS Mini-Game */}
        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#E6EDF3]">Rock Paper Scissors</h3>
            <span className="text-xs font-mono text-[#7D8590]">/rps</span>
          </div>

          <div className="bg-[#0F141B] border border-[#1E2633] rounded-md p-4 space-y-2 text-xs">
            {rpsState ? (
              <>
                <div className="text-[#9AA6B8]">You chose: <span className="text-[#E6EDF3] font-medium">{rpsState.player}</span></div>
                <div className="text-[#9AA6B8]">Bot chose: <span className="text-[#E6EDF3] font-medium">{rpsState.bot}</span></div>
                <div className="pt-1 text-sm font-semibold text-[#E6EDF3]">{rpsState.result}</div>
              </>
            ) : (
              <div className="text-[#9AA6B8]">Pick your move using the buttons below.</div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {(['Rock', 'Paper', 'Scissors'] as const).map((move) => (
              <button
                key={move}
                type="button"
                onClick={() => handleRps(move)}
                className="px-4 py-2 text-xs font-medium text-[#E6EDF3] bg-[#1D2430] hover:bg-[#2A3446] border border-[#2B3444] rounded-md transition-colors cursor-pointer"
              >
                {move}
              </button>
            ))}
          </div>
        </div>

        {/* Trivia Mini-Game */}
        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#E6EDF3]">Trivia Challenge</h3>
            <span className="text-xs font-mono text-[#7D8590]">/trivia</span>
          </div>

          <div className="text-sm text-[#E6EDF3]">{currentTrivia.q}</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {currentTrivia.options.map((opt, idx) => {
              const answered = triviaPick !== null;
              const isCorrect = idx === currentTrivia.answer;
              const isChosen = idx === triviaPick;
              let btnStyle = 'bg-[#1D2430] hover:bg-[#2A3446] border-[#2B3444] text-[#E6EDF3]';
              if (answered && isCorrect) {
                btnStyle = 'bg-[#238636]/25 border-[#3FB950] text-[#E6EDF3]';
              } else if (answered && isChosen && !isCorrect) {
                btnStyle = 'bg-[#DA373C]/25 border-[#F85149] text-[#E6EDF3]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => setTriviaPick(idx)}
                  className={`px-3 py-2 text-left text-xs font-medium border rounded-md transition-colors cursor-pointer ${btnStyle}`}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              );
            })}
          </div>

          {triviaPick !== null && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-[#9AA6B8]">
                {triviaPick === currentTrivia.answer
                  ? 'Correct answer!'
                  : `Wrong — the answer is ${currentTrivia.options[currentTrivia.answer]}.`}
              </span>
              <button
                type="button"
                onClick={nextTrivia}
                className="text-[#8B9BE8] hover:underline font-medium cursor-pointer"
              >
                Next question
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Fun Commands Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#E6EDF3]">Magic 8-Ball</span>
            <span className="text-xs font-mono text-[#7D8590]">/8ball</span>
          </div>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-[#0D1117] border border-[#1E2633] rounded-md text-[#E6EDF3] focus:outline-none focus:border-[#5865F2]"
          />
          <div className="text-xs text-[#E6EDF3] min-h-[20px]">{eightBallReply}</div>
          <button
            type="button"
            onClick={() =>
              setEightBallReply(EIGHT_BALL[Math.floor(Math.random() * EIGHT_BALL.length)])
            }
            className="px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1D2430] hover:bg-[#2A3446] border border-[#2B3444] rounded-md cursor-pointer"
          >
            Ask 8-Ball
          </button>
        </div>

        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#E6EDF3]">Coin Flip</span>
            <span className="text-xs font-mono text-[#7D8590]">/coinflip</span>
          </div>
          <div className="text-2xl font-semibold text-[#E6EDF3] py-2">{coinOutcome}</div>
          <button
            type="button"
            onClick={() => setCoinOutcome(Math.random() < 0.5 ? 'Heads' : 'Tails')}
            className="px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1D2430] hover:bg-[#2A3446] border border-[#2B3444] rounded-md cursor-pointer"
          >
            Flip Coin
          </button>
        </div>

        <div className="border border-[#1E2633] bg-[#151B24] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#E6EDF3]">Roast</span>
            <span className="text-xs font-mono text-[#7D8590]">/roast</span>
          </div>
          <div className="text-xs text-[#9AA6B8] leading-relaxed min-h-[48px]">{roastLine}</div>
          <button
            type="button"
            onClick={() => setRoastLine(ROASTS[Math.floor(Math.random() * ROASTS.length)])}
            className="px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1D2430] hover:bg-[#2A3446] border border-[#2B3444] rounded-md cursor-pointer"
          >
            Generate Roast
          </button>
        </div>
      </div>

      {/* Moderation Command Reference Table */}
      <div className="border border-[#1E2633] bg-[#151B24] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2633]">
          <h3 className="text-base font-semibold text-[#E6EDF3]">Moderation & Permission Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#12171F] text-[#9AA6B8] border-b border-[#1E2633]">
              <tr>
                <th className="px-5 py-3 font-medium">Command</th>
                <th className="px-5 py-3 font-medium">Required Permission</th>
                <th className="px-5 py-3 font-medium">Arguments</th>
                <th className="px-5 py-3 font-medium">Safety Guard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2633] text-[#C9D1D9]">
              <tr>
                <td className="px-5 py-3 font-mono text-[#E6EDF3]">/kick</td>
                <td className="px-5 py-3">Kick Members</td>
                <td className="px-5 py-3 font-mono">member, reason?</td>
                <td className="px-5 py-3 text-[#9AA6B8]">Blocks self, bot, owner, and equal/higher roles</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-mono text-[#E6EDF3]">/ban</td>
                <td className="px-5 py-3">Ban Members</td>
                <td className="px-5 py-3 font-mono">member, reason?, delete_days (0–7)</td>
                <td className="px-5 py-3 text-[#9AA6B8]">Blocks self, bot, owner, and equal/higher roles</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-mono text-[#E6EDF3]">/timeout</td>
                <td className="px-5 py-3">Moderate Members</td>
                <td className="px-5 py-3 font-mono">member, minutes (1–40320), reason?</td>
                <td className="px-5 py-3 text-[#9AA6B8]">Uses UTC expiry + hierarchy check</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-mono text-[#E6EDF3]">/clear</td>
                <td className="px-5 py-3">Manage Messages</td>
                <td className="px-5 py-3 font-mono">amount (1–100)</td>
                <td className="px-5 py-3 text-[#9AA6B8]">Defers ephemerally so purge never times out</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
