import { EmbedBuilder } from 'discord.js';
import { getLogChannel, getRole, KAYITSIZ_ROLE, UYE_ROLE } from '../config.js';

export async function onVoiceStateUpdate(oldState, newState) {
  if (oldState.channelId || !newState.channelId) return;
  const member = newState.member;
  if (!member || member.user.bot) return;

  const guild = newState.guild;
  const kayitsizRole = getRole(guild, KAYITSIZ_ROLE);
  const uyeRole = getRole(guild, UYE_ROLE);

  const kayitsiz = kayitsizRole && member.roles.cache.has(kayitsizRole.id);
  const uye = uyeRole && member.roles.cache.has(uyeRole.id);
  if (!kayitsiz || uye) return;

  await member.voice.setMute(true, 'Kayıtsız üye sesli kanala katıldı').catch(() => {});

  member
    .send({
      content:
        '🔇 Sesli kanallara katılmak için önce kayıt olmalısın.\n' +
        'Kayıt kanalındaki **"Kayıt Ol"** butonuna basıp isim ve yaşını gir. ' +
        'Kaydını tamamlayınca susturman kendiliğinden kalkar.',
    })
    .catch(() => {});

  const log = getLogChannel(guild.client);
  if (log) {
    log
      .send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xfee75c)
            .setDescription(
              `🔇 **${member.user.tag}** kayıtsız olarak **${newState.channel.name}** kanalına katıldı ve susturuldu.`
            )
            .setTimestamp(),
        ],
      })
      .catch(() => {});
  }
}
