import { Colors, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { useMainPlayer, useQueue } from 'discord-player';

const SPOTIFY_RE = /^https?:\/\/(open\.spotify\.com|play\.spotify\.com|spotify\.link)\//i;

function formatDuration(ms) {
  if (!ms || ms <= 0) return 'Canlı';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

function progressBar(current, total, size = 12) {
  if (!current || !total || total <= 0) return `\`${'—'.repeat(size)}\``;
  const pct = Math.min(1, current / total);
  const filled = Math.round(pct * size);
  return `\`${'█'.repeat(filled)}${'—'.repeat(size - filled)}\``;
}

async function resolveSpotify(query) {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(query)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return `${data.title} ${data.author_name || ''}`.trim();
  } catch {
    return null;
  }
}

async function playCommand(interaction) {
  let query = interaction.options.getString('sarki', true);
  const voice = interaction.member.voice.channel;
  if (!voice) {
    return interaction.reply({ content: 'Önce bir sesli kanala katılmalısın.', ephemeral: true });
  }

  const player = useMainPlayer();
  await interaction.deferReply();

  try {
    if (SPOTIFY_RE.test(query)) {
      const resolved = await resolveSpotify(query);
      if (!resolved) {
        return interaction.followUp('Spotify şarkısı çözümlenemedi. YouTube linki ya da şarkı adı dene.');
      }
      query = resolved;
    }

    const { track } = await player.play(voice, query, {
      requestedBy: interaction.user,
      nodeOptions: {
        metadata: { channel: interaction.channel, requester: interaction.user },
        selfDeaf: true,
        volume: 80,
        leaveOnEmpty: true,
        leaveOnEmptyCooldown: 30000,
        leaveOnEnd: true,
        leaveOnEndCooldown: 30000,
      },
    });

    const embed = new EmbedBuilder()
      .setColor(Colors.Blurple)
      .setTitle('🎵 Kuyruğa Eklendi')
      .setDescription(`[${track.title}](${track.url})`)
      .addFields(
        { name: 'Sanatçı', value: track.author || 'Bilinmiyor', inline: true },
        { name: 'Süre', value: track.duration, inline: true },
        { name: 'İsteyen', value: `${interaction.user}`, inline: true }
      )
      .setTimestamp();

    return interaction.followUp({ embeds: [embed] });
  } catch (err) {
    console.error('Müzik çalma hatası:', err);
    return interaction.followUp(`Müzik çalınırken bir hata oluştu: ${err.message}`);
  }
}

async function skipCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue || !queue.currentTrack) {
    return interaction.reply('Şu anda çalan bir şarkı yok.');
  }
  const current = queue.currentTrack;
  queue.node.skip();
  return interaction.reply(`⏭️ **${current.title}** atlandı.`);
}

async function stopCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue) return interaction.reply('Şu anda müzik çalmıyor.');
  queue.delete();
  return interaction.reply('⏹️ Müzik durduruldu ve sesli kanaldan ayrıldım.');
}

async function queueCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue) return interaction.reply('Şu anda müzik çalmıyor.');

  const current = queue.currentTrack;
  const tracks = queue.tracks.toArray();

  let desc = '';
  if (current) {
    desc += `**Şu an çalıyor:** [${current.title}](${current.url}) \`${current.duration}\`\n\n`;
  }
  if (!tracks.length) {
    desc += 'Sırada başka şarkı yok.';
  } else {
    desc += tracks
      .slice(0, 10)
      .map((t, i) => `${i + 1}. [${t.title}](${t.url}) \`${t.duration}\``)
      .join('\n');
    if (tracks.length > 10) desc += `\n...ve ${tracks.length - 10} şarkı daha.`;
  }

  const embed = new EmbedBuilder().setColor(Colors.Blurple).setTitle('📜 Müzik Sırası').setDescription(desc);
  return interaction.reply({ embeds: [embed] });
}

