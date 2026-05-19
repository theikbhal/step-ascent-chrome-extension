# StepAscent: 1100 to 12K (Ramadan Prep)

**StepAscent** is a premium, gamified Chrome Extension designed to help you prepare your body physically and spiritually for the holy month of Ramadan. It guides you to progressively scale your daily walking habits from a baseline of **1,100 steps** to a target of **12,000 steps** by the start of Ramadan.

Developed with a clean, structured aesthetic inspired by **Ant Design** (Ant Theme), this extension tracks your steps, visualizes progress, handles historic logs, unlocks milestones, and keeps you inspired with daily spiritual insights.

---

## ✨ Features

- **Today (Dashboard)**: Log steps via quick-add buttons (`+100`, `+500`, `+1k`, `+5k`) or custom entries. Track your progress against a dynamically calculated daily target using an animated circular progress ring.
- **Calendar**: View your log history in a clean monthly grid. Days are color-coded based on performance (Met Target, Active, Missed, No Data) with historical logging editing capabilities.
- **Gamify**: Earn Experience Points (XP) equal to your logged steps. Level up across 10 tiers (from *Stroller* to *Ramadan Elite Athlete*). Unlock 6 badges (*First Step*, *1100 Club*, *Stepping Up*, *Halfway Mark*, *10K Warrior*, *Ramadan Ready*). View an interactive daily escalation timeline.
- **Encourage**: View a live countdown to Ramadan (your target date). Display randomized motivational insights, combining Sunnah walking traditions with modern physical health benefits. View stats (Total steps, daily average, cumulative distance in km, and estimated calories burned).
- **Settings (Configuration)**: Adjust your start date, target date, baseline steps, and final target steps. Support for resetting all extension data.

---

## 📈 Progressive Target Formula

StepAscent calculates a linear daily ramp between your start and target dates to build endurance sustainably without fatigue. 

$$Target_t = Target_{start} + \text{Math.round}\left(\frac{t}{N} \times (Target_{end} - Target_{start})\right)$$

Where:
- $t$ is the number of days elapsed since the start date.
- $N$ is the total number of days in the preparation period (default 30 days).

For example, starting at 1,100 steps and ramping to 12,000 steps over 30 days results in a target increase of approximately **363 steps per day**.

---

## 🛠️ Installation Instructions

To run this extension locally in Google Chrome:

1. Open Google Chrome.
2. In the URL bar, navigate to: `chrome://extensions/`
3. Toggle the **"Developer mode"** switch in the top-right corner.
4. Click the **"Load unpacked"** button in the top-left corner.
5. Select the project directory: `/Users/ikbhal/Desktop/projects/1100_to_12000_steps`
6. Pin **StepAscent** from the extensions puzzle icon menu in your toolbar.

---

## 📁 Project Structure

- `manifest.json`: Configuration for Chrome Extension Manifest V3.
- `popup.html`: Structure of the UI dashboard and settings.
- `popup.css`: Styling implementing Ant Design theme variables and layouts.
- `popup.js`: State management, event handling, gamification logic, and local storage synchronization.
- `assets/`: Vector SVG logo and compiled PNG icons (16px, 48px, 128px).
