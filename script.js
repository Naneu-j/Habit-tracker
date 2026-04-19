    // ─────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────
const HABITS = [
  { cat: 'Hydration',   icon: '💧', name: '2L Water Intake' },
  { cat: 'Mindset',     icon: '📖', name: '60 Mins Reading' },
  { cat: 'Mindset',     icon: '🎧', name: 'Podcasts' },
  { cat: 'Physical',    icon: '👟', name: '10K Steps' },
  { cat: 'Physical',    icon: '🏋️', name: 'Sleep Schedule' },
  { cat: 'Physical',    icon: '☀️', name: 'Sunlight' },
  { cat: 'Environment', icon: '🏠', name: 'Tidy Room' },
  { cat: 'Self-Care',   icon: '✨', name: 'Self-Grooming' },
  { cat: 'Self-Care',   icon: '🌸', name: 'Skincare*2' },
  { cat: 'Nutrition',   icon: '🥩', name: 'Balanced Diet' },
  { cat: 'Nutrition',   icon: '🥗', name: 'Eat a Fruit' },
];

const MOODS = [
  { icon: '🩷', name: 'Loved' },
  { icon: '😊', name: 'Happy' },
  { icon: '⚡', name: 'Productive' },
  { icon: '😌', name: 'Peaceful' },
  { icon: '🌟', name: 'Confident' },
  { icon: '😔', name: 'Low' },
  { icon: '😤', name: 'Stressed' },
];

let currentYear, currentMonth; // 0-indexed month
let habitData = {}; // key: "habitIdx_day" -> bool
let moodData  = {}; // key: "moodIdx_day"  -> bool
let reflections = {};

const STORAGE_KEY = 'magneticTracker_v2';

// ─────────────────────────────────────────────
// STORAGE
// ─────────────────────────────────────────────
function save() {
  const key = `${currentYear}_${currentMonth}`;
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch(e){}
  stored[key] = { habitData, moodData, reflections };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
}
function load() {
  const key = `${currentYear}_${currentMonth}`;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const d = stored[key] || {};
    habitData = d.habitData || {};
    moodData  = d.moodData  || {};
    reflections = d.reflections || {};
  } catch(e) {
    habitData = {}; moodData = {}; reflections = {};
  }
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
function init() {
  const now = new Date();
  currentYear  = now.getFullYear();
  currentMonth = now.getMonth();
  load();
  render();
}