async function nowPlayingCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue || !queue.currentTrack) {
    return interaction.reply('Şu anda çalan bir şarkı yok.');
  }

  const track = queue.currentTrack;
  let current = 0;
  let duration = track.durationMS || 0;
  try {
    const ts = queue.node.getTimestamp();
    if (ts) {
      current = ts.current.value || 0;
      duration = ts.total.value || duration;
    }
  } catch {
    // zaman bilgisi alınamadıysa varsayılan değerler kullanılır
  }

  const bar = progressBar(current, duration);
  const embed = new EmbedBuilder()
    .setColor(Colors.Blurple)
    .setTitle('🎶 Şu An Çalıyor')
    .setDescription(`${bar} [${track.title}](${track.url})`)
    .addFields(
      { name: 'Sanatçı', value: track.author || 'Bilinmiyor', inline: true },
      { name: 'Süre', value: `${formatDuration(current)} / ${formatDuration(duration)}`, inline: true }
    )
    .setTimestamp();

  return interaction.reply({ embeds: [embed] });
}

async function pauseCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue?.node.isPlaying()) {
    return interaction.reply('Çalan bir şarkı yok ya da zaten duraklatılmış.');
  }
  queue.node.setPaused(true);
  return interaction.reply('⏸️ Müzik duraklatıldı.');
}

async function resumeCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue?.node.isPaused()) {
    return interaction.reply('Duraklatılmış bir müzik yok.');
  }
  queue.node.setPaused(false);
  return interaction.reply('▶️ Müzik devam ediyor.');
}

async function volumeCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue) return interaction.reply('Şu anda müzik çalmıyor.');

  const seviye = interaction.options.getInteger('seviye', true);
  if (seviye < 0 || seviye > 200) {
    return interaction.reply('Ses seviyesi 0-200 arasında olmalı.');
  }
  queue.node.setVolume(seviye);
  return interaction.reply(`🔊 Ses seviyesi **%${seviye}** olarak ayarlandı.`);
}

async function shuffleCommand(interaction) {
  const queue = useQueue(interaction.guildId);
  if (!queue || !queue.tracks.size) {
    return interaction.reply('Sırada karıştırılacak şarkı yok.');
  }
  queue.tracks.shuffle();
  return interaction.reply('🔀 Sıra karıştırıldı.');
}

export const musicCommands = [
  {
    name: 'cal',
    builder: new SlashCommandBuilder()
      .setName('cal')
      .setDescription('Müzik çalar (YouTube/Spotify linki veya şarkı adı)')
      .addStringOption((o) =>
        o.setName('sarki').setDescription('YouTube/Spotify linki veya şarkı adı').setRequired(true)
      ),
    execute: playCommand,
  },
  { name: 'atla', builder: new SlashCommandBuilder().setName('atla').setDescription('Sıradaki şarkıya geçer'), execute: skipCommand },
  { name: 'durdur', builder: new SlashCommandBuilder().setName('durdur').setDescription('Müziği durdurur ve kanaldan ayrılır'), execute: stopCommand },
  { name: 'sira', builder: new SlashCommandBuilder().setName('sira').setDescription('Sıradaki şarkıları gösterir'), execute: queueCommand },
  { name: 'calan', builder: new SlashCommandBuilder().setName('calan').setDescription('Şu an çalan şarkıyı gösterir'), execute: nowPlayingCommand },
  { name: 'duraklat', builder: new SlashCommandBuilder().setName('duraklat').setDescription('Müziği duraklatır'), execute: pauseCommand },
  { name: 'devam', builder: new SlashCommandBuilder().setName('devam').setDescription('Duraklatılan müziği devam ettirir'), execute: resumeCommand },
  {
    name: 'ses',
    builder: new SlashCommandBuilder()
      .setName('ses')
      .setDescription('Ses seviyesini ayarlar (0-200)')
      .addIntegerOption((o) => o.setName('seviye').setDescription('Ses seviyesi (0-200)').setRequired(true)),
    execute: volumeCommand,
  },
  { name: 'karistir', builder: new SlashCommandBuilder().setName('karistir').setDescription('Sıradaki şarkıları karıştırır'), execute: shuffleCommand },
];
