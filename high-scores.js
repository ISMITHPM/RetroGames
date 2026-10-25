(() => {
  const MAX_HIGH_SCORES = 10;

  function normalizeHighScores(entries, gameIds) {
    const allowedGames = new Set(gameIds);
    if (!Array.isArray(entries)) return [];

    return entries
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
      )
      .slice(0, MAX_HIGH_SCORES);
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
