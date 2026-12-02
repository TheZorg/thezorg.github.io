# thezorg.github.io

Personal GitHub Pages index for self-contained HTML projects and interactive browser experiments.

## Structure

```text
.
├── .nojekyll               # Serve static files directly without Jekyll processing
├── index.html              # Project inventory landing page
├── styles.css              # Design tokens and layout styles (light & dark themes)
├── projects.js             # Project catalog metadata
├── app.js                  # Inventory rendering, filtering, and canvas preview
└── projects/
    └── perspective-lessons/
        ├── index.html
        ├── lesson-plan.md
        └── README.md
```

## Publishing a new project

1. Add your project folder under `projects/<slug>/` with an `index.html`.
2. Add an entry to `window.PROJECTS` in [`projects.js`](./projects.js).
3. Commit and push to `master` — GitHub Pages publishes it automatically.
