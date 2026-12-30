import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { marked } from 'marked'
import katex from 'katex'

const profileUrl = 'https://github.com/methuku-git-hub'
const readmeUrl = 'https://raw.githubusercontent.com/methuku-git-hub/methuku-git-hub/HEAD/README.md'
const site = 'https://methuku-git-hub.github.io/'
const records = JSON.parse(await readFile('papers.json', 'utf8'))

async function readProfile() {
  if (process.argv[2]) return readFile(process.argv[2], 'utf8')
  const response = await fetch(readmeUrl, {signal: AbortSignal.timeout(30000)})
  if (!response.ok) throw new Error('Could not read the public profile: ' + response.status)
  return response.text()
}

const source = await readProfile()
const digest = createHash('sha256').update(source).digest('hex')
const profile = source.replaceAll('\r\n', '\n').trim()
const [intro, projects, extra] = profile.split('\n## Research projects\n')
if (!projects || extra || !intro.startsWith('# Abhishek Methuku\n')) {
  throw new Error('The profile layout has changed. Review the headings before rebuilding.')
}
const linkRow = intro.split('\n').find(line => line.startsWith('[Website]('))
// The GitHub profile points here. Avoid a redundant link back to this very page.
const navigation = linkRow.split(' · ').filter(link => !link.endsWith('(' + site + ')')).join(' · ')
const links = new Map(Array.from(navigation.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g), m => [m[1], m[2]]))
const home = links.get('Website')
const publications = links.get('Publications')
const scholar = links.get('Google Scholar')
if (!home || !scholar || !publications?.startsWith('https://sites.google.com/')) throw new Error('Review profile links.')
const introduction = intro.slice(intro.indexOf('\n') + 1).replace(linkRow, '').trim()

const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const tag = (name, value) => `<meta name="${name}" content="${escape(value)}">`
marked.use({
  walkTokens(token) {
    if (token.type === 'html' || token.type === 'image' || (token.type === 'link' && !token.href.startsWith('https://'))) {
      throw new Error('Review the new markup in the profile before publishing.')
    }
  }
})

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

