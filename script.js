// Fixed simulated dataset so the deployed demo immediately looks realistic and rich
const FIXED_SIMULATED_HISTORY = [
  {
    id: "sim-101",
    label: "Invoice + 18% GST",
    expression: "2,450.75 + 18%",
    rawExpression: "2450.75 + 18%",
    result: "2,891.885",
    rawResult: 2891.885,
    category: "percentage",
    timestamp: "Today, 09:10 PM"
  },
  {
    id: "sim-102",
    label: "Unit Cost Allocation",
    expression: "14,850.50 ÷ 12",
    rawExpression: "14850.50 / 12",
    result: "1,237.5417",
    rawResult: 1237.5417,
    category: "decimal",
    timestamp: "Today, 08:45 PM"
  },
  {
    id: "sim-103",
    label: "Seasonal Discount (15%)",
    expression: "3,200 − 15%",
    rawExpression: "3200 - 15%",
    result: "2,720",
    rawResult: 2720,
    category: "percentage",
    timestamp: "Today, 08:12 PM"
  },
  {
    id: "sim-104",
    label: "Quarterly Material Batch",
    expression: "48.75 × 16.4",
    rawExpression: "48.75 * 16.4",
    result: "799.5",
    rawResult: 799.5,
    category: "decimal",
    timestamp: "Today, 07:30 PM"
  },
  {
    id: "sim-105",
    label: "Net Operating Subtotal",
    expression: "12,400 + 3,850 − 1,925",
    rawExpression: "12400 + 3850 - 1925",
    result: "14,325",
    rawResult: 14325,
    category: "arithmetic",
    timestamp: "Today, 06:50 PM"
  },
  {
    id: "sim-106",
    label: "Commission Rate (7.5%)",
    expression: "8,640 × 7.5%",
    rawExpression: "8640 * 7.5%",
    result: "648",
    rawResult: 648,
    category: "percentage",
    timestamp: "Today, 06:15 PM"
  }
];

// Calculator State (initialized with the top fixed simulated record)
let currentInput = "2891.885";
let expressionTokens = [];
let justEvaluated = true;
let activeFilter = "all";
let historyRecords = JSON.parse(JSON.stringify(FIXED_SIMULATED_HISTORY));

// DOM Elements
const expressionDisplay = document.getElementById("expressionDisplay");
const resultDisplay = document.getElementById("resultDisplay");
const decimalInfo = document.getElementById("decimalInfo");
const lastActionInfo = document.getElementById("lastActionInfo");
const historyList = document.getElementById("historyList");
const totalCountMetric = document.getElementById("totalCountMetric");
const latestResultMetric = document.getElementById("latestResultMetric");
const copyResultBtn = document.getElementById("copyResultBtn");
const copyLabel = document.getElementById("copyLabel");
const themeToggle = document.getElementById("themeToggle");

// Format numbers cleanly with thousand separators while preserving decimals
function formatNumberString(numStr) {
  if (numStr === "Error" || numStr === "Infinity" || numStr === "-Infinity" || numStr === "NaN") {
    return "Cannot divide by 0";
  }
  const str = String(numStr);
  const isNegative = str.startsWith("-");
  const clean = isNegative ? str.slice(1) : str;
  const parts = clean.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (isNegative ? "-" : "") + parts.join(".");
}

function roundPrecision(num) {
  return Math.round((num + Number.EPSILON) * 1e8) / 1e8;
}

function operatorSymbol(op) {
  const map = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  return map[op] || op;
}

function updateDisplay() {
  resultDisplay.textContent = formatNumberString(currentInput);

  if (expressionTokens.length > 0) {
    const formattedExpr = expressionTokens
      .map((tok, idx) => (idx % 2 === 1 ? operatorSymbol(tok) : formatNumberString(tok)))
      .join(" ");
    expressionDisplay.textContent = formattedExpr;
  } else if (!justEvaluated) {
    expressionDisplay.textContent = "Ready";
  }

  // Update decimal precision metadata
  const decPart = String(currentInput).split(".")[1];
  const decCount = decPart ? decPart.length : 0;
  decimalInfo.textContent = `Precision: ${decCount} decimal${decCount === 1 ? "" : "s"}`;
}

function appendDigit(digit) {
  if (currentInput === "Error") {
    currentInput = "0";
  }
  if (justEvaluated) {
    currentInput = digit === "." ? "0." : digit;
    expressionTokens = [];
    justEvaluated = false;
    expressionDisplay.textContent = "Entering value...";
    lastActionInfo.textContent = "Active Input";
    updateDisplay();
    return;
  }

  if (digit === ".") {
    if (!currentInput.includes(".")) {
      currentInput += ".";
    }
  } else {
    if (currentInput === "0") {
      currentInput = digit;
    } else if (currentInput === "-0") {
      currentInput = "-" + digit;
    } else if (currentInput.replace(/[^0-9]/g, "").length < 15) {
      currentInput += digit;
    }
  }
  updateDisplay();
}

