# Portfolio

Ansh Chhikara's portfolio site: https://anshchhikara.vercel.app. Static files, no build step. Vercel deploys each push to `main`.

- Edit text in `content/`. `content/site.json` lists the links, the numbers and the files each section shows. A section with no files is hidden.
- Add a project: put a `.md` file in `content/projects/` and add its path to `sections.projects.files`.
- After an edit in `content/`: run `python3 scripts/sync-fallback.py`, and raise the version (`20261229c`) in `index.html` and `js/app.js`.
- `content/build/` holds the steps of the "How I build" diagram. Its layout in `css/style.css` expects six steps.
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000.

Built from [Barqawiz/ahmadai](https://github.com/Barqawiz/ahmadai) by Ahmad Albarqawi, under the [MIT License](./LICENSE).
