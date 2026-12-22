# הדמיות מוצר

התמונות ב-`public/images` נוצרו כאן, כהדמיות תלת-ממד (three.js) ולא כצילומים. הן זמניות, עד שיהיו צילומים אמיתיים.

## יצירה מחדש
```bash
cd design/renders
npm install
python3 -m http.server 8765 &        # מגיש את index.html ו-scene.js
node run.js out mug:1200:1200 tote:1200:1200 giftbox:1200:1200 lanyard:1200:1200 hero:1400:1000::1
node convert.js ../../public/images out
```
דורש Playwright עם Chromium. הלוגו על המוצרים ("YOUR LOGO") והצבעים מוגדרים בראש `scene.js` (`drawLogo`, `GOLD`, `INK`).
