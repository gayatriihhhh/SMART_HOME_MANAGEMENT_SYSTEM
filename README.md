# Smart Home Management System
Connected, Automated and Energy-Aware Living

## Project Description
The Smart Home Management System is a web dashboard that brings lighting, climate, security, appliances and energy monitoring into one interface. Today, homes rely on separate apps and remotes, energy is wasted on devices left running, and owners rarely know what is on, open or unlocked. This project addresses those three problems with a single dashboard, automation rules and real-time alerts.

All sensor readings in this project are **simulated**. Connecting real hardware requires additional setup (see Limitations).

## Project Objectives
1. Unify control - manage every device from a single dashboard.
2. Automate routines - rules and schedules respond to time, presence and sensor values.
3. Cut energy use - monitor consumption and switch off waste automatically.
4. Protect the home - show alerts for motion, smoke, gas and water leakage.

## Features
- Dashboard - total, active and inactive devices, current load, security status, home summary, load chart, recent alerts.
- Lighting- ON/OFF, brightness sliders, four scenes (Relax, Movie, Bright, Night), automatic ON/OFF schedule.
- Climate - simulated temperature and humidity, target temperature control, AC ON/OFF.
- Security - door lock/unlock, motion status, smoke/gas/water-leak sensors, security alerts.
- Energy - live load in watts, estimated cost, weekly and hourly charts, daily and weekly statistics, editable tariff.
- Appliances - ON/OFF, run-for-N-minutes timers, ON/OFF schedules.
- Notifications - motion, smoke, gas, leak and device status messages with pop-up toasts and an unread badge.
- Automation - four ready-made rules, create/delete your own, enable or disable each one.
- Dark/light mode, responsive layout (desktop, tablet, mobile), all state saved in LocalStorage.

## Technologies Used
HTML5, CSS3, JavaScript (ES6), LocalStorage, Chart.js 4 (loaded from a CDN).

## Folder Structure
```
smart-home-management-system/
├── index.html        Page structure and navigation
├── style.css         Styling, dark mode, responsive layout
├── script.js         All logic: state, views, simulation, automation, charts
├── README.md
├── assets/
│   └── images/
│       └── logo.svg
└── screenshots/      Put your screenshots here
```

## Software Requirements
- Any modern browser (Chrome, Edge, Firefox, Safari).
- Internet connection for Chart.js (the CDN link in `index.html`). Offline, the charts still appear as simple bar charts. For full offline charts, download `chart.umd.min.js`, save it in the project folder and change the `<script src>` in `index.html` to that file.
- No server, Node.js or installation is needed.

## Installation and How to Run
1. Download or copy the `smart-home-management-system` folder to your computer.
2. Double-click `index.html` (or right-click, Open with, your browser).
3. The dashboard opens with sample data and works immediately.

## How to Use Each Module
- Dashboard - read the summary cards; use "Turn all lights off" and "Lock all doors" for quick actions.
- Lighting - use the switch and slider on each light, tap a scene, or set the schedule times and enable the schedule.
- Climate - switch the AC on and use the − / + buttons or the slider to set the target; the simulated room temperature moves toward it.
- Security - lock or unlock doors; use the simulate buttons to trigger motion, smoke, gas or water-leak events, then "Clear alarms".
- Energy - view the charts and statistics; change the tariff (₹ per kWh) to update the cost estimates.
- Appliances - toggle appliances, enter minutes and press "Start timer", or add an ON/OFF schedule for a time of day.
- Notifications - read alerts, mark all as read, clear the list, or simulate events.
- Automation - flip a rule on or off, delete it, or build a new rule from the "Create a rule" form.
- Theme / Reset** - the Theme button switches dark/light; "Reset demo data" restores the defaults.

## How to Test (for demonstration)
1. Security, press Simulate smoke: an alert appears, the badge counts up and rule 3 turns all lights on.
2. Lighting: turn lights on and wait 30 seconds without motion: rule 1 turns them off automatically.
3. Climate: switch the AC on and lower the target; watch the temperature fall.
4. Appliances: start a 1-minute timer and watch it count down and switch the appliance off.
5. Change any setting, refresh the page: the setting is remembered.

## Screenshots
| Module | Screenshot |
|---|---|
| Dashboard | `screenshots/dashboard.png` (placeholder) |
| Lighting | `screenshots/lighting.png` (placeholder) |
| Climate | `screenshots/climate.png` (placeholder) |
| Security | `screenshots/security.png` (placeholder) |
| Energy | `screenshots/energy.png` (placeholder) |
| Appliances | `screenshots/appliances.png` (placeholder) |
| Notifications | `screenshots/notifications.png` (placeholder) |
| Automation | `screenshots/automation.png` (placeholder) |

## Future Enhancements
- Real hardware: ESP32 or Raspberry Pi with PIR, DHT22 and MQ-2 sensors and relay modules, linked through an MQTT broker.
- Backend with a database for history and logs, and REST APIs for a mobile app.
- User accounts, roles and two-factor sign-in; encrypted (TLS) communication.
- Push notifications, voice assistant integration, camera feeds.
- Real energy metering with smart plugs and monthly reports.

## Limitations
- Sensor values (temperature, humidity, motion, smoke, gas, water leak, power) are simulated; no physical device is controlled.
- Data is stored only in the browser's LocalStorage, on one device, and has no login.
- Schedules and timers run only while the page is open in a browser.
- Energy figures and savings percentages are illustrative samples, not measured results.

## Conclusion
This project demonstrates, in a beginner-friendly web application, how one platform can manage lighting, climate, security and appliances, reduce waste through automation and monitoring, and improve safety through instant alerts. Its modular design means real sensors, a backend and a mobile app can be added step by step as the system grows.
