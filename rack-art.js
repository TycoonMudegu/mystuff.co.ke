{
  const wiring = document.querySelector("#wiring");
  const canvas = document.querySelector("#cables");
  const context = canvas.getContext("2d");

  function drawCables() {
    if (!context) return;

    const frame = wiring.getBoundingClientRect();
    if (frame.width === 0 || frame.height === 0) return;

    const patch = wiring.querySelector(".patch").getBoundingClientRect();
    const tray = wiring.querySelector(".cable-tray").getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.ceil(frame.width * scale);
    canvas.height = Math.ceil(frame.height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.lineCap = "round";
    context.lineJoin = "round";

    const ports = [...wiring.querySelectorAll('.port[data-patched="true"]')];
    const activeSlot = ports.find((port) => port.dataset.slot === wiring.dataset.trace)?.dataset.slot;
    const spacing = Math.min(12, (tray.width - 23) / Math.max(1, ports.length - 1));
    const center = tray.left + tray.width / 2 - frame.left;
    const firstLane = center - (ports.length - 1) * spacing / 2;
    const elbow = 8;
    const colors = ["#79e7a0", "#5acdb5", "#78a8e4", "#69adf4"];

    // Cables for the highest bays use the inner lanes, so their exits never
    // cross the longer runs. Stagger the entry bends in the opposite order.
    const links = ports.map((port, index) => {
      const jack = port.querySelector(".port-jack").getBoundingClientRect();
      const socket = document.getElementById(port.dataset.slot).querySelector(".unit-jack").getBoundingClientRect();
      return {
        fromX: jack.left + jack.width / 2 - frame.left,
        fromY: jack.bottom - frame.top - 1,
        toX: socket.right - frame.left - 1,
        toY: socket.top + socket.height / 2 - frame.top,
        lane: firstLane + index * spacing,
        entry: patch.bottom - frame.top + 6 + (ports.length - 1 - index) * 3,
        color: port.dataset.link === "down" ? "#657b96" : colors[index % colors.length],
        selected: port.dataset.slot === activeSlot,
      };
    });

    function drawLink(link) {
      const { fromX, fromY, toX, toY, lane, entry, color, selected } = link;
      context.globalAlpha = activeSlot && !selected ? .31 : 1;
      context.beginPath();
      context.moveTo(fromX, fromY);
      context.lineTo(fromX, entry - elbow);
      context.quadraticCurveTo(fromX, entry, fromX + elbow, entry);
      context.lineTo(lane - elbow, entry);
      context.quadraticCurveTo(lane, entry, lane, entry + elbow);
      context.lineTo(lane, toY - elbow);
      context.quadraticCurveTo(lane, toY, lane - elbow, toY);
      context.lineTo(toX, toY);

      context.strokeStyle = "#050911";
      context.lineWidth = 5.6;
      context.stroke();
      context.strokeStyle = color;
      context.lineWidth = selected ? 3.8 : 3;
      if (selected) {
        context.shadowColor = color;
        context.shadowBlur = 7;
      }
      context.stroke();
      context.shadowBlur = 0;

      context.fillStyle = color;
      context.beginPath();
      context.roundRect(fromX - 4, fromY - 3, 8, 7, 2);
      context.roundRect(toX - 3, toY - 3, 8, 6, 2);
      context.fill();
      context.globalAlpha = 1;
    }

    function drawGuide(y, held) {
      const left = held[0].lane - 7;
      const right = held.at(-1).lane + 7;
      context.beginPath();
      context.roundRect(left, y - 3.5, right - left, 7, 2);
      context.fillStyle = "#1a2a3be0";
      context.fill();
      context.strokeStyle = "#496581";
      context.lineWidth = 1;
      context.stroke();
    }

    for (const link of links) {
      if (!link.selected) drawLink(link);
    }
    const selected = links.find((link) => link.selected);
    if (selected) drawLink(selected);

    if (links.length > 0) {
      const first = links[0];
      const guideY = (first.entry + first.toY) / 2;
      if (first.toY - first.entry > elbow * 2 + 8) drawGuide(guideY, links);
    }
    if (links.length > 1) {
      const [first, next] = links;
      if (next.toY - first.toY > elbow * 2 + 8) {
        drawGuide((first.toY + next.toY) / 2, links.slice(1));
      }
    }
  }

  drawCables();
  new ResizeObserver(drawCables).observe(wiring);
  wiring.addEventListener("rack:change", drawCables);
  document.fonts.ready.then(drawCables);
}
