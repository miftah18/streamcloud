import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  real,
} from 'drizzle-orm/sqlite-core';

// ─── Users ──────────────────────────────────────────────────────────────────
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').unique(),
  password: text('password').notNull(),
  avatarPath: text('avatar_path'),
  userRole: text('user_role').notNull().default('member'), // admin | member
  status: text('status').notNull().default('active'),      // active | inactive
  diskLimit: integer('disk_limit').notNull().default(0),   // bytes, 0 = unlimited
  gdriveApiKey: text('gdrive_api_key'),
  youtubeClientId: text('youtube_client_id'),
  youtubeClientSecret: text('youtube_client_secret'),
  youtubeRedirectUri: text('youtube_redirect_uri'),
  welcomeShown: integer('welcome_shown').notNull().default(0),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── Videos ─────────────────────────────────────────────────────────────────
export const videos = sqliteTable('videos', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  filepath: text('filepath').notNull(),
  thumbnailPath: text('thumbnail_path'),
  fileSize: integer('file_size'),
  duration: real('duration'),
  format: text('format'),
  resolution: text('resolution'),
  bitrate: integer('bitrate'),
  fps: text('fps'),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  folderId: text('folder_id').references(() => mediaFolders.id, { onDelete: 'set null' }),
  uploadDate: text('upload_date').default(sql`(datetime('now'))`),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── Media Folders ───────────────────────────────────────────────────────────
export const mediaFolders = sqliteTable('media_folders', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── Streams ─────────────────────────────────────────────────────────────────
export const streams = sqliteTable('streams', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  videoId: text('video_id').references(() => videos.id, { onDelete: 'set null' }),
  videoType: text('video_type'),
  rtmpUrl: text('rtmp_url').notNull().default(''),
  streamKey: text('stream_key').notNull().default(''),
  platform: text('platform'),
  platformIcon: text('platform_icon'),
  bitrate: integer('bitrate').notNull().default(2500),
  resolution: text('resolution').default('1280x720'),
  fps: integer('fps').notNull().default(30),
  orientation: text('orientation').notNull().default('horizontal'),
  loopVideo: integer('loop_video', { mode: 'boolean' }).notNull().default(true),
  scheduleTime: text('schedule_time'),
  endTime: text('end_time'),
  duration: integer('duration'),
  status: text('status').notNull().default('offline'), // offline | live | scheduled
  statusUpdatedAt: text('status_updated_at'),
  startTime: text('start_time'),
  useAdvancedSettings: integer('use_advanced_settings', { mode: 'boolean' }).notNull().default(false),
  youtubeBroadcastId: text('youtube_broadcast_id'),
  youtubeStreamId: text('youtube_stream_id'),
  youtubeDescription: text('youtube_description'),
  youtubePrivacy: text('youtube_privacy').default('unlisted'),
  youtubeCategory: text('youtube_category').default('22'),
  youtubeTags: text('youtube_tags'),
  youtubeThumbnail: text('youtube_thumbnail'),
  youtubeChannelId: text('youtube_channel_id').references(() => youtubeChannels.id, { onDelete: 'set null' }),
  isYoutubeApi: integer('is_youtube_api', { mode: 'boolean' }).notNull().default(false),
  youtubeMonetization: integer('youtube_monetization', { mode: 'boolean' }).notNull().default(false),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── Stream History ───────────────────────────────────────────────────────────
export const streamHistory = sqliteTable('stream_history', {
  id: text('id').primaryKey(),
  streamId: text('stream_id'),
  title: text('title').notNull(),
  platform: text('platform'),
  platformIcon: text('platform_icon'),
  videoId: text('video_id').references(() => videos.id, { onDelete: 'set null' }),
  videoTitle: text('video_title'),
  resolution: text('resolution'),
  bitrate: integer('bitrate'),
  fps: integer('fps'),
  startTime: text('start_time'),
  endTime: text('end_time'),
  duration: integer('duration'),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

// ─── Playlists ───────────────────────────────────────────────────────────────
export const playlists = sqliteTable('playlists', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  isShuffle: integer('is_shuffle', { mode: 'boolean' }).notNull().default(false),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

export const playlistVideos = sqliteTable('playlist_videos', {
  id: text('id').primaryKey(),
  playlistId: text('playlist_id').notNull().references(() => playlists.id, { onDelete: 'cascade' }),
  videoId: text('video_id').notNull().references(() => videos.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

export const playlistAudios = sqliteTable('playlist_audios', {
  id: text('id').primaryKey(),
  playlistId: text('playlist_id').notNull().references(() => playlists.id, { onDelete: 'cascade' }),
  audioId: text('audio_id').notNull().references(() => videos.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

// ─── YouTube Channels ─────────────────────────────────────────────────────────
export const youtubeChannels = sqliteTable('youtube_channels', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  channelId: text('channel_id').notNull(),
  channelName: text('channel_name').notNull(),
  channelThumbnail: text('channel_thumbnail'),
  subscriberCount: text('subscriber_count').default('0'),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── App Settings ─────────────────────────────────────────────────────────────
export const appSettings = sqliteTable('app_settings', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

// ─── Rotations ───────────────────────────────────────────────────────────────
export const rotations = sqliteTable('rotations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  isLoop: integer('is_loop', { mode: 'boolean' }).notNull().default(true),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  repeatMode: text('repeat_mode').notNull().default('daily'),
  status: text('status').notNull().default('inactive'), // active | inactive | paused
  youtubeChannelId: text('youtube_channel_id').references(() => youtubeChannels.id, { onDelete: 'set null' }),
  currentItemIndex: integer('current_item_index').notNull().default(0),
  lastRunDate: text('last_run_date'),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

export const rotationItems = sqliteTable('rotation_items', {
  id: text('id').primaryKey(),
  rotationId: text('rotation_id').notNull().references(() => rotations.id, { onDelete: 'cascade' }),
  orderIndex: integer('order_index').notNull().default(0),
  videoId: text('video_id').references(() => videos.id, { onDelete: 'set null' }),
  playlistId: text('playlist_id').references(() => playlists.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description').default(''),
  tags: text('tags').default(''),
  thumbnailPath: text('thumbnail_path'),
  originalThumbnailPath: text('original_thumbnail_path'),
  privacy: text('privacy').notNull().default('unlisted'),
  category: text('category').notNull().default('22'),
  youtubeMonetization: integer('youtube_monetization', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

// ─── Type Exports ─────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type MediaFolder = typeof mediaFolders.$inferSelect;
export type Stream = typeof streams.$inferSelect;
export type NewStream = typeof streams.$inferInsert;
export type StreamHistory = typeof streamHistory.$inferSelect;
export type Playlist = typeof playlists.$inferSelect;
export type PlaylistVideo = typeof playlistVideos.$inferSelect;
export type PlaylistAudio = typeof playlistAudios.$inferSelect;
export type YoutubeChannel = typeof youtubeChannels.$inferSelect;
export type AppSetting = typeof appSettings.$inferSelect;
export type Rotation = typeof rotations.$inferSelect;
export type RotationItem = typeof rotationItems.$inferSelect;
