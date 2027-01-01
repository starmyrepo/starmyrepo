const fs = require("fs");

const [owner, repo] = (process.env.GITHUB_REPOSITORY || "starmyrepo/starmyrepo").split("/");
const issueTitle = (process.env.ISSUE_TITLE || "").trim();
const issueNumber = process.env.ISSUE_NUMBER;

const statePath = "game.json";
const readmePath = "README.md";

const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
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
}

function botMove(b) {
  const empty = b.map((v, i) => (v === "" ? i : -1)).filter(i => i !== -1);
  if (empty.length === 0) return;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  b[pick] = "O";
}

function squareLink(index, label) {
  const title = encodeURIComponent(`ttt-move:${index}`);
  const body = encodeURIComponent("Submitting this issue makes your Tic-Tac-Toe move.");
  return `[${label}](https://github.com/${owner}/${repo}/issues/new?title=${title}&body=${body})`;
}

if (issueTitle === "ttt-reset") {
  resetBoard();
  state.lastMove = "Board reset for a fresh round!";
} else if (/^ttt-move:[0-8]$/.test(issueTitle)) {
  const idx = Number(issueTitle.split(":")[1]);
  if (state.board[idx] !== "") {
    state.lastMove = `Square ${idx + 1} was already taken — pick an open square.`;
  } else {
    state.board[idx] = "X";
    let result = checkWinner(state.board);

    if (!result) {
      botMove(state.board);
      result = checkWinner(state.board);
    }

    if (result === "X") {
      state.winsX += 1;
      state.lastMove = "You (X) won the round! Board reset for the next challenger.";
      resetBoard();
    } else if (result === "O") {
      state.winsO += 1;
      state.lastMove = "Bot (O) won the round! Board reset for the next challenger.";
      resetBoard();
    } else if (result === "DRAW") {
      state.draws += 1;
      state.lastMove = "It's a draw! Board reset for the next challenger.";
      resetBoard();
    } else {
      state.lastMove = `You played square ${idx + 1} (X) and the bot replied (O).`;
    }
  }
}

function renderCell(i) {
  if (state.board[i] === "X") return `<img src="./assets/x.svg" alt="X" width="24" height="24" />`;
  if (state.board[i] === "O") return `<img src="./assets/o.svg" alt="O" width="24" height="24" />`;
  return squareLink(i, `${i + 1}`);
}

const resetUrl = `https://github.com/${owner}/${repo}/issues/new?title=${encodeURIComponent("ttt-reset")}&body=${encodeURIComponent("Reset the Tic-Tac-Toe board.")}`;

const boardSection = [
  `Status: **${state.lastMove}**`,
  ``,
  `| | | |`,
  `|:---:|:---:|:---:|`,
  `| ${renderCell(0)} | ${renderCell(1)} | ${renderCell(2)} |`,
  `| ${renderCell(3)} | ${renderCell(4)} | ${renderCell(5)} |`,
  `| ${renderCell(6)} | ${renderCell(7)} | ${renderCell(8)} |`,
  ``,
  `You: **${state.winsX}** — Bot: **${state.winsO}** — Draws: **${state.draws}** | [Reset Board](${resetUrl})`
].join("\n");

let readme = fs.existsSync(readmePath)
  ? fs.readFileSync(readmePath, "utf8")
  : "# Hi there, I'm starmyrepo\n\n<!-- GAME:START -->\n<!-- GAME:END -->\n";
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