function chooseOperator(op) {
  if (currentInput === "Error") return;

  if (justEvaluated) {
    expressionTokens = [currentInput, op];
    justEvaluated = false;
    currentInput = "0";
    updateDisplay();
    return;
  }

  // If user presses operator right after another operator without typing a new number
  if (expressionTokens.length >= 2 && currentInput === "0" && lastActionInfo.textContent === "Operator Selected") {
    expressionTokens[expressionTokens.length - 1] = op;
  } else {
    expressionTokens.push(currentInput, op);
    currentInput = "0";
  }
  lastActionInfo.textContent = "Operator Selected";
  updateDisplay();
}

function applyPercentage() {
  if (currentInput === "Error") return;
  const val = parseFloat(currentInput);
  if (isNaN(val)) return;

  // Smart contextual percentage:
  // e.g., 2450.75 + 18% -> computes 18% of 2450.75 (441.135) and resolves immediately or prepares it
  if (expressionTokens.length >= 2) {
    const baseVal = evaluateTokens(expressionTokens.slice(0, -1));
    const op = expressionTokens[expressionTokens.length - 1];
    const pctAmount = roundPrecision((baseVal * val) / 100);
    const prettyExpr = `${expressionTokens
      .map((t, i) => (i % 2 === 1 ? operatorSymbol(t) : formatNumberString(t)))
      .join(" ")} ${formatNumberString(String(val))}%`;

    let finalVal;
    if (op === "+") finalVal = roundPrecision(baseVal + pctAmount);
    else if (op === "-") finalVal = roundPrecision(baseVal - pctAmount);
    else if (op === "*") finalVal = roundPrecision(baseVal * (val / 100));
    else if (op === "/") {
      if (val === 0) {
        currentInput = "Error";
        expressionTokens = [];
        updateDisplay();
        return;
      }
      finalVal = roundPrecision(baseVal / (val / 100));
    }

    const finalStr = String(finalVal);
    expressionDisplay.textContent = prettyExpr;
    currentInput = finalStr;
    expressionTokens = [];
    justEvaluated = true;
    lastActionInfo.textContent = "Percentage Evaluated";

    addHistoryRecord({
      label: "Percentage Calculation",
      expression: prettyExpr,
      result: formatNumberString(finalStr),
      rawResult: finalVal,
      category: "percentage"
    });
    updateDisplay();
  } else {
    // Standalone percentage (e.g. 25% -> 0.25)
    const pctVal = roundPrecision(val / 100);
    const prettyExpr = `${formatNumberString(String(val))}%`;
    expressionDisplay.textContent = prettyExpr;
    currentInput = String(pctVal);
    justEvaluated = true;
    lastActionInfo.textContent = "Percentage Converted";

    addHistoryRecord({
      label: "Percentage Ratio",
      expression: prettyExpr,
      result: formatNumberString(String(pctVal)),
      rawResult: pctVal,
      category: "percentage"
    });
    updateDisplay();
  }
}

function toggleSign() {
  if (currentInput === "Error" || currentInput === "0") return;
  currentInput = currentInput.startsWith("-") ? currentInput.slice(1) : "-" + currentInput;
  updateDisplay();
}

function backspace() {
  if (justEvaluated || currentInput === "Error") {
    currentInput = "0";
    justEvaluated = false;
    updateDisplay();
    return;
  }
  if (currentInput.length <= 1 || (currentInput.length === 2 && currentInput.startsWith("-"))) {
    currentInput = "0";
  } else {
    currentInput = currentInput.slice(0, -1);
  }
  updateDisplay();
}

function clearAll() {
  currentInput = "0";
  expressionTokens = [];
  justEvaluated = false;
  expressionDisplay.textContent = "0";
  lastActionInfo.textContent = "Cleared";
  updateDisplay();
}

// Operator precedence evaluator (* and / before + and -)
function evaluateTokens(tokens) {
  if (tokens.length === 0) return 0;
  const pass1 = [parseFloat(tokens[0])];

  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const nextNum = parseFloat(tokens[i + 1]);
    if (op === "*") {
      pass1[pass1.length - 1] = roundPrecision(pass1[pass1.length - 1] * nextNum);
    } else if (op === "/") {
      if (nextNum === 0) return NaN;
      pass1[pass1.length - 1] = roundPrecision(pass1[pass1.length - 1] / nextNum);
    } else {
      pass1.push(op, nextNum);
    }
  }

  let total = pass1[0];
  for (let i = 1; i < pass1.length; i += 2) {
    const op = pass1[i];
    const nextNum = pass1[i + 1];
    if (op === "+") total = roundPrecision(total + nextNum);
    if (op === "-") total = roundPrecision(total - nextNum);
  }
  return total;
}

