const display = document.querySelector("#display");
const expression = document.querySelector("#expression");
const keys = document.querySelector(".keys");

let current = "0";
let stored = null;
let operator = null;
let waitingForOperand = false;
let justCalculated = false;

function render() {
  display.textContent = current;
}

function clear() {
  current = "0";
  stored = null;
  operator = null;
  waitingForOperand = false;
  justCalculated = false;
  expression.textContent = "";
  render();
}

function inputNumber(number) {
  if (waitingForOperand || justCalculated) {
    current = number;
    waitingForOperand = false;
    justCalculated = false;
  } else {
    current = current === "0" ? number : current + number;
  }
  render();
}

function inputDecimal() {
  if (waitingForOperand || justCalculated) {
    current = "0.";
    waitingForOperand = false;
    justCalculated = false;
  } else if (!current.includes(".")) {
    current += ".";
  }
  render();
}

function calculate(a, b, op) {
  switch (op) {
    case "+": return a + b;
    case "−": return a - b;
    case "×": return a * b;
    case "÷": return b === 0 ? null : a / b;
    default: return b;
  }
}

function formatResult(value) {
  if (!Number.isFinite(value)) return "Error";
  return String(Number.parseFloat(value.toPrecision(12)));
}

function chooseOperator(nextOperator) {
  const inputValue = Number(current);
  if (operator && !waitingForOperand) {
    const result = calculate(stored, inputValue, operator);
    current = result === null ? "Error" : formatResult(result);
    if (current === "Error") {
      stored = null;
      operator = null;
      expression.textContent = "Cannot divide by zero";
      render();
      return;
    }
    stored = Number(current);
  } else {
    stored = inputValue;
  }
  operator = nextOperator;
  waitingForOperand = true;
  justCalculated = false;
  expression.textContent = `${formatResult(stored)} ${operator}`;
  render();
}

function equals() {
  if (!operator || stored === null || current === "Error") return;
  const first = stored;
  const second = Number(current);
  const op = operator;
  const result = calculate(first, second, op);
  expression.textContent = `${formatResult(first)} ${op} ${formatResult(second)} =`;
  current = result === null ? "Error" : formatResult(result);
  if (result === null) expression.textContent = "Cannot divide by zero";
  stored = null;
  operator = null;
  waitingForOperand = true;
  justCalculated = true;
  render();
}

function performAction(action) {
  switch (action) {
    case "clear": clear(); break;
    case "decimal": inputDecimal(); break;
    case "equals": equals(); break;
    case "backspace":
      if (!waitingForOperand && !justCalculated && current !== "Error") {
        current = current.length > 1 ? current.slice(0, -1) : "0";
        if (current === "-") current = "0";
        render();
      }
      break;
    case "sign":
      if (current !== "0" && current !== "Error") {
        current = current.startsWith("-") ? current.slice(1) : "-" + current;
        render();
      }
      break;
    case "percent":
      if (current !== "Error") {
        current = formatResult(Number(current) / 100);
        render();
      }
      break;
  }
}

keys.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.number !== undefined) inputNumber(button.dataset.number);
  else if (button.dataset.operator) chooseOperator(button.dataset.operator);
  else if (button.dataset.action) performAction(button.dataset.action);
});

document.addEventListener("keydown", (event) => {
  const { key } = event;
  if (/^[0-9]$/.test(key)) inputNumber(key);
  else if (key === ".") inputDecimal();
  else if (key === "Enter" || key === "=") { event.preventDefault(); equals(); }
  else if (key === "Backspace") performAction("backspace");
  else if (key === "Escape") clear();
  else if (key === "+") chooseOperator("+");
  else if (key === "-") chooseOperator("−");
  else if (key === "*") chooseOperator("×");
  else if (key === "/") { event.preventDefault(); chooseOperator("÷"); }
  else if (key === "%") performAction("percent");
});

render();
