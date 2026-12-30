# AwareWatt

**AwareWatt lets dormitory staff and students see where electricity is used, spot voltage spikes and earn rewards for saving energy.**

### [Open the live website](https://scarlet-rave.github.io/AwareWatt-Electricity-Usage-Monitoring/)

No installation or account is required, and your changes stay in your browser.

Choose Staff or Student and press **Sign In**. The sample account is already filled in, so you can try it immediately.

## Screenshots

The screenshots use sample data.

![The staff dashboard, with total use, the room ranking, voltage spikes and an insight](docs/screenshots/staff-dashboard.png)

![The Analytics page, with daily use over 90 days and use by hour](docs/screenshots/analytics.png)

![The student dashboard, with one room's use, tips and rewards](docs/screenshots/student-dashboard.png)

## Main features

- Ranks the rooms by use and compares each month with the one before
- Draws daily and hourly use, with exact values as you move along a chart
- Lists voltage spikes as high, medium or low, based on your own alert level
- Creates PDF, CSV and Excel reports to download
- Notifies staff when a room passes the daily limit
- Shows students their own room, with a daily goal, energy tips and rewards
- Offers a light and a dark theme

## How to use it

1. Open the website, choose **Staff** and press **Sign In**.
2. Open **Settings** and change the alert level, then look at **Alerts**.
3. Open **Reports** and download a file.
4. Press **Sign Out**, choose **Student** and claim a reward in **Rewards**.
5. To start again, click the name at the top right and choose **Reset sample data**.

## What is new in this version

The first version was a finished screen design and a Python prototype that read its data from a Microsoft Access database.

- **Added:** Every button, menu, setting, chart, report and reward in the design now works. There is also a dark theme and a layout for phones and tablets.
- **Corrected:** All figures now come from the same readings. In the design, some totals did not agree with each other.
- **Removed:** The database. The sample readings are now part of the website, so nothing has to be installed.

## Important notes

- This is a demonstration. It is not connected to real electricity meters.
- All people, rooms, readings and rewards are invented.
- The date is fixed at 27 March 2026, the last day of the sample readings.
- **AI Insight** and **AI Energy Tips** follow fixed rules. No AI service is used.
- Please do not enter a real password. The sign-in page only opens the sample accounts.
- Your changes are saved in **one browser on one device**. Clearing the browser data removes them.

## Project structure

| Section | File Location |
| --- | --- |
| Colours and layout | `css/app.css` |
| Sample readings | `js/data.js` |
| Calculations, tips and rewards | `js/calc.js` |
| Pages, menus and settings | `js/app.js` |
| Charts | `js/charts.js` |
| PDF, CSV and Excel files | `js/files.js` |
| Tests | `tests/` |

## Run the project locally

**Requirements:** Node.js 22 or newer.

```bash
git clone https://github.com/Scarlet-Rave/AwareWatt-Electricity-Usage-Monitoring.git
cd AwareWatt-Electricity-Usage-Monitoring
npm start
```

Then open http://localhost:4760 in your browser. Run `npm test` to test the calculations.

To test the pages as well, run `npm install` once and then `npm run test:browser`. This requires Google Chrome.

Any change on the `main` branch updates the live website automatically.

**Built with:** HTML, CSS and JavaScript. Playwright is used for testing.

**Credits and usage:** The [Inter](fonts/INTER-LICENSE.txt) font is used under the SIL Open Font License, and the [Lucide](js/LUCIDE-LICENSE.txt) icons under the ISC License. This project does not have an open-source license yet.
