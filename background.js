// background.js

// Listen for storage changes to recreate alarms
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (changes.settings) {
    recreateAlarms(changes.settings.newValue);
  }
});

// Recreate alarms on installation or startup
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get("settings", (result) => {
    recreateAlarms(result.settings);
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get("settings", (result) => {
    recreateAlarms(result.settings);
  });
});

// Recreate Alarms based on settings
function recreateAlarms(settings) {
  chrome.alarms.clearAll(() => {
    if (!settings) return;
    
    // Check if enabled (default to true)
    const enabled = settings.notificationsEnabled !== false;
    if (!enabled) return;
    
    const times = settings.notificationTimes || ["10:00", "14:00", "20:00"];
    
    times.forEach((timeStr, idx) => {
      const alarmName = `step-reminder-alarm-${idx}-${timeStr}`;
      const triggerTime = getNextOccurrence(timeStr);
      
      chrome.alarms.create(alarmName, {
        when: triggerTime,
        periodInMinutes: 1440 // Repeat every 24 hours
      });
    });
  });
}

// Calculate milliseconds for next occurrence of a time string "HH:MM"
function getNextOccurrence(timeStr) {
  const [hrs, mins] = timeStr.split(":").map(Number);
  const now = new Date();
  const trigger = new Date();
  trigger.setHours(hrs, mins, 0, 0);
  
  if (trigger <= now) {
    // If time has passed today, schedule for tomorrow
    trigger.setDate(trigger.getDate() + 1);
  }
  return trigger.getTime();
}

// Listen for alarms
chrome.alarms.onAlarm.addListener((alarm) => {
  chrome.storage.local.get(["settings", "logs"], (result) => {
    const settings = result.settings;
    const logs = result.logs || {};
    
    if (!settings || settings.notificationsEnabled === false) return;
    
    // Check frequency filter
    const frequency = settings.notificationFrequency || "daily";
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    if (frequency === "weekly") {
      // Reminders on Mon, Wed, Fri
      const day = today.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
      if (day !== 1 && day !== 3 && day !== 5) {
        return; // Skip reminder today
      }
    } else if (frequency === "monthly") {
      // Reminders on the 1st of the month
      const date = today.getDate();
      if (date !== 1) {
        return; // Skip reminder today
      }
    }
    
    // Target step count calculations
    const todaySteps = logs[todayStr] || 0;
    const targetSteps = getTargetForDate(todayStr, settings);
    
    if (todaySteps < targetSteps) {
      const remaining = targetSteps - todaySteps;
      chrome.notifications.create(`step-reminder-${Date.now()}`, {
        type: "basic",
        iconUrl: "assets/icon128.png",
        title: "StepAscent Reminder! 🚶‍♂️",
        message: `You've walked ${todaySteps.toLocaleString()} steps today. Only ${remaining.toLocaleString()} steps left to meet today's target of ${targetSteps.toLocaleString()}!`,
        priority: 2
      });
    }
  });
});

// Copy target calculation from popup.js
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
