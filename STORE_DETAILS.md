# Chrome Web Store Listing Details

This file contains the metadata and text descriptions to copy-paste when uploading StepAscent to the Chrome Web Store Developer Console.

---

## 📂 Category & Meta Information

* **Primary Category**: `Health & Wellness` (or `Productivity` as a secondary option)
* **Short Description** (Max 132 characters): 
  `Scale daily steps from 1,100 to 12,000 before Ramadan. Tracks daily targets, streaks, logs, and custom reminders.`
* **Languages**: `English` (default)

---

## 📝 Full Description (For Store Listing Page)

Copy and paste the text below into the **Detailed Description** box:

```text
Build your physical stamina and routine before Ramadan starts with StepAscent! 

Designed for gradual, healthy adaptation, StepAscent helps you slowly build your daily step count from a modest 1,100 steps to a target of 12,000 steps by Ramadan. By scaling your activity linearly or custom-fitting your targets, you can prepare your body for long periods of standing (such as Taraweeh prayers) and establish active lifestyle habits.

🔥 KEY FEATURES:

1. TODAY'S DASHBOARD
- View today's dynamically calculated step target.
- Log steps manually or mark the target as completed.
- Save daily notes/reflections to record context (e.g. treadmill, weather, injury, or mood).
- Visual circular progress indicator changes status based on completion.

2. GRADUAL PROGRESS ROADMAP (GAMIFICATION)
- Target escalates daily from 1,100 to 12,000 steps.
- Track milestones (Consistency, Midpoint, Walker Pro, Marathoner, and Ramadan Ready).
- Earn streaks for consecutive target completion.
- Interactive roadmap visualization.

3. HABIT CALENDAR
- Green-shaded grid cells visually representing step achievements for the entire month.
- Interactive day clicks to edit notes, view steps logged, and adjust logs for any past date.
- Dot indicators on dates with saved notes/journals.

4. CUSTOMIZABLE ALARMS & PUSH REMINDERS
- Schedule up to 3 custom reminder alarms daily (default: 10:00 AM, 2:00 PM, and 8:00 PM).
- Pick notification frequency: Every Day, Weekly, or Monthly.
- Desktop push notifications act as a gentle nudge to get moving if you haven't hit today's targets.

5. FLEXIBLE CONFIGURATION
- Choose between a "Linear Escalation" scaling curve or a "Fixed Target" (e.g. 12,000 steps daily).
- Replay the onboarding guide at any time from the Help panel.
- Clean, gorgeous Ant Design-themed UI with system-wide dark mode styling.
```

---

## 🔒 Permissions Justification

When submitting, Chrome requires explanations for the permissions requested in `manifest.json`:

* **`storage`**: Used to save the user's daily step counts, target progress logs, streak counts, user notes, custom alarms, and onboarding configuration locally in the browser's synced storage.
* **`alarms`**: Used to schedule background tasks for custom reminder notifications at user-specified times.
* **`notifications`**: Used to display desktop push reminders prompting the user to complete their daily step goals.
