# Rajkumar Khatua — BI & Analytics Portfolio

Personal portfolio website showcasing business intelligence, analytics, dashboarding, and workflow automation projects.

**Live website:** [rajkumarkhatua.me](https://rajkumarkhatua.me)

## Focus areas

- Business intelligence and executive reporting
- Zoho Analytics and the Zoho ecosystem
- SQL, data modelling, and reporting automation
- Power BI and business performance analysis

## Repository structure

- `index.html` — portfolio homepage
- `blog.html` — case-study and article listing
- `case-study-*.html` — published static case studies
- `post.html` — template used to generate Sanity-powered case studies
- `build-posts.js` — fetches published posts from Sanity and generates static HTML
- `assets/` — stylesheets, scripts, images, and other static assets
- `.github/workflows/sanity-build.yml` — GitHub Actions workflow for publishing generated case studies

## Local development

This is primarily a static website. You can preview it with any local static HTTP server.

The Sanity publishing script requires Node.js 20 or later and the dependencies in `package-lock.json`.

```bash
npm ci
node build-posts.js
```

The build script reads published `post` documents from the configured Sanity dataset, generates `case-study-<slug>.html` files from `post.html`, and updates `sitemap.xml`.

## Automated publishing

The GitHub Actions workflow can be started manually with **Actions → Automated Sanity Build → Run workflow**, or by a `repository_dispatch` event of type `sanity-publish`.

The workflow installs the exact locked dependency versions, runs the generator, and commits only generated case-study HTML files and the sitemap when they have changed.

## Notes

- Do not commit `.env` files, API tokens, credentials, or local dependencies.
- The public portfolio includes both professional case studies and demonstration projects. Refer to each case study for its stated scope and data context.
- This repository is maintained as a personal portfolio; project details and outcome claims should be interpreted in the context described on the relevant project page.

## Contact

- [LinkedIn](https://www.linkedin.com/in/rajkumarkhatua/)
- [GitHub](https://github.com/Rajkumar-Khatua)
- [Email](mailto:work.rajkumarkhatua@gmail.com)
