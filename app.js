const units = document.querySelector("#units");
const ports = document.querySelector("#ports");
const table = document.querySelector("#table-body");
const output = document.querySelector("#monitor-output");
const screen = document.querySelector("#terminal-screen");
const monitorForm = document.querySelector("#monitor-form");
const monitorInput = document.querySelector("#terminal-command");
const beforeCaret = document.querySelector("#before-caret");
const cursor = document.querySelector("#terminal-cursor");
const prompt = document.querySelector("#terminal-prompt");
const wiring = document.querySelector("#wiring");
const catalogMessage = document.querySelector("#catalog-message");
let rack = [];
let session = null;
let stopClip = null;

function parseRack(entries) {
  if (!Array.isArray(entries)) throw new Error("rack.json must contain an array of bays.");

  return entries.map((entry, index) => {
    const slot = "U" + String(entries.length - index).padStart(2, "0");
    const port = String(index + 1).padStart(2, "0");
    if (entry === null) return { slot, port, state: "empty", patched: false };

    const { name, subdomain, description, state, patched, launchUrl } = entry;
    if (
      typeof name !== "string" || !name.trim() ||
      typeof subdomain !== "string" || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain) ||
      typeof description !== "string" || !["online", "offline"].includes(state) ||
      (patched !== undefined && typeof patched !== "boolean") ||
      (launchUrl !== undefined && typeof launchUrl !== "string")
    ) {
      throw new Error("Invalid project in rack bay " + slot + ".");
    }

    const url = launchUrl === undefined ? null : new URL(launchUrl);
    if (url && (url.protocol !== "https:" || url.username || url.password)) {
      throw new Error("Rack bay " + slot + " needs an HTTPS URL without credentials.");
    }

    return {
      slot, port, name, subdomain, description, state,
      host: url?.hostname ?? subdomain + ".mystuff.co.ke",
      launchUrl: url?.href,
      patched: patched ?? (state === "online"),
    };
  });
}

function summarize(state) {
  return rack.filter((bay) => bay.state === state).length;
}

function traceBay(bay) {
  wiring.dataset.trace = bay?.slot ?? "";
  for (const unit of units.children) {
    unit.classList.toggle("is-traced", unit.id === bay?.slot);
  }
  for (const port of ports.querySelectorAll("button")) {
    port.setAttribute("aria-pressed", String(port.dataset.slot === bay?.slot));
  }
  wiring.dispatchEvent(new Event("rack:change"));
}

function revealBay(bay) {
  traceBay(bay);
  document.getElementById(bay.slot).focus({ preventScroll: true });
}

function addProjectName(container, bay) {
  if (!bay.launchUrl) {
    container.textContent = bay.name;
    return;
  }

  const link = document.createElement("a");
  link.href = bay.launchUrl;
  link.textContent = bay.name;
  container.append(link);
}

function appendOutput(element) {
  output.append(element);
  if (output.childElementCount > 80) output.firstElementChild.remove();
  screen.scrollTop = screen.scrollHeight;
}

function writeOutput(text, tone) {
  const line = document.createElement("p");
  line.textContent = text;
  if (tone) line.dataset.tone = tone;
  appendOutput(line);
}

function setSession(bay) {
  session = bay;
  prompt.textContent = "guest@" + (bay?.subdomain ?? "mystuff") + ":~$";
}

function findProject(target) {
  const key = target.toLowerCase();
  return rack.find((entry) => entry.name && [
    entry.name.toLowerCase(), entry.subdomain, entry.host, entry.slot.toLowerCase(),
  ].includes(key));
}

function connect(target) {
  if (!target) {
    writeOutput("Usage: ssh <project or hostname>");
    return;
  }

  const bay = findProject(target.split("@").at(-1));

  if (!bay) {
    writeOutput("Unknown host. Type ls to see the demo hosts.", "notice");
  } else if (bay.state === "offline") {
    writeOutput("Connection timed out (simulated). " + bay.name + " is offline.", "notice");
  } else {
    setSession(bay);
    writeOutput("Connected (simulated) to " + bay.host, "online");
    writeOutput(bay.description);
  }
}

