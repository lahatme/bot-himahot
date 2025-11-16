# 📋 הוראות התקנה מפורטות

## דרישות מוקדמות

1. **Node.js** - גרסה 20.0.0 ומעלה ⚠️ **חובה!**
2. **MongoDB** - גרסה 5.0 ומעלה (יכול להיות מקומי או בענן)
3. **WhatsApp** - חשבון WhatsApp פעיל

### שדרוג Node.js

אם יש לך Node.js גרסה ישנה יותר (כמו 16.x), יש לשדרג:

**Windows:**
1. הורד את Node.js LTS מ: https://nodejs.org/
2. התקן את הגרסה החדשה (זה יחליף את הגרסה הישנה)
3. בדוק את הגרסה: `node --version` (צריך להיות 20.x.x או יותר)

**או עם nvm-windows:**
```bash
# התקן nvm-windows מ: https://github.com/coreybutler/nvm-windows
nvm install 20.11.0
nvm use 20.11.0
```

**לאחר השדרוג:**
```bash
node --version  # צריך להציג 20.x.x או יותר
npm install     # נסי שוב להתקין את התלויות
```

## שלבי התקנה

### 1. התקנת תלויות

```bash
npm install
```

### 2. הגדרת MongoDB

אם אין לך MongoDB מותקן:

**Windows:**
- הורד מ: https://www.mongodb.com/try/download/community
- התקן והרץ את השירות

**או השתמש ב-MongoDB Atlas (חינמי):**
- הירשם ב: https://www.mongodb.com/cloud/atlas
- צור cluster חדש
- קבל את ה-connection string

### 3. יצירת קובץ .env

צור קובץ `.env` בתיקיית הפרויקט עם התוכן הבא:

```env
# MongoDB Connection
# אם MongoDB מקומי וללא אימות (ברירת מחדל):
MONGODB_URI=mongodb://127.0.0.1:27017/bot-himaot
# או אם MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/bot-himaot

# WhatsApp Configuration
WHATSAPP_SESSION_PATH=./sessions

# Cron Jobs Configuration
DAILY_REPORT_TIME=20:00
WEEKLY_REPORT_DAY=0
WEEKLY_REPORT_TIME=20:00
MONTHLY_REPORT_DAY=1
MONTHLY_REPORT_TIME=20:00

# Alert Configuration
FEEDING_ALERT_HOURS=3
```

### 4. הרצת הבוט

**מצב פיתוח (עם hot reload):**
```bash
npm run dev
```

**מצב ייצור:**
```bash
npm run build
npm start
```

### 5. חיבור ל-WhatsApp

כאשר תריץ את הבוט בפעם הראשונה, תראה QR code במסוף.

1. פתחי WhatsApp בטלפון
2. לכי להגדרות > מכשירים מקושרים
3. לחצי על "קשר מכשיר"
4. סרקי את ה-QR code

הבוט יתחבר אוטומטית!

## בדיקת תקינות

לאחר ההתקנה, שלחי לעצמך הודעה ב-WhatsApp:
- **"עזרה"** - כדי לראות את כל הפקודות

## פתרון בעיות

### הבוט לא מתחבר ל-WhatsApp
- ודאי שה-QR code נסרק בהצלחה
- בדוק שהאינטרנט פעיל
- נסי למחוק את תיקיית `sessions/` ולהתחיל מחדש

### שגיאת חיבור ל-MongoDB
- ודאי ש-MongoDB רץ
- בדוק את ה-connection string ב-.env
- ודאי שה-firewall מאפשר חיבור

### שגיאת Node.js - גרסה לא תואמת

אם אתה מקבל שגיאה:
```
❌ This package requires Node.js 20+ to run reliably.
You are using Node.js 16.20.2.
```

**פתרון:**
1. שדרג את Node.js לגרסה 20+ (ראה הוראות למעלה)
2. ודא שהגרסה החדשה פעילה: `node --version`
3. מחק את `node_modules` ו-`package-lock.json`
4. הרץ שוב: `npm install`

### שגיאות TypeScript
```bash
npm run build
```
אם יש שגיאות, בדוק שהגרסה של TypeScript תואמת.

## תמיכה

לבעיות או שאלות, פתחי issue ב-GitHub.

