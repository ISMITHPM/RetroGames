(() => {
  const games = [
    {
      id: "tic-tac-toe",
      name: "Tic-Tac-Toe",
      art: "art/tic-tac-toe.svg",
      description:
        "Play a friend, challenge the computer, or watch two CPUs compete.",
      modes: [
        { id: "player-vs-computer", label: "1 Player vs CPU" },
        { id: "two-players", label: "2 Players" },
        { id: "computer-vs-computer", label: "CPU vs CPU" },
      ],
    },
    {
      id: "pong",
      name: "Pong",
      art: "art/pong.svg",
      description:
        "Play against the computer or share the paddles with a friend.",
      modes: [
        { id: "player-vs-computer", label: "1 Player vs CPU" },
        { id: "two-players", label: "2 Players" },
      ],
    },
    {
      id: "breakout",
      name: "Breakout",
      art: "art/breakout.svg",
      description: "Clear the wall of bricks in a solo paddle challenge.",
      modes: [{ id: "one-player", label: "1 Player" }],
    },
    {
      id: "snake",
      name: "Snake",
      art: "art/snake.svg",
      description: "Guide the snake, collect fruit, and grow your score.",
      modes: [{ id: "one-player", label: "1 Player" }],
    },
    {
      id: "space-invaders",
      name: "Space Invaders",
      art: "art/space-invaders.svg",
      description: "Defend the planet from descending waves of invaders.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "two-players", label: "2 Players · Alternating" },
      ],
    },
    {
      id: "missile-command",
      name: "Missile Command",
      art: "art/missile-command.svg",
      description: "Protect the cities by intercepting incoming missiles.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "two-players", label: "2 Players · Alternating" },
      ],
    },
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = games;
  } else {
    globalThis.RETRO_GAMES = games;
  }
})();