function layout({title, description, url, metadata, tags, body}) {
  const base = url === site ? '' : '../../'
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  ${tag('description', description)}
  <link rel="canonical" href="${url}">
  ${tags.join('\n  ')}
  <meta property="og:type" content="${url === site ? 'website' : 'article'}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <link rel="stylesheet" href="${base}katex/katex.min.css">
  <link rel="stylesheet" href="${base}style.css">
  <script type="application/ld+json">${JSON.stringify(metadata).replaceAll('<', '\\u003c')}</script>
</head>
<body>
${body}
</body>
</html>
`
}

const [list, footer] = projects.trim().split(/\n\n(?=\[Browse all repositories)/)
if (!footer || !list.startsWith('### ')) throw new Error('Review project list boundaries.')
const articles = []
const works = []
const urls = new Set([site])
const addresses = new Set()
const released = await readdir('public-pdfs', {withFileTypes:true})
  .catch(err => { if (err.code !== 'ENOENT') throw err; return [] })

// Dividers, list numbers and old GitHub anchors belong to the profile only.
// Keep them out of abstracts, citation titles and individual paper pages.
const entries = list.replace(/\n\n---\n\n(?=### )/g, '\n\n').split(/^(?=### )/m)
for (const entry of entries) {
  const heading = entry.match(/^### (?:([1-9]\d*)\. )?\[(.+)\]\((https:\/\/github\.com\/methuku-git-hub\/([a-zA-Z0-9_-]+)[^)\s]*)\)(?:<a name="[\p{L}\p{N}_-]+"><\/a>)?\n/u)
  if (!heading) throw new Error('Review a new project heading.')
  const [, number, title, repository, id] = heading
  if (number && Number(number) !== articles.length + 1) throw new Error('Check project numbering at ' + title)
  const record = records[id] ?? {}
  const slug = record.slug || id.toLowerCase()
  const path = 'papers/' + slug + '/'
  const url = site + path
  for (const address of [slug, ...(record.aliases ?? [])]) {
    if (!/^[a-z0-9_-]+$/.test(address) || addresses.has(address)) throw new Error('Check the address for ' + id)
    addresses.add(address)
  }
  urls.add(url)
  const [byline, ...details] = entry.slice(heading[0].length).trim().split(/\n\n+/)
  const authorText = byline.match(/^\*\*Paper authors:\*\* (.+?)\.?$/)?.[1]
  if (!authorText) throw new Error('Check the byline for ' + title)
  const authors = authorText.split(/,\s+(?:and\s+)?|\s+and\s+/).map(name => name.trim())
  // A paper row in the README belongs next to the byline on both pages.
  const paperRow = /^\[(?:PDF draft|Paper \(PDF\))\]\(/.test(details[0]) ? details.shift() : null
  const [notes, abstractAndRelated] = details.join('\n\n').split('**Paper abstract**')
  if (!abstractAndRelated?.trim()) throw new Error('Check the abstract for ' + title)
  const [abstract, related] = abstractAndRelated.trim().split(/\n\n(?=\*\*Related result\*\*)/)
  const abstractHtml = render(abstract)
  const relatedHtml = related ? '\n' + render(related) : ''
  const description = record.description || (title + ' by ' + authorText + '. Abstract and Lean formalization.')
  const dir = 'docs/' + path
  await mkdir(dir, {recursive:true})
  const pdf = released.find(f => f.isFile() && f.name === slug + '.pdf')
  const pdfUrl = url + slug + '.pdf'
  if (pdf) {
    const bytes = await readFile('public-pdfs/' + pdf.name)
    if (bytes.subarray(0,5).toString() !== '%PDF-') throw new Error('Invalid PDF for ' + title)
    await writeFile(dir + pdf.name, bytes)
    urls.add(pdfUrl)
  }

  // The paper link stays on this site. Only add an external link for a confirmed arXiv entry.
  const {arxiv, license} = record
  if (arxiv && !/^\d{4}\.\d{4,5}(?:v[1-9]\d*)?$/.test(arxiv)) throw new Error('Check the arXiv ID for ' + title)
  const arxivUrl = arxiv && 'https://arxiv.org/abs/' + arxiv
  const pdfLinks = []
  if (pdf) pdfLinks.push(`<a href="${pdfUrl}">Paper (PDF)</a>`)
  if (arxiv) pdfLinks.push(`<a href="${arxivUrl}">arXiv ${arxiv}</a>`)
  if (paperRow && (!pdf || !paperRow.includes('](' + pdfUrl + ')'))) {
    throw new Error('The profile PDF does not match the local public draft for ' + id)
  }
  const paperLinks = paperRow
    ? render(paperRow).replace(/^<p>/, '<p class="paper-links">')
    : pdfLinks.length ? '<p class="paper-links">' + pdfLinks.join(' · ') + '</p>' : ''
  const repoLink = `<a href="${escape(repository)}">GitHub repository</a>`
  function renderNotes(text) {
    const html = render(text)
    const linked = html.replace(/<p>(?=<a href=)/, '<p>' + repoLink + ' · ')
    return linked.includes(repoLink) ? linked : html + '\n<p>' + repoLink + '</p>'
  }
  const leanHtml = renderNotes(notes)

  articles.push(`<article id="${id}">
<h3>${number ? number + '. ' : ''}<a href="${path}">${escape(title)}</a></h3>
${render(byline)}${paperLinks ? '\n' + paperLinks : ''}
${leanHtml}
<p><strong>Paper abstract</strong></p>
${abstractHtml}${relatedHtml}
</article>`)

  const tags = [tag('citation_title', title), ...authors.map(name => tag('citation_author', name)),
    tag('citation_language', 'en'), tag('citation_abstract_html_url', url)]
  // Only a confirmed manuscript year belongs here. Lean proof dates are independent.
  if (record.year) tags.push(tag('citation_publication_date', record.year))
  if (pdf) tags.push(tag('citation_pdf_url', pdfUrl))
  if (arxiv) tags.push(tag('citation_arxiv_id', arxiv.replace(/v\d+$/, '')))
  const metadata = {
    '@context': 'https://schema.org', '@type': 'ScholarlyArticle', '@id': url + '#article',
    name: title, headline: title, description, url, mainEntityOfPage: url, inLanguage: 'en',
    ...(arxiv ? {sameAs: arxivUrl} : {}),
    ...(license ? {license} : {}),
    author: authors.map(name => ({'@type': 'Person', name, ...(name === 'Abhishek Methuku' ? {url: site} : {})})),
    abstract: abstract.replace(/\n+/g,' '), ...(pdf ? {encoding: {'@type':'MediaObject', contentUrl:pdfUrl, encodingFormat:'application/pdf'}} : {})
  }
  works.push({'@type':'ScholarlyArticle', '@id':url+'#article', name:title, url})
  const body = `<main class="paper">
<article>
<header>
  <h1 class="citation_title">${escape(title)}</h1>
  <p class="citation_author">${escape(authorText)}</p>
  ${record.year ? '<p class="year">Manuscript, ' + record.year + '</p>' : ''}
  ${paperLinks}
</header>
<section class="abstract">
<h2>Abstract</h2>
${abstractHtml}
</section>
<section>
<h2>Lean formalization</h2>
${leanHtml}${relatedHtml}
</section>
</article>
</main>
<footer><p><a href="../../#${id}">← All research projects</a> · <a href="${escape(publications)}">Earlier publications</a></p></footer>`
  const page = layout({title, description, url, tags, metadata, body})
  await writeFile(dir + 'index.html', page)
  // Preserve links created during a repository rename. Only the canonical
  // address appears in the sitemap and in the article metadata.
  for (const alias of record.aliases ?? []) {
    const alternate = 'docs/papers/' + alias
    await mkdir(alternate, {recursive:true})
    await writeFile(alternate + '/index.html', page)
  }
}

const metadata = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: site,
  mainEntity: { '@type': 'Person', name: 'Abhishek Methuku', url: site,
    sameAs: [profileUrl, home, scholar], knowsAbout: ['Probabilistic combinatorics', 'Lean'] },
  hasPart: works
}
const body = `<header>
  <h1>Abhishek Methuku</h1>
  ${render(introduction)}
  <nav aria-label="Academic links">${marked.parseInline(navigation)}</nav>
</header>
<main>
<h2 id="research-projects">Research projects</h2>
${articles.join('\n\n')}
</main>
<footer>
<p><a href="${profileUrl}">GitHub profile</a> · ${marked.parseInline(footer)}</p>
</footer>`
const html = layout({
  title: 'Abhishek Methuku | Probabilistic combinatorics',
  description: 'Recent research by Abhishek Methuku and collaborators in probabilistic combinatorics, with paper abstracts, Lean formalizations and links to earlier publications.',
  url: site,
  tags: [
    tag('author', 'Abhishek Methuku'),
    tag('profile-sha256', digest),
    tag('msvalidate.01', 'DCD72765D5891958E43AEED93B894D21'),
    tag('google-site-verification', 'Du_W5TXow1JUktx43G0Wa5-QQJVdtksqv4IGL3qLIPI')
  ],
  metadata, body
})

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].map(url => '  <url><loc>' + url + '</loc></url>').join('\n')}
</urlset>
`
await writeFile('docs/sitemap.xml', sitemap)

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
console.log('Rendered ' + articles.length + ' projects and ' + expressions + ' mathematical expressions.')
