Accord Master Dashboard - Project Log
Date: 2026-05-14

Main working website file:
To do list update.html

Project purpose:
Create a daily master dashboard for Accord Tech Solution to manage department tasks, team members, clients, deadlines, reminders, reports, project documents, and project-wise work programs.

Completed updates:
1. Created browser-ready HTML file:
   - To do list update.html

2. Updated Team Member section:
   - Waresur Rahman, CEO
   - Jaya Mrittiqua Suzana, ED
   - Rajjabi, Team Lead
   - Rashed, Team Lead
   - Mahfuzur, Email Marketing

3. Added team contact information:
   - Email addresses
   - WhatsApp numbers
   - Telegram values where available

4. Improved WhatsApp button:
   - W button now opens WhatsApp for the task owner
   - Prepared task message is added automatically
   - User still sends manually because WhatsApp Web does not allow automatic sending without WhatsApp Business API

5. Improved Email button:
   - E button now opens Gmail compose
   - To, subject, and body are filled automatically based on task owner

6. Notification setup:
   - Added local notification server files
   - Added easy setup helper files
   - Telegram token was added, but Telegram automation was skipped because chat ID collection was difficult
   - WhatsApp automatic sending code path was connected, but full auto-send still requires Meta WhatsApp Cloud API credentials

7. Added Project Hub:
   - Project tags: SD SKU, SD, ILSD, Email Marketing
   - Worksheet/document link storage
   - Project report storage
   - Work Program entry section

8. Added Work Program / Date-wise Dashboard:
   - Project filter
   - Start date and end date filters
   - Summary boxes
   - Graph-style bar chart
   - Pivot-style date-wise table

9. Improved dashboard design:
   - Smaller text
   - More compact spacing
   - Cleaner one-look dashboard layout

Important files:
- To do list update.html
- launch_dashboard_with_notifications.bat
- easy_notification_setup.bat
- notification_server.py
- notification_config.json
- notification_outbox.jsonl
- nb.com

Next possible updates:
1. Connect Project Hub to a published Google Sheet CSV link.
2. Add Google Sheets API read/write connection.
3. Add confirmation popup for Clear Done Today.
4. Add direct project document remove/edit buttons.
5. Add WhatsApp Business API credentials for true automatic WhatsApp sending.
