# RetroGames

A Chrome extension built with Manifest V3. The popup cabinet has a selectable arcade catalogue, a top-ten high-score table, and per-game options for play mode, cabinet style, and launch location. Games can open in the popup or a new tab. There is no build step.

The catalogue currently contains Tic-Tac-Toe, Pong, Breakout, Snake, Space Invaders, and Missile Command. Per-game selections and high scores are stored with `chrome.storage.local`. The popup and tab game spaces are launch-ready shells; gameplay implementations can be added game by game.

The standalone game page's **Cabinet** control closes the game tab and reopens the extension popup. This return flow uses `chrome.action.openPopup()` and requires Chrome 127 or newer. All game, mode, cabinet, and launch settings remain in the popup.

## Run locally

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose this project folder.
4. Select the RetroGames toolbar icon to open the popup.

After changing extension files, use the **Reload** button on the extension card to load the updates.

## Development checks

Install the development tools and run the checks:

```sh
npm install
npm run check
```

The checks include ESLint, Node.js tests for the extension manifest and popup assets, and Prettier formatting. Husky runs the same checks before each commit. Node.js 20 or newer is required.

## Project layout

| Path                       | Purpose                                       |
| -------------------------- | --------------------------------------------- |
| `manifest.json`            | Chrome extension configuration (Manifest V3)  |
| `popup.html`, `popup.css`  | Toolbar popup UI                              |
| `games.js`                 | Game catalogue and supported play modes       |
| `game-settings.js`         | Per-game settings and defaults                |
| `popup.js`                 | Popup selection, launch, and saved state      |
| `game.html`, `game.css`    | Standalone tab game space                     |
| `game-page.js`             | Tab title, mode, cabinet context, and return  |
| `background.js`            | Reopen popup and close the game tab           |
| `high-scores.js`           | High-score validation and top-ten ranking     |
| `art/`                     | Original local artwork for the game tiles     |
| `tests/`                   | Node.js smoke tests                           |
| `.vscode/`                 | Editor settings and extension recommendations |
| `.github/workflows/ci.yml` | Checks on pushes and pull requests            |

## GitHub

The `origin` remote is configured for `ISMITHPM/RetroGames`. After creating a commit, push the `main` branch:

```sh
git add .
git commit -m "Initial RetroGames extension scaffold"
git push -u origin main
```
