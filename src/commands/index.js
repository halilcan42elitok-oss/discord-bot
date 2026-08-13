import { Colors, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { musicCommands } from './music.js';
import { moderationCommands } from './moderation.js';
import { registrationCommands } from './registration.js';

export const COMMANDS = [...musicCommands, ...moderationCommands, ...registrationCommands];

const YARDIM = [
  '🎵 **Müzik**',
  '`/cal <link veya şarkı>` · `/atla` · `/durdur` · `/sira` · `/calan` · `/duraklat` · `/devam` · `/ses <0-200>` · `/karistir`',
  '',
  '🛡️ **Moderasyon**',
  '`/temizle <miktar>` · `/ban <kullanıcı>` · `/kick <kullanıcı>` · `/sustur <kullanıcı> <dakika>`',
  '',
  '📝 **Kayıt**',
  '`/kayit-panel` · `/kayit <kullanıcı> <isim> <yaş>` · `/kayitsiz <kullanıcı>`',
].join('\n');

const generalCommands = [
  {
    name: 'yardim',
    builder: new SlashCommandBuilder().setName('yardim').setDescription('Komutların listesini gösterir'),
    async execute(interaction) {
      const embed = new EmbedBuilder()
        .setColor(Colors.Blurple)
        .setTitle('📖 Komutlar')
        .setDescription(YARDIM)
        .setFooter({ text: `${interaction.guild.name} | Kayıt Sistemi` });
      await interaction.reply({ embeds: [embed] });
    },
  },
];

export const ALL_COMMANDS = [...generalCommands, ...COMMANDS];

export function handleCommand(interaction) {
  const command = ALL_COMMANDS.find((c) => c.name === interaction.commandName);
  if (!command) return null;
  return command.execute(interaction);
}

export function commandData() {
  return ALL_COMMANDS.map((c) => c.builder.toJSON());
}
