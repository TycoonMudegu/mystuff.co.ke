function playCatClip(frame, onFinish) {
  const poses = {
    crouch: [" /\\_/\\", "( o.o )", " /   \\__", "(_)_(_)~)"],
    swat: [" /\\_/\\", "( >.< )", " /    \\___", "(_)_(_)   \\"],
    chase: [" /\\_/\\", "( o.o )", " /   \\__~", "(_)/(_)"],
  };
  // Each shot sets the pose, cat position, and ball position.
  const shots = [
    ["crouch", 1, 28, 6], ["crouch", 1, 26, 6],
    ["crouch", 1, 24, 6], ["crouch", 1, 22, 5],
    ["crouch", 1, 20, 5], ["crouch", 1, 18, 6],
    ["crouch", 1, 16, 6], ["crouch", 1, 14, 6],
    ["swat", 1, 12, 6], ["swat", 2, 14, 5],
    ["chase", 3, 16, 3], ["crouch", 5, 18, 2],
    ["chase", 7, 20, 2], ["crouch", 9, 22, 3],
    ["chase", 11, 24, 5], ["crouch", 13, 26, 6],
    ["chase", 15, 27, 5], ["crouch", 17, 28, 6],
    ["swat", 18, 29, 6], ["crouch", 18, 30, 6],
  ];

  const interval = matchMedia("(prefers-reduced-motion: reduce)").matches ? 390 : 215;
  const width = 31;
  let index = 0;
  let timer;

  function advance() {
    const [pose, catX, ballX, ballY] = shots[index++];
    const rows = Array.from({ length: 7 }, () => Array(width).fill(" "));
    for (const [y, line] of poses[pose].entries()) {
      for (const [x, character] of [...line].entries()) {
        rows[y + 3][catX + x] = character;
      }
    }
    rows[ballY][ballX] = index % 2 ? "o" : "O";
    frame.textContent = rows.map((row) => row.join("")).concat("_".repeat(width)).join("\n");

    timer = index < shots.length
      ? setTimeout(advance, interval)
      : setTimeout(onFinish, 700);
  }

  advance();
  return () => clearTimeout(timer);
}
