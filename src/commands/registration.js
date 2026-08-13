import { SlashCommandBuilder } from 'discord.js';
import { getRole, KAYITSIZ_ROLE, MAX_YAS, MIN_YAS, UYE_ROLE } from '../config.js';
import { kayitButtonRow, kayitPanelEmbed, registerMember } from '../systems/registration.js';

function yetkiYok(interaction, perm, label) {
  if (!interaction.memberPermissions?.has(perm)) {
    interaction
      .reply({ content: `Bu komutu kullanmak için **${label}** yetkisi gerekli.`, ephemeral: true })
      .catch(() => {});
    return true;
  }
  return false;
}

async function kayitPanelCommand(interaction) {
  if (yetkiYok(interaction, 'ManageRoles', 'Rolleri Yönet')) return;
  await interaction.channel.send({
    embeds: [kayitPanelEmbed(interaction.guild.name)],
    components: [kayitButtonRow()],
  });
  return interaction.reply({ content: '✅ Kayıt paneli bu kanala gönderildi.', ephemeral: true });
}

async function kayitCommand(interaction) {
  if (yetkiYok(interaction, 'ManageRoles', 'Rolleri Yönet')) return;

  const user = interaction.options.getUser('kullanici', true);
  const isim = interaction.options.getString('isim', true).trim();
  const yas = interaction.options.getInteger('yas', true);

  if (yas < MIN_YAS || yas > MAX_YAS) {
    return interaction.reply({ content: `Yaş ${MIN_YAS}-${MAX_YAS} arasında olmalı.`, ephemeral: true });
  }

  const member = interaction.guild.members.resolve(user.id);
  if (!member) {
    return interaction.reply({ content: 'Kullanıcı sunucuda bulunamadı.', ephemeral: true });
  }

  await registerMember(member, isim, yas);
  return interaction.reply({ content: `✅ **${user.tag}** kaydedildi (${isim}, ${yas}).`, ephemeral: true });
}

async function kayitsizCommand(interaction) {
  if (yetkiYok(interaction, 'ManageRoles', 'Rolleri Yönet')) return;

  const user = interaction.options.getUser('kullanici', true);
  const member = interaction.guild.members.resolve(user.id);
  if (!member) {
    return interaction.reply({ content: 'Kullanıcı sunucuda bulunamadı.', ephemeral: true });
  }

  const uyeRole = getRole(member.guild, UYE_ROLE);
  const kayitsizRole = getRole(member.guild, KAYITSIZ_ROLE);
  if (uyeRole) await member.roles.remove(uyeRole).catch(() => {});
  if (kayitsizRole) await member.roles.add(kayitsizRole).catch(() => {});

  return interaction.reply({ content: `🔓 **${user.tag}** kayıtsız rolüne alındı.`, ephemeral: true });
}

export const registrationCommands = [
  {
    name: 'kayit-panel',
    builder: new SlashCommandBuilder()
      .setName('kayit-panel')
      .setDescription('Kayıt butonunu bu kanala gönderir'),
    execute: kayitPanelCommand,
  },
  {
    name: 'kayit',
    builder: new SlashCommandBuilder()
      .setName('kayit')
      .setDescription('Bir kullanıcıyı manuel olarak kaydeder')
      .addUserOption((o) => o.setName('kullanici').setDescription('Kaydedilecek kullanıcı').setRequired(true))
      .addStringOption((o) => o.setName('isim').setDescription('İsim').setRequired(true))
      .addIntegerOption((o) => o.setName('yas').setDescription('Yaş').setRequired(true)),
    execute: kayitCommand,
  },
  {
    name: 'kayitsiz',
    builder: new SlashCommandBuilder()
      .setName('kayitsiz')
      .setDescription('Kullanıcıyı kayıtsız rolüne geri alır')
      .addUserOption((o) => o.setName('kullanici').setDescription('Kullanıcı').setRequired(true)),
    execute: kayitsizCommand,
  },
];
