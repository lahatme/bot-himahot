# 🔄 הוראות שדרוג Node.js

## בעיה

אם אתה מקבל שגיאה:
```
❌ This package requires Node.js 20+ to run reliably.
You are using Node.js 16.20.2.
```

זה אומר שיש לך Node.js גרסה ישנה מדי. הבוט דורש Node.js 20.0.0 ומעלה.

## פתרון - Windows

### שיטה 1: התקנה ישירה (מומלץ)

1. **הורד Node.js LTS:**
   - לך ל: https://nodejs.org/
   - הורד את הגרסה LTS (Long Term Support)
   - זה יהיה גרסה 20.x.x או יותר

2. **התקן:**
   - הרץ את הקובץ שהורדת
   - לחץ "Next" בכל השלבים
   - זה יחליף את הגרסה הישנה

3. **בדוק:**
   ```bash
   node --version
   ```
   צריך להציג: `v20.x.x` או יותר

4. **התקן מחדש את התלויות:**
   ```bash
   # מחק את התיקיות הישנות
   rmdir /s /q node_modules
   del package-lock.json
   
   # התקן מחדש
   npm install
   ```

### שיטה 2: עם nvm-windows (למשתמשים מתקדמים)

1. **התקן nvm-windows:**
   - הורד מ: https://github.com/coreybutler/nvm-windows/releases
   - התקן את `nvm-setup.exe`

2. **התקן Node.js 20:**
   ```bash
   nvm install 20.11.0
   nvm use 20.11.0
   ```

3. **בדוק:**
   ```bash
   node --version
   ```

4. **התקן מחדש את התלויות:**
   ```bash
   npm install
   ```

## לאחר השדרוג

1. ודא שהגרסה נכונה:
   ```bash
   node --version
   ```

2. מחק את התיקיות הישנות:
   ```bash
   rmdir /s /q node_modules
   del package-lock.json
   ```

3. התקן מחדש:
   ```bash
   npm install
   ```

4. הרץ את הבוט:
   ```bash
   npm run dev
   ```

## בעיות נפוצות

### "node is not recognized"
- ודא ש-Node.js מותקן
- נסה לסגור ולפתוח מחדש את PowerShell/CMD
- בדוק ש-PATH מכיל את Node.js

### עדיין רואה גרסה ישנה
- סגור את כל חלונות הטרמינל
- פתח טרמינל חדש
- בדוק שוב: `node --version`

### npm לא עובד
- נסה: `npm install -g npm@latest`
- או התקן מחדש את Node.js

## עזרה נוספת

אם עדיין יש בעיות:
1. בדוק את הגרסה: `node --version`
2. בדוק את npm: `npm --version`
3. נסה להתקין מחדש את Node.js

