(function () {
"use strict";

const MAX_PROFIT = 100;
const FAVORITE_LIMIT = 0.92;
const MIN_PROBABILITY = 0.01;
const TARGET_LIMITS = new Map([[16, 20], [8, 15], [4, 10]]);

function pairChance(left, right) {
  const estimate = 1 / (1 + 10 ** ((right - left) / 400));
  return Math.max(1 - FAVORITE_LIMIT, Math.min(FAVORITE_LIMIT, estimate));
}

function tournamentChances(teams, ratings) {
  let rounds = teams.map(({id}) => new Map([[id, 1]]));
  const reached = new Map(teams.map(({id}) => [id, new Map()]));
  while (rounds.length > 1) {
    const advanced = [];
    const target = rounds.length / 2;
    for (let index = 0; index < rounds.length; index += 2) {
      const left = rounds[index];
      const right = rounds[index + 1];
      const merged = new Map();
      for (const [leftId, leftChance] of left) {
        for (const [rightId, rightChance] of right) {
          const both = leftChance * rightChance;
          const leftWin = pairChance(ratings.get(leftId), ratings.get(rightId));
          merged.set(leftId, (merged.get(leftId) || 0) + both * leftWin);
          merged.set(rightId, (merged.get(rightId) || 0) + both * (1 - leftWin));
        }
      }
      for (const [id, probability] of merged) reached.get(id).set(target, probability);
      advanced.push(merged);
    }
    rounds = advanced;
  }
  return reached;
}

function quote(probability, target) {
  const grossHundredths = Math.floor(95 / probability + 1e-10);
  const net = grossHundredths - 100;
  const maxStake = net > 0
    ? Math.min(TARGET_LIMITS.get(target), Math.floor(((MAX_PROFIT + 1) * 100 - 1) / net))
    : 0;
  return {
    multiplier: grossHundredths / 100,
    grossHundredths,
    maxStake: Math.floor(maxStake * net / 100) > 0 ? maxStake : 0
  };
}

function buildPredictionOdds(teams, ratings = new Map()) {
  const calibrated = teams.every(({id}) => Number.isFinite(ratings.get(id)));
  const chances = calibrated ? tournamentChances(teams, ratings) : null;
  const odds = Object.fromEntries(teams.map(({id}) => [
    id, Object.fromEntries(Array.from(TARGET_LIMITS.keys(), target => {
      const estimate = chances ? chances.get(id).get(target) : target / teams.length;
      const probability = Math.max(MIN_PROBABILITY, Math.min(1 - MIN_PROBABILITY, estimate));
      return [target, {yes: quote(probability, target), no: quote(1 - probability, target)}];
    }))
  ]));
  return {oddsBasis: calibrated ? "calibrated" : "uniform", odds};
}

if (typeof module === "object" && module.exports) module.exports = { buildPredictionOdds, TARGET_LIMITS };
else globalThis.BallBattle.buildPredictionOdds = buildPredictionOdds;
})();
