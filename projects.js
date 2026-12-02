/**
 * Project Inventory for thezorg.github.io
 *
 * To publish a new HTML project:
 * 1. Drop its files in `projects/<slug>/` (with an `index.html`).
 * 2. Add a new entry to the top of `window.PROJECTS` below.
 *
 * Optional fields:
 * - `preview`: "perspective" (custom canvas) or omit for a clean typographic cover
 * - `image`: relative path to a preview screenshot (e.g., "./projects/<slug>/preview.png")
 * - `highlightsTitle` & `highlights`: expandable list of chapters, features, or notes
 * - `sourceHref`: link to the source folder or repository
 */
window.PROJECTS = [
  {
    id: 'perspective-lessons',
    title: 'Perspective — Interactive Visual Geometry Lessons',
    description:
      'Seven progressive, interactive lessons on perspective drawing taught through visual geometry rather than formulas — from sight rays and Thales\u2019 semicircle to measuring points, ellipses, field of view, and 4- and 5-point curvilinear projections.',
    href: './projects/perspective-lessons/',
    sourceHref:
      'https://github.com/TheZorg/thezorg.github.io/tree/master/projects/perspective-lessons',
    date: '2026-12',
    dateLabel: 'Dec 2026',
    tags: ['Geometry', 'Interactive', 'Canvas'],
    preview: 'perspective',
    previewCaption: 'Move cursor to rotate station point',
    highlightsTitle: '7-lesson syllabus',
    highlights: [
      'Sight rays, 3D directions, and vanishing points',
      'Right angles, true cubes, and the station point semicircle',
      'Measuring exact distances in depth',
      'Fast construction shortcuts and proportional rhythms',
      'Circles, ellipses, cylinders, and vaulted arches',
      'Field of view, the 60-degree cone, and edge distortion',
      'Curvilinear perspective: 4-point cylinders and 5-point domes',
    ],
  },
];
