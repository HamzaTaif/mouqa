# Mauqa

Unzip the project, then open **index.html** in a modern desktop or mobile browser. Everything needed for the demo is embedded. Internet access is only needed to open official provider websites.

## Present in 60 seconds

1. Drag the 3D constellation. Pick Scholarships and filter for Pakistan or Global.
2. Choose Find my matches. Try Intermediate, Python and help with fees. Inspect the matching reasons and career projects.
3. Bookmark a programme. Open Saved, choose Preparing and check off a task.
4. Pick Remind me, choose a future time and import the downloaded calendar file. Calendar alerts depend on the device settings.
5. Switch to Roman Urdu and open Pip in the bottom right. Try “Python ke muft courses” or “KP mein internships”.

## Editing

The web folder contains the HTML, CSS, JavaScript, bilingual opportunity catalogue, Pip question matching and the 3D viewer. The assets folder contains two original glTF models, fallback renders, DM Sans and Fraunces with their licences. From the extracted directory run `python3 -m http.server 8000` and open http://localhost:8000/web/ to work on the split source. For the single-file version, open index.html directly. After editing the source you can rebuild the portable index with `python3 rebuild.py`.

The optional Blender 4.3 scripts in blender/ regenerate the constellation and Pip. From that directory use `blender --background --factory-startup --python sky.py` and `blender --background --factory-startup --python bird.py`. If you change the models, update assets/ and the points used by web/app.js.

## How it works

Mauqa compares the student’s qualification with audience tags, then ranks skill keywords by inverse document frequency and takes fee preference into account. Pip uses local English and Roman Urdu intent and keyword matching. The catalogue includes 16 records with official links, including an archive example flagged in the directory. Check current openings, deadlines and eligibility with the provider.

The profile stays in memory. An optional email is included as contact information in calendar exports. This is a local app. Bookmarks, checklist progress, last exported reminder time and language preferences use browser storage where available. Removing a bookmark cannot remove events already imported into your calendar. This build does not use a cloud login, generative AI, background scraping, scheduled emails or live data feeds.
