const API_URL = window.location.origin;

let myPlayerId = null; // "p1" or "p2"
let currentRoom = null;
let pollingInterval = null;

const lobbyScreen = document.getElementById("lobby-screen");
const gameScreen = document.getElementById("game-screen");
const resultScreen = document.getElementById("result-screen");

const nameInput = document.getElementById("name-input");
const roomInput = document.getElementById("room-input");
const lobbyMessage = document.getElementById("lobby-message");

const createBtn = document.getElementById("create-btn");
const joinBtn = document.getElementById("join-btn");
const backToLobbyBtn = document.getElementById("back-to-lobby");

const roomCodeLabel = document.getElementById("room-code-label");
const turnLabel = document.getElementById("turn-label");

const p1Name = document.getElementById("p1-name");
const p2Name = document.getElementById("p2-name");
const p1Score = document.getElementById("p1-score");
const p2Score = document.getElementById("p2-score");

const logEl = document.getElementById("log");

const siteABtn = document.getElementById("site-a-btn");
const midBtn = document.getElementById("mid-btn");
const siteBBtn = document.getElementById("site-b-btn");

function showScreen(screen) {
  lobbyScreen.classList.toggle("hidden", screen !== "lobby");
  gameScreen.classList.toggle("hidden", screen !== "game");
  resultScreen.classList.toggle("hidden", screen !== "result");
}

function logLine(text) {
  const li = document.createElement("li");
  li.textContent = text;
  logEl.prepend(li);
}

function normalizeRoomCode(code) {
  return (code || "").trim().toUpperCase();
}

function updateGameUI(match) {
  // Update player names
  p1Name.textContent = match.player1_name || "Player 1";
  p2Name.textContent = match.player2_name || "Waiting…";
  
  // Update scores
  p1Score.textContent = match.scores.p1;
  p2Score.textContent = match.scores.p2;
  
  // Update room code
  roomCodeLabel.textContent = currentRoom;
  
  // Update turn status
  const myMove = match.current_turn[myPlayerId];
  const opponentId = myPlayerId === "p1" ? "p2" : "p1";
  const opponentMove = match.current_turn[opponentId];
  
  if (myMove === null && opponentMove === null) {
    turnLabel.textContent = "Waiting for moves";
  } else if (myMove === null && opponentMove !== null) {
    turnLabel.textContent = "Opponent Ready! Your turn.";
  } else if (myMove !== null && opponentMove === null) {
    turnLabel.textContent = "Opponent Thinking...";
  } else {
    turnLabel.textContent = "Round resolving...";
  }
  
  // Update log with rounds history
  logEl.innerHTML = "";
  match.rounds.forEach(round => {
    logLine(round);
  });
  
  // Enable/disable buttons based on whether player has moved
  const buttonsDisabled = myMove !== null;
  siteABtn.disabled = buttonsDisabled;
  midBtn.disabled = buttonsDisabled;
  siteBBtn.disabled = buttonsDisabled;
}

async function updateGame() {
  if (!currentRoom) return;
  
  try {
    const response = await fetch(`${API_URL}/get-game-state/${currentRoom}`);
    if (!response.ok) {
      console.error("Failed to fetch game state");
      return;
    }
    
    const match = await response.json();
    updateGameUI(match);
  } catch (error) {
    console.error("Error updating game:", error);
  }
}

function startPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
  }
  updateGame(); // Initial update
  pollingInterval = setInterval(updateGame, 1000);
}

function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

async function sendMove(site) {
  if (!currentRoom || !myPlayerId) {
    console.error("Cannot send move: missing room or player ID");
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/submit-move`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        room_id: currentRoom,
        player: myPlayerId,
        move: site
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to submit move:", error);
      return;
    }
    
    // Immediately update game state after submitting move
    await updateGame();
  } catch (error) {
    console.error("Error sending move:", error);
  }
}

roomInput.addEventListener("input", () => {
  roomInput.value = normalizeRoomCode(roomInput.value).slice(0, 4);
});

createBtn.addEventListener("click", async () => {
  const name = (nameInput.value || "").trim();
  if (!name) {
    lobbyMessage.textContent = "Enter your name first.";
    return;
  }

  try {
    lobbyMessage.textContent = "Creating match...";
    const response = await fetch(`${API_URL}/create_match`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        player_name: name
      })
    });

    if (!response.ok) {
      const error = await response.json();
      lobbyMessage.textContent = `Error: ${error.error || "Failed to create match"}`;
      return;
    }

    const data = await response.json();
    currentRoom = data.room_code;
    myPlayerId = "p1";
    
    roomCodeLabel.textContent = currentRoom;
    p1Name.textContent = name;
    p2Name.textContent = "Waiting…";
    p1Score.textContent = "0";
    p2Score.textContent = "0";
    turnLabel.textContent = "Waiting for player 2...";
    logEl.innerHTML = "";
    logLine("Match created. Waiting for opponent...");
    
    showScreen("game");
    startPolling();
  } catch (error) {
    lobbyMessage.textContent = `Error: ${error.message}`;
    console.error("Error creating match:", error);
  }
});

joinBtn.addEventListener("click", async () => {
  const name = (nameInput.value || "").trim();
  const room = normalizeRoomCode(roomInput.value);

  if (!name) {
    lobbyMessage.textContent = "Enter your name first.";
    return;
  }
  if (room.length !== 4) {
    lobbyMessage.textContent = "Room code must be 4 letters.";
    return;
  }

  try {
    lobbyMessage.textContent = "Joining match...";
    const response = await fetch(`${API_URL}/join_match`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        room_code: room,
        player_name: name
      })
    });

    if (!response.ok) {
      const error = await response.json();
      lobbyMessage.textContent = `Error: ${error.error || "Failed to join match"}`;
      return;
    }

    const data = await response.json();
    currentRoom = data.room_code;
    myPlayerId = "p2";
    
    roomCodeLabel.textContent = currentRoom;
    p1Name.textContent = data.match.player1_name || "Player 1";
    p2Name.textContent = name;
    p1Score.textContent = data.match.scores.p1;
    p2Score.textContent = data.match.scores.p2;
    turnLabel.textContent = "Waiting for moves";
    logEl.innerHTML = "";
    logLine(`Joined room ${room}.`);
    
    showScreen("game");
    startPolling();
  } catch (error) {
    lobbyMessage.textContent = `Error: ${error.message}`;
    console.error("Error joining match:", error);
  }
});

backToLobbyBtn.addEventListener("click", () => {
  stopPolling();
  currentRoom = null;
  myPlayerId = null;
  lobbyMessage.textContent = "";
  showScreen("lobby");
});

// Wire up map buttons
siteABtn.addEventListener("click", () => sendMove("A"));
midBtn.addEventListener("click", () => sendMove("Mid"));
siteBBtn.addEventListener("click", () => sendMove("B"));
