import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import type { Database, Player } from "./types";
import { nowUnix } from "./growth";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

let writeQueue: Promise<void> = Promise.resolve();

function seedBots(): Player[] {
  const now = nowUnix();
  const bots: Array<{ channelName: string; subs: number; growth: number; views: number }> = [
    { channelName: "BeastMode Live", subs: 48_200_000, growth: 2.4, views: 12_000_000_000 },
    { channelName: "MelodyWave", subs: 41_500_000, growth: 1.9, views: 9_800_000_000 },
    { channelName: "Kids Fun Zone", subs: 36_800_000, growth: 1.7, views: 18_200_000_000 },
    { channelName: "Daily Drama Hub", subs: 29_400_000, growth: 1.5, views: 7_100_000_000 },
    { channelName: "ProGamer Central", subs: 24_100_000, growth: 1.35, views: 5_600_000_000 },
    { channelName: "World Soccer TV", subs: 21_700_000, growth: 1.2, views: 8_900_000_000 },
    { channelName: "Chef Street", subs: 18_900_000, growth: 1.05, views: 4_200_000_000 },
    { channelName: "Night Owl News", subs: 16_400_000, growth: 0.95, views: 3_800_000_000 },
    { channelName: "Anime Flash", subs: 14_200_000, growth: 0.88, views: 6_100_000_000 },
    { channelName: "Tech Pulse", subs: 12_800_000, growth: 0.8, views: 2_900_000_000 },
    { channelName: "Fitness Forge", subs: 11_100_000, growth: 0.72, views: 2_400_000_000 },
    { channelName: "Pet Paradise", subs: 9_850_000, growth: 0.66, views: 3_100_000_000 },
    { channelName: "Travel Atlas", subs: 8_720_000, growth: 0.6, views: 2_000_000_000 },
    { channelName: "Comedy Corner", subs: 7_640_000, growth: 0.55, views: 1_800_000_000 },
    { channelName: "Science Spark", subs: 6_910_000, growth: 0.5, views: 1_500_000_000 },
    { channelName: "Music Vault", subs: 6_120_000, growth: 0.46, views: 4_400_000_000 },
    { channelName: "DIY Workshop", subs: 5_430_000, growth: 0.42, views: 1_200_000_000 },
    { channelName: "Esports Arena", subs: 4_880_000, growth: 0.39, views: 1_100_000_000 },
    { channelName: "Storytime Club", subs: 4_210_000, growth: 0.35, views: 2_200_000_000 },
    { channelName: "Auto Review", subs: 3_760_000, growth: 0.32, views: 980_000_000 },
    { channelName: "Beauty Lab", subs: 3_290_000, growth: 0.29, views: 870_000_000 },
    { channelName: "History Reel", subs: 2_940_000, growth: 0.26, views: 760_000_000 },
    { channelName: "Skate Society", subs: 2_510_000, growth: 0.24, views: 640_000_000 },
    { channelName: "Indie Beats", subs: 2_180_000, growth: 0.22, views: 1_050_000_000 },
    { channelName: "Garden Grove", subs: 1_890_000, growth: 0.2, views: 520_000_000 },
    { channelName: "Code Camp", subs: 1_620_000, growth: 0.18, views: 410_000_000 },
    { channelName: "Film Cuts", subs: 1_410_000, growth: 0.165, views: 380_000_000 },
    { channelName: "Puzzle Party", subs: 1_220_000, growth: 0.15, views: 340_000_000 },
    { channelName: "Surf Channel", subs: 1_050_000, growth: 0.135, views: 290_000_000 },
    { channelName: "City Walks", subs: 910_000, growth: 0.12, views: 250_000_000 },
    { channelName: "Magic Tricks HQ", subs: 780_000, growth: 0.11, views: 210_000_000 },
    { channelName: "Book Nook", subs: 670_000, growth: 0.1, views: 180_000_000 },
    { channelName: "Drone Flights", subs: 560_000, growth: 0.09, views: 160_000_000 },
    { channelName: "Piano Room", subs: 470_000, growth: 0.08, views: 140_000_000 },
    { channelName: "Campfire Tales", subs: 390_000, growth: 0.07, views: 120_000_000 },
    { channelName: "Pixel Art TV", subs: 320_000, growth: 0.06, views: 95_000_000 },
    { channelName: "Morning Run", subs: 260_000, growth: 0.052, views: 80_000_000 },
    { channelName: "Lego Builds", subs: 210_000, growth: 0.045, views: 70_000_000 },
    { channelName: "ASMR Studio", subs: 170_000, growth: 0.038, views: 60_000_000 },
    { channelName: "Quiz Masters", subs: 135_000, growth: 0.032, views: 48_000_000 },
    { channelName: "Origami Daily", subs: 108_000, growth: 0.028, views: 36_000_000 },
    { channelName: "Retro Games", subs: 86_000, growth: 0.024, views: 30_000_000 },
    { channelName: "Tea Time", subs: 68_000, growth: 0.02, views: 24_000_000 },
    { channelName: "Stargazer", subs: 52_000, growth: 0.017, views: 18_000_000 },
    { channelName: "Minimal Desk", subs: 39_000, growth: 0.014, views: 14_000_000 },
    { channelName: "Local Eats", subs: 28_000, growth: 0.011, views: 10_000_000 },
    { channelName: "Sketchbook", subs: 19_500, growth: 0.009, views: 7_200_000 },
    { channelName: "Tiny Vlog", subs: 12_800, growth: 0.007, views: 4_500_000 },
    { channelName: "Garage Band", subs: 7_400, growth: 0.005, views: 2_100_000 },
    { channelName: "Newbie Notes", subs: 2_100, growth: 0.002, views: 480_000 },
  ];

  return bots.map((bot, index) => ({
    id: `bot-${index + 1}`,
    username: `bot_${index + 1}`,
    passwordHash: "",
    channelName: bot.channelName,
    subs: bot.subs,
    views: bot.views,
    growth: bot.growth,
    gainGrowthTime: now,
    createdAt: now,
    lastCommandAt: { video: 0, shorts: 0, live: 0 },
  }));
}

