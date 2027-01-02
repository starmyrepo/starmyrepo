const fs = require("fs");

const [owner, repo] = (process.env.GITHUB_REPOSITORY || "starmyrepo/starmyrepo").split("/");
const issueTitle = (process.env.ISSUE_TITLE || "").trim();
const issueNumber = process.env.ISSUE_NUMBER;

const statePath = "game.json";
const readmePath = "README.md";

const defaultState = {
  board: ["", "", "", "", "", "", "", "", ""],
  lastMove: "No moves yet — pick a square to start!",
  winsX: 0,
  winsO: 0,
  draws: 0,
  roundOver: false
};

const rawState = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : defaultState;
const state = { ...defaultState, ...rawState };

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function checkWinner(b) {
  for (const [a, c, d] of WIN_LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(cell => cell !== "") ? "DRAW" : null;
}

function resetBoard() {
  state.board = ["", "", "", "", "", "", "", "", ""];
  state.roundOver = false;
  state.lastMove = "Board reset for a fresh round!";
}

function botMove(b) {
  const idx = b.findIndex(v => v === "");
  if (idx !== -1) {
    b[idx] = "O";
  }
  return idx;
}

function squareLink(index, label) {
  const title = encodeURIComponent(`ttt-move:${index}`);
  const body = encodeURIComponent("Submitting this issue makes your Tic-Tac-Toe move.");
  return `<a href="https://github.com/${owner}/${repo}/issues/new?title=${title}&body=${body}">${label}</a>`;
}

if (issueTitle === "ttt-reset") {
  resetBoard();
} else if (/^ttt-move:[0-8]$/.test(issueTitle)) {
  const idx = Number(issueTitle.split(":")[1]);
  if (state.roundOver) {
    state.lastMove = "Round finished — click Reset Board to start a new game.";
  } else if (state.board[idx] !== "") {
    state.lastMove = `Square ${idx + 1} is already taken — pick an open square.`;
  } else {
    state.board[idx] = "X";
    let result = checkWinner(state.board);
    let botIdx = -1;

    if (!result) {
      botIdx = botMove(state.board);
      result = checkWinner(state.board);
    }

    if (result === "X") {
      state.winsX += 1;
      state.roundOver = true;
      state.lastMove = "You (X) won! Click Reset Board to play again.";
    } else if (result === "O") {
      state.winsO += 1;
      state.roundOver = true;
      state.lastMove = "Bot (O) won! Click Reset Board to play again.";
    } else if (result === "DRAW") {
      state.draws += 1;
      state.roundOver = true;
      state.lastMove = "It's a draw! Click Reset Board to play again.";
    } else {
      state.lastMove = `You played ${idx + 1} (X), bot played ${botIdx + 1} (O).`;
    }
  }
}

fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");

function renderCell(i) {
  const cellAttrs = `align="center" width="76" height="76"`;
  if (state.board[i] === "X") {
    return `<td ${cellAttrs}><img src="./assets/x.svg" alt="X" width="28" height="28" /></td>`;
  }
  if (state.board[i] === "O") {
    return `<td ${cellAttrs}><img src="./assets/o.svg" alt="O" width="28" height="28" /></td>`;
  }
  if (state.roundOver) {
    return `<td ${cellAttrs}>${i + 1}</td>`;
  }
  return `<td ${cellAttrs}>${squareLink(i, `${i + 1}`)}</td>`;
}

const resetUrl = `https://github.com/${owner}/${repo}/issues/new?title=${encodeURIComponent("ttt-reset")}&body=${encodeURIComponent("Reset the Tic-Tac-Toe board.")}`;

const boardSection = [
  `### **Status: ${state.lastMove}**`,
  ``,
  `<table>`,
  `  <tr>`,
  `    ${renderCell(0)}`,
  `    ${renderCell(1)}`,
  `    ${renderCell(2)}`,
  `  </tr>`,
  `  <tr>`,
  `    ${renderCell(3)}`,
  `    ${renderCell(4)}`,
  `    ${renderCell(5)}`,
  `  </tr>`,
  `  <tr>`,
  `    ${renderCell(6)}`,
  `    ${renderCell(7)}`,
  `    ${renderCell(8)}`,
  `  </tr>`,
  `</table>`,
  ``,
  `#### **You: ${state.winsX} — Bot: ${state.winsO} — Draws: ${state.draws} | [Reset Board](${resetUrl})**`
].join("\n");

let readme = fs.existsSync(readmePath)
  ? fs.readFileSync(readmePath, "utf8")
  : "<!-- GAME:START -->\n<!-- GAME:END -->\n";
const startTag = "<!-- GAME:START -->";
const endTag = "<!-- GAME:END -->";

if (!readme.includes(startTag) || !readme.includes(endTag)) {
  readme += `\n\n${startTag}\n${endTag}\n`;
}

readme = readme.replace(
  new RegExp(`${startTag}[\\s\\S]*?${endTag}`),
  `${startTag}\n${boardSection}\n${endTag}`
);

fs.writeFileSync(readmePath, readme);
console.log("Updated README with issue:", issueNumber || "local");
