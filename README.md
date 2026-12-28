# Portfolio

Ansh Chhikara's portfolio site. Static files, no build step.

- Edit text in `content/`. `content/site.json` lists the links, the numbers and the files each section shows. A section with no files is hidden.
- Add a project: put a `.md` file in `content/projects/` and add its path to `sections.projects.files`.
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000.

Built from [Barqawiz/ahmadai](https://github.com/Barqawiz/ahmadai) by Ahmad Albarqawi, under the [MIT License](./LICENSE).
