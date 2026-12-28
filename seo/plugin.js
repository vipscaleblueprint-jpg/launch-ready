/*
 * Search and AI-assistant ("GEO") support, generated at build time.
 *
 * The page is drawn by JavaScript, which most AI crawlers don't run, so without
 * this they see an empty page. Into index.html go the meta tags, structured data
 * (schema.org JSON-LD) and a plain-HTML copy of the content with every picture
 * described; beside it, llms.txt, robots.txt and (with a site address) an image
 * sitemap. Built pictures also get readable file names and embedded
 * descriptions. The words come from src/seo/content.js and from the same data
 * files the page itself uses.
 *
 * Full addresses (canonical and share links, sitemap) use SITE.url from
 * src/seo/content.js; set SITE_URL to build for a different one.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { runnerImport } from 'vite'
import { IMAGES, SITE } from '../src/seo/content.js'
import { CONSULTATION_URL, HIRE_URL } from '../src/booking.js'
import withMetadata from './webpMetadata.js'

const SITE_URL = (process.env.SITE_URL || SITE.url).replace(/\/+$/, '')

const slug = (text) =>
  text
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()

const html = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const absolute = (url) => SITE_URL + url
const NAMED = new Map(Object.values(IMAGES).filter((i) => i.name).map((i) => [i.file, i.name]))

function assetFileNames(info) {
  const original = info.originalFileNames?.[0]?.replaceAll('\\', '/')
  if (!original) return 'assets/[name]-[hash][extname]'
  const name = NAMED.get(original) ?? slug(path.basename(original, path.extname(original)))
  return `assets/${name}-[hash][extname]`
}

// The same data the page renders (asset imports come back as "/src/assets/…")
async function pageData(root) {
  const load = async (file) => (await runnerImport(path.join(root, file), { root, configFile: false, logLevel: 'error' })).module
  const [{ CASES }, { TESTIMONIALS }, { FAQS }] = await Promise.all([
    load('src/components/caseStudies.js'),
    load('src/components/testimonialData.js'),
    load('src/components/faqData.js'),
  ])
  return { CASES, TESTIMONIALS, FAQS }
}

const sourceOf = (url) => decodeURI(url).replace(/^\//, '')
const caseName = (study) => `${study.client}: ${study.title.join(' ').replace(/,\s*$/, '')}`
const caseAlt = (study) => `Screenshot of the case study “${caseName(study)}”`
const results = (study) => (study.badges ?? []).map((b) => [b.text, b.subtext].filter(Boolean).join(' '))

// Everything that gets described, with the address each picture has in this build
function describe({ CASES, TESTIMONIALS, FAQS }, urlFor) {
  const photos = Object.entries(IMAGES).map(([key, image]) => ({ key, url: urlFor(image.file), alt: image.alt }))
  const cases = CASES.map((study) => ({
    ...study,
    name: caseName(study),
    results: results(study),
    picture: study.still ? { url: urlFor(sourceOf(study.still)), alt: caseAlt(study) } : null,
  }))
  const testimonials = TESTIMONIALS.map((t) => ({
    ...t,
    picture: { url: urlFor(sourceOf(t.avatar)), alt: `${t.name}, ${t.role}` },
  }))
  return { photos, cases, testimonials, faqs: FAQS }
}

const PORTRAITS = ['hero', 'heroShades', 'seated', 'thoughtful', 'wink', 'chair', 'telephone']

function structuredData({ photos, cases, faqs }) {
  const id = (name) => `${SITE_URL}/#${name}`
  const portraits = photos.filter((p) => PORTRAITS.includes(p.key))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': id('website'), url: absolute('/'), name: SITE.name, description: SITE.description, inLanguage: 'en' },
      {
        '@type': 'ProfilePage',
        '@id': id('page'),
        url: absolute('/'),
        name: SITE.title,
        isPartOf: { '@id': id('website') },
        mainEntity: { '@id': id('person') },
        primaryImageOfPage: { '@id': id('image-hero') },
      },
      {
        '@type': 'Person',
        '@id': id('person'),
        name: SITE.name,
        alternateName: SITE.alternateName,
        url: absolute('/'),
        jobTitle: SITE.roles,
        description: `${SITE.description} ${SITE.about}`,
        homeLocation: { '@type': 'Place', name: SITE.from },
        knowsAbout: SITE.services,
        image: portraits.map((p) => ({ '@id': id(`image-${p.key}`) })),
        makesOffer: SITE.services.map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
      },
      ...portraits.map((p) => ({
        '@type': 'ImageObject',
        '@id': id(`image-${p.key}`),
        contentUrl: absolute(p.url),
        name: p.alt,
        caption: p.alt,
        about: { '@id': id('person') },
        representativeOfPage: p.key === 'hero',
      })),
      {
        '@type': 'FAQPage',
        '@id': id('faq'),
        url: absolute('/'),
        isPartOf: { '@id': id('website') },
        about: { '@id': id('person') },
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a.replaceAll('\n\n', ' ') },
        })),
      },
      {
        '@type': 'ItemList',
        '@id': id('case-studies'),
        name: `${SITE.name} case studies`,
        itemListElement: cases.map((study, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'CreativeWork',
            name: study.name,
            ...(study.url ? { url: study.url } : {}),
            ...(study.picture ? { image: { '@type': 'ImageObject', contentUrl: absolute(study.picture.url), caption: study.picture.alt } } : {}),
            contributor: { '@id': id('person') },
          },
        })),
      },
    ],
  }
}

// The content as plain HTML. React replaces it as soon as the page runs.
function staticCopy({ photos, cases, testimonials, faqs }) {
  const figure = ({ url, alt }) =>
    `<figure><img src="${html(url)}" alt="${html(alt)}" loading="lazy" decoding="async"><figcaption>${html(alt)}</figcaption></figure>`
  return [
    '<main class="seo-static">',
    `<h1>${html(SITE.name)} — ${html(SITE.roles.join(' & '))}</h1>`,
    `<p>${html(SITE.description)}</p><p>${html(SITE.about)}</p><p>From ${html(SITE.from)}.</p>`,
    `<h2>Services</h2><ul>${SITE.services.map((s) => `<li>${html(s)}</li>`).join('')}</ul>`,
    `<h2>Photos</h2>${photos.map(figure).join('')}`,
    '<h2>Case studies</h2>',
    ...cases.map((c) =>
      [
        `<article><h3>${html(c.name)}</h3>`,
        c.project ? `<p>${html(c.project)}</p>` : '',
        c.results.length ? `<p>Results: ${html(c.results.join('; '))}</p>` : '',
        c.summary ? `<p>${html(c.summary)}</p>` : '',
        c.steps?.length ? `<ul>${c.steps.map(([t, d]) => `<li><strong>${html(t)}</strong>: ${html(d)}</li>`).join('')}</ul>` : '',
        c.url ? `<p><a href="${html(c.url)}">${html(c.url)}</a></p>` : '',
        c.picture ? figure(c.picture) : '',
        '</article>',
      ].join(''),
    ),
    '<h2>Testimonials</h2>',
    ...testimonials.map(
      (t) =>
        `<figure><blockquote>${html(t.quote)}</blockquote><img src="${html(t.picture.url)}" alt="${html(t.picture.alt)}" loading="lazy" decoding="async"><figcaption>${html(t.name)}, ${html(t.role)}</figcaption></figure>`,
    ),
    '<h2>Frequently asked questions</h2>',
    ...faqs.map((f) => `<h3>${html(f.q)}</h3>${f.a.split('\n\n').map((para) => `<p>${html(para)}</p>`).join('')}`),
    `<h2>Book a call</h2><p><a href="${HIRE_URL}">Hire ${html(SITE.name)}: book a call</a></p><p><a href="${CONSULTATION_URL}">Book a 1:1 consultation</a></p>`,
    '</main>',
  ].join('\n')
}

function llmsText({ photos, cases, testimonials, faqs }) {
  return [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.about} Roles: ${SITE.roles.join(', ')}. From ${SITE.from}.`,
    '',
    '## Services',
    ...SITE.services.map((s) => `- ${s}`),
    '',
    '## Case studies',
    ...cases.map((c) => `- ${c.url ? `[${c.name}](${c.url})` : c.name}${c.results.length ? `: ${c.results.join('; ')}` : ''}`),
    '',
    '## Testimonials',
    ...testimonials.map((t) => `- ${t.name} (${t.role}): “${t.quote}”`),
    '',
    '## Frequently asked questions',
    ...faqs.flatMap((f) => [`### ${f.q}`, f.a.replaceAll('\n\n', ' '), '']),
    '## Photos',
    ...photos.map((p) => `- [${p.alt}](${absolute(p.url)})`),
    '',
    '## Contact',
    `- [Hire ${SITE.name}: book a call](${HIRE_URL})`,
    `- [Book a 1:1 consultation](${CONSULTATION_URL})`,
    '',
  ].join('\n')
}

function headTags(data) {
  const meta = (attrs) => ({ tag: 'meta', attrs, injectTo: 'head' })
  const share = absolute(SITE.shareImage.path)
  return [
    meta({ name: 'description', content: SITE.description }),
    meta({ name: 'author', content: SITE.name }),
    meta({ name: 'robots', content: 'index, follow, max-image-preview:large' }),
    meta({ name: 'theme-color', content: SITE.themeColor }),
    meta({ property: 'og:type', content: 'profile' }),
    meta({ property: 'og:site_name', content: SITE.name }),
    meta({ property: 'og:title', content: SITE.title }),
    meta({ property: 'og:description', content: SITE.description }),
    meta({ property: 'og:image', content: share }),
    meta({ property: 'og:image:width', content: '1200' }),
    meta({ property: 'og:image:height', content: '630' }),
    meta({ property: 'og:image:alt', content: SITE.shareImage.alt }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
    meta({ property: 'og:url', content: `${SITE_URL}/` }),
    { tag: 'link', attrs: { rel: 'canonical', href: `${SITE_URL}/` }, injectTo: 'head' },
    // Kept unrendered (so its pictures aren't fetched) until React replaces it
    {
      tag: 'style',
      children: '.seo-static{position:absolute;width:1px;height:1px;overflow:hidden;content-visibility:hidden}',
      injectTo: 'head',
    },
    { tag: 'noscript', children: '<style>.seo-static{position:static;width:auto;height:auto;content-visibility:visible;padding:1.5rem}.seo-static img{max-width:min(100%,24rem)}</style>', injectTo: 'head' },
    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify(structuredData(data)).replaceAll('<', '\\u003c'),
      injectTo: 'head',
    },
  ]
}

export default function seo() {
  let config
  let source
  let built = null // original path -> address, once the bundle exists

  const mapBundle = (bundle) => {
    built = new Map()
    for (const file of Object.values(bundle)) {
      if (file.type !== 'asset') continue
      for (const original of file.originalFileNames ?? []) built.set(original.replaceAll('\\', '/'), `/${file.fileName}`)
    }
  }

  const urlFor = (file) => {
    if (file.startsWith('public/')) return `/${file.slice('public/'.length)}`
    return built?.get(file) ?? encodeURI(`/${file}`)
  }

  return {
    name: 'seo',
    config: () => ({
      build: {
        // Every portrait needs an address of its own to be described
        assetsInlineLimit: (file) => (file.replaceAll('\\', '/').includes('/assets/testimonials/') ? false : undefined),
        rollupOptions: { output: { assetFileNames } },
      },
    }),
    configResolved(resolved) {
      config = resolved
    },
    async buildStart() {
      source = await pageData(config.root)
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        mapBundle(bundle)
        const captions = new Map(Object.values(IMAGES).map((i) => [i.file, i.alt]))
        for (const study of source.CASES)
          for (const picture of [study.still, study.poster]) if (picture) captions.set(sourceOf(picture), caseAlt(study))
        for (const t of source.TESTIMONIALS) captions.set(sourceOf(t.avatar), `${t.name}, ${t.role}`)

        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset') continue
          for (const original of file.originalFileNames ?? []) {
            const key = original.replaceAll('\\', '/')
            const alt = captions.get(key)
            if (alt && key.endsWith('.webp')) {
              file.source = withMetadata(file.source, { title: alt, description: alt, creator: SITE.name })
            }
          }
        }

        const data = describe(source, urlFor)
        const emit = (fileName, text) => this.emitFile({ type: 'asset', fileName, source: text })
        emit('llms.txt', llmsText(data))
        emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
        const images = [...data.photos, ...data.cases.flatMap((c) => (c.picture ? [c.picture] : []))]
        emit(
          'sitemap.xml',
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
            `  <url>\n    <loc>${SITE_URL}/</loc>\n` +
            images.map((i) => `    <image:image><image:loc>${html(absolute(i.url))}</image:loc></image:image>\n`).join('') +
            '  </url>\n</urlset>\n',
        )
      },
    },
    transformIndexHtml: {
      order: 'post',
      async handler(page, ctx) {
        if (ctx.bundle) mapBundle(ctx.bundle)
        const data = describe(source ?? (await pageData(config.root)), urlFor)
        return {
          html: page.replace('<div id="root"></div>', () => `<div id="root">\n${staticCopy(data)}\n</div>`),
          tags: headTags(data),
        }
      },
    },
    // public/ files are copied as they are, so describe the built copies here
    async writeBundle(options) {
      await Promise.all(
        Object.values(IMAGES)
          .filter((i) => i.file.startsWith('public/'))
          .map(async (image) => {
            const target = path.join(options.dir, urlFor(image.file))
            const file = await readFile(target)
            await writeFile(target, withMetadata(file, { title: image.alt, description: image.alt, creator: SITE.name }))
          }),
      )

      // Emit a static `/thank-you/index.html` entry so direct redirects to
      // `/thank-you` work on any static host without SPA rewrite rules.
      const indexHtml = await readFile(path.join(options.dir, 'index.html'), 'utf8')
      const thankYouHtml = indexHtml
        .replace(/<title>.*?<\/title>/, '<title>Thank You! — Launch Ready!</title>')
        .replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>')
      const thankYouDir = path.join(options.dir, 'thank-you')
      await mkdir(thankYouDir, { recursive: true })
      await writeFile(path.join(thankYouDir, 'index.html'), thankYouHtml)
    },
  }
}
