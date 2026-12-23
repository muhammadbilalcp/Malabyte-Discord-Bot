export interface BotConfig {
  botName: string;
  activityText: string;
  geminiModel: 'gemini-2.5-flash' | 'gemini-2.5-flash-lite' | 'gemini-2.5-pro';
  systemInstruction: string;
  credentialStyle: 'env_with_placeholder' | 'plain_placeholder';
  ticketCategoryName: string;
  aiCooldownSeconds: number;
  maxMessagesCache: number;
  includeServerBuilder: boolean;
  includeAiChat: boolean;
  includeTickets: boolean;
  includeFunGames: boolean;
  includeModeration: boolean;
  enableOwnerSyncHint: boolean;
}

export const DEFAULT_BOT_CONFIG: BotConfig = {
  botName: 'Malabyte',
  activityText: '/ai or @mention me',
  geminiModel: 'gemini-2.5-flash',
  systemInstruction:
    'You are Malabyte, a helpful, friendly, and concise Discord bot assistant. Keep answers clear, conversational, and well under 1800 characters.',
  credentialStyle: 'env_with_placeholder',
  ticketCategoryName: 'SUPPORT TICKETS',
  aiCooldownSeconds: 4,
  maxMessagesCache: 100,
  includeServerBuilder: true,
  includeAiChat: true,
  includeTickets: true,
  includeFunGames: true,
  includeModeration: true,
  enableOwnerSyncHint: false,
};

function escapePyString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

export function generateRequirementsTxt(config: BotConfig): string {
  const lines = ['discord.py>=2.3.2,<3.0.0'];
  if (config.includeAiChat) {
    lines.push('google-genai>=1.0.0');
  }
  return lines.join('\n') + '\n';
}

export function estimateRamUsageMb(config: BotConfig): {
  basePython: number;
  discordPy: number;
  googleGenai: number;
  cacheOverhead: number;
  totalLow: number;
  totalHigh: number;
} {
  const basePython = 22;
  const discordPy = 24;
  const googleGenai = config.includeAiChat ? 22 : 0;
  const cacheOverhead = Math.round((config.maxMessagesCache / 100) * 3);
  const totalLow = basePython + discordPy + googleGenai + cacheOverhead;
  const totalHigh = totalLow + 28;
  return { basePython, discordPy, googleGenai, cacheOverhead, totalLow, totalHigh };
}

