import { SlashCommandBuilder } from 'discord.js';

function yetkiYok(interaction, perm, label) {
  if (!interaction.memberPermissions?.has(perm)) {
    interaction
      .reply({ content: `Bu komutu kullanmak için **${label}** yetkisi gerekli.`, ephemeral: true })
      .catch(() => {});
    return true;
  }
  return false;
}

function islemEngeli(interaction, target) {
  const member = interaction.member;
  const targetMember = interaction.guild.members.resolve(target.id);
  if (!targetMember) {
    interaction.reply({ content: 'Kullanıcı sunucuda bulunamadı.', ephemeral: true }).catch(() => {});
    return true;
  }
  if (
    targetMember.roles.highest.position >= member.roles.highest.position &&
    member.id !== interaction.guild.ownerId
  ) {
    interaction
      .reply({ content: 'Bu kullanıcıya işlem uygulayamazsın (yetki seviyesi seninle aynı ya da üstünde).', ephemeral: true })
      .catch(() => {});
    return true;
  }
  return false;
}

async function temizleCommand(interaction) {
  if (yetkiYok(interaction, 'ManageMessages', 'Mesajları Yönet')) return;
  const miktar = interaction.options.getInteger('miktar', true);
  if (miktar < 1 || miktar > 100) {
    return interaction.reply({ content: '1-100 arasında bir sayı gir.', ephemeral: true });
  }
  try {
    const deleted = await interaction.channel.bulkDelete(miktar, true);
    return interaction.reply({ content: `🧹 ${deleted.size} mesaj silindi.`, ephemeral: true });
  } catch (err) {
    return interaction.reply({
      content: 'Mesajlar silinirken hata oluştu (14 günden eski mesajlar silinemez).',
      ephemeral: true,
    });
  }
}

async function banCommand(interaction) {
  if (yetkiYok(interaction, 'BanMembers', 'Üyeleri Yasakla')) return;
  const target = interaction.options.getUser('kullanici', true);
  const sebep = interaction.options.getString('sebep') || 'Sebep belirtilmedi';
  if (islemEngeli(interaction, target)) return;

  try {
    await interaction.guild.bans.create(target.id, {
      reason: `${interaction.user.tag}: ${sebep}`,
    });
    return interaction.reply(`🚫 **${target.tag}** yasaklandı. Sebep: ${sebep}`);
  } catch (err) {
    return interaction.reply({ content: `Yasaklama işlemi başarısız: ${err.message}`, ephemeral: true });
  }
}

async function kickCommand(interaction) {
  if (yetkiYok(interaction, 'KickMembers', 'Üyeleri At')) return;
  const target = interaction.options.getUser('kullanici', true);
  const sebep = interaction.options.getString('sebep') || 'Sebep belirtilmedi';
  if (islemEngeli(interaction, target)) return;

  try {
    const member = interaction.guild.members.resolve(target.id);
    await member.kick(`${interaction.user.tag}: ${sebep}`);
    return interaction.reply(`👢 **${target.tag}** sunucudan atıldı. Sebep: ${sebep}`);
  } catch (err) {
    return interaction.reply({ content: `Atma işlemi başarısız: ${err.message}`, ephemeral: true });
  }
}

async function susturCommand(interaction) {
  if (yetkiYok(interaction, 'ModerateMembers', 'Üyeleri Sustur')) return;
  const target = interaction.options.getUser('kullanici', true);
  const dakika = interaction.options.getInteger('dakika', true);
  const sebep = interaction.options.getString('sebep') || 'Sebep belirtilmedi';
  if (dakika < 1 || dakika > 40320) {
    return interaction.reply({ content: 'Süre 1-40320 dakika arasında olmalı.', ephemeral: true });
  }
  if (islemEngeli(interaction, target)) return;

  try {
    const member = interaction.guild.members.resolve(target.id);
    await member.timeout(dakika * 60 * 1000, `${interaction.user.tag}: ${sebep}`);
    return interaction.reply(`🤐 **${target.tag}** ${dakika} dakika susturuldu. Sebep: ${sebep}`);
  } catch (err) {
    return interaction.reply({ content: `Susturma işlemi başarısız: ${err.message}`, ephemeral: true });
  }
}

export const moderationCommands = [
  {
    name: 'temizle',
    builder: new SlashCommandBuilder()
      .setName('temizle')
      .setDescription('Belirtilen sayıda mesajı siler')
      .addIntegerOption((o) => o.setName('miktar').setDescription('Silinecek mesaj sayısı (1-100)').setRequired(true)),
    execute: temizleCommand,
  },
  {
    name: 'ban',
    builder: new SlashCommandBuilder()
      .setName('ban')
      .setDescription('Kullanıcıyı sunucudan yasaklar')
      .addUserOption((o) => o.setName('kullanici').setDescription('Yasaklanacak kullanıcı').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Yasaklama sebebi')),
    execute: banCommand,
  },
  {
    name: 'kick',
    builder: new SlashCommandBuilder()
      .setName('kick')
      .setDescription('Kullanıcıyı sunucudan atar')
      .addUserOption((o) => o.setName('kullanici').setDescription('Atılacak kullanıcı').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Atma sebebi')),
    execute: kickCommand,
  },
  {
    name: 'sustur',
    builder: new SlashCommandBuilder()
      .setName('sustur')
      .setDescription('Kullanıcıyı geçici olarak susturur (timeout)')
      .addUserOption((o) => o.setName('kullanici').setDescription('Susturulacak kullanıcı').setRequired(true))
      .addIntegerOption((o) => o.setName('dakika').setDescription('Süre (dakika)').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Susturma sebebi')),
    execute: susturCommand,
  },
];