async function ensureDb(): Promise<Database> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(raw) as Database;
  } catch {
    const db: Database = { players: seedBots(), sessions: [] };
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
    return db;
  }
}

async function writeDb(db: Database): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export async function withDb<T>(fn: (db: Database) => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await ensureDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export async function readDb(): Promise<Database> {
  return ensureDb();
}

export async function createPlayer(
  username: string,
  password: string,
  channelName: string
): Promise<Player> {
  return withDb(async (db) => {
    const existing = db.players.find(
      (p) => p.username.toLowerCase() === username.toLowerCase()
    );
    if (existing) {
      throw new Error("Username already taken");
    }

    const now = nowUnix();
    const player: Player = {
      id: randomUUID(),
      username: username.trim(),
      passwordHash: await bcrypt.hash(password, 10),
      channelName: channelName.trim() || username.trim(),
      subs: 0,
      views: 0,
      growth: 0.001,
      gainGrowthTime: now,
      createdAt: now,
      lastCommandAt: { video: 0, shorts: 0, live: 0 },
    };

    db.players.push(player);
    return player;
  });
}

export async function findPlayerByUsername(username: string): Promise<Player | undefined> {
  const db = await readDb();
  return db.players.find((p) => p.username.toLowerCase() === username.toLowerCase());
}

export async function findPlayerById(id: string): Promise<Player | undefined> {
  const db = await readDb();
  return db.players.find((p) => p.id === id);
}

export async function updatePlayer(
  id: string,
  updater: (player: Player) => Player
): Promise<Player> {
  return withDb((db) => {
    const index = db.players.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Player not found");
    const updated = updater(db.players[index]);
    db.players[index] = updated;
    return updated;
  });
}
