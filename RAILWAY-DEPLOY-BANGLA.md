# SDP4 — Railway-তে সম্পূর্ণ Online Hosting

এই project-এ তোমার latest frontend, Node.js backend এবং MySQL database integration একসঙ্গে রাখা হয়েছে। Deploy সফল হলে নিজের কম্পিউটারে `npm start` চালু রাখতে হবে না।

## ১. ZIP Extract এবং GitHub-এ upload

1. ZIP extract করো।
2. Extract করা folder-এর **ভেতরের সব ফাইল** GitHub repository-এর root-এ upload করো।
3. GitHub repository খুললে `package.json`, `server.js`, `index.html`, `app.js`, `style.css`, এবং `database/` folder root level-এ থাকবে। Database-এর সব প্রয়োজনীয় JavaScript ও JSON files `database/` folder-এর ভেতরে থাকবে।
4. `.env` কখনো GitHub-এ upload করবে না।

**Privacy খুব গুরুত্বপূর্ণ:** বর্তমান project-এর JSON migration files-এ account email, profile/contact details, driver-license/NID field, এবং salted password hash থাকতে পারে। তাই repository অবশ্যই **Private** রাখবে। Public repository করতে হলে আগে ওই records remove/anonymize করে database-এ import করার plan আলাদাভাবে করতে হবে।

## ২. Railway-তে Website service তৈরি

1. <https://railway.com/> এ sign in করো।
2. New Project → Deploy from GitHub Repo নির্বাচন করো।
3. তোমার private repository connect করো।
4. Railway Node.js app চিনে `npm start` চালাবে। Project-এ `package.json` এবং `.nvmrc` থেকে Node runtime detect করার setup আছে।

## ৩. একই Railway project-এ MySQL database যোগ

1. Project Canvas-এ `+ New` চাপো।
2. Database → MySQL নির্বাচন করো।
3. MySQL service deploy হওয়া পর্যন্ত অপেক্ষা করো।

## ৪. Website service-এর Variables সেট

Website/Node.js service-এর Variables tab-এ নিচের values যোগ করো:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `STORAGE_MODE` | `mysql` |
| `DB_SSL` | `false` |
| `DB_CONNECTION_LIMIT` | `5` |
| `MYSQL_URL` | MySQL service-এর `MYSQL_URL` variable reference |

`MYSQL_URL`-এর জন্য **Add Reference** নির্বাচন করে MySQL service-এর `MYSQL_URL` বেছে নাও। Reference সাধারণত এমন হয়:

```text
${{MySQL.MYSQL_URL}}
```

এখানে `MySQL` তোমার database service-এর সঠিক নাম হবে। নিজের database password code-এ লিখবে না। Website এবং MySQL একই Railway project-এ থাকলে private `MYSQL_URL` ব্যবহার করবে।

**`PORT` নিজে set করবে না।** Railway নিজে `PORT` দেয়; server সেটি পড়ে `0.0.0.0`-তে listen করে।

## ৫. Deploy এবং Public Domain

1. Variables save করে deploy করো।
2. Deploy Logs-এ startup error আছে কি না দেখো।
3. Service Settings → Deploy/Healthcheck section-এ Healthcheck Path হিসেবে `/api/health` বসাও (যদি field থাকে)।
4. Service Settings → Networking-এ গিয়ে Generate Domain চাপো।
5. Railway দেওয়া HTTPS domain-টি website link হিসেবে ব্যবহার করো।

## ৬. Database ও hosting test

Website domain-এর শেষে `/api/health` যোগ করে খোলো। উদাহরণ:

```text
https://your-project.up.railway.app/api/health
```

Database ঠিকভাবে connected থাকলে এরকম response দেখাবে:

```json
{
  "ok": true,
  "storage": "mysql",
  "database": "MySQL connected"
}
```

প্রথম সফল start-এ database table তৈরি হবে এবং JSON migration records একবার import হবে। এরপর data MySQL-এ থাকবে; শুধু app redeploy বা restart করলে database data মুছে যাবে না।

## ৭. গুরুত্বপূর্ণ সতর্কতা

- Railway Web service **একটি replica**-তে রাখবে। Login session বর্তমানে Node.js memory-তে থাকে; একাধিক replica করলে shared session storage প্রয়োজন হবে।
- MySQL service বা database volume delete করবে না। Database backup চালু/নিয়মিত export রাখবে।
- App-এর বর্তমান demo login ও payment flow production-grade identity/payment provider-এর বিকল্প নয়। বাস্তব গ্রাহক বা real payment নেওয়ার আগে demo account বন্ধ করে authentication/payment security আলাদাভাবে harden করতে হবে।
- Profile, account, NID/license, ticket এবং logs data ব্যক্তিগতভাবে handle করবে।

## ৮. Local development

Local computer-এ run করতে `.env.example` copy করে `.env` বানাও, তারপর:

```bash
npm install
npm start
```

Local mode JSON files ব্যবহার করে। Railway production-এ persistent storage-এর জন্য MySQL অবশ্যই configure করতে হবে।
