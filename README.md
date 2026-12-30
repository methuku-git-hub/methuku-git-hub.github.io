# Abhishek Methuku

[Research in probabilistic combinatorics and Lean](https://methuku-git-hub.github.io/)

This page mirrors the research projects and abstracts from [my GitHub profile](https://github.com/methuku-git-hub).

## Updating the page

Edit the [profile README](https://github.com/methuku-git-hub/methuku-git-hub/blob/main/README.md) to change the introduction, project order, authors, abstracts or links. The [Pages workflow](https://github.com/methuku-git-hub/methuku-git-hub.github.io/actions/workflows/pages.yml) is scheduled to check every 15 minutes. GitHub may delay scheduled runs. To refresh immediately, select **Run workflow** in the Actions tab.

In the profile, number the headings in order using `### 1. [Paper title](repository URL)` and put a `---` divider between projects. When reordering projects, keep each existing HTML anchor with its title so that older links still work. The numbers appear only on the two project lists. The individual paper pages and citation metadata use the original titles.

The workflow reads the README at a specific public commit. When its SHA-256 digest matches the one in the saved homepage and the live HTML matches the saved copy, scheduled runs skip the build. Otherwise the workflow renders the homepage and paper pages, publishes them and saves the new homepage and sitemap here. It never writes to the profile. Pushes to this repository and manual runs always rebuild.

If GitHub pauses the schedule after [60 days of repository inactivity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), select **Enable workflow** and then **Run workflow**.

For a local preview, use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
```

To build from a local copy of the profile instead, run `node build.mjs path/to/README.md`. Preview `docs/index.html` and review the changes before committing and pushing. The build uses [KaTeX](https://katex.org/) to render the mathematics as HTML and MathML. All fonts are served locally. The page works with JavaScript disabled.

## Paper pages and PDFs

The build generates a page for each abstract under `docs/papers/` and lists every page in the sitemap. The title, authors and abstract come from the public profile. Stable URL names, confirmed manuscript years and search descriptions live in [papers.json](papers.json). For a new paper without an entry, the URL uses its lowercase repository name. The manuscript year stays blank until supplied.

To release a PDF, place the public file in `public-pdfs/` with the URL name from `papers.json` followed by `.pdf`. For example, `public-pdfs/vu-conjecture.pdf` will appear at `/papers/vu-conjecture/vu-conjecture.pdf`. The build adds citation metadata and a link to the hosted file. Once the PDF is live, put the direct link in its own paragraph under the paper authors in the profile, using the label **PDF draft** or **Paper (PDF)**. The site reuses that paragraph and checks the URL against the local PDF. Only commit files intended for public release.
