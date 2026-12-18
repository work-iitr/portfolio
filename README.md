# work-iitr · Business software portfolio

Ten interactive projects for small-business workflows. Each demo starts with fictional sample data, accepts edited inputs, and exports results as CSV. All processing happens in the browser.

| Project | What to try |
| --- | --- |
| ScopeQuote | Change the line items, discount, and tax rate to produce an estimate. |
| Break-even Lab | Model unit economics and compare three sales volumes. |
| Stockroom | Prioritize inventory below its calculated reorder point. |
| Pipeline Brief | Estimate probability-weighted sales and identify overdue follow-ups. |
| Campaign Brief | Compare acquisition cost and return on ad spend. |
| SlotPlanner | Generate appointments around blocked time and booking gaps. |
| Support Board | Rank tickets by how close they are to their response targets. |
| Capacity Map | Compare planned team hours with available capacity. |
| Feedback Radar | Rank survey categories by average rating and inspect representative comments. |
| Catalog Cleaner | Normalize product SKUs, flag duplicates, and export unique products. |

## Run locally

From this folder, run `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). No packages or API keys are required. An HTTP server is needed for the JavaScript modules.

## Publish on GitHub Pages

Upload the contents of this folder to the root of `work-iitr/portfolio`. In the repository, open **Settings → Pages**, select **Deploy from a branch**, choose the default branch and **/ (root)**, then save. After deployment, the site should be available at [work-iitr.github.io/portfolio](https://work-iitr.github.io/portfolio/).

## Project inquiries

[Open a public GitHub inquiry](https://github.com/work-iitr/portfolio/issues/new?title=Project%20inquiry) with a short description of the workflow and what you want to improve. Keep client records and other confidential information out of public issues.

## Source

- `catalog.mjs` contains each project's inputs and calculation logic.
- `app.mjs` renders the gallery, forms, results, and downloads.
- `index.html` and `style.css` define the page and responsive layout.
