# סטודיו להדמיות (Blender)

התמונות ב-`public/images/products` ו-`public/images/mood` נוצרו כאן. הן תמונות דוגמה, ויש להחליף אותן בצילומים של המוצרים האמיתיים.

```
pip install bpy pillow
python studio.py out lava-bracelet lava-bracelet:detail lava-bracelet:mood
python compose.py out ../../public/images/products
```
קבצי `-mood` מועברים ל-`public/images/mood/<קטגוריה>.webp`.
