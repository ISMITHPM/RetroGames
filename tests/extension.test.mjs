import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";

const require = createRequire(import.meta.url);
const games = require("../games.js");
const { addHighScore, normalizeHighScores } = require("../high-scores.js");
const {
  getDefaultCabinetMode,
  getDefaultLaunchTarget,
  normalizeGameSettings,
} = require("../game-settings.js");
const projectRoot = new URL("../", import.meta.url);
const manifest = JSON.parse(
  await readFile(new URL("manifest.json", projectRoot), "utf8"),
);

test("manifest configures a Manifest V3 popup", async () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.minimum_chrome_version, "127");
  assert.equal(manifest.name, "RetroGames");
  assert.ok(manifest.permissions.includes("storage"));
  assert.ok(manifest.action?.default_popup);
  await access(new URL(manifest.action.default_popup, projectRoot));
});

test("return service worker is packaged and game page contains no options", async () => {
  assert.equal(manifest.background.service_worker, "background.js");
  await access(new URL(manifest.background.service_worker, projectRoot));

  const gamePage = await readFile(new URL("game.html", projectRoot), "utf8");
  assert.doesNotMatch(
    gamePage,
    /data-cabinet-mode|data-launch-target|OPEN GAME IN/,
  );
});

test("return flow prefers the tab that opened the game", async () => {
  const background = await readFile(
    new URL("background.js", projectRoot),
    "utf8",
  );
  const calls = [];
  let onMessage;
  const chromeMock = {
    runtime: {
      onMessage: {
        addListener(listener) {
          onMessage = listener;
        },
      },
    },
    tabs: {
      async query({ windowId }) {
        calls.push(["query", windowId]);
        return [
          { id: 5, windowId, index: 0 },
          { id: 8, windowId, index: 2 },
          { id: 9, windowId, index: 3 },
        ];
      },
      async update(tabId, options) {
        calls.push(["update", tabId, options.active]);
      },
      async create(options) {
        calls.push(["create", options.windowId]);
      },
      async remove(tabId) {
        calls.push(["remove", tabId]);
      },
    },
    action: {
      async openPopup(options) {
        calls.push(["openPopup", options.windowId]);
      },
    },
  };
  runInNewContext(background, { chrome: chromeMock });

  const response = await new Promise((resolve) => {
    const keepChannelOpen = onMessage(
      { type: "retro-games:return-to-cabinet", originTabId: 8 },
      { tab: { id: 9, windowId: 4 } },
      resolve,
    );
    assert.equal(keepChannelOpen, true);
  });

  assert.equal(response.ok, true);
  const updateCall = calls.find(([operation]) => operation === "update");
  assert.deepEqual(updateCall, ["update", 8, true]);
  assert.deepEqual(
    calls.map(([operation]) => operation),
    ["query", "update", "remove", "openPopup"],
  );
});

test("return flow falls back to the first remaining tab when origin is closed", async () => {
  const background = await readFile(
    new URL("background.js", projectRoot),
    "utf8",
  );
  const calls = [];
  let onMessage;
  const chromeMock = {
    runtime: {
      onMessage: {
        addListener(listener) {
          onMessage = listener;
        },
      },
    },
    tabs: {
      async query({ windowId }) {
        calls.push(["query", windowId]);
        return [
          { id: 8, windowId, index: 2 },
          { id: 9, windowId, index: 3 },
          { id: 5, windowId, index: 0 },
        ];
      },
      async update(tabId, options) {
        calls.push(["update", tabId, options.active]);
      },
      async create(options) {
        calls.push(["create", options.windowId]);
      },
      async remove(tabId) {
        calls.push(["remove", tabId]);
      },
    },
    action: {
      async openPopup(options) {
        calls.push(["openPopup", options.windowId]);
      },
    },
  };
  runInNewContext(background, { chrome: chromeMock });

  const response = await new Promise((resolve) => {
    const keepChannelOpen = onMessage(
      { type: "retro-games:return-to-cabinet", originTabId: 44 },
      { tab: { id: 9, windowId: 4 } },
      resolve,
    );
    assert.equal(keepChannelOpen, true);
  });

  assert.equal(response.ok, true);
  assert.deepEqual(
    calls.map(([operation]) => operation),
    ["query", "update", "remove", "openPopup"],
  );
  assert.deepEqual(
    calls.find(([operation]) => operation === "update"),
    ["update", 5, true],
  );
});

