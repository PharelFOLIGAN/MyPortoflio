# Folly Pharel FOLIGAN — Portfolio

A static French-language portfolio. There is no framework build step; Netlify publishes the repository root as configured in `netlify.toml`.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Serve over HTTP rather than opening `index.html` directly so browser features such as clipboard access behave like production.

## Tests

Node.js 22 or newer is recommended. Install the locked development dependencies and run the smoke suite:

```sh
npm ci
npm test
```

The tests cover assistant intent matching, key UI interactions (theme persistence, skill filtering, project expansion, chat state, clipboard feedback, and navigation), and local document references.

## Where to edit

- `index.html`: visible French content, links, SEO/social metadata, and page structure.
- `assets/css/portfolio.css`: all page styles.
- `assets/js/portfolio.js`: page interactions.
- `assets/js/assistant.js`: assistant profile data, project matching, and responses.
- `assets/images/portfolio-social.svg` / `portfolio-social.png`: editable source and 1200 × 630 social preview.

When updating education, skills, projects, or contact details, keep the visible page and assistant profile consistent; the tests guard the current education status and skill categories. The Folder Compressor repository is shown as `arielleEi/Folder-Compressor` so its public repository owner is clear.

## Deployment

Netlify uses the repository root as its publish directory. No build command is needed. Keep `og:url`, the canonical URL, and the absolute social-image URLs in `index.html` aligned with the production domain if it changes.
