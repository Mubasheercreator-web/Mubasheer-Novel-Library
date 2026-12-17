MUBASHEER NOVEL LIBRARY
=======================

WHAT THIS IS
A personal, offline-first web app for storing and reading your novels.
It stores imported story files in this browser on this device using IndexedDB.
No AI API key or account is needed.

SUPPORTED IMPORT FORMATS IN THIS STARTER VERSION
- .txt
- .md
- .html / .htm
- .pdf

HOW TO USE
1. Open the app.
2. Tap "Add novels".
3. Select story files from your phone.
4. Tap a book card to read it.
5. Use the star to favourite a story.
6. Use the three-dot menu for details, export or delete.
7. Use the backup icon to export your whole library as a JSON backup.
Use the restore icon to import a previously created JSON backup.

IMPORTANT STORAGE NOTE
- Imported novels are saved in this browser's local storage database (IndexedDB).
- Clearing Chrome site data, uninstalling the browser, or resetting the phone may erase the library.
- Make regular backups using the backup button.
- A backup is a JSON file. To restore it, tap the restore icon and choose your backup JSON file.
- The app shell can work offline after it has been opened online once and its service worker has installed.
- For offline use, install it from Chrome's menu: "Add to Home screen" or "Install app".

HOSTING WITH NETLIFY
1. Extract this ZIP.
2. Upload the extracted project folder contents to a new Netlify site, or connect the folder through your preferred deployment workflow.
3. Open the Netlify URL in Chrome while online once.
4. Choose Chrome menu > Install app / Add to Home screen.

PHONE DEVELOPMENT
You can edit index.html, style.css and app.js in Acode.
This is a starter version. Test import, reading, backup and offline mode before relying on it.

NEXT IMPROVEMENTS
- DOCX and EPUB import
- Chapter table of contents and chapter navigation
- Custom book covers
- Reading themes, font choices and brightness
- Restore backup button in the visible interface
- Better progress tracking within long chapters
