# Abhishek Methuku

[Research in probabilistic combinatorics and Lean](https://methuku-git-hub.github.io/)

This page mirrors the research projects and abstracts from [my GitHub profile](https://github.com/methuku-git-hub). The introductory paragraph links to [my earlier publications](https://sites.google.com/view/abhishekmethuku/research).

## Updating the page

The [Pages workflow](https://github.com/methuku-git-hub/methuku-git-hub.github.io/actions/workflows/pages.yml) checks the public profile daily at 7:17 a.m. Chicago time. It publishes changes to GitHub Pages and saves the resulting HTML here. It never edits the profile. To refresh immediately, select **Run workflow** in the Actions tab.

If GitHub pauses the schedule after [60 days of repository inactivity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), select **Enable workflow** and then **Run workflow**.

For a local preview, use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
```

To build from a local copy of the profile instead, run `node build.mjs path/to/README.md`. Preview `docs/index.html` and review the changes before committing and pushing. The build uses [KaTeX](https://katex.org/) to render the mathematics as HTML and MathML. All fonts are served locally. The page works with JavaScript disabled.
