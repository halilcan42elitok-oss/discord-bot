import { EmbedBuilder } from 'discord.js';

export function setupPlayerEvents(player) {
  player.events.on('playerStart', (queue, track) => {
    const { channel, requester } = queue.metadata || {};
    if (!channel) return;
    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('▶️ Şarkı Başladı')
      .setDescription(`[${track.title}](${track.url})`)
      .addFields(
        { name: 'Sanatçı', value: track.author || 'Bilinmiyor', inline: true },
        { name: 'Süre', value: track.duration, inline: true },
        { name: 'İsteyen', value: `${requester || 'Bilinmiyor'}`, inline: true }
      )
      .setTimestamp();
    channel.send({ embeds: [embed] }).catch(() => {});
  });

  player.events.on('emptyQueue', (queue) => {
    const { channel } = queue.metadata || {};
    if (channel) channel.send('📭 Sıradaki tüm şarkılar bitti.').catch(() => {});
  });

  player.events.on('emptyChannel', (queue) => {
    const { channel } = queue.metadata || {};
    if (channel) channel.send('👋 Sesli kanalda kimse kalmadı, ayrılıyorum.').catch(() => {});
  });

  player.events.on('playerError', (queue, error) => {
    console.error('Şarkı akış hatası:', error);
    const { channel } = queue.metadata || {};
    if (channel) channel.send('⚠️ Şarkı oynatılırken bir sorun oluştu, bir sonraki şarkıya geçiliyor.').catch(() => {});
  });

  player.events.on('error', (queue, error) => {
    console.error('Kuyruk hatası:', error);
  });
}
