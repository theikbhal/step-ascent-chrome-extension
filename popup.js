// --- Storage Helper ---
const storage = {
  get: (keys, callback) => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(keys, callback);
    } else {
      const res = {};
      if (Array.isArray(keys)) {
        keys.forEach(k => {
          const val = localStorage.getItem(k);
          res[k] = val ? JSON.parse(val) : undefined;
        });
      } else if (typeof keys === 'object') {
        Object.keys(keys).forEach(k => {
          const val = localStorage.getItem(k);
          res[k] = val ? JSON.parse(val) : keys[k];
        });
      } else {
        const val = localStorage.getItem(keys);
        res[keys] = val ? JSON.parse(val) : undefined;
      }
      callback(res);
    }
  },
  set: (data, callback) => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set(data, callback);
    } else {
      Object.keys(data).forEach(k => {
        localStorage.setItem(k, JSON.stringify(data[k]));
      });
      if (callback) callback();
    }
  },
  clear: (callback) => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.clear(callback);
    } else {
      localStorage.clear();
      if (callback) callback();
    }
  }
};

// --- Quotes List ---
const MOTIVATIONAL_QUOTES = [
  { text: "The Prophet (peace be upon him) used to walk at a brisk pace, as if descending a slope. Prepare your body for the physical worship of Ramadan.", source: "Sunnah Walking Insight" },
  { text: "Walking prepares your cardiovascular endurance for long Qiyam-ul-layl (night prayers) and Taraweeh during the holy month.", source: "Ramadan Fitness Prep" },
  { text: "A strong believer is better and more beloved to Allah than a weak believer, while there is good in both.", source: "Sahih Muslim" },
  { text: "Walking 10,000+ steps daily boosts mental focus, lowers stress, and increases spiritual mindfulness during daily tasks.", source: "Modern Health Science" },
  { text: "Your health is a trust (Amanah) from Allah. Cultivate discipline in your feet to carry you to places of worship.", source: "Spiritual Reflection" },
  { text: "A journey of a thousand miles begins with a single step. Escalate your steps gradually to avoid injuries and build lasting habits.", source: "Wise Proverb" },
  { text: "Every footstep you take towards the mosque or in the service of others is recorded as a charity.", source: "Sunnah Guidance" },
  { text: "Consistency is key. The deeds most loved by Allah are those done regularly, even if they are small.", source: "Sahih Al-Bukhari" }
];

// --- Level System ---
const LEVELS = [
  { level: 1, name: "Stroller 🌱", minXp: 0 },
  { level: 2, name: "Daily Walker 🚶‍♂️", minXp: 10000 },
  { level: 3, name: "Active Strider 📈", minXp: 30000 },
  { level: 4, name: "Endurance Builder ⛰️", minXp: 60000 },
  { level: 5, name: "Milestone Pacer 🏁", minXp: 100000 },
  { level: 6, name: "Peak Hiker 🧗", minXp: 150000 },
  { level: 7, name: "Habit Champion 🏆", minXp: 210000 },
  { level: 8, name: "Ramadan Crusader 🌙", minXp: 280000 },
  { level: 9, name: "Sunnah Walking Master ✨", minXp: 360000 },
  { level: 10, name: "Ramadan Elite Athlete 👑", minXp: 450000 }
];

// --- Default Settings ---
const DEFAULT_SETTINGS = {
  startDate: "2026-05-19",
  targetDate: "2026-06-18", // Ramadan start date prep
  startSteps: 1100,
  endSteps: 12000,
  targetCurve: "linear", // linear escalation vs. fixed target
  notificationsEnabled: true,
  notificationFrequency: "daily",
  notificationTimes: ["10:00", "14:00", "20:00"]
};

// --- App State ---
let appState = {
  settings: { ...DEFAULT_SETTINGS },
  logs: {}, // Format: { "YYYY-MM-DD": steps }
  notes: {}, // Format: { "YYYY-MM-DD": noteText }
  confirmations: {}, // Format: { "YYYY-MM-DD": true/false }
  onboardingCompleted: false,
  selectedCalendarDate: ""
};

// Current Active Month for Calendar view
let calendarYear = 2026;
let calendarMonth = 4; // 0-indexed (May = 4)

