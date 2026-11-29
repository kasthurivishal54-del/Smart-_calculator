const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const historyList = document.getElementById('historyList');
let expression = '';
let justEvaluated = false;
let history = JSON.parse(localStorage.getItem('smartCalcHistory') || '[]');

const operators = ['+', '−', '×', '÷'];
function render() {
  expressionEl.textContent = expression;
  if (!expression) resultEl.textContent = '0';
}
function addValue(value) {
  if (justEvaluated && !operators.includes(value) && value !== '%') expression = '';
  justEvaluated = false;
  const last = expression.slice(-1);
  if (operators.includes(value)) {
    if (!expression && value !== '−') return;
    if (operators.includes(last)) expression = expression.slice(0, -1);
    expression += value;
  } else if (value === '.') {
    const current = expression.split(/[+−×÷%]/).pop();
    if (current.includes('.')) return;
    expression += current ? '.' : '0.';
  } else if (value === '%') {
    if (!/[0-9]$/.test(expression)) return;
    expression += '%';
  } else {
    expression += value;
  }
  render();
}
function calculate(input) {
  if (!input) throw new Error('Enter a calculation');
  let normalized = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  // A percentage is interpreted as a value divided by 100 (e.g. 25% = 0.25).
  normalized = normalized.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  if (!/^[0-9+*/().\-\s]+$/.test(normalized)) throw new Error('Invalid expression');
  const value = Function('"use strict"; return (' + normalized + ')')();
  if (!Number.isFinite(value)) throw new Error('Cannot divide by zero');
  return Number.parseFloat(value.toPrecision(12));
}
function format(value) { return new Intl.NumberFormat('en-US',{maximumFractionDigits:10}).format(value); }
function showError(message) { resultEl.textContent = message; }
function doEquals() {
  try {
    const answer = calculate(expression);
    const original = expression;
    resultEl.textContent = format(answer);
    expressionEl.textContent = original + ' =';
    history.unshift({ expression: original, result: format(answer) });
    history = history.slice(0, 30);
    localStorage.setItem('smartCalcHistory', JSON.stringify(history));
    renderHistory();
    expression = String(answer);
    justEvaluated = true;
  } catch (error) { showError(error.message || 'Invalid calculation'); }
}
function renderHistory() {
  if (!history.length) {
    historyList.innerHTML = '<div class="empty">No calculations yet.<br/>Your history will appear here.</div>';
    return;
  }
  historyList.innerHTML = '';
  history.forEach(item => {
    const row = document.createElement('div');
    row.className = 'history-item';
    const exp = document.createElement('div'); exp.className = 'history-expression'; exp.textContent = item.expression;
    const value = document.createElement('div'); value.className = 'history-result';
    const answer = document.createElement('span'); answer.textContent = '= ' + item.result;
    const reuse = document.createElement('span'); reuse.textContent = 'USE ↗';
    value.append(answer, reuse); row.append(exp, value);
    row.addEventListener('click', () => { expression = item.result.replace(/,/g,''); justEvaluated = true; render(); resultEl.textContent = item.result; });
    historyList.appendChild(row);
  });
}
function clearAll() { expression = ''; justEvaluated = false; render(); }
document.querySelector('.keys').addEventListener('click', event => {
  const button = event.target.closest('button'); if (!button) return;
  const {action, value} = button.dataset;
  if (action === 'clear') clearAll();
  else if (action === 'delete') { expression = expression.slice(0,-1); justEvaluated = false; render(); }
  else if (action === 'equals') doEquals();
  else addValue(value);
});
document.addEventListener('keydown', event => {
  if (/^[0-9.]$/.test(event.key)) addValue(event.key);
  else if (event.key === '+') addValue('+');
  else if (event.key === '-') addValue('−');
  else if (event.key === '*') addValue('×');
  else if (event.key === '/') { event.preventDefault(); addValue('÷'); }
  else if (event.key === '%') addValue('%');
  else if (event.key === 'Enter' || event.key === '=') { event.preventDefault(); doEquals(); }
  else if (event.key === 'Backspace') { expression = expression.slice(0,-1); render(); }
  else if (event.key === 'Escape') clearAll();
});
document.getElementById('clearHistory').addEventListener('click', () => {
  history = []; localStorage.removeItem('smartCalcHistory'); renderHistory();
});
document.getElementById('themeBtn').addEventListener('click', () => document.body.classList.toggle('light'));
render(); renderHistory();
