(() => {
  const games = globalThis.RETRO_GAMES;
  const params = new URLSearchParams(window.location.search);
  const game = games.find((item) => item.id === params.get("game")) ?? games[0];
  const mode =
    game.modes.find((item) => item.id === params.get("mode")) ?? game.modes[0];
  const cabinetMode = ["classic", "modern"].includes(params.get("cabinet"))
    ? params.get("cabinet")
    : "classic";

  document.documentElement.dataset.theme = cabinetMode;
  document.title = `${game.name} · ${mode.label} · RetroGames`;
  document.querySelector("#game-title").textContent = game.name;
  document.querySelector("#game-mode").textContent = mode.label;
  document.querySelector("#cabinet-mode").textContent =
    `${cabinetMode === "classic" ? "Classic" : "Modern"} cabinet`;
  const returnButton = document.querySelector("#back-to-cabinet");
  const returnStatus = document.querySelector("#return-status");
  returnButton.addEventListener("click", async () => {
    returnButton.disabled = true;
    returnStatus.textContent = "Opening the RetroGames popup…";
    try {
      const response = await chrome.runtime.sendMessage({
        type: "retro-games:return-to-cabinet",
      });
      if (!response?.ok) throw new Error("Popup could not be opened");
    } catch {
      returnButton.disabled = false;
      returnStatus.textContent =
        "Could not open the popup. Use the RetroGames toolbar button.";
    }
  });
})();
