import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyGrowthGain,
  calculateSubs,
  calculateViews,
  subsGainedSinceUpload,
} from "./growth";

describe("growth logic", () => {
  it("uses asymptotic sub gain since last upload", () => {
    const growth = 2;
    const elapsed = 10;
    const expected = growth * (1 - Math.pow(0.99999, 0.2 * elapsed));
    assert.ok(Math.abs(subsGainedSinceUpload(growth, elapsed) - expected) < 1e-12);

    const player = { subs: 1000, growth, gainGrowthTime: 1_700_000_000, views: 0 };
    const now = 1_700_000_000 + elapsed;
    assert.ok(Math.abs(calculateSubs(player, now) - (1000 + expected)) < 1e-9);
  });

  it("settles asymptotic subs then adds growth on upload", () => {
    const player = {
      subs: 1000,
      views: 5000,
      growth: 2,
      gainGrowthTime: 1_700_000_000,
    };
    const now = 1_700_000_010;
    const expectedSubs =
      1000 + subsGainedSinceUpload(player.growth, now - player.gainGrowthTime);
    const next = applyGrowthGain(player, 0.5, 100, now);

    assert.ok(Math.abs(next.subs - expectedSubs) < 1e-9);
    assert.equal(next.growth, 2.5);
    assert.equal(next.gainGrowthTime, now);
    assert.equal(next.views, calculateViews(player, now) + 100);
  });

  it("gains 0 subs when uploading instantly after last upload", () => {
    assert.equal(subsGainedSinceUpload(5, 0), 0);
  });
});
