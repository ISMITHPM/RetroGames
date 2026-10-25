(() => {
  const games = globalThis.RETRO_GAMES;
  const scoreApi = globalThis.RETRO_HIGH_SCORES;
  const settingsApi = globalThis.RETRO_GAME_SETTINGS;
  const gameGrid = document.querySelector("#game-grid");
  const gameTitle = document.querySelector("#selected-game");
  const gameDescription = document.querySelector("#game-description");
  const modeOptions = document.querySelector("#mode-options");
  const selectionStatus = document.querySelector("#selection-status");
  const defaultOptionsLabel = document.querySelector("#default-options");
  const gameOptionsList = document.querySelector("#game-options-list");
  const scoreGameSelect = document.querySelector("#score-game-select");
  const scoreCaption = document.querySelector("#score-caption");
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const tabList = document.querySelector("#cabinet-tabs");
  const tabPanels = document.querySelector(".tab-panels");
  const cabinetFooter = document.querySelector(".cabinet-footer");
  const cabinetTitle = document.querySelector("#cabinet-title");
  const launchButton = document.querySelector("#launch-game");
  const popupGameSpace = document.querySelector("#popup-game-space");
  const highScoreRows = document.querySelector("#high-score-rows");
  const gameButtons = new Map();
  const gameNames = new Map(games.map((game) => [game.id, game.name]));
  const gameIds = games.map((game) => game.id);
  let renderedModeGameId = null;

  let selectedGameId = games[0].id;
  let scoreGameId = games[0].id;
  let gameSettings = settingsApi.normalizeGameSettings({}, games);
  let highScores = [];

  async function saveSettings() {
    try {
      await chrome.storage.local.set({ selectedGameId, gameSettings });
    } catch {
      // Keep the current session usable if extension storage is unavailable.
    }
  }

  function currentGame() {
    return games.find((game) => game.id === selectedGameId);
  }

  function currentSettings() {
    return gameSettings[selectedGameId];
  }

  function updateGameSetting(gameId, key, value) {
    gameSettings[gameId] = {
      ...gameSettings[gameId],
      [key]: value,
    };
    render();
    saveSettings();
  }

  function updateCurrentSetting(key, value) {
    updateGameSetting(selectedGameId, key, value);
  }

  function selectGame(gameId) {
    selectedGameId = gameId;
    scoreGameId = gameId;
    scoreGameSelect.value = gameId;
    render();
    renderHighScores();
    saveSettings();
  }

  function createGameTiles() {
    for (const game of games) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "game-tile";
      tile.addEventListener("click", () => selectGame(game.id));

      const artFrame = document.createElement("span");
      artFrame.className = "game-art";
      const image = document.createElement("img");
      image.src = game.art;
      image.alt = "";
      artFrame.append(image);

      const name = document.createElement("span");
      name.className = "game-name";
      name.textContent = game.name;
      tile.append(artFrame, name);
      gameGrid.append(tile);
      gameButtons.set(game.id, tile);
    }
  }

  function renderModes(game) {
    if (renderedModeGameId !== game.id) {
      modeOptions.replaceChildren();
      modeOptions.setAttribute("aria-label", `${game.name} play modes`);
      for (const mode of game.modes) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.modeId = mode.id;
        button.textContent = mode.label;
        button.addEventListener("click", () => {
          updateCurrentSetting("modeId", mode.id);
        });
        modeOptions.append(button);
      }
      renderedModeGameId = game.id;
    }

    const selectedModeId = currentSettings().modeId;
    for (const button of modeOptions.querySelectorAll("[data-mode-id]")) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.modeId === selectedModeId),
      );
    }
  }

  function renderHighScores() {
    highScoreRows.replaceChildren();
    const gameScores = highScores
      .filter((entry) => entry.gameId === scoreGameId)
      .slice(0, 5);
    const gameName = gameNames.get(scoreGameId);
    scoreCaption.textContent = `Top five for ${gameName}`;

    if (gameScores.length === 0) {
      const row = document.createElement("tr");
      const message = document.createElement("td");
      message.className = "empty-scores";
      message.colSpan = 3;
      message.textContent = `No ${gameName} scores yet.`;
      row.append(message);
      highScoreRows.append(row);
      return;
    }

    const numberFormat = new Intl.NumberFormat();
    gameScores.forEach((entry, index) => {
      const row = document.createElement("tr");
      const rank = document.createElement("td");
      const player = document.createElement("td");
      const score = document.createElement("td");
      rank.textContent = String(index + 1).padStart(2, "0");
      player.textContent = entry.player;
      score.textContent = numberFormat.format(entry.score);
      row.append(rank, player, score);
      highScoreRows.append(row);
    });
  }

  function createScoreGameOptions() {
    scoreGameSelect.replaceChildren();
    for (const game of games) {
      const option = document.createElement("option");
      option.value = game.id;
      option.textContent = game.name;
      scoreGameSelect.append(option);
    }
    scoreGameSelect.value = scoreGameId;
  }

  scoreGameSelect.addEventListener("change", () => {
    scoreGameId = scoreGameSelect.value;
    renderHighScores();
  });

  function selectTab(name, moveFocus = false) {
    for (const tab of tabs) {
      const selected = tab.dataset.tab === name;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.querySelector(`#panel-${tab.dataset.tab}`).hidden = !selected;
      if (selected && moveFocus) tab.focus();
    }
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => selectTab(tab.dataset.tab));
    tab.addEventListener("keydown", (event) => {
      const direction =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const nextIndex =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : (index + direction + tabs.length) % tabs.length;
      if (!direction && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      selectTab(tabs[nextIndex].dataset.tab, true);
    });
  }

  function createOptionToggle(
    game,
    settingKey,
    legendText,
    offChoice,
    onChoice,
  ) {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "option-toggle-group";
    const legend = document.createElement("legend");
    legend.textContent = legendText;
    fieldset.append(legend);

    const control = document.createElement("label");
    control.className = "option-toggle";
    const valueLabel = document.createElement("span");
    valueLabel.className = "option-toggle-value";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    input.setAttribute("aria-label", `${legendText} for ${game.name}`);
    input.dataset.gameId = game.id;
    input.dataset.settingKey = settingKey;
    input.dataset.offValue = offChoice.value;
    input.dataset.offLabel = offChoice.label;
    input.dataset.onValue = onChoice.value;
    input.dataset.onLabel = onChoice.label;
    input.id = `${game.id}-${settingKey}`;
    input.checked = gameSettings[game.id][settingKey] === onChoice.value;
    valueLabel.textContent = input.checked ? onChoice.label : offChoice.label;
    input.addEventListener("change", () => {
      updateGameSetting(
        game.id,
        settingKey,
        input.checked ? onChoice.value : offChoice.value,
      );
    });
    const track = document.createElement("span");
    track.className = "option-toggle-track";
    track.setAttribute("aria-hidden", "true");
    control.append(valueLabel, input, track);
    fieldset.append(control);
    return fieldset;
  }

  function createGameOptions() {
    gameOptionsList.replaceChildren();
    for (const game of games) {
      const card = document.createElement("section");
      card.className = "game-option-card";
      card.dataset.gameId = game.id;
      card.dataset.cabinetMode = gameSettings[game.id].cabinetMode;
      const heading = document.createElement("h2");
      heading.className = "game-option-title";
      heading.textContent = game.name;
      const controls = document.createElement("div");
      controls.className = "game-option-controls";
      controls.append(
        createOptionToggle(
          game,
          "cabinetMode",
          "Cabinet mode",
          { value: "classic", label: "Classic" },
          { value: "modern", label: "Modern" },
        ),
        createOptionToggle(
          game,
          "launchTarget",
          "Open game in",
          { value: "popup", label: "Popup" },
          { value: "tab", label: "New tab" },
        ),
      );
      card.append(heading, controls);
      gameOptionsList.append(card);
    }
  }

  function renderGameOptions() {
    const defaultCabinetMode = settingsApi.getDefaultCabinetMode(
      gameSettings,
      games,
    );
    const defaultLaunchTarget = settingsApi.getDefaultLaunchTarget(
      gameSettings,
      games,
    );
    defaultOptionsLabel.textContent = `New-game defaults: ${defaultCabinetMode === "classic" ? "Classic" : "Modern"} · ${defaultLaunchTarget === "popup" ? "Popup" : "New tab"}`;

    for (const card of gameOptionsList.querySelectorAll(".game-option-card")) {
      card.dataset.cabinetMode = gameSettings[card.dataset.gameId].cabinetMode;
    }

    for (const input of gameOptionsList.querySelectorAll(
      "input[data-game-id]",
    )) {
      const value =
        gameSettings[input.dataset.gameId][input.dataset.settingKey];
      input.checked = value === input.dataset.onValue;
      input.previousElementSibling.textContent = input.checked
        ? input.dataset.onLabel
        : input.dataset.offLabel;
    }
  }

  function render() {
    const game = currentGame();
    const settings = currentSettings();
    const mode = game.modes.find((item) => item.id === settings.modeId);

    document.documentElement.dataset.theme = settingsApi.getDefaultCabinetMode(
      gameSettings,
      games,
    );
    for (const [gameId, button] of gameButtons) {
      button.setAttribute("aria-pressed", String(gameId === selectedGameId));
      button.setAttribute(
        "aria-label",
        gameId === selectedGameId
          ? `${gameNames.get(gameId)}, selected`
          : gameNames.get(gameId),
      );
    }

    gameTitle.textContent = game.name;
    gameDescription.textContent = game.description;
    renderModes(game);
    renderGameOptions();
    selectionStatus.textContent = `${game.name} · ${mode.label}`;
    launchButton.textContent =
      settings.launchTarget === "tab" ? "Open Game in New Tab" : "Open Game";
  }

  function showPopupGameSpace(game, mode, settings) {
    document.documentElement.dataset.theme = settings.cabinetMode;
    tabList.hidden = true;
    tabPanels.hidden = true;
    cabinetFooter.hidden = true;
    popupGameSpace.hidden = false;
    cabinetTitle.textContent = game.name;
    document.title = `${game.name} | RetroGames`;
    document.querySelector("#popup-game-title").textContent = game.name;
    document.querySelector("#popup-game-mode").textContent = mode.label;
    document.querySelector("#popup-cabinet-mode").textContent =
      `${settings.cabinetMode === "classic" ? "Classic" : "Modern"} cabinet`;
    document.querySelector(".game-stage").dataset.gameId = game.id;
  }

  function returnToCabinet() {
    popupGameSpace.hidden = true;
    tabList.hidden = false;
    tabPanels.hidden = false;
    cabinetFooter.hidden = false;
    cabinetTitle.innerHTML = "Retro<span>Games</span>";
    document.title = "RetroGames";
    render();
  }

  async function launchGame() {
    const game = currentGame();
    const settings = currentSettings();
    const mode = game.modes.find((item) => item.id === settings.modeId);
    await saveSettings();

    if (settings.launchTarget === "popup") {
      showPopupGameSpace(game, mode, settings);
      return;
    }

    const launchUrl = new URL(chrome.runtime.getURL("game.html"));
    launchUrl.searchParams.set("game", game.id);
    launchUrl.searchParams.set("mode", mode.id);
    launchUrl.searchParams.set("cabinet", settings.cabinetMode);

    try {
      const [originTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (Number.isInteger(originTab?.id)) {
        launchUrl.searchParams.set("originTab", String(originTab.id));
      }
      await chrome.tabs.create({ url: launchUrl.href, active: true });
      window.close();
    } catch {
      selectionStatus.textContent =
        "A new tab could not be opened. Try opening this game in the popup.";
    }
  }

  launchButton.addEventListener("click", launchGame);
  document
    .querySelector("#back-to-cabinet")
    .addEventListener("click", returnToCabinet);

  async function initialize() {
    try {
      const saved = await chrome.storage.local.get([
        "selectedGameId",
        "gameSettings",
        "theme",
        "selectedModeId",
        "highScores",
      ]);
      if (games.some((game) => game.id === saved.selectedGameId)) {
        selectedGameId = saved.selectedGameId;
      }
      scoreGameId = selectedGameId;
      gameSettings = settingsApi.normalizeGameSettings(
        saved.gameSettings,
        games,
      );

      if (!saved.gameSettings && selectedGameId) {
        const legacyGame = currentGame();
        if (legacyGame.modes.some((mode) => mode.id === saved.selectedModeId)) {
          gameSettings[selectedGameId].modeId = saved.selectedModeId;
        }
        if (["classic", "modern"].includes(saved.theme)) {
          gameSettings[selectedGameId].cabinetMode = saved.theme;
        }
      }
      highScores = scoreApi.normalizeHighScores(saved.highScores, gameIds);
    } catch {
      // Use the defaults when extension storage is not available.
    }
    createGameTiles();
    createGameOptions();
    createScoreGameOptions();
    renderHighScores();
    render();
  }

  initialize();
})();
