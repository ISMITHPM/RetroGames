(() => {
  const games = globalThis.RETRO_GAMES;
  const scoreApi = globalThis.RETRO_HIGH_SCORES;
  const params = new URLSearchParams(window.location.search);
  const game = games.find((item) => item.id === params.get("game")) ?? games[0];
  const mode =
    game.modes.find((item) => item.id === params.get("mode")) ?? game.modes[0];
  const cabinetMode = ["classic", "modern"].includes(params.get("cabinet"))
    ? params.get("cabinet")
    : "classic";
  const originTabId = Number(params.get("originTab"));

  document.documentElement.dataset.theme = cabinetMode;
  document.title = `${game.name} · ${mode.label} · RetroGames`;
  document.querySelector("#game-title").textContent = game.name;
  document.querySelector("#game-mode").textContent = mode.label;
  document.querySelector("#cabinet-mode").textContent =
    `${cabinetMode === "classic" ? "Classic" : "Modern"} cabinet`;

  const gameTabs = [...document.querySelectorAll('[role="tab"]')];
  for (const [index, tab] of gameTabs.entries()) {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const direction =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const nextIndex =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? gameTabs.length - 1
            : (index + direction + gameTabs.length) % gameTabs.length;
      if (!direction && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      selectTab(gameTabs[nextIndex]);
      gameTabs[nextIndex].focus();
    });
  }

  function selectTab(selectedTab) {
    for (const tab of gameTabs) {
      const selected = tab === selectedTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.querySelector(`#${tab.getAttribute("aria-controls")}`).hidden =
        !selected;
    }
  }

  async function renderGameScores() {
    const rows = document.querySelector("#game-score-rows");
    const caption = document.querySelector("#game-score-caption");
    caption.textContent = `Top five for ${game.name}`;
    rows.replaceChildren();

    let scores = [];
    try {
      const saved = await chrome.storage.local.get("highScores");
      scores = scoreApi.normalizeHighScores(saved.highScores, [game.id]);
    } catch {
      // Keep the game page usable when extension storage is unavailable.
    }

    if (scores.length === 0) {
      const row = document.createElement("tr");
      const message = document.createElement("td");
      message.className = "empty-scores";
      message.colSpan = 3;
      message.textContent = `No ${game.name} scores yet.`;
      row.append(message);
      rows.append(row);
      return;
    }

    const numberFormat = new Intl.NumberFormat();
    scores.forEach((entry, index) => {
      const row = document.createElement("tr");
      const rank = document.createElement("td");
      const player = document.createElement("td");
      const score = document.createElement("td");
      rank.textContent = String(index + 1).padStart(2, "0");
      player.textContent = entry.player;
      score.textContent = numberFormat.format(entry.score);
      row.append(rank, player, score);
      rows.append(row);
    });
  }

  renderGameScores();

  const returnButton = document.querySelector("#back-to-cabinet");
  const returnStatus = document.querySelector("#return-status");
  returnButton.addEventListener("click", async () => {
    returnButton.disabled = true;
    returnStatus.textContent = "Opening the RetroGames popup…";
    try {
      const response = await chrome.runtime.sendMessage({
        type: "retro-games:return-to-cabinet",
        originTabId: Number.isInteger(originTabId) ? originTabId : null,
      });
      if (!response?.ok) throw new Error("Popup could not be opened");
    } catch {
      returnButton.disabled = false;
      returnStatus.textContent =
        "Could not open the popup. Use the RetroGames toolbar button.";
    }
  });
})();