// --- Helper Functions ---
function getTodayString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateDisplay(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

// Calculate target steps for a given date
function getTargetForDate(dateStr, settings) {
  if (settings.targetCurve === "fixed") {
    return settings.endSteps;
  }
  
  const start = new Date(settings.startDate);
  const target = new Date(settings.targetDate);
  const current = new Date(dateStr);

  start.setHours(0,0,0,0);
  target.setHours(0,0,0,0);
  current.setHours(0,0,0,0);

  if (current <= start) return settings.startSteps;
  if (current >= target) return settings.endSteps;

  const totalDays = Math.ceil((target - start) / (1000 * 60 * 60 * 24));
  const elapsedDays = Math.ceil((current - start) / (1000 * 60 * 60 * 24));

  if (totalDays <= 0) return settings.endSteps;

  const stepDiff = settings.endSteps - settings.startSteps;
  const ratio = elapsedDays / totalDays;
  return settings.startSteps + Math.round(ratio * stepDiff);
}

// Checks if a day's target was completed (either steps logged >= target, or manual confirmation is set)
function isDayCompleted(dateStr, logs, settings, confirmations) {
  const steps = logs[dateStr] || 0;
  const target = getTargetForDate(dateStr, settings);
  const manuallyConfirmed = confirmations && confirmations[dateStr] === true;
  return (steps >= target) || manuallyConfirmed;
}

// Get Days countdown
function getDaysDifference(d1Str, d2Str) {
  const d1 = new Date(d1Str);
  const d2 = new Date(d2Str);
  d1.setHours(0,0,0,0);
  d2.setHours(0,0,0,0);
  const diffTime = d2 - d1;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Calculate Streaks
function calculateStreaks(logs, settings, confirmations) {
  const today = getTodayString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  let currentStreak = 0;
  let maxStreak = 0;
  let tempStreak = 0;

  // Gather all logged days, sort chronologically
  const loggedDates = Object.keys(logs).sort();

  if (loggedDates.length === 0) {
    return { current: 0, max: 0 };
  }

  // Find min and max dates logged to iterate
  const firstDate = new Date(loggedDates[0]);
  const lastDate = new Date(); // iterate up to today
  
  let iter = new Date(firstDate);
  while (iter <= lastDate) {
    const iterStr = iter.toISOString().split('T')[0];
    
    if (isDayCompleted(iterStr, logs, settings, confirmations)) {
      tempStreak++;
      if (tempStreak > maxStreak) {
        maxStreak = tempStreak;
      }
    } else {
      tempStreak = 0;
    }

    iter.setDate(iter.getDate() + 1);
  }

  // Calculate current active streak (must include today or yesterday to still be "active")
  let activeStreak = 0;
  let checkDate = new Date(); // Start checking from today backwards
  
  while (true) {
    const checkStr = checkDate.toISOString().split('T')[0];

    if (isDayCompleted(checkStr, logs, settings, confirmations)) {
      activeStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      if (checkStr === today) {
        checkDate.setDate(checkDate.getDate() - 1);
        continue;
      }
      break;
    }
  }

  return {
    current: activeStreak,
    max: maxStreak
  };
}

// Calculate level and XP
function getLevelInfo(totalXp) {
  let activeLevel = LEVELS[0];
  let nextLevel = LEVELS[1];

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXp >= LEVELS[i].minXp) {
      activeLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1] || null;
      break;
    }
  }

  return { activeLevel, nextLevel };
}