test("new-tab launch carries the originating tab ID through the return button", async () => {
  const popupScript = await readFile(new URL("popup.js", projectRoot), "utf8");
  const gamePageScript = await readFile(
    new URL("game-page.js", projectRoot),
    "utf8",
  );

  assert.match(popupScript, /chrome\.tabs\.query\(\{\s*active: true/);
  assert.match(popupScript, /searchParams\.set\("originTab"/);
  assert.match(gamePageScript, /originTabId: Number\.isInteger\(originTabId\)/);
});

test("catalogue includes each game with valid artwork and modes", async () => {
  assert.deepEqual(
    games.map((game) => game.name),
    [
      "Tic-Tac-Toe",
      "Pong",
      "Breakout",
      "Snake",
      "Space Invaders",
      "Missile Command",
    ],
  );

  for (const game of games) {
    await access(new URL(game.art, projectRoot));
    assert.ok(game.modes.length > 0, `${game.name} should offer a play mode`);
  }

  const ticTacToe = games.find((game) => game.id === "tic-tac-toe");
  assert.ok(ticTacToe.modes.some((mode) => mode.id === "computer-vs-computer"));

  for (const gameId of ["space-invaders", "missile-command"]) {
    const game = games.find((item) => item.id === gameId);
    assert.ok(game.modes.some((mode) => mode.id === "two-players"));
  }

  for (const gameId of [
    "pong",
    "breakout",
    "snake",
    "space-invaders",
    "missile-command",
  ]) {
    const game = games.find((item) => item.id === gameId);
    assert.ok(game.modes.some((mode) => mode.id === "cpu-demo"));
  }
});

test("high scores are validated and limited to the top five per game", () => {
  const gameIds = games.map((game) => game.id);
  const scores = normalizeHighScores(
    [
      { gameId: "pong", score: 10, player: " Alex ", achievedAt: 2 },
      { gameId: "snake", score: 30, player: "Sam", achievedAt: 1 },
      { gameId: "unknown", score: 100, player: "Guest" },
      { gameId: "breakout", score: -1, player: "Guest" },
    ],
    gameIds,
  );

  assert.deepEqual(
    scores.map((entry) => entry.score),
    [30, 10],
  );
  assert.equal(scores[1].player, "Alex");
  assert.equal(
    addHighScore(
      scores,
      { gameId: "pong", score: 40, player: "Lee" },
      gameIds,
    )[0].score,
    40,
  );
  const perGameScores = normalizeHighScores(
    [
      ...Array.from({ length: 12 }, (_, index) => ({
        gameId: "snake",
        score: index,
        player: "Snake player",
      })),
      ...Array.from({ length: 8 }, (_, index) => ({
        gameId: "pong",
        score: index + 20,
        player: "Pong player",
      })),
    ],
    gameIds,
  );
  assert.equal(
    perGameScores.filter((entry) => entry.gameId === "snake").length,
    5,
  );
  assert.equal(
    perGameScores.filter((entry) => entry.gameId === "pong").length,
    5,
  );
  assert.deepEqual(
    perGameScores
      .filter((entry) => entry.gameId === "snake")
      .map((entry) => entry.score),
    [11, 10, 9, 8, 7],
  );
});

test("game settings default independently and reject invalid saved options", () => {
  const settings = normalizeGameSettings(
    {
      pong: {
        modeId: "two-players",
        cabinetMode: "modern",
        launchTarget: "tab",
      },
      snake: {
        modeId: "unknown-mode",
        cabinetMode: "sepia",
        launchTarget: "window",
      },
    },
    games,
  );

  assert.deepEqual(settings.pong, {
    modeId: "two-players",
    cabinetMode: "modern",
    launchTarget: "tab",
  });
  assert.deepEqual(settings.snake, {
    modeId: "one-player",
    cabinetMode: "classic",
    launchTarget: "popup",
  });
  assert.deepEqual(settings["tic-tac-toe"], {
    modeId: "player-vs-computer",
    cabinetMode: "classic",
    launchTarget: "popup",
  });
});

test("settings defaults follow strict majorities and preserve Classic/Popup ties", () => {
  const settings = Object.fromEntries(
    games.map((game, index) => [
      game.id,
      {
        cabinetMode: index < 3 ? "classic" : "modern",
        launchTarget: index < 3 ? "popup" : "tab",
      },
    ]),
  );

  assert.equal(getDefaultCabinetMode({}, games), "classic");
  assert.equal(getDefaultLaunchTarget({}, games), "popup");
  assert.equal(getDefaultCabinetMode(settings, games), "classic");
  assert.equal(getDefaultLaunchTarget(settings, games), "popup");

  const oneModern = {
    [games[0].id]: { cabinetMode: "modern", launchTarget: "tab" },
  };
  assert.equal(getDefaultCabinetMode(oneModern, games), "classic");
  assert.equal(getDefaultLaunchTarget(oneModern, games), "popup");

  const fourModern = Object.fromEntries(
    games
      .slice(0, 4)
      .map((game) => [game.id, { cabinetMode: "modern", launchTarget: "tab" }]),
  );
  assert.equal(getDefaultCabinetMode(fourModern, games), "modern");
  assert.equal(getDefaultLaunchTarget(fourModern, games), "tab");

  settings[games[0].id].cabinetMode = "modern";
  settings[games[0].id].launchTarget = "tab";
  assert.equal(getDefaultCabinetMode(settings, games), "modern");
  assert.equal(getDefaultLaunchTarget(settings, games), "tab");
  assert.equal(
    normalizeGameSettings({}, games)[games[0].id].cabinetMode,
    "classic",
  );
  assert.equal(
    normalizeGameSettings({}, games)[games[0].id].launchTarget,
    "popup",
  );
});

test("game options is the third tab and the standalone page assets exist", async () => {
  const popup = await readFile(new URL("popup.html", projectRoot), "utf8");
  const tabOrder = [...popup.matchAll(/data-tab="([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(tabOrder, ["games", "scores", "game-options"]);
  assert.match(popup, /id="score-game-select"/);
  assert.doesNotMatch(popup, /Saved separately for each game\./);
  assert.match(popup, /Ian Smith Consulting - Est 1965/);

  const gamePageUrl = new URL("game.html", projectRoot);
  const gamePage = await readFile(gamePageUrl, "utf8");
  assert.match(gamePage, /id="game-tab-scores"/);
  assert.match(gamePage, /Ian Smith Consulting - Est 1965/);
  const references = [...gamePage.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((reference) => !/^(?:[a-z][a-z\d+.-]*:|#)/i.test(reference));

  await Promise.all(
    references.map((reference) =>
      access(fileURLToPath(new URL(reference, gamePageUrl))),
    ),
  );
});

test("toolbar and extension icon assets exist", async () => {
  const iconPaths = [
    ...Object.values(manifest.action.default_icon),
    ...Object.values(manifest.icons),
  ];

  await Promise.all(
    iconPaths.map((iconPath) => access(new URL(iconPath, projectRoot))),
  );
});

test("popup local assets exist", async () => {
  const popupUrl = new URL(manifest.action.default_popup, projectRoot);
  const popup = await readFile(popupUrl, "utf8");
  const references = [...popup.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((reference) => !/^(?:[a-z][a-z\d+.-]*:|#)/i.test(reference));

  assert.ok(references.length > 0);
  await Promise.all(
    references.map((reference) =>
      access(fileURLToPath(new URL(reference, popupUrl))),
    ),
  );
});
