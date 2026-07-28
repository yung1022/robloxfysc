export interface Player {
  id: string;
  username: string;
  passwordHash: string;
  channelName: string;
  /** Stored subscriber baseline at gainGrowthTime */
  subs: number;
  /** Total lifetime views (stored) */
  views: number;
  /** Subscribers gained per second */
  growth: number;
  /** Unix seconds when growth baseline was last locked in */
  gainGrowthTime: number;
  createdAt: number;
  lastCommandAt: Record<CommandType, number>;
}

export type CommandType = "video" | "shorts" | "live";

export interface PublicPlayer {
  id: string;
  username: string;
  channelName: string;
  /** Live estimated subscribers. */
  subs: number;
  /** Stored subscriber baseline at last upload. */
  storedSubs: number;
  views: number;
  storedViews: number;
  growth: number;
  gainGrowthTime: number;
  rank?: number;
}

export interface Session {
  token: string;
  playerId: string;
  createdAt: number;
  expiresAt: number;
}

export interface Database {
  players: Player[];
  sessions: Session[];
}

export const COMMAND_REWARDS: Record<
  CommandType,
  { growth: number; views: number; cooldownSec: number; label: string; description: string }
> = {
  video: {
    growth: 0.08,
    views: 2500,
    cooldownSec: 20,
    label: "Post Video",
    description: "Upload a long-form video for solid sustained growth.",
  },
  shorts: {
    growth: 0.045,
    views: 1200,
    cooldownSec: 10,
    label: "Post Shorts",
    description: "Drop a Short for quick discovery and growth.",
  },
  live: {
    growth: 0.15,
    views: 5000,
    cooldownSec: 45,
    label: "Go Live",
    description: "Stream live for a big temporary growth spike.",
  },
};