// Evaluate Badge Unlocks
function evaluateBadges(logs, settings, streaks) {
  const badges = [
    { id: "first-step", name: "First Step 🚶‍♂️", req: "Log steps once", unlocked: false, icon: "🚶‍♂️" },
    { id: "1100-club", name: "1100 Club ⛰️", req: "Reach 1,100 steps", unlocked: false, icon: "⛰️" },
    { id: "stepping-up", name: "Stepping Up 📈", req: "3-day streak", unlocked: false, icon: "📈" },
    { id: "halfway", name: "Halfway Mark 🌗", req: "Log 6,000 steps in a day", unlocked: false, icon: "🌗" },
    { id: "10k-warrior", name: "10K Warrior 👑", req: "Log 10,000 steps in a day", unlocked: false, icon: "👑" },
    { id: "ramadan-ready", name: "Ramadan Ready 🌙", req: "Log 12,000 steps in a day", unlocked: false, icon: "🌙" }
  ];

  const loggedDays = Object.values(logs);
  const maxDaySteps = loggedDays.length > 0 ? Math.max(...loggedDays) : 0;

  badges[0].unlocked = loggedDays.length > 0 && loggedDays.some(s => s > 0);
  badges[1].unlocked = maxDaySteps >= 1100;
  badges[2].unlocked = streaks.max >= 3;
  badges[3].unlocked = maxDaySteps >= 6000;
  badges[4].unlocked = maxDaySteps >= 10000;
  badges[5].unlocked = maxDaySteps >= 12000;

  return badges;
}

// --- App Initialization & Data Synchronization ---
function loadData() {
  storage.get({
    settings: DEFAULT_SETTINGS,
    logs: {},
    notes: {},
    confirmations: {},
    onboardingCompleted: false
  }, (result) => {
    appState.settings = { ...DEFAULT_SETTINGS, ...result.settings };
    appState.logs = result.logs || {};
    appState.notes = result.notes || {};
    appState.confirmations = result.confirmations || {};
    appState.onboardingCompleted = result.onboardingCompleted || false;

    // Ensure dates are parsed to sync calendar's active view
    const today = new Date();
    calendarYear = today.getFullYear();
    calendarMonth = today.getMonth();

    // Populate Settings UI values
    document.getElementById('setting-start-date').value = appState.settings.startDate;
    document.getElementById('setting-end-date').value = appState.settings.targetDate;
    document.getElementById('setting-start-steps').value = appState.settings.startSteps;
    document.getElementById('setting-end-steps').value = appState.settings.endSteps;
    document.getElementById('setting-target-curve').value = appState.settings.targetCurve || "linear";
    
    document.getElementById('setting-notif-enabled').checked = appState.settings.notificationsEnabled !== false;
    document.getElementById('setting-notif-freq').value = appState.settings.notificationFrequency || "daily";

    const times = appState.settings.notificationTimes || ["10:00", "14:00", "20:00"];
    document.getElementById('setting-notif-time-1').value = times[0] || "10:00";
    document.getElementById('setting-notif-time-2').value = times[1] || "14:00";
    document.getElementById('setting-notif-time-3').value = times[2] || "20:00";

    const todayStr = getTodayString();
    if (appState.settings.startDate > todayStr) {
      // If we haven't started yet, set calendar to the start date month
      const startD = new Date(appState.settings.startDate);
      calendarYear = startD.getFullYear();
      calendarMonth = startD.getMonth();
    }

    // Populate Today's Log inputs
    document.getElementById('confirm-complete-today').checked = appState.confirmations[todayStr] === true;
    document.getElementById('today-note-input').value = appState.notes[todayStr] || "";

    // Setup onboarding overlays
    setupOnboarding();

    // Refresh UI
    updateUI();
  });
}

function saveData(callback) {
  storage.set({
    settings: appState.settings,
    logs: appState.logs,
    notes: appState.notes,
    confirmations: appState.confirmations,
    onboardingCompleted: appState.onboardingCompleted
  }, () => {
    if (callback) callback();
    updateUI();
  });
}

