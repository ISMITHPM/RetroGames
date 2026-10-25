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
        "Play the computer, share the paddles, or watch a CPU rally demo.",
      modes: [
        { id: "player-vs-computer", label: "1 Player vs CPU" },
        { id: "two-players", label: "2 Players" },
        { id: "cpu-demo", label: "CPU Demo" },
      ],
    },
    {
      id: "breakout",
      name: "Breakout",
      art: "art/breakout.svg",
      description: "Clear the wall of bricks or watch an automatic demo.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "cpu-demo", label: "CPU Demo" },
      ],
    },
    {
      id: "snake",
      name: "Snake",
      art: "art/snake.svg",
      description:
        "Guide the snake, collect fruit, or watch an automatic demo.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "cpu-demo", label: "CPU Demo" },
      ],
    },
    {
      id: "space-invaders",
      name: "Space Invaders",
      art: "art/space-invaders.svg",
      description:
        "Defend the planet from descending waves or watch a CPU demo.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "two-players", label: "2 Players · Alternating" },
        { id: "cpu-demo", label: "CPU Demo" },
      ],
    },
    {
      id: "missile-command",
      name: "Missile Command",
      art: "art/missile-command.svg",
      description:
        "Protect the cities from incoming missiles or watch a CPU demo.",
      modes: [
        { id: "one-player", label: "1 Player" },
        { id: "two-players", label: "2 Players · Alternating" },
        { id: "cpu-demo", label: "CPU Demo" },
      ],
    },
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = games;
  } else {
    globalThis.RETRO_GAMES = games;
  }
})();
