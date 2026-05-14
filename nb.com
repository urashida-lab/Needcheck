Accord Master Dashboard - Status Log
Last Updated: 2026-05-14

Main Website File:
- To do list update.html

GitHub Repository:
- https://github.com/urashida-lab/Needcheck

Project Goal:
Build a daily master dashboard for Accord Tech Solution where tasks, departments, team members, clients, reports, project documents, work programs, reminders, and communication shortcuts can be managed from one place.

============================================================
CURRENT STATUS SUMMARY
============================================================

Completed:
- Browser-ready dashboard file created.
- Team member section updated.
- Team contact emails and WhatsApp numbers added.
- WhatsApp W button fixed to open the task owner's WhatsApp.
- Email E button fixed to open Gmail compose with To, Subject, and Body ready.
- Notification helper files added.
- Telegram token tested, but Telegram automation skipped for now.
- WhatsApp auto-send code path prepared, but true auto-send needs Meta WhatsApp Cloud API.
- Project Hub section added.
- Project tags added: SD SKU, SD, ILSD, Email Marketing.
- Worksheet/document link storage added.
- Project report storage added.
- Work Program / Date-wise Dashboard added.
- Project/date filters added for Work Program dashboard.
- Summary boxes and graph-style bars added.
- Pivot-style date-wise table added.
- Dashboard design made smaller, cleaner, and more compact.
- GitHub repository connected and uploaded.
- Sensitive local config/log/outbox files excluded from GitHub.

In Progress:
- Project Hub can store links and local work entries.
- Work Program dashboard currently uses the local dashboard database.
- Google Sheet/main database connection is planned but not connected yet.

Blocked / Need From User:
- For Google Sheet live connection:
  Need Published CSV link or Google Sheets API credentials.

- For WhatsApp automatic sending:
  Need WhatsApp Business Cloud API Phone Number ID.
  Need WhatsApp Business Cloud API Access Token.

- For Telegram automatic sending:
  Need real numeric chat IDs for each person.
  User decided to skip Telegram for now.

- For email automatic sending:
  Need SMTP email/app password if true auto-send is required.
  Current E button opens Gmail compose manually.

============================================================
WHAT IS NEEDED TO COMPLETE THE FULL PROJECT
============================================================

Must Have:
1. Final confirmation of team member list and contact details.
2. Main Google Sheet database structure.
3. Published CSV link or Google Sheets API connection.
4. Final project tags and worksheet categories.
5. Backup/export process tested after adding real data.

For Full Automation:
1. WhatsApp Business Cloud API credentials.
2. Email SMTP/app password if automatic email sending is needed.
3. Real Telegram chat IDs if Telegram automation is revived later.
4. Local server launch process tested on the final working computer.

Recommended Improvements:
1. Add confirmation popup for Clear Done Today.
2. Add edit/delete buttons for Project Hub document links.
3. Add edit/delete buttons for Work Program entries.
4. Add a visible "server connected / not connected" status.
5. Add Google Sheet import/sync button.
6. Add a simple user guide inside the folder.

============================================================
TIME TO TIME UPDATE HISTORY
============================================================

2026-05-14 - Initial Website Setup:
- Analyzed project files.
- Created browser-friendly To do list update.html.
- Identified old file naming issues.
- Prepared local notification files.

2026-05-14 - Team Setup:
- Replaced old team member information.
- Added updated roles, emails, Telegram values, and WhatsApp numbers.
- Kept flexible add/remove member option.

2026-05-14 - Communication Buttons:
- Fixed W button to target task owner's WhatsApp.
- Fixed E button to open Gmail compose with task message ready.
- Explained that WhatsApp Web cannot auto-send without Business API.

2026-05-14 - Notification Setup:
- Added launch_dashboard_with_notifications.bat.
- Added easy_notification_setup.bat.
- Added collect_telegram_chat_ids.bat.
- Added notification_server.py.
- Added notification_config.example.json for safe GitHub upload.

2026-05-14 - Telegram Review:
- Telegram bot token was added locally.
- One real chat ID was collected and test message succeeded.
- Telegram automation was skipped because collecting all chat IDs was difficult.

2026-05-14 - WhatsApp Review:
- W button remains manual send.
- Auto-send path was prepared in backend.
- Full WhatsApp auto-send still needs Meta WhatsApp Cloud API credentials.

2026-05-14 - Project Hub:
- Added Project Hub section.
- Added tag-wise groups: SD SKU, SD, ILSD, Email Marketing.
- Added worksheet/document link area.
- Added report sharing area.
- Added Work Program entry area.

2026-05-14 - Work Program Dashboard:
- Added project filter.
- Added start date and end date filters.
- Added summary cards.
- Added graph-style bars.
- Added pivot-style date-wise table.

2026-05-14 - Design Update:
- Made text and font slightly smaller.
- Reduced spacing.
- Made dashboard cleaner and more one-look friendly.

2026-05-14 - GitHub Upload:
- Connected local project to GitHub repository.
- Created first upload commit.
- Pulled existing remote main branch.
- Pushed dashboard project to GitHub.
- Added .gitignore to protect logs, cache, outbox, and private config.

============================================================
IMPORTANT FILES
============================================================

Main:
- To do list update.html

Launch:
- launch_dashboard_with_notifications.bat
- start_notification_server.bat

Setup:
- easy_notification_setup.bat
- easy_notification_setup.ps1
- notification_config.example.json

Server:
- notification_server.py
- notification_server (1).py
- notification_server (1).ps1

Log:
- nb.com

Local private files not uploaded to GitHub:
- notification_config.json
- notification_outbox.jsonl
- telegram_chat_ids_found.txt
- *.log

============================================================
NEXT UPDATE TEMPLATE
============================================================

Date:
Request:
Status: Completed / In Progress / Blocked
What Changed:
Files Updated:
Need From User:
Next Step:
