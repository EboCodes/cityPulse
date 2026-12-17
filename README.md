# CityPulse Live

One-page event site: live sets, an outdoor movie premiere and a VIP photo wall at Lagos Arena.

- Static HTML, CSS and a small script. No build step.
- Ticket builder: choose a tier and quantity and the ticket stub fills in live.
- Requests post to the existing Google Apps Script (same field names as before: name, email, phone, ticketType, quantity, newsletter).
- Change the date in one place: `EVENT.gates` at the top of `app.js`. After the event ends the page switches itself to a "next one" email signup, so it never shows an expired countdown.

## Sample content to confirm

- The March 2027 date, running-order times and tier descriptions are placeholders.
