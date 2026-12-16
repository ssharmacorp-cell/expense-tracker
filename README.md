# Folio · Expense tracker

Track income and expenses in a single local ledger. The dashboard shows how much came in, how much went out and the difference for each month. A six-month chart lets you compare cash flow, and category bars filter the transaction list.

## Run locally

Install Node.js 24.2 or later. The app uses built-in Node.js modules and SQLite, with no third-party packages.

```sh
git clone https://github.com/ssharmacorp-cell/expense-tracker.git
cd expense-tracker
npm test
npm start
```

Open [Folio on your computer](http://127.0.0.1:3260). Keep the terminal running. Stop the server with Ctrl+C.

## Explore the dashboard

1. Select **Sample data** to preview six months of fictional entries. Click a bar pair to inspect that month, then select a spending category to see matching expenses. Exit the sample to return to your ledger.
2. Choose a currency before entering records. USD, INR, EUR and GBP change formatting only. Use one currency per ledger. Folio does not convert exchange rates.
3. Select **Add entry**, choose Expense or Income, and enter a positive amount, description, category and date. Use **Edit** to correct or delete an entry.
4. Use the month picker to change the reporting period. Search and category filters affect the list only. Net change equals monthly income minus monthly expenses. Reloading opens the current month.

## Code and storage

- [Dashboard](index.html) renders the charts and computes monthly totals in integer minor units. Sample transactions exist only in browser memory.
- [Node.js server](server.js) validates requests and uses parameterized SQLite statements. GET and POST use /entries. PUT and DELETE use /entries/{id}. Expenses have negative cents and income has positive cents.
- [Automated tests](server.test.js) check persistence after restart, updates, deletion, validation, cross-origin restrictions and database file isolation.

**Privacy:** This is a single-user app for a trusted computer. There is no login or database encryption. The server listens on 127.0.0.1 only. Keep it off public networks. Records live in ledger.sqlite in the working directory. Git ignores the database and its sidecar files. Stop the server before copying the database to a private backup. Never upload financial records to the public repository.