function calculateEquals() {
  if (currentInput === "Error") return;
  if (expressionTokens.length === 0) {
    justEvaluated = true;
    return;
  }

  const fullTokens = [...expressionTokens, currentInput];
  const prettyExpr = fullTokens
    .map((tok, idx) => (idx % 2 === 1 ? operatorSymbol(tok) : formatNumberString(tok)))
    .join(" ");

  const numericResult = evaluateTokens(fullTokens);

  if (isNaN(numericResult) || !isFinite(numericResult)) {
    expressionDisplay.textContent = prettyExpr;
    currentInput = "Error";
    expressionTokens = [];
    justEvaluated = true;
    lastActionInfo.textContent = "Division by Zero Blocked";
    updateDisplay();
    return;
  }

  const resultStr = String(numericResult);
  expressionDisplay.textContent = prettyExpr;
  currentInput = resultStr;
  expressionTokens = [];
  justEvaluated = true;
  lastActionInfo.textContent = "Saved to History";

  const hasDecimal = prettyExpr.includes(".") || resultStr.includes(".");
  addHistoryRecord({
    label: hasDecimal ? "Decimal Calculation" : "Arithmetic Operation",
    expression: prettyExpr,
    result: formatNumberString(resultStr),
    rawResult: numericResult,
    category: hasDecimal ? "decimal" : "arithmetic"
  });

  updateDisplay();
}

function addHistoryRecord({ label, expression, result, rawResult, category }) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  historyRecords.unshift({
    id: "live-" + Date.now(),
    label,
    expression,
    result,
    rawResult,
    category,
    timestamp: `Just now, ${timeStr}`
  });

  renderHistory();
}

function renderHistory() {
  const filtered =
    activeFilter === "all"
      ? historyRecords
      : historyRecords.filter((item) => item.category === activeFilter);

  totalCountMetric.textContent = historyRecords.length;
  latestResultMetric.textContent =
    historyRecords.length > 0 ? historyRecords[0].result : "0";

  if (filtered.length === 0) {
    historyList.innerHTML = `<div class="empty-state">No calculation records in this category.</div>`;
    return;
  }

  historyList.innerHTML = filtered
    .map(
      (item) => `
      <div class="history-item" data-result="${item.rawResult}" data-expr="${item.expression}">
        <div class="history-left">
          <div class="history-meta-row">
            <span class="history-tag ${item.category}">${item.category}</span>
            <span class="history-label">${item.label}</span>
            <span class="history-time">• ${item.timestamp}</span>
          </div>
          <div class="history-expr">${item.expression}</div>
        </div>
        <div class="history-right">
          <div class="history-res">= ${item.result}</div>
          <div class="history-reuse">Click to load ↗</div>
        </div>
      </div>
    `
    )
    .join("");
}

// Event Delegation for Keypad
document.querySelector(".keypad").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const val = btn.dataset.value;
  const action = btn.dataset.action;

  if (val !== undefined) {
    if (["+", "-", "*", "/"].includes(val)) {
      chooseOperator(val);
    } else {
      appendDigit(val);
    }
  } else if (action) {
    if (action === "clear-all") clearAll();
    if (action === "backspace") backspace();
    if (action === "percent") applyPercentage();
    if (action === "toggle-sign") toggleSign();
    if (action === "equals") calculateEquals();
  }
});

// Load any history result back into calculator on click
historyList.addEventListener("click", (e) => {
  const item = e.target.closest(".history-item");
  if (!item) return;
  const rawVal = item.dataset.result;
  const expr = item.dataset.expr;
  currentInput = String(rawVal);
  expressionTokens = [];
  justEvaluated = true;
  expressionDisplay.textContent = expr;
  lastActionInfo.textContent = "Loaded from History";
  updateDisplay();
});

// Filter Chips
document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeFilter = chip.dataset.filter;
    renderHistory();
  });
});

// Reset to Fixed Sample Data
document.getElementById("resetDemoBtn").addEventListener("click", () => {
  historyRecords = JSON.parse(JSON.stringify(FIXED_SIMULATED_HISTORY));
  currentInput = "2891.885";
  expressionTokens = [];
  justEvaluated = true;
  expressionDisplay.textContent = "2,450.75 + 18%";
  lastActionInfo.textContent = "Sample Data Restored";
  renderHistory();
  updateDisplay();
});

// Clear History
document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  historyRecords = [];
  renderHistory();
});

// Copy Result to Clipboard
copyResultBtn.addEventListener("click", () => {
  navigator.clipboard?.writeText(currentInput);
  copyLabel.textContent = "Copied!";
  setTimeout(() => {
    copyLabel.textContent = "Copy";
  }, 1400);
});

// Light/Dark Theme Toggle
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
});

// Full Keyboard Support
document.addEventListener("keydown", (e) => {
  const key = e.key;
  if ((key >= "0" && key <= "9") || key === ".") {
    appendDigit(key);
  } else if (["+", "-", "*", "/"].includes(key)) {
    e.preventDefault();
    chooseOperator(key);
  } else if (key === "%") {
    e.preventDefault();
    applyPercentage();
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    calculateEquals();
  } else if (key === "Backspace") {
    backspace();
  } else if (key === "Escape") {
    clearAll();
  }
});

// Initial Boot
renderHistory();
updateDisplay();