// --- UI Rendering ---
function updateUI() {
  const todayStr = getTodayString();
  const todaySteps = appState.logs[todayStr] || 0;
  const todayTarget = getTargetForDate(todayStr, appState.settings);
  const isCompleted = isDayCompleted(todayStr, appState.logs, appState.settings, appState.confirmations);
  
  // 1. Update Today Progress Ring
  const percentage = todayTarget > 0 ? Math.min(100, Math.round((todaySteps / todayTarget) * 100)) : 0;
  const displayPercentage = isCompleted ? Math.max(100, percentage) : percentage;
  document.getElementById('today-percentage').textContent = `${displayPercentage}%`;
  document.getElementById('today-fraction').textContent = `${todaySteps.toLocaleString()} / ${todayTarget.toLocaleString()}`;
  
  const ring = document.getElementById('today-progress-ring');
  const progressColor = isCompleted ? "#52c41a" : "#1677ff";
  const displayRingPercent = isCompleted ? 100 : percentage;
  ring.style.background = `conic-gradient(${progressColor} ${displayRingPercent}%, #f0f0f0 ${displayRingPercent}%)`;

  // 2. Update Streak & Mini Targets
  const streaks = calculateStreaks(appState.logs, appState.settings, appState.confirmations);
  document.getElementById('streak-display').textContent = `🔥 ${streaks.current}`;
  document.getElementById('today-target-display').textContent = todayTarget.toLocaleString();

  // 3. Today Nudge Message
  const nudge = document.getElementById('today-nudge');
  if (isCompleted) {
    nudge.className = "nudge-banner success-banner";
    nudge.style.backgroundColor = "#f6ffed";
    nudge.style.borderColor = "#b7eb8f";
    nudge.style.color = "#389e0d";
    if (appState.confirmations[todayStr] === true) {
      nudge.innerHTML = `✨ <strong>Goal Completed!</strong> Manually confirmed completion for today. Let's keep climbing!`;
    } else {
      nudge.innerHTML = `✨ <strong>Goal Completed!</strong> Mashallah, you reached today's target of ${todayTarget.toLocaleString()} steps. Keep it up!`;
    }
  } else {
    nudge.className = "nudge-banner info-banner";
    nudge.style.backgroundColor = "#e6f4ff";
    nudge.style.borderColor = "#91caee";
    nudge.style.color = "#0958d9";
    const remaining = todayTarget - todaySteps;
    nudge.innerHTML = `🚶‍♂️ <strong>${remaining.toLocaleString()} steps to go</strong> to hit today's progressive target. Ready to level up?`;
  }

  // 4. Update Stats & Countdown (Encourage Tab)
  const daysToRamadan = getDaysDifference(todayStr, appState.settings.targetDate);
  const countdownEl = document.getElementById('ramadan-countdown');
  if (daysToRamadan > 0) {
    countdownEl.textContent = `${daysToRamadan} Days`;
  } else if (daysToRamadan === 0) {
    countdownEl.textContent = "Ramadan Starts Today!";
  } else {
    countdownEl.textContent = `Ramadan Started`;
  }
  document.getElementById('ramadan-date-subtext').textContent = `Target Date: ${formatDateDisplay(appState.settings.targetDate)}`;

  // Calculate General Performance Stats
  const loggedEntries = Object.keys(appState.logs);
  const totalSteps = Object.values(appState.logs).reduce((a, b) => a + b, 0);
  const avgSteps = loggedEntries.length > 0 ? Math.round(totalSteps / loggedEntries.length) : 0;
  const totalDistanceKm = (totalSteps * 0.00075).toFixed(1);
  const totalCalories = Math.round(totalSteps * 0.04);

  document.getElementById('stats-total-steps').textContent = totalSteps.toLocaleString();
  document.getElementById('stats-avg-steps').textContent = avgSteps.toLocaleString();
  document.getElementById('stats-total-dist').textContent = `${totalDistanceKm} km`;
  document.getElementById('stats-total-cal').textContent = `${totalCalories} kcal`;

  // 5. Update Gamification Tab
  const { activeLevel, nextLevel } = getLevelInfo(totalSteps);
  document.getElementById('gamify-level-name').textContent = activeLevel.name;
  
  const xpBar = document.getElementById('gamify-xp-bar');
  const xpDisplay = document.getElementById('gamify-xp-display');
  
  if (nextLevel) {
    const levelRange = nextLevel.minXp - activeLevel.minXp;
    const levelXp = totalSteps - activeLevel.minXp;
    const levelPercent = Math.min(100, Math.round((levelXp / levelRange) * 100));
    xpBar.style.width = `${levelPercent}%`;
    xpDisplay.textContent = `${totalSteps.toLocaleString()} / ${nextLevel.minXp.toLocaleString()} XP (1 XP per step)`;
  } else {
    xpBar.style.width = "100%";
    xpBar.style.backgroundColor = "#52c41a"; // green for max level
    xpDisplay.textContent = `${totalSteps.toLocaleString()} XP (Max Level reached!)`;
  }

  // Render Badges Grid
  const badges = evaluateBadges(appState.logs, appState.settings, streaks);
  const badgesGrid = document.getElementById('badges-grid');
  badgesGrid.innerHTML = "";
  badges.forEach(b => {
    const item = document.createElement('div');
    item.className = `badge-item ${b.unlocked ? 'unlocked' : ''}`;
    item.title = b.req;
    item.innerHTML = `
      <span class="badge-icon">${b.icon}</span>
      <span class="badge-name">${b.name}</span>
      <span class="badge-req">${b.unlocked ? 'Unlocked' : b.req}</span>
    `;
    badgesGrid.appendChild(item);
  });

  // Render Progression Roadmap
  renderRoadmap();

  // Render Calendar Grid
  renderCalendar();
}

