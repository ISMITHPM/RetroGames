(() => {
  const CABINET_MODES = ["classic", "modern"];
  const LAUNCH_TARGETS = ["popup", "tab"];

  function getMajoritySetting(savedSettings, games, key, choices) {
    const counts = Object.fromEntries(choices.map((choice) => [choice, 0]));
    for (const game of games) {
      const savedValue = savedSettings?.[game.id]?.[key];
      const value = Object.hasOwn(counts, savedValue) ? savedValue : choices[0];
      counts[value]++;
    }
    return counts[choices[1]] > counts[choices[0]] ? choices[1] : choices[0];
  }

  function getDefaultCabinetMode(savedSettings, games) {
    return getMajoritySetting(savedSettings, games, "cabinetMode", [
      "classic",
      "modern",
    ]);
  }

  function getDefaultLaunchTarget(savedSettings, games) {
    return getMajoritySetting(savedSettings, games, "launchTarget", [
      "popup",
      "tab",
    ]);
  }

  function normalizeGameSettings(savedSettings, games) {
    const defaultCabinetMode = getDefaultCabinetMode(savedSettings, games);
    const defaultLaunchTarget = getDefaultLaunchTarget(savedSettings, games);
    return Object.fromEntries(
      games.map((game) => {
        const saved = savedSettings?.[game.id] ?? {};
        const modeId = game.modes.some((mode) => mode.id === saved.modeId)
          ? saved.modeId
          : game.modes[0].id;

        return [
          game.id,
          {
            modeId,
            cabinetMode: CABINET_MODES.includes(saved.cabinetMode)
              ? saved.cabinetMode
              : defaultCabinetMode,
            launchTarget: LAUNCH_TARGETS.includes(saved.launchTarget)
              ? saved.launchTarget
              : defaultLaunchTarget,
          },
        ];
      }),
    );
  }

  const api = {
    getDefaultCabinetMode,
    getDefaultLaunchTarget,
    normalizeGameSettings,
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalThis.RETRO_GAME_SETTINGS = api;
  }
})();
