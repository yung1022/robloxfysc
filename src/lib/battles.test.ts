import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectBattles, estimateOvertakeEtaSeconds } from "./battles";
import type { Player } from "./types";

function makePlayer(
  partial: Partial<Player> &
    Pick<Player, "id" | "username" | "channelName" | "subs" | "growth">,
): Player {
  return {
    passwordHash: "x",
    views: 0,
    createdAt: 0,
    lastCommandAt: { video: 0, shorts: 0, live: 0 },
    gainGrowthTime: 1_700_000_000,
    ...partial,
  };
}

describe("estimateOvertakeEtaSeconds", () => {
  it("returns an ETA when a faster-growing challenger will overtake", () => {
    const now = 1_700_000_000;
    const leader = makePlayer({
      id: "a",
      username: "leader",
      channelName: "Leader",
      subs: 1000,
      growth: 10,
      gainGrowthTime: now - 10,
    });
    const challenger = makePlayer({
      id: "b",
      username: "challenger",
      channelName: "Challenger",
      subs: 900,
      growth: 500,
      gainGrowthTime: now - 10,
    });

    const eta = estimateOvertakeEtaSeconds(leader, challenger, now);
    assert.ok(eta !== null);
    assert.ok((eta as number) > 0);
    assert.ok((eta as number) < 60 * 60 * 24 * 30);
  });

  it("returns null when challenger cannot catch up", () => {
    const now = 1_700_000_000;
    const leader = makePlayer({
      id: "a",
      username: "leader",
      channelName: "Leader",
      subs: 1000,
      growth: 500,
      gainGrowthTime: now - 10,
    });
    const challenger = makePlayer({
      id: "b",
      username: "challenger",
      channelName: "Challenger",
      subs: 900,
      growth: 10,
      gainGrowthTime: now - 10,
    });

    const eta = estimateOvertakeEtaSeconds(leader, challenger, now);
    assert.equal(eta, null);
  });
});

describe("detectBattles", () => {
  it("surfaces adjacent closing races", () => {
    const now = 1_700_000_000;
    const players = [
      makePlayer({
        id: "a",
        username: "top",
        channelName: "Top Channel",
        subs: 5000,
        growth: 20,
        gainGrowthTime: now - 5,
      }),
      makePlayer({
        id: "b",
        username: "hunter",
        channelName: "Hunter Channel",
        subs: 4800,
        growth: 400,
        gainGrowthTime: now - 5,
      }),
      makePlayer({
        id: "c",
        username: "slow",
        channelName: "Slow Channel",
        subs: 100,
        growth: 1,
        gainGrowthTime: now - 5,
      }),
    ];

    const battles = detectBattles(players, now);
    assert.ok(battles.length >= 1);
    assert.equal(battles[0].leader.username, "top");
    assert.equal(battles[0].challenger.username, "hunter");
    assert.equal(battles[0].closing, true);
    assert.ok(battles[0].etaSeconds !== null);
  });
});