function runProject(target) {
  const bay = findProject(target);
  if (!bay) {
    writeOutput("Usage: run <project>. Type ls to see the demo hosts.", "notice");
  } else if (bay.state === "offline") {
    writeOutput(bay.name + " is offline.", "notice");
  } else {
    writeOutput(bay.name + " launched (demo).", "online");
    writeOutput(bay.description);
  }
}

function showDetails(target) {
  const bay = target ? findProject(target) : session;
  if (!bay) {
    writeOutput(target
      ? "Unknown project. Type ls to see the demo hosts."
      : "Use ssh <host> first, or type details <project>.", "notice");
    return;
  }

  writeOutput(bay.name, "online");
  writeOutput([
    "Host     " + bay.host,
    "Status   " + bay.state,
    "Bay      " + bay.slot,
    "Network  " + (bay.patched ? "switch port " + bay.port : "unpatched"),
    "",
    bay.description,
  ].join("\n"));
}

function showCatClip(target) {
  if (target && target.toLowerCase() !== "cat") {
    writeOutput("Usage: telnet cat", "notice");
    return;
  }

  writeOutput("Cat and Ball · Esc to stop", "online");
  const frame = document.createElement("pre");
  frame.className = "ascii-clip";
  frame.setAttribute("aria-hidden", "true");
  appendOutput(frame);
  stopClip = playCatClip(frame, () => {
    stopClip = null;
    writeOutput("End of clip.");
  });
}

function endPlayback() {
  if (!stopClip) return;
  stopClip();
  stopClip = null;
  writeOutput("Playback stopped.");
}

function runCommand(command) {
  endPlayback();
  writeOutput(prompt.textContent + " " + command, "command");
  const [verb, ...args] = command.split(/\s+/);

  switch (verb.toLowerCase()) {
    case "help":
      writeOutput("ls               List demo hosts\nssh <host>       Start a simulated session\nrun <project>    Launch a demo project\nhostname         Show the current host\ndetails [host]   Show project details\nexit             Return to the local console\nclear            Clear the screen");
      break;
    case "ls":
      writeOutput(rack.filter((bay) => bay.name).map((bay) => {
        return bay.host.padEnd(25) + bay.state + (bay.patched ? "" : " · unpatched");
      }).join("\n"));
      break;
    case "ssh":
      connect(args.join(" "));
      break;
    case "run":
      runProject(args.join(" "));
      break;
    case "hostname":
      writeOutput(session?.host ?? "mystuff.local");
      break;
    case "details":
      showDetails(args.join(" "));
      break;
    case "telnet":
      showCatClip(args.join(" "));
      break;
    case "exit":
      writeOutput(session ? "Disconnected from " + session.host : "Already at the local console.");
      setSession(null);
      break;
    case "clear":
      output.replaceChildren();
      break;
    default:
      writeOutput("Unknown command. Type help for commands.", "notice");
  }
}

function updateCursor() {
  const start = monitorInput.selectionStart;
  beforeCaret.textContent = monitorInput.value.slice(0, start);
  cursor.hidden = start !== monitorInput.selectionEnd;
  beforeCaret.parentElement.style.setProperty("--command-scroll", -monitorInput.scrollLeft + "px");
}

for (const event of ["input", "select", "keyup", "click", "scroll", "focus", "blur"]) {
  monitorInput.addEventListener(event, updateCursor);
}

screen.addEventListener("click", () => {
  if (window.getSelection().isCollapsed && document.activeElement !== monitorInput) {
    monitorInput.focus({ preventScroll: true });
  }
});

screen.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && stopClip) {
    event.preventDefault();
    endPlayback();
  }
});

monitorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const command = monitorInput.value.trim();
  if (!command) return;

  monitorInput.value = "";
  runCommand(command);
  updateCursor();
  monitorInput.focus({ preventScroll: true });
});

