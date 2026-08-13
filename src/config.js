import 'dotenv/config';

export let FFMPEG_PATH = process.env.FFMPEG_PATH || null;

try {
  const { default: ffmpegStatic } = await import('ffmpeg-static');
  if (ffmpegStatic && !FFMPEG_PATH) {
    FFMPEG_PATH = ffmpegStatic;
    process.env.FFMPEG_PATH = FFMPEG_PATH;
  }
} catch {
  // ffmpeg-static kurulu değil; sistemde kurulu ffmpeg kullanılır
}

export const TOKEN = process.env.TOKEN;
export const CLIENT_ID = process.env.CLIENT_ID;
export const GUILD_ID = process.env.GUILD_ID;

export const KAYITSIZ_ROLE = process.env.KAYITSIZ_ROLE || 'Kayıtsız';
export const UYE_ROLE = process.env.UYE_ROLE || 'Üye';
export const KAYIT_PANEL_KANALI = process.env.KAYIT_PANEL_KANALI || null;
export const LOG_KANALI = process.env.LOG_KANALI || null;

export const YOUTUBE_COOKIE = process.env.YOUTUBE_COOKIE || undefined;
export const SET_NICKNAME = (process.env.SET_NICKNAME || 'true').toLowerCase() === 'true';
export const MIN_YAS = Number(process.env.MIN_YAS) || 13;
export const MAX_YAS = Number(process.env.MAX_YAS) || 99;

export function getRole(guild, role) {
  if (!guild) return null;
  const byId = guild.roles.cache.get(role);
  if (byId) return byId;
  return guild.roles.cache.find((r) => r.name.toLowerCase() === String(role).toLowerCase()) || null;
}

export function getLogChannel(client) {
  if (!LOG_KANALI) return null;
  return client.channels.cache.get(LOG_KANALI) || null;
}
