"use strict";

const WINNING_SCORE = 5;

// "beats" désigne le coup battu : les règles sont des données, pas une suite de if
const CHOICES = {
  rock: { label: "Pierre", emoji: "✊", beats: "scissors" },
  paper: { label: "Feuille", emoji: "✋", beats: "rock" },
  scissors: { label: "Ciseaux", emoji: "✌️", beats: "paper" },
};

const RESULT_MESSAGES = {
  win: "Manche gagnée",
  lose: "Manche perdue",
  draw: "Égalité",
};

const elements = {
  playerScore: document.querySelector("#player-score"),
  computerScore: document.querySelector("#computer-score"),
  playerHand: document.querySelector("#player-hand"),
  computerHand: document.querySelector("#computer-hand"),
  message: document.querySelector("#message"),
  history: document.querySelector("#history"),
  reset: document.querySelector("#reset"),
  choiceButtons: document.querySelectorAll(".choice"),
};

// État de la partie : la seule source de vérité (l'écran ne fait que l'afficher)
const state = { playerScore: 0, computerScore: 0, round: 0 };

function getRandomChoice() {
  const keys = Object.keys(CHOICES);
  return keys[Math.floor(Math.random() * keys.length)];
}

// Fonction pure : mêmes entrées, même résultat, aucun effet sur la page
function getRoundResult(player, computer) {
  if (player === computer) {
    return "draw";
  }
  return CHOICES[player].beats === computer ? "win" : "lose";
}

function isMatchOver() {
  return Math.max(state.playerScore, state.computerScore) >= WINNING_SCORE;
}

function renderScores() {
  elements.playerScore.textContent = state.playerScore;
  elements.computerScore.textContent = state.computerScore;

  const over = isMatchOver();
  elements.choiceButtons.forEach((button) => {
    button.disabled = over;
  });
  elements.reset.textContent = over ? "Rejouer" : "Réinitialiser";
}

function showHand(hand, emoji) {
  hand.textContent = emoji;
  // Retirer la classe puis forcer un recalcul permet de relancer l'animation
  hand.classList.remove("hand--shake");
  void hand.offsetWidth;
  hand.classList.add("hand--shake");
}

function addToHistory(text) {
  const item = document.createElement("li");
  item.textContent = text;
  elements.history.prepend(item); // la manche la plus récente en haut
}

function playRound(playerChoice) {
  // Protection : partie terminée ou valeur data-choice inconnue
  if (isMatchOver() || !Object.hasOwn(CHOICES, playerChoice)) {
    return;
  }

  const computerChoice = getRandomChoice();
  const result = getRoundResult(playerChoice, computerChoice);
  const player = CHOICES[playerChoice];
  const computer = CHOICES[computerChoice];

  state.round += 1;
  if (result === "win") {
    state.playerScore += 1;
  } else if (result === "lose") {
    state.computerScore += 1;
  }

  const summary = `${RESULT_MESSAGES[result]} : ${player.label} contre ${computer.label}.`;
  showHand(elements.playerHand, player.emoji);
  showHand(elements.computerHand, computer.emoji);
  addToHistory(`Manche ${state.round}. ${summary}`);
  renderScores();

  if (isMatchOver()) {
    const verdict = result === "win" ? "Vous remportez la partie !" : "L’ordinateur remporte la partie.";
    elements.message.textContent = `${summary} ${verdict}`;
  } else {
    elements.message.textContent = summary;
  }
}

function resetGame() {
  Object.assign(state, { playerScore: 0, computerScore: 0, round: 0 });
  elements.playerHand.textContent = "❔";
  elements.computerHand.textContent = "❔";
  elements.message.textContent = "Choisissez un coup pour commencer.";
  elements.history.replaceChildren();
  renderScores();
}

elements.choiceButtons.forEach((button) => {
  button.addEventListener("click", () => playRound(button.dataset.choice));
});
elements.reset.addEventListener("click", resetGame);