function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}
function monthName(y, m) {
  return new Date(y, m, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
}
function todayDay() {
  const t = new Date();
  if (t.getFullYear() === currentYear && t.getMonth() === currentMonth) return t.getDate();
  return -1;
}

// ─────────────────────────────────────────────
// RENDER
// ─────────────────────────────────────────────
function render() {
  document.getElementById('monthLabel').textContent = monthName(currentYear, currentMonth);
  renderHabitGrid();
  renderMoodGrid();
  updateRoseBar();
  renderAnalytics();
  renderReflections();
}

function buildDayHeaders(tbodyId_prefix, days, todayD) {
  let html = '';
  for (let d = 1; d <= days; d++) {
    const isToday = d === todayD;
    html += `<th style="${isToday ? 'color:var(--deep-rose);font-weight:600;' : ''}">${d}</th>`;
  }
  html += `<th style="min-width:52px;">✦</th>`;
  return html;
}

function renderHabitGrid() {
  const days  = daysInMonth(currentYear, currentMonth);
  const todayD = todayDay();

  // Header
  const headerRow = document.getElementById('headerRow');
  headerRow.innerHTML = `<th class="habit-name-col">Habit</th>` + buildDayHeaders('habit', days, todayD);

  const tbody = document.getElementById('habitBody');
  let html = '';
  let lastCat = '';

  HABITS.forEach((habit, hi) => {
    if (habit.cat !== lastCat) {
      lastCat = habit.cat;
      html += `<tr class="cat-divider"><td colspan="${days + 2}"><span class="cat-divider-label">${habit.cat}</span></td></tr>`;
    }

    html += `<tr class="habit-row" data-habit="${hi}">`;
    html += `<td class="habit-label">
      <div class="habit-label-inner">
        <div class="habit-icon">${habit.icon}</div>
        <div>
          <span class="habit-cat">${habit.cat}</span>
          <span class="habit-name-text">${habit.name}</span>
        </div>
      </div>
    </td>`;

    let rowCount = 0;
    for (let d = 1; d <= days; d++) {
      const key = `${hi}_${d}`;
      const checked = habitData[key] ? 'checked' : '';
      const isToday = d === todayD;
      if (checked) rowCount++;
      html += `<td class="check-cell ${isToday ? 'today-col' : ''}">
        <input type="checkbox" class="habit-check" id="h_${hi}_${d}" data-hi="${hi}" data-day="${d}" ${checked}>
        <label for="h_${hi}_${d}" class="check-label"></label>
      </td>`;
    }

    const pct = days > 0 ? Math.round((rowCount / days) * 100) : 0;
    html += `<td class="row-score"><span>${pct}%</span></td>`;
    html += `</tr>`;
  });

  tbody.innerHTML = html;
  // Bind checkboxes
  tbody.querySelectorAll('.habit-check').forEach(cb => {
    cb.addEventListener('change', function() {
      const key = `${this.dataset.hi}_${this.dataset.day}`;
      habitData[key] = this.checked;
      save();
      updateRowScore(parseInt(this.dataset.hi), days);
      updateRoseBar();
      updateAnalyticsLive();
    });
  });
}

function updateRowScore(hi, days) {
  let count = 0;
  for (let d = 1; d <= days; d++) { if (habitData[`${hi}_${d}`]) count++; }
  const pct = Math.round((count / days) * 100);
  const row = document.querySelector(`tr[data-habit="${hi}"] .row-score span`);
  if (row) row.textContent = `${pct}%`;
}

function renderMoodGrid() {
  const days  = daysInMonth(currentYear, currentMonth);
  const todayD = todayDay();

  const moodHeaderRow = document.getElementById('moodHeaderRow');
  moodHeaderRow.innerHTML = `<th class="habit-name-col">Feeling</th>` + buildDayHeaders('mood', days, todayD);

  const tbody = document.getElementById('moodBody');
  let html = '';

  MOODS.forEach((mood, mi) => {
    html += `<tr class="habit-row mood-row" data-mood="${mi}">`;
    html += `<td class="habit-label">
      <div class="habit-label-inner">
        <div class="habit-icon">${mood.icon}</div>
        <div>
          <span class="habit-name-text">${mood.name}</span>
        </div>
      </div>
    </td>`;

    for (let d = 1; d <= days; d++) {
      const key = `${mi}_${d}`;
      const checked = moodData[key] ? 'checked' : '';
      const isToday = d === todayD;
      html += `<td class="check-cell ${isToday ? 'today-col' : ''}">
        <input type="checkbox" class="mood-heart" id="m_${mi}_${d}" data-mi="${mi}" data-day="${d}" ${checked}>
        <label for="m_${mi}_${d}" class="mood-label">${mood.icon}</label>
      </td>`;
    }

    html += `<td></td>`;
    html += `</tr>`;
  });

  tbody.innerHTML = html;

  tbody.querySelectorAll('.mood-heart').forEach(cb => {
    cb.addEventListener('change', function() {
      const key = `${this.dataset.mi}_${this.dataset.day}`;
      moodData[key] = this.checked;
      save();
      renderMoodSummary();
    });
  });
}

// ─────────────────────────────────────────────
// ROSE BAR
// ─────────────────────────────────────────────
function updateRoseBar() {
  const days = daysInMonth(currentYear, currentMonth);
  const total = HABITS.length * days;
  let checked = 0;
  for (let hi = 0; hi < HABITS.length; hi++) {
    for (let d = 1; d <= days; d++) {
      if (habitData[`${hi}_${d}`]) checked++;
    }
  }
  const pct = total > 0 ? Math.round((checked / total) * 100) : 0;

  document.getElementById('rosePercent').innerHTML = `${pct}<span>%</span>`;
  const fill = document.getElementById('roseFill');
  fill.style.width = `${pct}%`;

  let bloom = '🌱';
  if (pct >= 20) bloom = '🌿';
  if (pct >= 40) bloom = '🌷';
  if (pct >= 65) bloom = '🌸';
  if (pct >= 85) bloom = '🌹';
  fill.setAttribute('data-bloom', bloom);
}

// ─────────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────────
function getDailyScores() {
  const days = daysInMonth(currentYear, currentMonth);
  const scores = [];
  for (let d = 1; d <= days; d++) {
    let count = 0;
    for (let hi = 0; hi < HABITS.length; hi++) {
      if (habitData[`${hi}_${d}`]) count++;
    }
    scores.push(Math.round((count / HABITS.length) * 100));
  }
  return scores;
}

function renderAnalytics() {
  const days = daysInMonth(currentYear, currentMonth);
  const scores = getDailyScores();

  // overall
  const overall = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;

  // ring
  const circumference = 314;
  const offset = circumference - (overall / 100) * circumference;
  document.getElementById('ringCircle').style.strokeDashoffset = offset;
  document.getElementById('ringPctText').textContent = `${overall}%`;

  // streaks
  let longest = 0, current = 0, tmp = 0;
  let daysTracked = 0, perfect = 0;
  for (let i = 0; i < days; i++) {
    if (scores[i] > 0) daysTracked++;
    if (scores[i] === 100) { perfect++; tmp++; longest = Math.max(longest, tmp); }
    else tmp = 0;
  }
  // current (from end backwards)
  for (let i = days - 1; i >= 0; i--) {
    if (scores[i] === 100) current++;
    else break;
  }
  document.getElementById('longestStreak').textContent = `${longest} days`;
  document.getElementById('currentStreak').textContent = `${current} days`;
  document.getElementById('daysTracked').textContent = daysTracked;
  document.getElementById('perfectDays').textContent = perfect;
  document.getElementById('consistencyPct').textContent = daysTracked > 0 ? `${Math.round((daysTracked/days)*100)}%` : '0%';

  // magnetic status
  let status = 'Awakening', badge = 'SEED', titleText = 'Just Beginning';
  if (overall >= 30) { status = 'Growing'; badge = 'RISING'; titleText = 'Rising'; }
  if (overall >= 55) { status = 'Magnetic'; badge = 'MAGNETIC'; titleText = 'Magnetic'; }
  if (overall >= 75) { status = 'Radiant'; badge = 'RADIANT'; titleText = 'Radiant'; }
  if (overall >= 90) { status = 'Peak Magnetic'; badge = '✦ PEAK ✦'; titleText = 'Peak Magnetic'; }
  document.getElementById('magneticStatus').textContent = status;
  document.getElementById('magBadge').textContent = badge;
  document.getElementById('magTitle').textContent = titleText;

  // chart
  renderChart(scores);
  renderMoodSummary();
}

function updateAnalyticsLive() {
  // lightweight update without full re-render
  renderAnalytics();
}

function renderChart(scores) {
  const svg = document.getElementById('progressChart');
  const W = svg.clientWidth || 600;
  const H = 140;
  const padL = 30, padR = 20, padT = 10, padB = 25;
  const cW = W - padL - padR;
  const cH = H - padT - padB;

  const days = scores.length;
  const xStep = days > 1 ? cW / (days - 1) : cW;

  const pts = scores.map((s, i) => ({
    x: padL + i * xStep,
    y: padT + cH - (s / 100) * cH
  }));

  // path
  const linePath = pts.map((p,i)=> (i===0?`M`:`L`) + `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const fillPath = linePath + ` L${pts[pts.length-1].x},${padT+cH} L${pts[0].x},${padT+cH} Z`;

  // axis labels
  const labelStep = Math.ceil(days / 6);
  let labelsHtml = '';
  for (let i = 0; i < days; i += labelStep) {
    labelsHtml += `<text class="chart-tick" x="${padL + i*xStep}" y="${padT+cH+16}" text-anchor="middle">${i+1}</text>`;
  }
  // y labels
  [0,50,100].forEach(v => {
    const y = padT + cH - (v/100)*cH;
    labelsHtml += `<text class="chart-tick" x="${padL-6}" y="${y+4}" text-anchor="end">${v}</text>`;
    labelsHtml += `<line class="chart-axis" x1="${padL}" y1="${y}" x2="${padL+cW}" y2="${y}" stroke-dasharray="3,4"/>`;
  });

  // dots
  const dotsHtml = pts.map((p,i)=>
    `<circle class="chart-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3"
      data-day="${i+1}" data-score="${scores[i]}"/>`
  ).join('');

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <defs>
      <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e8a0a8" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#f5c6cc" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${labelsHtml}
    <path class="chart-fill" d="${fillPath}"/>
    <path class="chart-line" d="${linePath}"/>
    ${dotsHtml}
  `;

  // tooltip
  const tooltip = document.getElementById('chartTooltip');
  svg.querySelectorAll('.chart-dot').forEach(dot => {
    dot.addEventListener('mouseenter', function(e) {
      tooltip.textContent = `Day ${this.dataset.day}: ${this.dataset.score}%`;
      tooltip.style.opacity = '1';
      const rect = svg.getBoundingClientRect();
      tooltip.style.left = (e.clientX - rect.left + 10) + 'px';
      tooltip.style.top  = (e.clientY - rect.top  - 30) + 'px';
    });
    dot.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
  });
}

function renderMoodSummary() {
  const days = daysInMonth(currentYear, currentMonth);
  const counts = MOODS.map((m, mi) => {
    let c = 0;
    for (let d = 1; d <= days; d++) { if (moodData[`${mi}_${d}`]) c++; }
    return { ...m, count: c };
  }).filter(m => m.count > 0).sort((a,b) => b.count - a.count);

  const container = document.getElementById('moodSummary');
  if (!container) return;
  if (counts.length === 0) {
    container.innerHTML = `<span style="font-size:12px;color:var(--text-light);font-style:italic;">No moods logged yet for this month.</span>`;
    return;
  }
  container.innerHTML = counts.map(m =>
    `<div class="mood-chip">${m.icon} ${m.name} <span class="mood-chip-count">${m.count}</span></div>`
  ).join('');
}
// ─────────────────────────────────────────────
// REFLECTIONS
// ─────────────────────────────────────────────
function renderReflections() {
  ['refl1','refl2','refl3','refl4'].forEach((id,i) => {
    const el = document.getElementById(id);
    if (el) {
      el.value = reflections[id] || '';
      el.addEventListener('input', function() {
        reflections[id] = this.value;
        save();
      });
    }
  });
}

// ─────────────────────────────────────────────
// TABS
// ─────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    this.classList.add('active');
    document.getElementById(`panel-${this.dataset.tab}`).classList.add('active');
    if (this.dataset.tab === 'analytics') {
      setTimeout(() => renderAnalytics(), 50);
    }
  });
});

// ─────────────────────────────────────────────
// MONTH NAV
// ─────────────────────────────────────────────
document.getElementById('prevMonth').addEventListener('click', () => {
  if (currentMonth === 0) { currentMonth = 11; currentYear--; }
  else currentMonth--;
  load(); render();
});
document.getElementById('nextMonth').addEventListener('click', () => {
  if (currentMonth === 11) { currentMonth = 0; currentYear++; }
  else currentMonth++;
  load(); render();
});

// ─────────────────────────────────────────────
// RESIZE chart
// ─────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (document.getElementById('panel-analytics').classList.contains('active')) {
    renderChart(getDailyScores());
  }
});

// ─────────────────────────────────────────────
// START
// ─────────────────────────────────────────────
init();