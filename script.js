const resultDisplay = document.querySelector("#result");
const expressionDisplay = document.querySelector("#expression");
const keypad = document.querySelector(".keypad");

const operatorSymbols = {
  "/": "÷",
  "*": "×",
  "-": "−",
  "+": "+"
};

let currentValue = "0";
let storedValue = null;
let pendingOperator = null;
let awaitingNextValue = false;
let repeatedOperator = null;
let repeatedOperand = null;
let errorMessage = "";

function formatValue(value) {
  if (value === "Error") return value;
  const [whole, fraction] = value.split(".");
  const formattedWhole = Number(whole).toLocaleString("en-US", {
    maximumFractionDigits: 0
  });
  return fraction === undefined ? formattedWhole : `${formattedWhole}.${fraction}`;
}

function render() {
  resultDisplay.textContent = errorMessage || formatValue(currentValue);
  expressionDisplay.textContent = pendingOperator && storedValue !== null
    ? `${formatValue(storedValue)} ${operatorSymbols[pendingOperator]}`
    : "";
  keypad.querySelectorAll(".key-operator").forEach((button) => {
    button.classList.toggle(
      "is-selected",
      button.dataset.value === pendingOperator && !awaitingNextValue
    );
  });
}

function clearAll() {
  currentValue = "0";
  storedValue = null;
  pendingOperator = null;
  awaitingNextValue = false;
  repeatedOperator = null;
  repeatedOperand = null;
  errorMessage = "";
  render();
}

function enterDigit(digit) {
  if (errorMessage) clearAll();
  if (awaitingNextValue) {
    currentValue = digit;
    awaitingNextValue = false;
  } else if (currentValue.replace("-", "").replace(".", "").length < 15) {
    currentValue = currentValue === "0" ? digit : `${currentValue}${digit}`;
  }
  repeatedOperator = null;
  repeatedOperand = null;
  render();
}

function enterDecimal() {
  if (errorMessage) clearAll();
  if (awaitingNextValue) {
    currentValue = "0.";
    awaitingNextValue = false;
  } else if (!currentValue.includes(".")) {
    currentValue += ".";
  }
  repeatedOperator = null;
  repeatedOperand = null;
  render();
}

function calculate(left, operator, right) {
  const first = Number(left);
  const second = Number(right);
  switch (operator) {
    case "+": return first + second;
    case "-": return first - second;
    case "*": return first * second;
    case "/": return second === 0 ? null : first / second;
    default: return first;
  }
}

function setResult(value) {
  if (value === null || !Number.isFinite(value)) {
    errorMessage = value === null ? "Cannot divide by zero" : "Result is too large";
    currentValue = "0";
    storedValue = null;
    pendingOperator = null;
    awaitingNextValue = true;
    repeatedOperator = null;
    repeatedOperand = null;
    return false;
  }
  currentValue = String(Number(value.toPrecision(12)));
  return true;
}

function chooseOperator(operator) {
  if (errorMessage) clearAll();
  if (pendingOperator && !awaitingNextValue) {
    const result = calculate(storedValue, pendingOperator, currentValue);
    if (!setResult(result)) {
      render();
      return;
    }
    storedValue = currentValue;
  } else if (storedValue === null || !pendingOperator) {
    storedValue = currentValue;
  }
  pendingOperator = operator;
  awaitingNextValue = true;
  repeatedOperator = null;
  repeatedOperand = null;
  render();
}

function calculateResult() {
  if (errorMessage) return;
  if (pendingOperator && storedValue !== null) {
    const left = storedValue;
    const right = awaitingNextValue ? storedValue : currentValue;
    const operator = pendingOperator;
    const result = calculate(left, operator, right);
    if (setResult(result)) {
      repeatedOperator = operator;
      repeatedOperand = right;
    }
    storedValue = null;
    pendingOperator = null;
    awaitingNextValue = true;
  } else if (repeatedOperator && repeatedOperand !== null) {
    setResult(calculate(currentValue, repeatedOperator, repeatedOperand));
    awaitingNextValue = true;
  }
  render();
}

function applyAction(action, value) {
  switch (action) {
    case "digit": enterDigit(value); break;
    case "decimal": enterDecimal(); break;
    case "clear": clearAll(); break;
    case "operator": chooseOperator(value); break;
    case "equals": calculateResult(); break;
    case "sign":
      if (!errorMessage && currentValue !== "0") {
        currentValue = currentValue.startsWith("-") ? currentValue.slice(1) : `-${currentValue}`;
        render();
      }
      break;
    case "percent":
      if (!errorMessage) {
        currentValue = String(Number(currentValue) / 100);
        awaitingNextValue = false;
        repeatedOperator = null;
        repeatedOperand = null;
        render();
      }
      break;
    case "delete":
      if (errorMessage) {
        clearAll();
      } else if (!awaitingNextValue) {
        currentValue = currentValue.length > 1
          ? currentValue.slice(0, -1)
          : "0";
        if (currentValue === "-") currentValue = "0";
        render();
      }
      break;
  }
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) applyAction(button.dataset.action, button.dataset.value);
});

document.addEventListener("keydown", (event) => {
  if (/^\d$/.test(event.key)) {
    applyAction("digit", event.key);
  } else if (event.key === "." || event.key === ",") {
    applyAction("decimal");
  } else if (["+", "-", "*", "/"].includes(event.key)) {
    applyAction("operator", event.key);
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    applyAction("equals");
  } else if (event.key === "Backspace") {
    event.preventDefault();
    applyAction("delete");
  } else if (event.key === "Escape" || event.key === "Delete") {
    applyAction("clear");
  } else if (event.key === "%") {
    applyAction("percent");
  }
});

render();
