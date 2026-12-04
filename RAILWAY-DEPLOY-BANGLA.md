# SDP4 — Railway-তে সম্পূর্ণ Online করার বাংলা নির্দেশনা

এই ZIP-এ Frontend, Node.js Backend এবং MySQL integration একসঙ্গে আছে। Deploy শেষ হলে নিজের কম্পিউটারে `npm start` চালু রাখতে হবে না। Sir-কে শুধু Railway Website URL দিলেই হবে।

## ধাপ ১ — ZIP Extract করো

1. ZIP Extract করো।
2. `SDP4-Railway-Full-Hosted` ফোল্ডারের ভেতরে ঢুকো।
3. নিশ্চিত হও `package.json`, `server.js`, `index.html`, `app.js`, `style.css`, `db.js` একই ফোল্ডারে আছে।

## ধাপ ২ — GitHub-এ Upload করো

1. GitHub-এ নতুন Repository তৈরি করো, যেমন `SDP4`।
2. Extract করা ফোল্ডারের **ভেতরের সব ফাইল** Repository-এর root-এ Upload করো।
3. GitHub Repository খুললে প্রথমেই `package.json` এবং `server.js` দেখা উচিত।
4. নিজের `.env` ফাইল কখনো GitHub-এ Upload করবে না। এই ZIP-এ আসল `.env` নেই।

## ধাপ ৩ — Railway-তে Website Service তৈরি করো

1. <https://railway.com/> এ Sign in করো।
2. **New Project** নির্বাচন করো।
3. **Deploy from GitHub Repo** নির্বাচন করে তোমার `SDP4` Repository বেছে নাও।
4. Railway Node.js project চিনে `npm start` দিয়ে চালাবে।

## ধাপ ৪ — Railway-তে MySQL যোগ করো

1. একই Railway Project-এর Canvas-এ **New** বা `+` চাপো।
2. **Database → MySQL** নির্বাচন করো।
3. MySQL deploy শেষ হওয়া পর্যন্ত অপেক্ষা করো।
4. MySQL Service-এর নাম যদি `MySQL` না হয়, সেটি মনে রাখো।

## ধাপ ৫ — Node.js Service-এ Variables বসাও

Node.js Website Service খুলে **Variables** ট্যাবে নিচের Variables যোগ করো:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `STORAGE_MODE` | `mysql` |
| `DB_SSL` | `false` |
| `DB_CONNECTION_LIMIT` | `5` |

এবার `MYSQL_URL` যোগ করো:

1. **Add Variable** বা **Add Reference** নির্বাচন করো।
2. MySQL Service বেছে নাও।
3. MySQL Service-এর `MYSQL_URL` variable নির্বাচন করো।
4. Save করো।

Reference দেখতে সাধারণত এমন হবে:

```text
${{MySQL.MYSQL_URL}}
```

এখানে `MySQL` তোমার database service-এর নাম অনুযায়ী বদলাতে পারে। Password নিজে কোডে লিখবে না। Railway-এর Reference ব্যবহার করবে।

**খুব গুরুত্বপূর্ণ:** Website এবং MySQL একই Railway Project-এ থাকলে Private `MYSQL_URL` ব্যবহার করবে। App-এর জন্য MySQL Public Networking বা TCP Proxy চালু করার প্রয়োজন নেই।

`PORT` নিজে থেকে সেট করবে না। Railway নিজেই `PORT` দেয়।

## ধাপ ৬ — Deploy এবং Public Link তৈরি

1. Node.js Service-এর Deployments-এ গিয়ে deployment সফল হয়েছে কি না দেখো।
2. Service → **Settings → Deploy** এ Healthcheck Path হিসেবে `/api/health` বসাও (যদি সেটিংটি থাকে)।
3. Service → **Settings → Networking** এ যাও।
4. **Generate Domain** চাপো।
5. Railway একটি Public HTTPS URL দেবে। সেটিই Sir-কে পাঠাবে।

উদাহরণ:

```text
https://your-sdp4-app.up.railway.app
```

## ধাপ ৭ — Database ঠিকমতো Connect হয়েছে কি না পরীক্ষা

তোমার Website URL-এর শেষে `/api/health` যোগ করে খোলো। যেমন:

```text
https://your-sdp4-app.up.railway.app/api/health
```

সফল হলে response-এ থাকবে:

```json
{
  "ok": true,
  "storage": "mysql",
  "database": "MySQL connected"
}
```

প্রথম সফল Start-এ Database-এর Table তৈরি হবে এবং Demo Data একবার Insert হবে। এরপর Website restart হলেও MySQL-এর ডেটা থাকবে।

## ধাপ ৮ — Sir-কে Demo দেখাও

| Role | Email | Password |
|---|---|---|
| Admin | `admin@parking-system.test` | `admin123` |
| Driver | `driver@parking-system.test` | `user123` |

## জরুরি নোট

1. Railway Web Service এক Replica-তে রাখবে। এই Project-এর বর্তমান Login Session এবং Cache এক Node.js process-এর মধ্যে থাকে। একাধিক Replica করলে আলাদা shared session/cache ব্যবস্থা দরকার হবে।
2. MySQL Service বা তার Volume Delete করবে না; করলে Database-এর ডেটা হারাতে পারো।
3. Camera/QR scan ব্যবহার করতে Browser-এ Camera Permission দিতে হবে। Railway URL HTTPS হওয়ায় Browser Camera API কাজ করার উপযোগী।
4. Demo password সবার জন্য দৃশ্যমান। বাস্তব ব্যবহার বা আসল ব্যক্তিগত তথ্যের জন্য এই Demo Login ব্যবহার করবে না।
5. Railway-র Free Credit/Trial এবং usage limit account ও বর্তমান pricing-এর ওপর নির্ভর করে। Deploy করার আগে Railway Billing/Usage দেখে নেবে।

## সমস্যা হলে

- Build fail হলে GitHub Repository root-এ `package.json` আছে কি না দেখো।
- Database connect না হলে Node.js Service-এর Variables-এ `MYSQL_URL` reference ঠিক আছে কি না দেখো।
- Deployment Logs-এ `[STARTUP ERROR]` দেখালে error message পড়ো।
- `/api/health`-এ `MySQL connected` না এলে Sir-কে Link পাঠানোর আগে Database connection ঠিক করো।
