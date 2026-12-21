import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises'
import { marked } from 'marked'
import katex from 'katex'

const profileUrl = 'https://github.com/methuku-git-hub'
const readmeUrl = 'https://raw.githubusercontent.com/methuku-git-hub/methuku-git-hub/HEAD/README.md'
const pageUrl = 'https://methuku-git-hub.github.io/'
const title = 'Abhishek Methuku | Probabilistic combinatorics and Lean'
const description = 'Recent research by Abhishek Methuku and collaborators in probabilistic combinatorics, with paper abstracts, Lean formalizations and links to earlier publications.'

async function readProfile() {
  if (process.argv[2]) return readFile(process.argv[2], 'utf8')
  const response = await fetch(readmeUrl)
  if (!response.ok) throw new Error('Could not read the public profile: ' + response.status)
  return response.text()
}

const profile = (await readProfile()).replaceAll('\r\n', '\n').trim()
const [intro, projects, extra] = profile.split('\n## Research projects\n')
if (!projects || extra || !intro.startsWith('# Abhishek Methuku\n')) {
  throw new Error('The profile layout has changed. Review the headings before rebuilding.')
}

const navigation = intro.split('\n').find(line => line.startsWith('[Website]('))
const [home, publications, scholar] = Array.from(navigation.matchAll(/\]\((https:\/\/[^)]+)\)/g), m => m[1])
if (!scholar || !publications.startsWith('https://sites.google.com/')) throw new Error('Review the profile links.')
const introduction = 'I work in **probabilistic combinatorics**. Here are some of my recent results that have been formalized in Lean. For my older results, see [my Google Sites page](' + publications + ').'

// Preserve TeX before parsing Markdown so underscores and backslashes survive intact.
let expressions = 0
function render(text) {
  const maths = []
  const markdown = text.trim().replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, block, inline) => {
    const tex = (block ?? inline).trim()
    expressions++
    maths.push(katex.renderToString(tex, {
      displayMode: block !== undefined,
      output: 'htmlAndMathml', throwOnError: true, trust: false
    }))
    return 'KATEXPLACEHOLDER' + (maths.length - 1) + 'END'
  })
  if (markdown.includes('$')) throw new Error('Unmatched TeX delimiter')
  return marked.parse(markdown).replace(/KATEXPLACEHOLDER(\d+)END/g, (_, i) => maths[i]).trim()
}

const [list, footer] = projects.trim().split(/\n\n(?=\[Browse all repositories)/)
if (!footer || !list.startsWith('### ')) throw new Error('Review project list boundaries.')
const entries = list.split(/^(?=### )/m)
const ids = new Set()
const articles = entries.map(entry => {
  const id = entry.match(/^### \[.+\]\(https:\/\/github\.com\/methuku-git-hub\/([a-zA-Z0-9_-]+)/)?.[1]
  if (!id || ids.has(id) || !entry.includes('**Paper abstract**')) throw new Error('Review project ' + id)
  ids.add(id)
  return '<article id="' + id + '">\n' + render(entry) + '\n</article>'
})

const metadata = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: pageUrl,
  mainEntity: { '@type': 'Person', name: 'Abhishek Methuku', url: pageUrl,
    sameAs: [profileUrl, home, scholar], knowsAbout: ['Probabilistic combinatorics', 'Lean'] }
}

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="author" content="Abhishek Methuku">
  <meta name="description" content="${description}">
  <link rel="canonical" href="${pageUrl}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${pageUrl}">
  <link rel="stylesheet" href="katex/katex.min.css">
  <link rel="stylesheet" href="style.css">
  <script type="application/ld+json">${JSON.stringify(metadata).replaceAll('<', '\\u003c')}</script>
</head>
<body>
<header>
  <h1>Abhishek Methuku</h1>
  <p>${marked.parseInline(introduction)}</p>
  <nav aria-label="Academic links">${marked.parseInline(navigation)}</nav>
</header>
<main>
<h2 id="research-projects">Research projects</h2>
${articles.join('\n\n')}
</main>
<footer>
<p><a href="${profileUrl}">GitHub profile</a> · ${marked.parseInline(footer)}</p>
</footer>
</body>
</html>
`

const src = 'node_modules/katex'
const assets = 'docs/katex'
await mkdir(assets + '/fonts', {recursive: true})
await copyFile(src + '/LICENSE', assets + '/LICENSE.txt')
const css = await readFile(src + '/dist/katex-swap.min.css', 'utf8')
// All modern browsers understand WOFF2.
await writeFile(assets + '/katex.min.css', css.replace(/,url\([^)]+\.(woff|ttf)\) format\("[^"]+"\)/g, ''))
for (const name of await readdir(src + '/dist/fonts')) {
  if (name.endsWith('.woff2')) await copyFile(src + '/dist/fonts/' + name, assets + '/fonts/' + name)
}
await writeFile('docs/index.html', html)
console.log('Rendered ' + entries.length + ' projects and ' + expressions + ' mathematical expressions.')
