const leverageSlider = document.getElementById('leverage');
const leverageValue = document.getElementById('leverageValue');
const themeBtn = document.getElementById('toggleTheme');

// 🌓 Тема
function applyTheme(theme) {
  document.body.className = theme;
  localStorage.setItem('theme', theme);
}
themeBtn.addEventListener('click', () => {
  const newTheme = document.body.className === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
});
applyTheme(localStorage.getItem('theme') || 'light');

// 🎚️ Ливъридж
leverageSlider.addEventListener('input', () => {
  leverageValue.textContent = leverageSlider.value + '×';
});

// 🧠 Зареждане на последни стойности
window.addEventListener('load', () => {
  const saved = JSON.parse(localStorage.getItem('calculatorData'));
  if (saved) {
    for (let key in saved) {
      const el = document.getElementById(key);
      if (el) el.value = saved[key];
    }
    leverageValue.textContent = leverageSlider.value + '×';
    calculate();
  }
});

// 📊 Автоматично изчисление
['capital', 'entry', 'stop', 'target', 'leverage', 'positionType', 'currency'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    saveData();
    calculate();
  });
});

// 💾 Запазване на данни
function saveData() {
  const data = {
    capital: document.getElementById('capital').value,
    leverage: document.getElementById('leverage').value,
    entry: document.getElementById('entry').value,
    stop: document.getElementById('stop').value,
    target: document.getElementById('target').value,
    positionType: document.getElementById('positionType').value,
    currency: document.getElementById('currency').value
  };
  localStorage.setItem('calculatorData', JSON.stringify(data));
}

// 💱 Изчисление
async function calculate() {
  const capital = parseFloat(document.getElementById('capital').value);
  const leverage = parseFloat(document.getElementById('leverage').value);
  const entry = parseFloat(document.getElementById('entry').value);
  const stop = parseFloat(document.getElementById('stop').value);
  const target = parseFloat(document.getElementById('target').value);
  const positionType = document.getElementById('positionType').value;
  const currency = document.getElementById('currency').value;

  if (isNaN(capital) || isNaN(leverage) || isNaN(entry) || isNaN(stop) || isNaN(target)) {
    document.getElementById('output').innerHTML = "❌ Моля, попълни всички полета коректно.";
    return;
  }

  let capitalUSD = capital;
  if (currency === 'BGN' || currency === 'EUR') {
    try {
     const res = await fetch(`https://api.frankfurter.app/latest?from=${currency}&to=USD`);
  const data = await res.json();
  const rate = data.rates.USD;
  capitalUSD = capital * rate;
    } catch {
      document.getElementById('output').innerHTML = "⚠️ Неуспешно зареждане на валутен курс.";
      return;
    }
  }

  const positionSize = capitalUSD * leverage;
  let riskPerUnit, rewardPerUnit;

  if (positionType === 'long') {
    riskPerUnit = entry - stop;
    rewardPerUnit = target - entry;
  } else {
    riskPerUnit = stop - entry;
    rewardPerUnit = entry - target;
  }

  const riskAmount = positionSize * (riskPerUnit / entry);
  const rewardAmount = positionSize * (rewardPerUnit / entry);
  const riskPercent = (riskAmount / capitalUSD) * 100;
  const rrRatio = rewardAmount / Math.abs(riskAmount);

  const symbol = currency === 'BGN' ? 'лв' : currency;

  document.getElementById('output').innerHTML = `
    💼 Размер на позицията: <strong>${positionSize.toFixed(2)} USD</strong><br>
    ⚠️ Риск: <strong>${riskAmount.toFixed(2)} USD</strong> (${riskPercent.toFixed(2)}%)<br>
    🎯 Потенциална печалба: <strong>${rewardAmount.toFixed(2)} USD</strong><br>
    📊 Risk/Reward съотношение: <strong>${rrRatio.toFixed(2)}</strong> ${rrRatio >= 2 ? '✅ Добра сделка' : '❌ Рискова сделка'}
  `;
}