export function generateMainPy(config: BotConfig): string {
  const discordTokenLine =
    config.credentialStyle === 'env_with_placeholder'
      ? 'DISCORD_TOKEN = os.getenv("DISCORD_TOKEN", "PASTE_YOUR_DISCORD_TOKEN")'
      : 'DISCORD_TOKEN = "PASTE_YOUR_DISCORD_TOKEN"';

  const geminiKeyLine =
    config.credentialStyle === 'env_with_placeholder'
      ? 'GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "PASTE_YOUR_GEMINI_KEY")'
      : 'GEMINI_API_KEY = "PASTE_YOUR_GEMINI_KEY"';

  const sections: string[] = [];

  sections.push(`"""
${config.botName} — Single-file Discord.py (v2.3+) + Gemini Bot
Optimized for low-memory Pterodactyl / Orion Hosting containers (300 MB RAM).

Setup:
  1. pip install -r requirements.txt
  2. Set DISCORD_TOKEN and GEMINI_API_KEY (via Pterodactyl Startup Variables
     or by replacing the placeholders below).
  3. Enable "Message Content Intent" and "Server Members Intent" in the
     Discord Developer Portal under Bot -> Privileged Gateway Intents.
  4. Run: python main.py
"""

from __future__ import annotations

import asyncio
import datetime
import logging
import os
import random
import re
import time
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands
${config.includeAiChat ? '\nfrom google import genai\nfrom google.genai import types' : ''}

# ==============================================================================
# CONFIGURATION & CREDENTIALS
# ==============================================================================
# Replace placeholders below OR set matching environment variables in your host.
${discordTokenLine}
${geminiKeyLine}

GEMINI_MODEL = "${config.geminiModel}"
AI_SYSTEM_INSTRUCTION = (
    "${escapePyString(config.systemInstruction)}"
)
AI_COOLDOWN_SECONDS = ${config.aiCooldownSeconds}
TICKET_CATEGORY_NAME = "${escapePyString(config.ticketCategoryName)}"
MAX_DISCORD_REPLY = 1900

# ==============================================================================
# LOGGING (lightweight stdout logging for Pterodactyl consoles)
# ==============================================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("${escapePyString(config.botName.toLowerCase().replace(/[^a-z0-9_]/g, '_') || 'malabyte')}")

# ==============================================================================
# HELPER UTILITIES
# ==============================================================================
PLACEHOLDER_TOKENS = {
    "",
    "PASTE_YOUR_DISCORD_TOKEN",
    "PASTE_YOUR_GEMINI_KEY",
    "YOUR_DISCORD_TOKEN",
    "YOUR_GEMINI_API_KEY",
}


def is_configured(value: Optional[str]) -> bool:
    return bool(value and value.strip() and value.strip() not in PLACEHOLDER_TOKENS)


def clamp_for_discord(text: str, limit: int = MAX_DISCORD_REPLY) -> str:
    """Ensure every message stays strictly under Discord's 2,000-character cap."""
    cleaned = (text or "").strip()
    if not cleaned:
        return "I couldn't generate a reply for that. Please try again."
    if len(cleaned) <= limit:
        return cleaned
    cutoff = cleaned.rfind("\\n", 0, limit - 4)
    if cutoff < limit // 2:
        cutoff = cleaned.rfind(" ", 0, limit - 4)
    if cutoff < limit // 2:
        cutoff = limit - 4
    return cleaned[:cutoff].rstrip() + "..."


def sanitize_channel_name(raw: str) -> str:
    """Convert any username into a valid Discord text channel slug."""
    slug = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-")
    return slug[:60] if slug else "user"


async def safe_ephemeral(interaction: discord.Interaction, message: str, color: int = 0xED4245) -> None:
    """Send an ephemeral reply without crashing if the interaction already responded."""
    embed = discord.Embed(description=message, color=color)
    try:
        if interaction.response.is_done():
            await interaction.followup.send(embed=embed, ephemeral=True)
        else:
            await interaction.response.send_message(embed=embed, ephemeral=True)
    except discord.HTTPException:
        pass
`);

  if (config.includeAiChat) {
    sections.push(`# ==============================================================================
# GEMINI AI CLIENT (single reusable instance, zero extra RAM overhead)
# ==============================================================================
ai_client: Optional[genai.Client] = None
if is_configured(GEMINI_API_KEY):
    try:
        ai_client = genai.Client(api_key=GEMINI_API_KEY.strip())
        log.info("Gemini client initialized with model '%s'.", GEMINI_MODEL)
    except Exception as exc:
        log.warning("Could not initialize Gemini client: %s", exc)
else:
    log.warning(
        "GEMINI_API_KEY is not set. /ai and @mention replies will show a setup hint "
        "until you configure a valid key."
    )

_ai_cooldowns: dict[int, float] = {}


def check_ai_cooldown(user_id: int) -> float:
    """Return remaining cooldown seconds (0.0 if ready). Prunes stale entries."""
    now = time.monotonic()
    if len(_ai_cooldowns) > 200:
        stale_cutoff = now - AI_COOLDOWN_SECONDS * 2
        for uid, ts in list(_ai_cooldowns.items()):
            if ts < stale_cutoff:
                _ai_cooldowns.pop(uid, None)
    last_used = _ai_cooldowns.get(user_id, 0.0)
    remaining = AI_COOLDOWN_SECONDS - (now - last_used)
    if remaining > 0:
        return remaining
    _ai_cooldowns[user_id] = now
    return 0.0


def _call_gemini_sync(prompt: str, author_name: str) -> str:
    """Run Gemini generation synchronously inside a worker thread."""
    if ai_client is None:
        raise RuntimeError("GEMINI_NOT_CONFIGURED")
    response = ai_client.models.generate_content(
        model=GEMINI_MODEL,
        contents=f"{author_name}: {prompt}",
        config=types.GenerateContentConfig(
            system_instruction=AI_SYSTEM_INSTRUCTION,
            max_output_tokens=600,
        ),
    )
    return response.text or ""


async def ask_gemini(prompt: str, author_name: str) -> str:
    """Offload Gemini API calls to a thread so Discord heartbeats never block."""
    raw = await asyncio.to_thread(_call_gemini_sync, prompt, author_name)
    return clamp_for_discord(raw, MAX_DISCORD_REPLY)
`);
  }

  if (config.includeTickets) {
    sections.push(`# ==============================================================================
# PERSISTENT TICKET VIEWS (survive bot restarts)
# ==============================================================================
def is_ticket_staff(member: discord.Member) -> bool:
    if member.guild_permissions.administrator or member.guild_permissions.manage_channels:
        return True
    role_names = {r.name.lower() for r in member.roles}
    return bool({"admin", "moderator", "mod", "staff"} & role_names)


class CloseTicketView(discord.ui.View):
    def __init__(self) -> None:
        super().__init__(timeout=None)

    @discord.ui.button(
        label="Close Ticket",
        style=discord.ButtonStyle.danger,
        custom_id="malabyte:ticket:close",
        emoji="🔒",
    )
    async def close_ticket(
        self, interaction: discord.Interaction, button: discord.ui.Button
    ) -> None:
        if not interaction.guild or not isinstance(interaction.channel, discord.TextChannel):
            return await safe_ephemeral(interaction, "This button only works inside a ticket channel.")

        member = interaction.user if isinstance(interaction.user, discord.Member) else None
        if not member:
            return await safe_ephemeral(interaction, "Could not verify your server membership.")

        topic = interaction.channel.topic or ""
        is_owner = f"ticket-owner:{member.id}" in topic
        if not (is_owner or is_ticket_staff(member)):
            return await safe_ephemeral(
                interaction,
                "Only the ticket owner or a server admin/moderator can close this ticket.",
            )

        if not interaction.guild.me.guild_permissions.manage_channels:
            return await safe_ephemeral(
                interaction,
                "I need the **Manage Channels** permission to close and delete this ticket.",
            )

        closing_embed = discord.Embed(
            title="Closing Ticket",
            description=f"Ticket closed by {member.mention}. This channel will be deleted in **5 seconds**.",
            color=0xED4245,
        )
        await interaction.response.send_message(embed=closing_embed)
        await asyncio.sleep(5)
        try:
            await interaction.channel.delete(reason=f"Ticket closed by {member} ({member.id})")
        except discord.HTTPException:
            pass


class OpenTicketView(discord.ui.View):
    def __init__(self) -> None:
        super().__init__(timeout=None)

    @discord.ui.button(
        label="Open Ticket",
        style=discord.ButtonStyle.primary,
        custom_id="malabyte:ticket:open",
        emoji="🎫",
    )
    async def open_ticket(
        self, interaction: discord.Interaction, button: discord.ui.Button
    ) -> None:
        guild = interaction.guild
        if not guild or not isinstance(interaction.user, discord.Member):
            return await safe_ephemeral(interaction, "Tickets can only be opened inside a server.")

        if not guild.me.guild_permissions.manage_channels:
            return await safe_ephemeral(
                interaction,
                "I am missing the **Manage Channels** permission. Please ask an admin to grant it.",
            )

        await interaction.response.defer(ephemeral=True)

        # Prevent duplicate tickets per user using channel topic (zero DB overhead)
        owner_marker = f"ticket-owner:{interaction.user.id}"
        for ch in guild.text_channels:
            if owner_marker in (ch.topic or ""):
                return await safe_ephemeral(
                    interaction,
                    f"You already have an open ticket: {ch.mention}",
                    color=0xFEE75C,
                )

        # Find or create ticket category
        category = discord.utils.get(guild.categories, name=TICKET_CATEGORY_NAME)
        if category is None:
            try:
                category = await guild.create_category(
                    name=TICKET_CATEGORY_NAME,
                    reason="Ticket system category setup",
                )
            except discord.Forbidden:
                return await safe_ephemeral(
                    interaction,
                    "I don't have permission to create the ticket category.",
                )

        overwrites: dict[discord.Role | discord.Member, discord.PermissionOverwrite] = {
            guild.default_role: discord.PermissionOverwrite(view_channel=False),
            interaction.user: discord.PermissionOverwrite(
                view_channel=True,
                send_messages=True,
                read_message_history=True,
                attach_files=True,
                embed_links=True,
            ),
            guild.me: discord.PermissionOverwrite(
                view_channel=True,
                send_messages=True,
                read_message_history=True,
                manage_channels=True,
                manage_messages=True,
            ),
        }

        for role in guild.roles:
            if role.permissions.administrator or role.name.lower() in {"admin", "moderator"}:
                overwrites[role] = discord.PermissionOverwrite(
                    view_channel=True,
                    send_messages=True,
                    read_message_history=True,
                    manage_messages=True,
                )

        channel_name = f"ticket-{sanitize_channel_name(interaction.user.name)}"
        try:
            ticket_channel = await guild.create_text_channel(
                name=channel_name,
                category=category,
                topic=f"Support ticket | {owner_marker}",
                overwrites=overwrites,
                reason=f"Ticket opened by {interaction.user} ({interaction.user.id})",
            )
        except discord.HTTPException as exc:
            log.error("Failed to create ticket channel: %s", exc)
            return await safe_ephemeral(
                interaction,
                "Could not create your ticket channel due to a Discord error. Please try again.",
            )

        welcome = discord.Embed(
            title=f"Support Ticket — {interaction.user.display_name}",
            description=(
                f"Welcome {interaction.user.mention}!\\n\\n"
                "Please describe your issue or question below. A staff member will be with you shortly.\\n"
                "When everything is resolved, click **Close Ticket**."
            ),
            color=0x5865F2,
            timestamp=datetime.datetime.now(datetime.timezone.utc),
        )
        await ticket_channel.send(
            content=interaction.user.mention,
            embed=welcome,
            view=CloseTicketView(),
        )
        await safe_ephemeral(
            interaction,
            f"Your ticket has been created: {ticket_channel.mention}",
            color=0x57F287,
        )
`);
  }

  if (config.includeFunGames) {
    sections.push(`# ==============================================================================
# ENTERTAINMENT DATA & INTERACTIVE MINI-GAME VIEWS
# ==============================================================================
EIGHT_BALL_RESPONSES = [
    "It is certain.",
    "Without a doubt.",
    "Yes, definitely.",
    "You may rely on it.",
    "As I see it, yes.",
    "Most likely.",
    "Outlook good.",
    "Signs point to yes.",
    "Reply hazy, try again.",
    "Ask again later.",
    "Better not tell you now.",
    "Cannot predict now.",
    "Concentrate and ask again.",
    "Don't count on it.",
    "My reply is no.",
    "My sources say no.",
    "Outlook not so good.",
    "Very doubtful.",
]

ROAST_LINES = [
    "{target}, you're the human equivalent of a loading bar stuck at 99%.",
    "{target}, I'd agree with you, but then we'd both be wrong.",
    "{target}, your Wi-Fi signal has stronger connections than your arguments.",
    "{target}, you bring everyone so much joy... whenever you leave the voice channel.",
    "{target}, if laughter is the best medicine, your gameplay is curing the whole server.",
    "{target}, you have the confidence of someone who skipped the tutorial and lost to the menu.",
    "{target}, even autocorrect gives up halfway through reading your messages.",
    "{target}, you're like a software update — nobody asked for it and somehow things got slower.",
    "{target}, I tried to run diagnostics on your logic, and the bot ran out of its 300 MB of RAM.",
    "{target}, you're the reason shampoo bottles still need instructions.",
]

TRIVIA_QUESTIONS = [
    {
        "q": "Which planet is known as the Red Planet?",
        "options": ["Venus", "Mars", "Jupiter", "Mercury"],
        "answer": 1,
    },
    {
        "q": "What does HTTP stand for?",
        "options": [
            "HyperText Transfer Protocol",
            "High Traffic Text Program",
            "Hyperlink Tool Transfer Process",
            "Host Terminal Type Protocol",
        ],
        "answer": 0,
    },
    {
        "q": "Which programming language is discord.py written in?",
        "options": ["Rust", "JavaScript", "Python", "Go"],
        "answer": 2,
    },
    {
        "q": "How many bits are in a single byte?",
        "options": ["4", "8", "16", "32"],
        "answer": 1,
    },
    {
        "q": "Which ocean is the largest on Earth?",
        "options": ["Atlantic", "Indian", "Arctic", "Pacific"],
        "answer": 3,
    },
    {
        "q": "What is the chemical symbol for Gold?",
        "options": ["Ag", "Gd", "Au", "Go"],
        "answer": 2,
    },
    {
        "q": "In what year was Discord publicly launched?",
        "options": ["2013", "2015", "2017", "2018"],
        "answer": 1,
    },
    {
        "q": "Which company created the Gemini AI models?",
        "options": ["Meta", "Google", "Mozilla", "Nvidia"],
        "answer": 1,
    },
]


class RPSView(discord.ui.View):
    def __init__(self, author_id: int) -> None:
        super().__init__(timeout=60)
        self.author_id = author_id

    async def _play(self, interaction: discord.Interaction, player_choice: str) -> None:
        if interaction.user.id != self.author_id:
            return await safe_ephemeral(interaction, "Start your own game with \`/rps\`!")

        bot_choice = random.choice(["Rock", "Paper", "Scissors"])
        emojis = {"Rock": "🪨", "Paper": "📄", "Scissors": "✂️"}
        wins = {("Rock", "Scissors"), ("Paper", "Rock"), ("Scissors", "Paper")}

        if player_choice == bot_choice:
            result = "It's a tie!"
            color = 0xFEE75C
        elif (player_choice, bot_choice) in wins:
            result = "You win!"
            color = 0x57F287
        else:
            result = "I win!"
            color = 0xED4245

        embed = discord.Embed(
            title="Rock Paper Scissors",
            description=(
                f"**You chose:** {emojis[player_choice]} {player_choice}\\n"
                f"**Bot chose:** {emojis[bot_choice]} {bot_choice}\\n\\n"
                f"**Result:** {result}"
            ),
            color=color,
        )
        await interaction.response.edit_message(embed=embed, view=RPSView(self.author_id))

    @discord.ui.button(label="Rock", style=discord.ButtonStyle.secondary, emoji="🪨")
    async def rock(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._play(interaction, "Rock")

    @discord.ui.button(label="Paper", style=discord.ButtonStyle.secondary, emoji="📄")
    async def paper(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._play(interaction, "Paper")

    @discord.ui.button(label="Scissors", style=discord.ButtonStyle.secondary, emoji="✂️")
    async def scissors(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._play(interaction, "Scissors")


class TriviaView(discord.ui.View):
    def __init__(self, author_id: int, question: dict) -> None:
        super().__init__(timeout=45)
        self.author_id = author_id
        self.question = question
        self.answered = False

        labels = ["A", "B", "C", "D"]
        for idx, opt_text in enumerate(question["options"]):
            btn = discord.ui.Button(
                label=f"{labels[idx]}. {opt_text[:70]}",
                style=discord.ButtonStyle.primary,
                row=idx // 2,
            )
            btn.callback = self._make_callback(idx)
            self.add_item(btn)

    def _make_callback(self, chosen_idx: int):
        async def callback(interaction: discord.Interaction) -> None:
            if interaction.user.id != self.author_id:
                return await safe_ephemeral(interaction, "Run \`/trivia\` to get your own question!")
            if self.answered:
                return await safe_ephemeral(interaction, "This trivia question has already been answered.")
            self.answered = True
            correct_idx = self.question["answer"]

            for i, child in enumerate(self.children):
                if isinstance(child, discord.ui.Button):
                    child.disabled = True
                    if i == correct_idx:
                        child.style = discord.ButtonStyle.success
                    elif i == chosen_idx:
                        child.style = discord.ButtonStyle.danger
                    else:
                        child.style = discord.ButtonStyle.secondary

            is_right = chosen_idx == correct_idx
            embed = discord.Embed(
                title="Trivia Result",
                description=(
                    f"**Question:** {self.question['q']}\\n\\n"
                    f"{'Correct!' if is_right else 'Not quite.'} "
                    f"The answer is **{self.question['options'][correct_idx]}**."
                ),
                color=0x57F287 if is_right else 0xED4245,
            )
            await interaction.response.edit_message(embed=embed, view=self)
            self.stop()

        return callback
`);
  }

  sections.push(`# ==============================================================================
# BOT INITIALIZATION (memory-optimized for 300 MB RAM)
# ==============================================================================
intents = discord.Intents.default()
intents.message_content = True   # Needed for @mention AI replies
intents.members = True           # Needed for moderation & role assignment
intents.presences = False        # Disabled to save RAM


class MalabyteBot(commands.Bot):
    def __init__(self) -> None:
        super().__init__(
            command_prefix="!",
            intents=intents,
            max_messages=${config.maxMessagesCache},
            member_cache_flags=discord.MemberCacheFlags.none(),
            chunk_guilds_at_startup=False,
            help_command=None,
            activity=discord.Game(name="${escapePyString(config.activityText)}"),
        )
        self._commands_synced = False

    async def setup_hook(self) -> None:
        # Register persistent UI views before connecting so buttons survive restarts
${config.includeTickets ? '        self.add_view(OpenTicketView())\n        self.add_view(CloseTicketView())' : '        pass'}
        log.info("Persistent views registered.")


bot = MalabyteBot()


@bot.event
async def on_ready() -> None:
    if not bot._commands_synced:
        try:
            synced = await bot.tree.sync()
            bot._commands_synced = True
            log.info("Synced %d global slash commands.", len(synced))
        except Exception as exc:
            log.error("Failed to sync slash commands: %s", exc)

    log.info("Logged in as %s (ID: %s) across %d guild(s).", bot.user, bot.user.id if bot.user else "?", len(bot.guilds))


@bot.tree.error
async def on_app_command_error(
    interaction: discord.Interaction, error: app_commands.AppCommandError
) -> None:
    original = getattr(error, "original", error)
    if isinstance(error, app_commands.MissingPermissions):
        missing = ", ".join(p.replace("_", " ").title() for p in error.missing_permissions)
        await safe_ephemeral(interaction, f"You need the following permission(s): **{missing}**.")
    elif isinstance(error, app_commands.BotMissingPermissions):
        missing = ", ".join(p.replace("_", " ").title() for p in error.missing_permissions)
        await safe_ephemeral(interaction, f"I am missing permission(s): **{missing}**.")
    elif isinstance(error, app_commands.CommandOnCooldown):
        await safe_ephemeral(
            interaction,
            f"Slow down! Please try again in **{error.retry_after:.1f}s**.",
            color=0xFEE75C,
        )
    elif isinstance(error, app_commands.NoPrivateMessage):
        await safe_ephemeral(interaction, "This command can only be used inside a server.")
    elif isinstance(error, app_commands.CheckFailure):
        await safe_ephemeral(interaction, "You don't have permission to run this command.")
    else:
        log.exception("Unhandled slash command error: %s", original)
        await safe_ephemeral(
            interaction,
            "Something went wrong while running that command. Please try again shortly.",
        )
`);

  if (config.enableOwnerSyncHint) {
    sections.push(`# Optional quick utility: force-sync slash commands to the current server (admin only)
@bot.tree.command(name="sync_here", description="Admin: Instantly sync slash commands to this server.")
@app_commands.guild_only()
@app_commands.checks.has_permissions(administrator=True)
async def sync_here(interaction: discord.Interaction) -> None:
    await interaction.response.defer(ephemeral=True)
    assert interaction.guild is not None
    bot.tree.copy_global_to(guild=interaction.guild)
    synced = await bot.tree.sync(guild=interaction.guild)
    await safe_ephemeral(
        interaction,
        f"Synced **{len(synced)}** command(s) directly to **{interaction.guild.name}**.",
        color=0x57F287,
    )
`);
  }

  if (config.includeServerBuilder) {
    sections.push(`# ==============================================================================
# 1. SERVER BUILDER (/build_server)
# ==============================================================================
@bot.tree.command(
    name="build_server",
    description="Admin: Create organized roles, categories, text channels, and voice channels.",
)
@app_commands.guild_only()
@app_commands.checks.has_permissions(administrator=True)
@app_commands.checks.bot_has_permissions(manage_channels=True, manage_roles=True)
async def build_server(interaction: discord.Interaction) -> None:
    guild = interaction.guild
    assert guild is not None
    await interaction.response.defer(ephemeral=True, thinking=True)

    created_roles: list[str] = []
    created_categories: list[str] = []
    created_channels: list[str] = []

    role_specs = [
        ("Admin", discord.Color.red(), discord.Permissions(administrator=True)),
        (
            "Moderator",
            discord.Color.blue(),
            discord.Permissions(
                kick_members=True,
                ban_members=True,
                moderate_members=True,
                manage_messages=True,
                manage_nicknames=True,
                mute_members=True,
                deafen_members=True,
                move_members=True,
            ),
        ),
        (
            "Member",
            discord.Color.green(),
            discord.Permissions(
                read_messages=True,
                send_messages=True,
                read_message_history=True,
                embed_links=True,
                attach_files=True,
                add_reactions=True,
                connect=True,
                speak=True,
                use_application_commands=True,
            ),
        ),
    ]

    role_map: dict[str, discord.Role] = {}
    for role_name, color, perms in role_specs:
        existing = discord.utils.get(guild.roles, name=role_name)
        if existing:
            role_map[role_name] = existing
        else:
            try:
                role = await guild.create_role(
                    name=role_name,
                    color=color,
                    permissions=perms,
                    hoist=True,
                    reason="Automated setup via /build_server",
                )
                role_map[role_name] = role
                created_roles.append(role_name)
            except discord.HTTPException as exc:
                log.warning("Could not create role %s: %s", role_name, exc)

    readonly_overwrites = {
        guild.default_role: discord.PermissionOverwrite(
            view_channel=True, send_messages=False, add_reactions=True
        ),
        guild.me: discord.PermissionOverwrite(
            view_channel=True, send_messages=True, manage_channels=True
        ),
    }
    if "Moderator" in role_map:
        readonly_overwrites[role_map["Moderator"]] = discord.PermissionOverwrite(
            view_channel=True, send_messages=True, manage_messages=True
        )
    if "Admin" in role_map:
        readonly_overwrites[role_map["Admin"]] = discord.PermissionOverwrite(
            view_channel=True, send_messages=True, manage_channels=True
        )

    staff_only_overwrites = {
        guild.default_role: discord.PermissionOverwrite(view_channel=False),
        guild.me: discord.PermissionOverwrite(view_channel=True, send_messages=True),
    }
    for staff_name in ("Admin", "Moderator"):
        if staff_name in role_map:
            staff_only_overwrites[role_map[staff_name]] = discord.PermissionOverwrite(
                view_channel=True, send_messages=True, read_message_history=True
            )

    blueprint = [
        (
            "INFORMATION",
            readonly_overwrites,
            [
                ("text", "welcome", "Welcome to the server!"),
                ("text", "rules", "Please read and follow server rules."),
                ("text", "announcements", "Important server updates and news."),
            ],
        ),
        (
            "COMMUNITY",
            None,
            [
                ("text", "general", "Hang out and chat with everyone."),
                ("text", "bot-commands", "Run slash commands and AI prompts here."),
                ("text", "media-and-memes", "Share screenshots, clips, and memes."),
            ],
        ),
        (
            "STAFF",
            staff_only_overwrites,
            [
                ("text", "staff-chat", "Private discussion for Admin and Moderator roles."),
                ("text", "mod-logs", "Keep track of moderation actions here."),
            ],
        ),
        (
            "VOICE CHANNELS",
            None,
            [
                ("voice", "General Voice", None),
                ("voice", "Gaming Squad", None),
                ("voice", "AFK / Chill", None),
            ],
        ),
    ]

    for cat_name, cat_overwrites, items in blueprint:
        category = discord.utils.get(guild.categories, name=cat_name)
        if category is None:
            category = await guild.create_category(
                name=cat_name,
                overwrites=cat_overwrites or {},
                reason="Automated setup via /build_server",
            )
            created_categories.append(cat_name)

        for kind, ch_name, topic in items:
            if kind == "text":
                existing_ch = discord.utils.get(category.text_channels, name=ch_name)
                if existing_ch is None:
                    await guild.create_text_channel(
                        name=ch_name,
                        category=category,
                        topic=topic,
                        overwrites=cat_overwrites or {},
                        reason="Automated setup via /build_server",
                    )
                    created_channels.append(f"#{ch_name}")
            else:
                existing_vc = discord.utils.get(category.voice_channels, name=ch_name)
                if existing_vc is None:
                    await guild.create_voice_channel(
                        name=ch_name,
                        category=category,
                        reason="Automated setup via /build_server",
                    )
                    created_channels.append(f"🔊 {ch_name}")

    summary = discord.Embed(
        title="Server Build Complete",
        description="Existing items were skipped automatically to prevent duplicates.",
        color=0x57F287,
    )
    summary.add_field(
        name=f"Roles Created ({len(created_roles)})",
        value=", ".join(created_roles) if created_roles else "All roles already existed.",
        inline=False,
    )
    summary.add_field(
        name=f"Categories Created ({len(created_categories)})",
        value=", ".join(created_categories) if created_categories else "All categories already existed.",
        inline=False,
    )
    summary.add_field(
        name=f"Channels Created ({len(created_channels)})",
        value=", ".join(created_channels) if created_channels else "All channels already existed.",
        inline=False,
    )
    await interaction.followup.send(embed=summary, ephemeral=True)
`);
  }

  if (config.includeAiChat) {
    sections.push(`# ==============================================================================
# 2. AI CHAT (/ai + @mention replies)
# ==============================================================================
@bot.tree.command(name="ai", description="Ask Gemini AI a question or chat casually.")
@app_commands.describe(prompt="What do you want to ask?")
async def ai_command(interaction: discord.Interaction, prompt: str) -> None:
    if ai_client is None:
        return await safe_ephemeral(
            interaction,
            "AI chat isn't configured yet. Set \`GEMINI_API_KEY\` in your host's Startup/Environment "
            "variables (or in \`main.py\`) using a free key from Google AI Studio.",
            color=0xFEE75C,
        )

    remaining = check_ai_cooldown(interaction.user.id)
    if remaining > 0:
        return await safe_ephemeral(
            interaction,
            f"Please wait **{remaining:.1f}s** before sending another AI prompt.",
            color=0xFEE75C,
        )

    await interaction.response.defer(thinking=True)
    try:
        reply = await ask_gemini(prompt, interaction.user.display_name)
        await interaction.followup.send(reply)
    except Exception as exc:
        log.error("Gemini API error in /ai: %s", exc)
        err_text = str(exc).lower()
        if "429" in err_text or "quota" in err_text or "resource_exhausted" in err_text:
            msg = "Gemini quota hit a rate limit right now. Please wait a minute and try again."
        elif "api_key" in err_text or "403" in err_text or "401" in err_text:
            msg = "The configured \`GEMINI_API_KEY\` was rejected. Please verify it in Google AI Studio."
        else:
            msg = "I ran into a problem talking to Gemini AI. Please try again in a moment."
        await interaction.followup.send(embed=discord.Embed(description=msg, color=0xED4245), ephemeral=True)


@bot.event
async def on_message(message: discord.Message) -> None:
    if message.author.bot or not bot.user:
        return

    # Respond when someone @mentions the bot directly
    if bot.user.mentioned_in(message) and not message.mention_everyone:
        prompt = re.sub(rf"<@!?{bot.user.id}>", "", message.content).strip()
        if not prompt:
            await message.reply(
                "Hey! Ask me anything after mentioning me, or use \`/ai\`.",
                mention_author=False,
            )
            return

        if ai_client is None:
            await message.reply(
                "My \`GEMINI_API_KEY\` isn't set up yet. Ask the bot owner to add it in the host env vars!",
                mention_author=False,
            )
            return

        remaining = check_ai_cooldown(message.author.id)
        if remaining > 0:
            await message.reply(
                f"Give me **{remaining:.1f}s** to catch my breath before asking again.",
                mention_author=False,
            )
            return

        async with message.channel.typing():
            try:
                reply = await ask_gemini(prompt, message.author.display_name)
                await message.reply(reply, mention_author=False)
            except Exception as exc:
                log.error("Gemini API error on @mention: %s", exc)
                await message.reply(
                    "Sorry, I couldn't reach Gemini AI just now. Try again in a moment.",
                    mention_author=False,
                )
        return

    await bot.process_commands(message)
`);
  }

  if (config.includeTickets) {
    sections.push(`# ==============================================================================
# 3. TICKET MANAGEMENT (/ticket_panel)
# ==============================================================================
@bot.tree.command(
    name="ticket_panel",
    description="Admin: Post a persistent ticket panel with an Open Ticket button.",
)
@app_commands.guild_only()
@app_commands.checks.has_permissions(administrator=True)
@app_commands.checks.bot_has_permissions(manage_channels=True)
async def ticket_panel(interaction: discord.Interaction) -> None:
    embed = discord.Embed(
        title="Need Help? Open a Ticket",
        description=(
            "Click **Open Ticket** below to start a private conversation with our staff team.\\n\\n"
            "• Only you and server moderators/admins can see the channel\\n"
            "• One open ticket per member at a time\\n"
            "• Click **Close Ticket** inside when you're done"
        ),
        color=0x5865F2,
    )
    if interaction.guild and interaction.guild.icon:
        embed.set_thumbnail(url=interaction.guild.icon.url)

    assert interaction.channel is not None and isinstance(interaction.channel, discord.abc.Messageable)
    await interaction.channel.send(embed=embed, view=OpenTicketView())
    await safe_ephemeral(interaction, "Ticket panel posted!", color=0x57F287)
`);
  }

  if (config.includeFunGames) {
    sections.push(`# ==============================================================================
# 4. ENTERTAINMENT & MINI-GAMES
# ==============================================================================
@bot.tree.command(name="8ball", description="Ask the magic 8-ball a yes/no question.")
@app_commands.describe(question="Your question for the 8-ball")
async def eight_ball(interaction: discord.Interaction, question: str) -> None:
    answer = random.choice(EIGHT_BALL_RESPONSES)
    embed = discord.Embed(title="Magic 8-Ball", color=0x5865F2)
    embed.add_field(name="Question", value=question[:256], inline=False)
    embed.add_field(name="Answer", value=answer, inline=False)
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="coinflip", description="Flip a coin (Heads or Tails).")
async def coinflip(interaction: discord.Interaction) -> None:
    outcome = random.choice(["Heads", "Tails"])
    embed = discord.Embed(
        title="Coin Flip",
        description=f"The coin landed on **{outcome}**!",
        color=0x57F287 if outcome == "Heads" else 0xFEE75C,
    )
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="roast", description="Send a lighthearted roast to someone.")
@app_commands.describe(member="Who should get roasted? (Leave empty for yourself)")
async def roast(interaction: discord.Interaction, member: Optional[discord.Member] = None) -> None:
    target = member or interaction.user
    line = random.choice(ROAST_LINES).format(target=target.mention)
    embed = discord.Embed(description=line, color=0xEB459E)
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="rps", description="Play Rock Paper Scissors against the bot with buttons.")
async def rps(interaction: discord.Interaction) -> None:
    embed = discord.Embed(
        title="Rock Paper Scissors",
        description="Pick your move using the buttons below!",
        color=0x5865F2,
    )
    await interaction.response.send_message(embed=embed, view=RPSView(interaction.user.id))


@bot.tree.command(name="trivia", description="Answer a quick multiple-choice trivia question.")
async def trivia(interaction: discord.Interaction) -> None:
    question = random.choice(TRIVIA_QUESTIONS)
    embed = discord.Embed(
        title="Trivia Challenge",
        description=question["q"],
        color=0x5865F2,
    )
    embed.set_footer(text="You have 45 seconds to answer.")
    await interaction.response.send_message(embed=embed, view=TriviaView(interaction.user.id, question))
`);
  }

  if (config.includeModeration) {
    sections.push(`# ==============================================================================
# 5. MODERATION COMMANDS
# ==============================================================================
def _check_mod_hierarchy(
    interaction: discord.Interaction, target: discord.Member
) -> Optional[str]:
    """Return an error string if the caller/bot cannot moderate target."""
    guild = interaction.guild
    if not guild or not isinstance(interaction.user, discord.Member):
        return "Moderation commands can only be used in a server."
    if target.id == interaction.user.id:
        return "You cannot target yourself."
    if bot.user and target.id == bot.user.id:
        return "Nice try, but I cannot moderate myself."
    if target.id == guild.owner_id:
        return "You cannot moderate the server owner."
    if interaction.user.id != guild.owner_id and target.top_role >= interaction.user.top_role:
        return "You cannot moderate a member with an equal or higher role than you."
    if target.top_role >= guild.me.top_role:
        return "My highest role must be above that member's role to moderate them."
    return None


@bot.tree.command(name="kick", description="Kick a member from the server.")
@app_commands.guild_only()
@app_commands.checks.has_permissions(kick_members=True)
@app_commands.checks.bot_has_permissions(kick_members=True)
@app_commands.describe(member="Member to kick", reason="Optional reason for the kick")
async def kick(
    interaction: discord.Interaction,
    member: discord.Member,
    reason: str = "No reason provided",
) -> None:
    err = _check_mod_hierarchy(interaction, member)
    if err:
        return await safe_ephemeral(interaction, err)
    await member.kick(reason=f"{interaction.user}: {reason}")
    embed = discord.Embed(
        title="Member Kicked",
        description=f"**{member}** was kicked.\\n**Reason:** {reason}",
        color=0xFEE75C,
    )
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="ban", description="Ban a member from the server.")
@app_commands.guild_only()
@app_commands.checks.has_permissions(ban_members=True)
@app_commands.checks.bot_has_permissions(ban_members=True)
@app_commands.describe(
    member="Member to ban",
    reason="Optional reason for the ban",
    delete_days="Days of recent messages to delete (0-7)",
)
async def ban(
    interaction: discord.Interaction,
    member: discord.Member,
    reason: str = "No reason provided",
    delete_days: app_commands.Range[int, 0, 7] = 0,
) -> None:
    err = _check_mod_hierarchy(interaction, member)
    if err:
        return await safe_ephemeral(interaction, err)
    await member.ban(
        reason=f"{interaction.user}: {reason}",
        delete_message_seconds=delete_days * 86400,
    )
    embed = discord.Embed(
        title="Member Banned",
        description=f"**{member}** was banned.\\n**Reason:** {reason}",
        color=0xED4245,
    )
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="timeout", description="Temporarily time out (mute) a member.")
@app_commands.guild_only()
@app_commands.checks.has_permissions(moderate_members=True)
@app_commands.checks.bot_has_permissions(moderate_members=True)
@app_commands.describe(
    member="Member to time out",
    minutes="Timeout duration in minutes (1 to 40320)",
    reason="Optional reason",
)
async def timeout_cmd(
    interaction: discord.Interaction,
    member: discord.Member,
    minutes: app_commands.Range[int, 1, 40320],
    reason: str = "No reason provided",
) -> None:
    err = _check_mod_hierarchy(interaction, member)
    if err:
        return await safe_ephemeral(interaction, err)
    until = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=minutes)
    await member.timeout(until, reason=f"{interaction.user}: {reason}")
    embed = discord.Embed(
        title="Member Timed Out",
        description=f"**{member}** was timed out for **{minutes} minute(s)**.\\n**Reason:** {reason}",
        color=0xFEE75C,
    )
    await interaction.response.send_message(embed=embed)


@bot.tree.command(name="clear", description="Delete recent messages from this channel (1-100).")
@app_commands.guild_only()
@app_commands.checks.has_permissions(manage_messages=True)
@app_commands.checks.bot_has_permissions(manage_messages=True, read_message_history=True)
@app_commands.describe(amount="Number of messages to delete (1-100)")
async def clear(
    interaction: discord.Interaction,
    amount: app_commands.Range[int, 1, 100],
) -> None:
    if not isinstance(interaction.channel, discord.TextChannel):
        return await safe_ephemeral(interaction, "This command only works in text channels.")
    await interaction.response.defer(ephemeral=True)
    deleted = await interaction.channel.purge(limit=amount)
    await safe_ephemeral(
        interaction,
        f"Deleted **{len(deleted)}** message(s) from {interaction.channel.mention}.",
        color=0x57F287,
    )
`);
  }

  sections.push(`# ==============================================================================
# ENTRY POINT
# ==============================================================================
if __name__ == "__main__":
    if not is_configured(DISCORD_TOKEN):
        raise SystemExit(
            "\\n[ERROR] DISCORD_TOKEN is missing or still set to a placeholder.\\n"
            "Set the DISCORD_TOKEN environment variable in Pterodactyl or replace "
            "the placeholder at the top of main.py, then restart.\\n"
        )
    try:
        bot.run(DISCORD_TOKEN.strip(), log_handler=None)
    except discord.LoginFailure:
        raise SystemExit(
            "\\n[ERROR] Discord rejected your token (LoginFailure).\\n"
            "Reset your token in the Discord Developer Portal and update DISCORD_TOKEN.\\n"
        )
`);

  return sections.join('\n');
}
