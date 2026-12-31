# Hisaab

An Android app for keeping track of money you gave, took and spent. Built with React Native and Expo.

<p>
  <img src="docs/images/people.jpg" width="200" alt="List of people with what each one owes">
  <img src="docs/images/person.jpg" width="200" alt="One person's entries with a running balance">
  <img src="docs/images/expenses.jpg" width="200" alt="Monthly expenses with a budget and accounts">
  <img src="docs/images/new-expense.jpg" width="200" alt="New expense with a choice of account">
  <img src="docs/images/statement.jpg" width="250" alt="PDF statement with a summary and entries grouped by date">
</p>

The names and amounts in the pictures are made up.

## What it does

- Records money given to and taken from each person, with a running balance.
- Records daily expenses by category, month by month.
- Sets a monthly budget, which goes below zero when overspent.
- Tracks accounts such as cash, a bank or a wallet, and which one paid for each expense.
- Has a calculator inside the amount field.
- Makes PDF statements for any date and time range, grouped by day and ready to share.
- Backs up to the user's own Google Drive after each change, and restores from it.
- Works offline. Records are stored on the phone.

## How it is built

| Part | Used for |
|---|---|
| React Native, Expo | The app |
| SQLite (`expo-sqlite`) | Storing records on the phone |
| Google Sign-In, Drive API | Backup, limited to files the app creates (`drive.file`) |
| `expo-print` | PDF statements |
| Node's test runner | Tests for money, dates, reports, storage and backup |

- `App.js`: the app's state and actions
- `src/core.js`: money, date and calculator logic
- `src/pdf.js`: what each PDF contains
- `src/backup.js`: Google Drive backup
- `src/`: screens and shared parts
- `tests/`: automated tests
- `docs/`: the [home page](https://abdulshafiu06.github.io/hisaab/) and [privacy policy](https://abdulshafiu06.github.io/hisaab/privacy.html)

## Run it

```bash
npm install
npm start
npm test
```

To build your own APK, set your own `owner`, `projectId` and package name in `app.json`, then run `npx eas-cli build -p android --profile apk`. Google sign-in needs an Android OAuth client for that package name and your signing key's SHA-1.

## Author

[abdulshafiu06](https://github.com/abdulshafiu06)
