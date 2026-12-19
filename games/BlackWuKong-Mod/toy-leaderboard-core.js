(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.createToyLeaderboard = api.createToyLeaderboard;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function createToyLeaderboard(options) {
    options = options || {};
    var toy = options.toy;

    if (
      !toy ||
      typeof toy.submitScore !== 'function' ||
      typeof toy.getRankList !== 'function' ||
      typeof toy.getMyRank !== 'function'
    ) {
      throw new Error('Toy leaderboard SDK is unavailable');
    }

    async function submitScore(board, score) {
      var result = await toy.submitScore({ board: board, score: score });
      return result;
    }

    async function getRankList(board, period, limit) {
      var list = await toy.getRankList({ board: board, period: period, limit: limit });
      return list;
    }

    async function getMyRank(board, period) {
      var mine = await toy.getMyRank({ board: board, period: period });
      return mine;
    }

    return {
      submitScore: submitScore,
      getRankList: getRankList,
      getMyRank: getMyRank,
    };
  }

  return {
    createToyLeaderboard: createToyLeaderboard,
  };
});
