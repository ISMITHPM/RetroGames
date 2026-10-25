(() => {
  const MAX_HIGH_SCORES_PER_GAME = 5;

  function normalizeHighScores(entries, gameIds) {
    const allowedGames = new Set(gameIds);
    if (!Array.isArray(entries)) return [];

    const rankedEntries = entries
      .filter(
        (entry) =>
          entry &&
          allowedGames.has(entry.gameId) &&
          Number.isSafeInteger(entry.score) &&
          entry.score >= 0 &&
          typeof entry.player === "string" &&
          entry.player.trim().length > 0,
      )
      .map((entry) => ({
        gameId: entry.gameId,
        score: entry.score,
        player: entry.player.trim().slice(0, 18),
        achievedAt: Number.isSafeInteger(entry.achievedAt)
          ? entry.achievedAt
          : 0,
      }))
      .sort(
        (first, second) =>
          second.score - first.score || first.achievedAt - second.achievedAt,
      );
    const counts = new Map();
    return rankedEntries.filter((entry) => {
      const count = counts.get(entry.gameId) ?? 0;
      if (count >= MAX_HIGH_SCORES_PER_GAME) return false;
      counts.set(entry.gameId, count + 1);
      return true;
    });
  }

  function addHighScore(entries, newEntry, gameIds) {
    return normalizeHighScores(
      [...(Array.isArray(entries) ? entries : []), newEntry],
      gameIds,
    );
  }

  const api = { addHighScore, normalizeHighScores };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalThis.RETRO_HIGH_SCORES = api;
  }
})();
