# Quote Saver

Keep a short notebook of quotations in your browser. Write a line, add an optional author, and press **Ctrl + Enter** or **⌘ + Enter** to save. Open **Saved quotes** to copy, edit or delete an entry.

## Try it

Open [index.html](index.html) in a browser, or run the following command in the repository and visit [localhost](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Try the fictional example “A ticket stub carries a tiny sketch.” Leave the author blank to see **Unknown**. Reload and open **Saved quotes** to check that your browser kept it.

## Storage and recovery

- The app uses the original `quotes` key in local storage. It needs no server, account, third-party scripts or API keys.
- A failed save keeps your draft in the form. Retry before closing or reloading the page. An unreadable collection is left untouched.
- If another tab changed the collection before an edit or deletion, the app refreshes the list instead of applying the change to the wrong entry. This is an optimistic check and does not lock simultaneous writes.
- Data belongs to the browser profile and origin. Other pages on that origin can access it, including other projects on the same GitHub Pages hostname. Avoid sensitive information. Clearing site data removes the notebook.
- Clipboard access depends on the browser and page permissions. If it fails, select and copy the text manually.

## Test

Run `node --check script.js` for a syntax check. With Python Playwright and Chrome installed, run `python browser_test.py`. The test uses temporary browser profiles and fictional entries. It checks storage failures, retry, reload, editing, stale deletion, copy denial, literal text rendering and mobile layout at 320, 390 and 1280 pixels.

## Hosting

For GitHub Pages select the `main` branch and the root folder. There is no build step. The HTML, CSS and JavaScript can also be opened together from disk. Persistence on local file URLs varies by browser.