function addBay(bay) {
  const template = document.querySelector(bay.name ? "#unit-template" : "#empty-template");
  const unit = template.content.firstElementChild.cloneNode(true);
  unit.id = bay.slot;
  unit.dataset.state = bay.state;
  unit.querySelector(".slot").textContent = bay.slot;

  if (bay.name) {
    unit.querySelector(".unit-name").textContent = bay.name;
    unit.querySelector(".unit-description").textContent = bay.description;
    unit.querySelector(".unit-host").textContent = bay.host;
    unit.querySelector(".unit-status span").textContent = bay.state;
    unit.querySelector(".unit-jack").dataset.patched = String(bay.patched);

    const action = document.createElement(bay.launchUrl ? "a" : "button");
    if (bay.launchUrl) {
      action.href = bay.launchUrl;
      action.textContent = "Open";
      action.setAttribute("aria-label", "Open " + bay.name);
    } else {
      action.type = "button";
      action.textContent = "Run";
      action.setAttribute("aria-label", "Run " + bay.name + " demo");
      action.setAttribute("aria-controls", "monitor-output");
      action.addEventListener("click", () => runCommand("run " + bay.host));
    }
    unit.querySelector(".unit-action").append(action);
  }

  units.append(unit);
}

function addPort(bay) {
  const item = document.createElement("li");
  const port = document.createElement(bay.name ? "button" : "span");
  port.className = "port";
  port.dataset.link = !bay.patched ? "open" : bay.state === "online" ? "up" : "down";
  port.dataset.patched = String(bay.patched);
  port.dataset.slot = bay.slot;
  const label = "Port " + bay.port + (bay.name ? " · " + bay.name + " · " + bay.state : " · unused");
  port.title = label;
  const jack = document.createElement("span");
  jack.className = "port-jack";
  jack.setAttribute("aria-hidden", "true");
  const number = document.createElement("span");
  number.className = "port-number";
  number.textContent = bay.port;
  port.append(jack, number);

  if (bay.name) {
    port.type = "button";
    port.setAttribute("aria-label", label);
    port.setAttribute("aria-pressed", "false");
    port.addEventListener("click", () => {
      if (wiring.dataset.trace === bay.slot) traceBay(null);
      else revealBay(bay);
    });
  } else {
    number.textContent = "";
    const text = document.createElement("span");
    text.className = "sr-only";
    text.textContent = label;
    number.append(text, document.createTextNode(bay.port));
  }

  item.append(port);
  ports.append(item);
}

function addTableRow(bay) {
  const row = table.insertRow();
  const project = document.createElement("th");
  project.scope = "row";
  addProjectName(project, bay);
  const host = document.createElement("span");
  host.className = "table-host";
  host.textContent = bay.host;
  project.append(host);
  row.append(project);
  const status = row.insertCell();
  status.dataset.state = bay.state;
  status.textContent = bay.state;
}

async function loadRack() {
  catalogMessage.hidden = false;
  if (window.location.protocol === "file:") {
    catalogMessage.textContent = "Open this page through the local server to load the project list. See README.md.";
    return;
  }

  catalogMessage.textContent = "Loading projects…";
  try {
    const response = await fetch("rack.json", { mode: "same-origin", redirect: "error", cache: "no-cache" });
    if (!response.ok) throw new Error("Could not read rack.json (HTTP " + response.status + ").");
    rack = parseRack(await response.json());
  } catch (error) {
    console.error(error);
    catalogMessage.textContent = "The project list couldn't load. Refresh to try again.";
    return;
  }

  for (const bay of rack) {
    addBay(bay);
    addPort(bay);
    if (bay.name) addTableRow(bay);
  }

  document.querySelector("#capacity").textContent = rack.length + "U";
  for (const state of ["online", "offline", "empty"]) {
    document.querySelector("#" + state + "-count").textContent = String(summarize(state)).padStart(2, "0");
  }
  const links = rack.filter((bay) => bay.patched && bay.state === "online").length;
  document.querySelector("#link-count").textContent = links + (links === 1 ? " link up" : " links up");
  wiring.hidden = false;
  table.closest(".table-scroll").hidden = false;
  catalogMessage.hidden = true;
  wiring.dispatchEvent(new Event("rack:change"));
}

loadRack();