// Render the steps target escalation list
function renderRoadmap() {
  const listEl = document.getElementById('roadmap-list');
  listEl.innerHTML = "";

  const start = new Date(appState.settings.startDate);
  const target = new Date(appState.settings.targetDate);
  start.setHours(0,0,0,0);
  target.setHours(0,0,0,0);

  const diffTime = target - start;
  const daysTotal = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const todayStr = getTodayString();

  if (daysTotal <= 0 || daysTotal > 100) {
    listEl.innerHTML = "<div style='padding: 12px; text-align: center; color: #8c8c8c;'>Log days to view progression timeline.</div>";
    return;
  }

  for (let i = 0; i <= daysTotal; i++) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);
    const dateStr = current.toISOString().split('T')[0];
    const dailyTarget = getTargetForDate(dateStr, appState.settings);
    const logged = appState.logs[dateStr] || 0;
    const completed = isDayCompleted(dateStr, appState.logs, appState.settings, appState.confirmations);

    const item = document.createElement('div');
    let itemClass = "roadmap-item";
    if (completed) {
      itemClass += " completed";
    } else if (dateStr === todayStr) {
      itemClass += " current";
    }
    item.className = itemClass;

    item.innerHTML = `
      <span class="roadmap-day">${formatDateDisplay(dateStr)} ${dateStr === todayStr ? ' (Today)' : ''}</span>
      <span class="roadmap-target">${logged.toLocaleString()} / ${dailyTarget.toLocaleString()} steps</span>
    `;
    listEl.appendChild(item);
  }

  // Scroll to 'current' roadmap item if exists
  setTimeout(() => {
    const currentItem = listEl.querySelector('.roadmap-item.current');
    if (currentItem) {
      currentItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, 100);
}

// Render monthly calendar grid
function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = "";

  const monthYearLabel = document.getElementById('cal-month-year');
  const tempDate = new Date(calendarYear, calendarMonth, 1);
  monthYearLabel.textContent = tempDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  // Get first day of the month (0 = Sun, 6 = Sat)
  const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay();
  // Get number of days in the month
  const numDays = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  // Append empty items for offsetting first week
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = "calendar-day empty-day";
    grid.appendChild(emptyCell);
  }

  const todayStr = getTodayString();

  for (let d = 1; d <= numDays; d++) {
    const current = new Date(calendarYear, calendarMonth, d);
    const monthPart = String(calendarMonth + 1).padStart(2, '0');
    const dayPart = String(d).padStart(2, '0');
    const dateStr = `${calendarYear}-${monthPart}-${dayPart}`;

    const cell = document.createElement('div');
    cell.dataset.date = dateStr;

    const steps = appState.logs[dateStr] || 0;
    const target = getTargetForDate(dateStr, appState.settings);
    const isToday = dateStr === todayStr;
    const completed = isDayCompleted(dateStr, appState.logs, appState.settings, appState.confirmations);
    const hasNote = appState.notes && appState.notes[dateStr];

    let cellClass = "calendar-day";

    if (isToday) {
      cellClass += " today";
    }

    // Determine color codes
    if (steps > 0 || completed) {
      if (completed) {
        cellClass += " met";
      } else {
        cellClass += " partial";
      }
    } else {
      // If date is in the past (before today) and within start/target settings, mark missed
      const start = new Date(appState.settings.startDate);
      const today = new Date(todayStr);
      
      start.setHours(0,0,0,0);
      today.setHours(0,0,0,0);
      current.setHours(0,0,0,0);

      if (current < today && current >= start) {
        cellClass += " missed";
      } else {
        cellClass += " no-data";
      }
    }

    if (hasNote) {
      cellClass += " has-note";
    }

    cell.className = cellClass;
    cell.textContent = d;

    // Attach click handler to log steps for this date
    cell.addEventListener('click', () => {
      openCalendarLogEditor(dateStr);
    });

    grid.appendChild(cell);
  }
}

