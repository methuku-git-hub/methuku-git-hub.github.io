# Abhishek Methuku

[Research in probabilistic combinatorics and Lean](https://methuku-git-hub.github.io/)

This page mirrors the research projects and abstracts from [my GitHub profile](https://github.com/methuku-git-hub). The introductory paragraph links to [my earlier publications](https://sites.google.com/view/abhishekmethuku/research).

## Updating the page

GitHub Pages publishes the `docs` directory on `main`. To refresh the content from the public profile, use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
```

To build from a local copy of the profile instead, run `node build.mjs path/to/README.md`. Preview `docs/index.html` and review the changes before committing and pushing. The build uses [KaTeX](https://katex.org/) to render the mathematics as HTML and MathML. All fonts are served locally. The page works with JavaScript disabled.
