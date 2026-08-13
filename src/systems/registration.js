import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
import { getLogChannel, getRole, KAYITSIZ_ROLE, MAX_YAS, MIN_YAS, SET_NICKNAME, UYE_ROLE } from '../config.js';

export const KAYIT_BUTTON_ID = 'kayit_button';
export const KAYIT_MODAL_ID = 'kayit_modal';
export const KAYIT_ISIM_ID = 'kayit_isim';
export const KAYIT_YAS_ID = 'kayit_yas';

export function kayitButtonRow() {
  const button = new ButtonBuilder()
    .setCustomId(KAYIT_BUTTON_ID)
    .setLabel('📝 Kayıt Ol')
    .setStyle(ButtonStyle.Success);
  return new ActionRowBuilder().addComponents(button);
}

export function kayitPanelEmbed(guildName) {
  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`📝 ${guildName} Kayıt Sistemi`)
    .setDescription(
      'Aşağıdaki **"Kayıt Ol"** butonuna basarak isim ve yaş bilgilerini gir.\n' +
      'Kaydını tamamladığında **Üye** rolünü alırsın ve sesli kanallarda konuşabilirsin.'
    )
    .setTimestamp();
}

export async function onGuildMemberAdd(member) {
  if (member.user.bot) return;
  const role = getRole(member.guild, KAYITSIZ_ROLE);
  if (role) await member.roles.add(role).catch(() => {});
}

export async function handleKayitButton(interaction) {
  const modal = new ModalBuilder()
    .setCustomId(KAYIT_MODAL_ID)
    .setTitle('Kayıt Ol');

  const isim = new TextInputBuilder()
    .setCustomId(KAYIT_ISIM_ID)
    .setLabel('İsmin')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMinLength(2)
    .setMaxLength(32)
    .setPlaceholder('Örn: Ahmet');

  const yas = new TextInputBuilder()
    .setCustomId(KAYIT_YAS_ID)
    .setLabel('Yaşın')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMinLength(1)
    .setMaxLength(3)
    .setPlaceholder('Örn: 18');

  modal.addComponents(
    new ActionRowBuilder().addComponents(isim),
    new ActionRowBuilder().addComponents(yas)
  );

  await interaction.showModal(modal);
}

export async function registerMember(member, isim, yas) {
  const uyeRole = getRole(member.guild, UYE_ROLE);
  const kayitsizRole = getRole(member.guild, KAYITSIZ_ROLE);

  if (uyeRole) await member.roles.add(uyeRole).catch(() => {});
  if (kayitsizRole) await member.roles.remove(kayitsizRole).catch(() => {});
  if (SET_NICKNAME) await member.setNickname(`${isim} | ${yas}`).catch(() => {});
  if (member.voice?.channel) {
    await member.voice.setMute(false, 'Kayıt tamamlandı').catch(() => {});
  }
}

export async function handleKayitModal(interaction) {
  const isim = interaction.fields.getTextInputValue(KAYIT_ISIM_ID).trim();
  const yasStr = interaction.fields.getTextInputValue(KAYIT_YAS_ID).trim();
  const yas = Number(yasStr);

  if (!Number.isInteger(yas) || yas < MIN_YAS || yas > MAX_YAS) {
    return interaction.reply({
      content: `Geçersiz yaş. Lütfen ${MIN_YAS}-${MAX_YAS} arasında bir tam sayı gir.`,
      ephemeral: true,
    });
  }

  await registerMember(interaction.member, isim, yas);

  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle('✅ Kayıt Tamamlandı')
    .setDescription(
      `Hoş geldin **${isim}**! Kaydın tamamlandı.\n\n` +
      `**Yaş:** ${yas}\n` +
      'Artık sesli kanallarda konuşabilir ve sunucu kanallarına erişebilirsin.'
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });

  const log = getLogChannel(interaction.client);
  if (log) {
    log
      .send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setDescription(`✅ **${interaction.user.tag}** kayıt oldu. **${isim}**, ${yas} yaş.`)
            .setTimestamp(),
        ],
      })
      .catch(() => {});
  }

  interaction.user
    .send({ content: `Sunucuya kaydın tamamlandı. Hoş geldin **${isim}**!` })
    .catch(() => {});
}