function openCalendarLogEditor(dateStr) {
  appState.selectedCalendarDate = dateStr;
  const editorCard = document.getElementById('calendar-edit-card');
  const label = document.getElementById('edit-log-date');
  const input = document.getElementById('edit-steps-input');
  const confirmCheck = document.getElementById('edit-confirm-complete');
  const noteInput = document.getElementById('edit-note-input');

  label.innerHTML = `Steps logged for <strong>${formatDateDisplay(dateStr)}</strong> (Target: ${getTargetForDate(dateStr, appState.settings).toLocaleString()} steps)`;
  input.value = appState.logs[dateStr] || "";
  confirmCheck.checked = appState.confirmations[dateStr] === true;
  noteInput.value = appState.notes[dateStr] || "";
  editorCard.classList.remove('hidden');
  input.focus();
}

// Rotate quotes randomly on tabs display
function rotateQuote() {
  const idx = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length);
  const q = MOTIVATIONAL_QUOTES[idx];
  document.getElementById('quote-display').textContent = q.text;
  document.getElementById('quote-source').textContent = q.source;
}

// Setup Onboarding Wizard Slides
let currentOnboardingSlide = 0;
function setupOnboarding() {
  const overlay = document.getElementById('onboarding-overlay');
  const prevBtn = document.getElementById('onboarding-prev-btn');
  const nextBtn = document.getElementById('onboarding-next-btn');
  const slides = document.querySelectorAll('.onboarding-slide');
  const dots = document.querySelectorAll('.onboarding-dot');

  function showSlide(idx) {
    slides.forEach((slide, sIdx) => {
      slide.classList.toggle('active', sIdx === idx);
    });
    dots.forEach((dot, dIdx) => {
      dot.classList.toggle('active', dIdx === idx);
    });
    prevBtn.disabled = idx === 0;
    
    if (idx === slides.length - 1) {
      nextBtn.textContent = "Let's Begin";
    } else {
      nextBtn.textContent = "Next";
    }
    currentOnboardingSlide = idx;
  }

  // Remove duplicate event listeners if any (simple reset of nodes if necessary, but in popup they run once)
  prevBtn.replaceWith(prevBtn.cloneNode(true));
  nextBtn.replaceWith(nextBtn.cloneNode(true));

  const newPrevBtn = document.getElementById('onboarding-prev-btn');
  const newNextBtn = document.getElementById('onboarding-next-btn');

  newPrevBtn.addEventListener('click', () => {
    if (currentOnboardingSlide > 0) {
      showSlide(currentOnboardingSlide - 1);
    }
  });

  newNextBtn.addEventListener('click', () => {
    if (currentOnboardingSlide < slides.length - 1) {
      showSlide(currentOnboardingSlide + 1);
    } else {
      // Completed onboarding!
      appState.onboardingCompleted = true;
      overlay.classList.add('hidden');
      saveData();
    }
  });

  if (!appState.onboardingCompleted) {
    overlay.classList.remove('hidden');
    showSlide(0);
  } else {
    overlay.classList.add('hidden');
  }
}

