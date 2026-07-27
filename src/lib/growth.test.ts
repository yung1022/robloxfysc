import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyGrowthGain, calculateSubs, calculateViews } from "./growth";

describe("growth logic", () => {
  it("calculates subs from growth and gainGrowthTime", () => {
    const player = { subs: 1000, growth: 2, gainGrowthTime: 1_700_000_000, views: 0 };
    const now = 1_700_000_010;
    assert.equal(calculateSubs(player, now), 1020);
  });

  it("settles calculated subs then resets gainGrowthTime when growth is gained", () => {
    const player = {
      subs: 1000,
      views: 5000,
      growth: 2,
      gainGrowthTime: 1_700_000_000,
    };
    const now = 1_700_000_010;
    const next = applyGrowthGain(player, 0.5, 100, now);

    assert.equal(next.subs, 1020);
    assert.equal(next.growth, 2.5);
    assert.equal(next.gainGrowthTime, now);
    assert.equal(next.views, calculateViews(player, now) + 100);
  });
});
