import { clientState } from "./state.js";

const timerEl = document.getElementById("timer");
const scoreboardEl = document.getElementById("scoreboard");
const notificationsEl = document.getElementById("notifications");
const pauseOverlay = document.getElementById("pause-overlay");
const pauseMsg = document.getElementById("pause-msg");
const winnerOverlay = document.getElementById("winner-overlay");
const winnerMsg = document.getElementById("winner-msg");
const finalScores = document.getElementById("final-scores");
const notifBar = document.getElementById("notif-bar");
const playAgainButton = document.getElementById("play-again");

let lastHudKey = null;
let timerAnchorMs = null;
let timerAnchorAt = 0;
let lastTimerText = null;
let timerInterval = null;

function startTimerTick() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    renderTimer();
  }, 250);
}

export function syncTimer(serverMs) {
  // Snapshots remain authoritative, but the visible timer is advanced locally between snapshots
  // so movement/shooting traffic does not make the countdown appear jittery.
  timerAnchorMs = serverMs;
  timerAnchorAt = performance.now();
  renderTimer();
  startTimerTick();
}

function getDisplayTimerMs() {
  if (clientState.phase === "lobby" && clientState.timerMs == null) {
    return null;
  }
  const sourceMs = timerAnchorMs ?? clientState.timerMs;
  if (sourceMs == null) return null;
  if (clientState.phase !== "running") return sourceMs;
  return Math.max(0, sourceMs - (performance.now() - timerAnchorAt));
}

function formatTimer(ms) {
  if (ms == null) return "00:00";
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function renderTimer() {
  const text = formatTimer(getDisplayTimerMs());
  if (text === lastTimerText) return;
  lastTimerText = text;
  timerEl.textContent = text;
}

export function updateHud() {
  const players = Object.values(clientState.players || {}).filter(
    (player) => player && player.active,
  );
  const winner = clientState.winner;
  const notification = clientState.notification;
  const hudKey = [
    clientState.phase,
    clientState.canRestart ? "1" : "0",
    clientState.isLead ? "1" : "0",
    winner ? `${winner.id}:${winner.score}` : "",
    notification || "",
    players
      .map(
        (player) =>
          `${player.id}:${player.name}:${player.score}:${player.lives}:${player.health}:${player.eliminated ? "1" : "0"}`,
      )
      .join(","),
  ].join("|");

  if (hudKey === lastHudKey) {
    return;
  }
  lastHudKey = hudKey;

  renderTimer();

  const sorted = [...players].sort((a, b) => b.score - a.score);
  scoreboardEl.innerHTML = sorted
    .map(
      (p) =>
        `<div class="sb-row"><span>${p.name}</span><span>${p.score}</span></div>`,
    )
    .join("");

  if (notification) {
    notificationsEl.textContent = notification;
    notifBar.textContent = notification;
  } else if (clientState.phase === "ended" && winner) {
    notificationsEl.textContent = `Winner: ${winner.name} (${winner.score})`;
  } else if (clientState.phase === "ended") {
    notificationsEl.textContent = "Game ended";
  } else {
    notificationsEl.textContent = "";
  }

  if (clientState.phase === "paused") {
    pauseOverlay.hidden = false;
    pauseMsg.textContent = notification || "Paused";
  } else {
    pauseOverlay.hidden = true;
  }

  if (clientState.phase === "ended") {
    winnerOverlay.hidden = false;
    winnerMsg.textContent = winner ? `${winner.name} wins!` : "Game ended";
    const sorted = [...players].sort((a, b) => b.score - a.score);
    finalScores.innerHTML = sorted
      .map((p) => `${p.name}: ${p.score}`)
      .join("<br>");
    const canRestart = clientState.canRestart && clientState.isLead;
    playAgainButton.hidden = !canRestart;
    playAgainButton.disabled = !canRestart;
  } else {
    winnerOverlay.hidden = true;
    playAgainButton.hidden = true;
    playAgainButton.disabled = true;
  }
}