// --- Event Handlers & Navigation ---
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  rotateQuote();

  // Tab switching logic
  const navItems = document.querySelectorAll('.nav-item');
  const tabContents = document.querySelectorAll('.tab-content');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.dataset.tab;
      
      // Toggle nav item classes
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');

      // Toggle content visibility
      tabContents.forEach(content => {
        if (content.id === `tab-content-${targetTab}`) {
          content.classList.add('active');
        } else {
          content.classList.remove('active');
        }
      });

      // Special triggers on tab loads
      if (targetTab === 'encourage') {
        rotateQuote();
      }
    });
  });

  // Settings Drawer Open / Close
  const settingsBtn = document.getElementById('settings-btn');
  const settingsDrawer = document.getElementById('settings-drawer');
  const settingsCloseBtn = document.getElementById('settings-close-btn');

  settingsBtn.addEventListener('click', () => {
    settingsDrawer.classList.add('active');
  });

  settingsCloseBtn.addEventListener('click', () => {
    settingsDrawer.classList.remove('active');
  });

  // Help Drawer Open / Close
  const helpBtn = document.getElementById('help-btn');
  const helpDrawer = document.getElementById('help-drawer');
  const helpCloseBtn = document.getElementById('help-close-btn');
  const replayOnboardingBtn = document.getElementById('help-replay-onboarding-btn');

  helpBtn.addEventListener('click', () => {
    helpDrawer.classList.add('active');
  });

  helpCloseBtn.addEventListener('click', () => {
    helpDrawer.classList.remove('active');
  });

  replayOnboardingBtn.addEventListener('click', () => {
    helpDrawer.classList.remove('active');
    appState.onboardingCompleted = false;
    setupOnboarding();
  });

  // Save settings handler
  const saveSettingsBtn = document.getElementById('settings-save-btn');
  saveSettingsBtn.addEventListener('click', () => {
    const startD = document.getElementById('setting-start-date').value;
    const targetD = document.getElementById('setting-end-date').value;
    const startS = parseInt(document.getElementById('setting-start-steps').value) || 1100;
    const endS = parseInt(document.getElementById('setting-end-steps').value) || 12000;
    const targetCurveVal = document.getElementById('setting-target-curve').value;
    
    const notifEnabled = document.getElementById('setting-notif-enabled').checked;
    const notifFreq = document.getElementById('setting-notif-freq').value;
    const time1 = document.getElementById('setting-notif-time-1').value;
    const time2 = document.getElementById('setting-notif-time-2').value;
    const time3 = document.getElementById('setting-notif-time-3').value;

    if (!startD || !targetD) {
      alert("Please specify valid Start and Target dates.");
      return;
    }

    if (startD >= targetD) {
      alert("Start Date must be before the Target Date.");
      return;
    }

    appState.settings = {
      startDate: startD,
      targetDate: targetD,
      startSteps: startS,
      endSteps: endS,
      targetCurve: targetCurveVal,
      notificationsEnabled: notifEnabled,
      notificationFrequency: notifFreq,
      notificationTimes: [time1, time2, time3]
    };

    saveData(() => {
      settingsDrawer.classList.remove('active');
    });
  });

  // Today Tab save Note and manual Confirmation
  const todaySaveLogBtn = document.getElementById('today-save-log-btn');
  todaySaveLogBtn.addEventListener('click', () => {
    const todayStr = getTodayString();
    const confirmCheck = document.getElementById('confirm-complete-today').checked;
    const noteVal = document.getElementById('today-note-input').value.trim();

    appState.confirmations[todayStr] = confirmCheck;
    if (noteVal) {
      appState.notes[todayStr] = noteVal;
    } else {
      delete appState.notes[todayStr];
    }

    saveData(() => {
      // Premium click button confirmation indicator
      todaySaveLogBtn.textContent = "Saved ✓";
      todaySaveLogBtn.style.backgroundColor = "#52c41a";
      todaySaveLogBtn.style.borderColor = "#52c41a";
      setTimeout(() => {
        todaySaveLogBtn.textContent = "Save Note & Confirmation";
        todaySaveLogBtn.style.backgroundColor = "";
        todaySaveLogBtn.style.borderColor = "";
      }, 1200);
    });
  });

  // Reset extension data handler
  const resetBtn = document.getElementById('settings-reset-btn');
  resetBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to clear all step logs, notes, targets, and reset the extension? This cannot be undone.")) {
      storage.clear(() => {
        appState.settings = { ...DEFAULT_SETTINGS };
        appState.logs = {};
        appState.notes = {};
        appState.confirmations = {};
        appState.onboardingCompleted = false;
        
        // Reload values in settings form
        document.getElementById('setting-start-date').value = DEFAULT_SETTINGS.startDate;
        document.getElementById('setting-end-date').value = DEFAULT_SETTINGS.targetDate;
        document.getElementById('setting-start-steps').value = DEFAULT_SETTINGS.startSteps;
        document.getElementById('setting-end-steps').value = DEFAULT_SETTINGS.endSteps;
        document.getElementById('setting-target-curve').value = DEFAULT_SETTINGS.targetCurve;
        document.getElementById('setting-notif-enabled').checked = DEFAULT_SETTINGS.notificationsEnabled;
        document.getElementById('setting-notif-freq').value = DEFAULT_SETTINGS.notificationFrequency;
        document.getElementById('setting-notif-time-1').value = DEFAULT_SETTINGS.notificationTimes[0];
        document.getElementById('setting-notif-time-2').value = DEFAULT_SETTINGS.notificationTimes[1];
        document.getElementById('setting-notif-time-3').value = DEFAULT_SETTINGS.notificationTimes[2];

        // Clean Today values
        document.getElementById('confirm-complete-today').checked = false;
        document.getElementById('today-note-input').value = "";

        saveData(() => {
          settingsDrawer.classList.remove('active');
          setupOnboarding();
          alert("All data has been reset.");
        });
      });
    }
  });

  // Quick add steps handlers (+100, +500, etc.)
  const quickAddBtns = document.querySelectorAll('.quick-add-btn');
  quickAddBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const amt = parseInt(btn.dataset.steps) || 0;
      const todayStr = getTodayString();
      const current = appState.logs[todayStr] || 0;
      appState.logs[todayStr] = current + amt;
      saveData();
    });
  });

  // Custom step add handler
  const customStepsAddBtn = document.getElementById('custom-steps-add-btn');
  const customStepsInput = document.getElementById('custom-steps-input');

  customStepsAddBtn.addEventListener('click', () => {
    const amt = parseInt(customStepsInput.value);
    if (isNaN(amt) || amt <= 0) {
      alert("Please enter a valid positive number of steps.");
      return;
    }

    const todayStr = getTodayString();
    const current = appState.logs[todayStr] || 0;
    appState.logs[todayStr] = current + amt;
    customStepsInput.value = "";
    saveData();
  });

  // Calendar month navigation
  const prevMonthBtn = document.getElementById('cal-prev-month');
  const nextMonthBtn = document.getElementById('cal-next-month');

  prevMonthBtn.addEventListener('click', () => {
    calendarMonth--;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear--;
    }
    renderCalendar();
  });

  // Calendar month navigation next
  nextMonthBtn.addEventListener('click', () => {
    calendarMonth++;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear++;
    }
    renderCalendar();
  });

  // Calendar inline edit handlers
  const saveLogBtn = document.getElementById('edit-steps-save-btn');
  const saveNotesBtn = document.getElementById('edit-steps-done-btn');
  const cancelLogBtn = document.getElementById('edit-steps-cancel-btn');
  const logInput = document.getElementById('edit-steps-input');
  const confirmCheck = document.getElementById('edit-confirm-complete');
  const noteInput = document.getElementById('edit-note-input');
  const editCard = document.getElementById('calendar-edit-card');

  function saveCalendarChanges() {
    const dateStr = appState.selectedCalendarDate;
    if (!dateStr) return;

    const val = parseInt(logInput.value);
    if (isNaN(val) || val < 0) {
      delete appState.logs[dateStr];
    } else {
      appState.logs[dateStr] = val;
    }

    appState.confirmations[dateStr] = confirmCheck.checked;
    
    const noteVal = noteInput.value.trim();
    if (noteVal) {
      appState.notes[dateStr] = noteVal;
    } else {
      delete appState.notes[dateStr];
    }

    saveData(() => {
      editCard.classList.add('hidden');
      appState.selectedCalendarDate = "";
    });
  }

  saveLogBtn.addEventListener('click', saveCalendarChanges);
  saveNotesBtn.addEventListener('click', saveCalendarChanges);

  cancelLogBtn.addEventListener('click', () => {
    editCard.classList.add('hidden');
    appState.selectedCalendarDate = "";
  });
});
