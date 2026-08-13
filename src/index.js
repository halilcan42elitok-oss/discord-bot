import http from 'node:http';
import { Client, GatewayIntentBits, REST, Routes } from 'discord.js';
import { Player } from 'discord-player';
import { YoutubeExtractor } from 'discord-player-youtube';
import {
  CLIENT_ID,
  FFMPEG_PATH,
  GUILD_ID,
  KAYIT_PANEL_KANALI,
  TOKEN,
  YOUTUBE_COOKIE,
} from './config.js';
import { commandData, handleCommand } from './commands/index.js';
import {
  KAYIT_BUTTON_ID,
  handleKayitButton,
  handleKayitModal,
  kayitButtonRow,
  kayitPanelEmbed,
  onGuildMemberAdd,
} from './systems/registration.js';
import { onVoiceStateUpdate } from './systems/voiceModeration.js';
import { setupPlayerEvents } from './systems/musicEvents.js';

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error('TOKEN, CLIENT_ID ve GUILD_ID değerlerini .env dosyasında doldurmalısın!');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const player = new Player(client, { ffmpegPath: FFMPEG_PATH });
await player.extractors.register(YoutubeExtractor, {
  cookie: YOUTUBE_COOKIE,
  disableYTJSLog: true,
});
setupPlayerEvents(player);

async function registerSlashCommands() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  const body = commandData();
  try {
    const existing = await rest.get(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID));
    const names = new Set(body.map((c) => c.name));
    for (const cmd of existing) {
      if (!names.has(cmd.name)) {
        await rest.delete(`${Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)}/${cmd.id}`);
      }
    }
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body });
    console.log(`✅ ${body.length} slash komut kaydedildi.`);
  } catch (err) {
    console.error('❌ Slash komutlar kaydedilemedi:', err);
  }
}

async function autoPostPanel() {
  if (!KAYIT_PANEL_KANALI) return;
  const channel = client.channels.cache.get(KAYIT_PANEL_KANALI);
  if (!channel?.isTextBased()) {
    console.warn('KAYIT_PANEL_KANALI geçersiz veya metin kanalı değil.');
    return;
  }
  try {
    const messages = await channel.messages.fetch({ limit: 5 });
    const exists = messages.some((m) =>
      m.components.some((row) => row.components.some((c) => c.customId === KAYIT_BUTTON_ID))
    );
    if (!exists) {
      await channel.send({
        embeds: [kayitPanelEmbed(channel.guild.name)],
        components: [kayitButtonRow()],
      });
    }
  } catch (err) {
    console.error('Kayıt paneli gönderilemedi:', err);
  }
}

client.once('ready', async () => {
  console.log(`🤖 ${client.user.tag} olarak giriş yapıldı.`);
  if (GUILD_ID) await registerSlashCommands();
  await autoPostPanel();
  console.log('Bot hazır!');
});

client.on('guildMemberAdd', onGuildMemberAdd);
client.on('voiceStateUpdate', onVoiceStateUpdate);

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isButton() && interaction.customId === KAYIT_BUTTON_ID) {
      return await handleKayitButton(interaction);
    }
    if (interaction.isModalSubmit() && interaction.customId === 'kayit_modal') {
      return await handleKayitModal(interaction);
    }
    if (interaction.isChatInputCommand()) {
      return await handleCommand(interaction);
    }
  } catch (err) {
    console.error('İşlem hatası:', err);
    if (interaction.isRepliable() && !interaction.replied) {
      interaction.reply({ content: 'Bir hata oluştu, tekrar dene.', ephemeral: true }).catch(() => {});
    }
  }
});

client.login(TOKEN);

// Ücretsiz hostinglerin (Render vb.) sağlık kontrolü için küçük HTTP sunucusu
const PORT = process.env.PORT || 3000;
http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot çalışıyor');
  })
  .listen(PORT, () => console.log(`Health check sunucusu port ${PORT} üzerinde dinliyor.`));

// Render free tier'da botun uyuyup kapanmaması için kendini 4 dakikada bir ping'ler
const keepAliveUrl = process.env.KEEPALIVE_URL;
if (keepAliveUrl) {
  setInterval(async () => {
    try {
      await fetch(keepAliveUrl);
    } catch {
      // ping başarısız olursa bir sonrakinde tekrar dener
    }
  }, 4 * 60 * 1000);
  console.log(`Keep-alive: ${keepAliveUrl}`);
}
