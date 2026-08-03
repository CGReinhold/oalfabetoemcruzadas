document.addEventListener("DOMContentLoaded", () => {
  const cells = [...document.querySelectorAll(".cell:not(.blocked)")];

  const acrossWords = {};
  const downWords = {};

  cells.forEach(cell => {
    const across = cell.dataset.across;
    const down = cell.dataset.down;

    if (across) {
      if (!acrossWords[across]) acrossWords[across] = [];
      acrossWords[across].push(cell);
    }

    if (down) {
      if (!downWords[down]) downWords[down] = [];
      downWords[down].push(cell);
    }
  });

  document.querySelectorAll(".clue-list li").forEach(clue => {
    clue.addEventListener("click", () => {
      const [dir, number] = clue.id.split("-");
      direction = dir;

      const words = direction === "across" ? acrossWords : downWords;

      const word = words[number];

      if (word) focusCell(word[0]);
    });
  });

  let direction = "across";
  let currentCell = null;
  let lastFocusedCell = null;
  let celebrated = false;

  //-------------------------------------------------
  // Check puzzle
  //-------------------------------------------------

  function clearCheck() {
    cells.forEach(cell => {
        cell.classList.remove("correct", "incorrect");
    });
  }

  function checkPuzzle() {
    clearCheck();

    for (const cell of cells) {
      const input = cell.querySelector("input");
      const value = input.value.trim().toUpperCase();

      if (value === "") continue;

      if (value === cell.dataset.solution.toUpperCase()) {
        cell.classList.add("correct");
      } else {
        cell.classList.add("incorrect");
      }
    }
  }

  function revealPuzzle() {
    document
      .querySelectorAll(".clue-description")
      .forEach(e => e.style.display = "block");

    for (const cell of cells) {
      const input = cell.querySelector("input");
      input.value = cell.dataset.solution.toUpperCase();
    }
  }

  //-------------------------------------------------
  // Determine the current word
  //-------------------------------------------------
  function wordFrom(cell, direction) {
    const number = cell.dataset[direction];

    if (!number) return [];

    return direction === "across"
      ? acrossWords[number]
      : downWords[number];
  }
  //-------------------------------------------------
  // Highlight
  //-------------------------------------------------

  function clearSelection() {
    document
      .querySelectorAll(".selected,.current")
      .forEach(e => e.classList.remove("selected", "current"));

    document
      .querySelectorAll(".clue-list li.active")
      .forEach(e => e.classList.remove("active"));
  }

  function highlight(cell) {
    clearSelection();
    currentCell = cell;
    cell.classList.add("current");

    const word = wordFrom(cell, direction);
    word.forEach(c => c.classList.add("selected"));

    const number = cell.dataset[direction];
    const clue = document.getElementById(`${direction}-${number}`);

    if (clue) clue.classList.add("active");
  }

  //-------------------------------------------------
  // Navigation
  //-------------------------------------------------
  function jumpToClue(step, toEnd = false) {
      let words = direction === "across" ? acrossWords : downWords;
      let clues = Object.keys(words).map(Number).sort((a,b)=>a-b);
      let current = parseInt(currentCell.dataset[direction]);
      let index = clues.indexOf(current) + step;

      if (index >= clues.length) {
          direction = direction === "across" ? "down" : "across";
          words = direction === "across" ? acrossWords : downWords;
          clues = Object.keys(words).map(Number).sort((a,b)=>a-b);
          index = 0;
      } else if (index < 0) {
          direction = direction === "across" ? "down" : "across";
          words = direction === "across" ? acrossWords : downWords;
          clues = Object.keys(words).map(Number).sort((a,b)=>a-b);
          index = clues.length - 1;
      }

      const word = words[clues[index]];

      focusCell(toEnd ? word[word.length - 1] : word[0]);

      return true;
  }

  function moveWithinWord(step) {
    const word = wordFrom(currentCell, direction);
    const index = word.indexOf(currentCell);
    const next = word[index + step];

    if (!next) return false;

    focusCell(next);

    return true;
  }

  function focusCell(cell) {
      if (!cell) return;

      lastFocusedCell = currentCell;
      currentCell = cell;

      const input = cell.querySelector("input");

      input.focus();
      input.select();

      highlight(cell);
      updateMobileClue();
  }

  function move(step) {
    if (moveWithinWord(step)) return;

    jumpToClue(step > 0 ? 1 : -1, step < 0);
  }

  //-------------------------------------------------
  // Puzzle state
  //-------------------------------------------------

  function getPuzzleState() {
    let hasEmpty = false;
    let hasErrors = false;

    for (const cell of cells) {
      const input = cell.querySelector("input");
      if (!input) continue;
      const value = input.value.trim().toUpperCase();
      const solution = cell.dataset.solution.toUpperCase();

      if (value === "") {
        hasEmpty = true;
        continue;
      }

      if (value !== solution) {
        hasErrors = true;
      }
    }

    if (hasEmpty) {
      return "incomplete";
    }

    return hasErrors ? "incorrect" : "correct";
  }

  function hideBanner() {
    const banner = document.getElementById("completion-banner");
    banner.classList.add("hidden");
  }

  function showBanner(type) {
    const banner = document.getElementById("completion-banner");
    const title = document.getElementById("banner-title");
    const message = document.getElementById("banner-message");

    banner.classList.remove("hidden");
    banner.classList.remove("banner-success", "banner-warning");

    if (type === "correct") {
        banner.classList.add("banner-success");
        title.textContent = "Parabéns!";
        message.textContent = "Você conseguiu!";
        document.activeElement.blur();
        revealPuzzle();
    } else {
        banner.classList.add("banner-warning");
        title.textContent = "Quase lá!";
        message.textContent = "Você completou a cruzada, mas algo não está certo.";
    }
  }

  function launchConfetti() {
    for (let i = 0; i < 40; i++) {
        const piece = document.createElement("div");
        piece.className = "confetti";
        piece.style.left = Math.random() * 100 + "vw";
        piece.style.animationDelay = Math.random() * 0.5 + "s";
        piece.style.background = `black`;
        piece.style.transform = `rotate(${Math.random()*360}deg)`;
        piece.style.setProperty("--drift", (Math.random() * 300 - 150) + "px");
        document.body.appendChild(piece);

        piece.addEventListener("animationend", () => { piece.remove(); });
    }
  }

  function updateMobileClue() {
    if (!currentCell) return;

    const number = currentCell.dataset[direction];
    const clue = document.getElementById(`${direction}-${number}`);

    if (!clue) return;

    const arrow = direction === "across" ? "→" : "↓";

    document.getElementById("mobile-clue-number").textContent = `${arrow} ${number}.`;
    document.getElementById("mobile-clue-text").textContent = clue.textContent.replace(/^\d+\.\s*/, "");
    document.getElementById("mobile-clue").classList.add("visible");
    document.querySelector(".clues")?.classList.add("hide");
  }

  function hideMobileClue() {
    document.getElementById("mobile-clue").classList.remove("visible");
    document.querySelector(".clues")?.classList.remove("hide");
  }

  //-------------------------------------------------
  // Events
  //-------------------------------------------------
  document.getElementById("check-puzzle").addEventListener("click", checkPuzzle);
  document.getElementById("reveal-puzzle").addEventListener("click", revealPuzzle);

  cells.forEach(cell => {
    const input = cell.querySelector("input");
    if (!input) return

    input.addEventListener("focus", () => {
      highlight(cell);
    });

    cell.addEventListener("click", () => {
      if (lastFocusedCell === cell) {
        direction = direction === "across" ? "down" : "across";
      }

      focusCell(cell);
    });

    input.addEventListener("input", e => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-ZÀ-ÿ]/g, "");

      move(1);
      
      cell.classList.remove("correct", "incorrect");
      
      switch (getPuzzleState()) {
        case "incomplete":
          hideBanner();
          break;
        case "incorrect":
          showBanner("incorrect");
          break;
        case "correct":
          showBanner("correct");
          if (!celebrated) {
            celebrated = true;
            launchConfetti();
          }
          break;
      }
    });

    input.addEventListener("keydown", e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "Backspace":
          e.preventDefault();
          if (e.target.value !== "") {
            e.target.value = "";
          } else {
            move(-1);
            currentCell.querySelector("input").value = "";
          }

          break;
        case "ArrowRight":
          direction = "across";
          move(1);
          e.preventDefault();
          break;
        case "ArrowLeft":
          direction = "across";
          move(-1);
          e.preventDefault();
          break;
        case "ArrowDown":
          direction = "down";
          move(1);
          e.preventDefault();
          break;
        case "ArrowUp":
          direction = "down";
          move(-1);
          e.preventDefault();
          break;
        case "Tab":
          e.preventDefault();
          jumpToClue(e.shiftKey ? -1 : 1);
          break;
        case "Enter":
          e.preventDefault();
          jumpToClue(1);
          break;
        case " ":
          e.preventDefault();
          direction = direction === "across" ? "down" : "across";
          highlight(currentCell);
          break;
        case "Escape":
          e.preventDefault();
          currentCell = null;
          document.activeElement.blur();
          clearSelection();
          hideMobileClue();
          break;
      }

    });

  });

  const firstCell = document.querySelector('.cell[data-across="1"]');

  if (firstCell) {
    direction = "across";
    currentCell = firstCell;
    if (window.matchMedia("(pointer: coarse)").matches) {
      // Mobile: only highlight
      highlight(firstCell);
    } else {
      // Desktop: highlight + focus
      focusCell(firstCell);
    }
  }

  document.addEventListener("focusout", () => {
    setTimeout(() => {
      if (!document.querySelector(".cell input:focus")) {
        hideMobileClue();
      }
    }, 0);
  });

  document.documentElement.style.setProperty("--cell-size", `${Math.min(48, 48 * window.innerWidth / 550)}px`);

  window.onresize = (event) => {
    document.documentElement.style.setProperty("--cell-size", `${Math.min(48, 48 * window.innerWidth / 550)}px`);
  };
});