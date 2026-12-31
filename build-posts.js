const fs = require('fs');
const path = require('path');

const projectId = 'kj3bgy2n';
const dataset = 'production';
const SITE_URL = 'https://rajkumarkhatua.me';

function escapeHtml(text = '') {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function truncateMeta(text = '', maxLen = 158) {
    const clean = String(text).replace(/\s+/g, ' ').trim();
    if (clean.length <= maxLen) return clean;
    const cut = clean.slice(0, maxLen - 1);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–—]+$/, '') + '…';
}

function toIsoDate(dateString) {
    if (!dateString) return null;
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
}

function sanitizeLinkHref(href) {
    if (!href) return null;
    if (href.startsWith('/') || href.startsWith('#')) return href;
    try {
        const parsed = new URL(href);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
            return parsed.href;
        }
    } catch (e) {}
    return null;
}

function isInternalHref(href) {
    if (!href || href.startsWith('/') || href.startsWith('#')) return true;
    try {
        const parsed = new URL(href);
        return parsed.hostname === 'rajkumarkhatua.me' || parsed.hostname === 'www.rajkumarkhatua.me';
    } catch (e) {
        return false;
    }
}

function buildMetaTitle(rawTitle = 'Case Study', suffix = ' | Rajkumar Khatua', maxLen = 65) {
    const clean = String(rawTitle).replace(/\s+/g, ' ').trim();
    if (clean.length + suffix.length <= maxLen) return `${clean}${suffix}`;
    if (clean.length <= maxLen) return clean;
    const cut = clean.slice(0, maxLen - 1);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 35 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–—]+$/, '') + '…';
}

function getSanityImageDimensions(url, maxWidth = 1400) {
    const match = String(url || '').match(/-(\d+)x(\d+)\.(?:png|jpe?g|webp|gif|avif)/i);
    if (!match) return null;
    const origW = Number(match[1]);
    const origH = Number(match[2]);
    if (!origW || !origH) return null;
    if (origW <= maxWidth) return { width: origW, height: origH };
    return { width: maxWidth, height: Math.round((origH * maxWidth) / origW) };
}

function applyMarks(text, marks = [], markDefs = []) {
    let output = escapeHtml(text);
    marks.forEach(mark => {
        if (mark === 'strong') output = `<strong>${output}</strong>`;
        else if (mark === 'em') output = `<em>${output}</em>`;
        else {
            const def = markDefs.find(defItem => defItem._key === mark);
            if (def && def._type === 'link' && def.href) {
                const safeHref = sanitizeLinkHref(def.href);
                if (safeHref) {
                    const attrs = isInternalHref(safeHref) ? '' : ' target="_blank" rel="noopener noreferrer"';
                    output = `<a href="${escapeHtml(safeHref)}"${attrs}>${output}</a>`;
                }
            }
        }
    });
    return output;
}

function renderChildren(children = [], markDefs = []) {
    return children.map(child => {
        if (child._type !== 'span') return '';
        return applyMarks(child.text || '', child.marks || [], markDefs);
    }).join('');
}

function renderPortableText(blocks, postTitle = '') {
    if (!Array.isArray(blocks)) return '';
    let html = '';
    let currentListType = null;

    function closeListIfOpen() {
        if (currentListType) {
            html += currentListType === 'bullet' ? '</ul>' : '</ol>';
            currentListType = null;
        }
    }

    const normalizedTitle = String(postTitle).trim().toLowerCase();

    blocks.forEach(block => {
        if (block._type !== 'block') return;
        const plain = (block.children || []).map(c => c.text || '').join('').trim();
        const listType = block.listItem || null;

        // Skip empty paragraph/spacer blocks emitted by Sanity
        if (!plain && !listType) return;

        const text = renderChildren(block.children || [], block.markDefs || []);

        // Avoid repeating the article H1 title verbatim at the top of the body
        if (block.style === 'h1' && plain.toLowerCase() === normalizedTitle) {
            return;
        }

        if (listType) {
            if (currentListType !== listType) {
                closeListIfOpen();
                html += listType === 'bullet' ? '<ul>' : '<ol>';
                currentListType = listType;
            }
            html += `<li>${text}</li>`;
            return;
        }

        closeListIfOpen();
        switch (block.style) {
            // Map body h1 down to h2 so every page keeps exactly one H1
            case 'h1': html += `<h2>${text}</h2>`; break;
            case 'h2': html += `<h2>${text}</h2>`; break;
            case 'h3': html += `<h3>${text}</h3>`; break;
            case 'h4': html += `<h4>${text}</h4>`; break;
            case 'blockquote': html += `<blockquote>${text}</blockquote>`; break;
            default: html += `<p>${text}</p>`; break;
        }
    });
    closeListIfOpen();
    return html;
}

function formatDate(dateString) {
    if (!dateString) return 'No date';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
    });
}

function optimizeSanityImage(url) {
    if (!url) return '';
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}auto=format&fit=max&w=1400`;
}

function isTestSlug(slug = '') {
    return /test-auto-deployment|draft/i.test(slug);
}

function buildStructuredData({ title, description, imageUrl, urlSlug, datePublished, dateModified, toolsUsed }) {
    const graph = [
        {
            '@type': 'TechArticle',
            headline: title,
            description,
            image: imageUrl,
            url: urlSlug,
            mainEntityOfPage: {
                '@type': 'WebPage',
                '@id': urlSlug
            },
            ...(datePublished ? { datePublished } : {}),
            ...(dateModified ? { dateModified } : {}),
            ...(Array.isArray(toolsUsed) && toolsUsed.length ? { keywords: toolsUsed.join(', ') } : {}),
            author: {
                '@type': 'Person',
                name: 'Rajkumar Khatua',
                jobTitle: 'Zoho Analytics Specialist, BI & Data Analyst',
                url: `${SITE_URL}/`,
                sameAs: [
                    'https://www.linkedin.com/in/rajkumarkhatua/',
                    'https://github.com/Rajkumar-Khatua',
                    'https://www.upwork.com/freelancers/~01b8774d4536db4cd3'
                ]
            },
            publisher: {
                '@type': 'Organization',
                name: 'Rajkumar Khatua BI Consulting',
                url: `${SITE_URL}/`,
                logo: {
                    '@type': 'ImageObject',
                    url: `${SITE_URL}/assets/favicon-512.png`
                }
            }
        },
        {
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                { '@type': 'ListItem', position: 2, name: 'Case Studies', item: `${SITE_URL}/blog.html` },
                { '@type': 'ListItem', position: 3, name: title, item: urlSlug }
            ]
        }
    ];

    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
    return `<script type="application/ld+json">\n${json}\n    </script>`;
}

function updateBlogHtml(publishedPosts) {
    const blogPath = path.join(__dirname, 'blog.html');
    if (!fs.existsSync(blogPath)) return;

    let blogHtml = fs.readFileSync(blogPath, 'utf8');

    const schemaObj = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Zoho Analytics, Power BI & BI Case Studies',
        url: `${SITE_URL}/blog.html`,
        description: 'Real-world Business Intelligence, Zoho Analytics, and Power BI case studies by Rajkumar Khatua.',
        author: {
            '@type': 'Person',
            name: 'Rajkumar Khatua',
            url: `${SITE_URL}/`
        },
        mainEntity: {
            '@type': 'ItemList',
            itemListElement: publishedPosts.map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: p.title,
                url: p.urlSlug
            }))
        }
    };

    const schemaBlock = `<!-- COLLECTION_SCHEMA_START -->\n    <script type="application/ld+json">\n${JSON.stringify(schemaObj, null, 2)}\n    </script>\n    <!-- COLLECTION_SCHEMA_END -->`;
    blogHtml = blogHtml.replace(/<!-- COLLECTION_SCHEMA_START -->[\s\S]*?<!-- COLLECTION_SCHEMA_END -->/, schemaBlock);

    const staticCards = publishedPosts.map(p => `                <article class="blog-card">
                    <div class="blog-card-body">
                        <div class="blog-meta"><span class="blog-date">${escapeHtml(p.dateStr)}</span><span class="blog-dot"></span><span class="blog-label">Case Study</span></div>
                        <h3 class="blog-card-title"><a href="${escapeHtml(p.fileName)}" style="color: inherit; text-decoration: none;">${escapeHtml(p.title)}</a></h3>
                        <p class="blog-card-excerpt">${escapeHtml(p.shortDesc)}</p>
                        <a class="blog-read" href="${escapeHtml(p.fileName)}">View Case Study &rarr;</a>
                    </div>
                </article>`).join('\n');

    const postsBlock = `<!-- STATIC_POSTS_START -->\n${staticCards}\n                <!-- STATIC_POSTS_END -->`;
    blogHtml = blogHtml.replace(/<!-- STATIC_POSTS_START -->[\s\S]*?<!-- STATIC_POSTS_END -->/, postsBlock);

    fs.writeFileSync(blogPath, blogHtml, 'utf8');
}

async function build() {
    console.log('Fetching case studies from Sanity...');

    const query = encodeURIComponent(`*[_type == "post"] | order(publishedAt desc){
        _updatedAt,
        title,
        slug,
        excerpt,
        publishedAt,
        clientIndustry,
        toolsUsed,
        businessProblem,
        metricMoved,
        liveDemoUrl,
        body,
        coverImage{ asset->{url} }
    }`);

    const url = `https://${projectId}.api.sanity.io/v2023-05-03/data/query/${dataset}?query=${query}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        const posts = data.result || [];

        console.log(`Found ${posts.length} case studies.`);

        const templatePath = path.join(__dirname, 'post.html');
        const templateHtml = fs.readFileSync(templatePath, 'utf8');

        const sitemapUrls = [];
        const publishedPosts = [];
        const today = new Date().toISOString().split('T')[0];

        for (const post of posts) {
            const slug = post.slug?.current;
            if (!slug) continue;

            const testPage = isTestSlug(slug);
            console.log(`Generating HTML for: ${slug}${testPage ? ' (noindex test)' : ''}`);
            let html = templateHtml;

            const rawTitle = post.title || 'Case Study';
            const rawExcerpt = post.excerpt || 'Real-world case study on Zoho Analytics, Power BI, and Business Intelligence consulting.';
            const shortDesc = truncateMeta(rawExcerpt, 158);
            const escapedTitle = escapeHtml(rawTitle);
            const escapedExcerpt = escapeHtml(rawExcerpt);
            const escapedShortDesc = escapeHtml(shortDesc);
            const imageUrl = optimizeSanityImage(post.coverImage?.asset?.url) || `${SITE_URL}/assets/profile_image.jpg`;
            const fileName = `case-study-${slug}.html`;
            const urlSlug = `${SITE_URL}/${fileName}`;
            const datePublished = toIsoDate(post.publishedAt);
            const dateModified = toIsoDate(post._updatedAt) || datePublished;

            const metaTitle = escapeHtml(buildMetaTitle(rawTitle));
            const imageDims = getSanityImageDimensions(post.coverImage?.asset?.url, 1400);

            // 1. Replace SEO Meta Tags safely
            html = html.replace(/<title>.*?<\/title>/g, `<title>${metaTitle}</title>`);
            html = html.replace(/<meta name="description" content="[^"]*"\s*\/?>/g, `<meta name="description" content="${escapedShortDesc}" />`);
            html = html.replace(/<meta name="robots" content="[^"]*"\s*\/?>/g, `<meta name="robots" content="${testPage ? 'noindex, nofollow' : 'index, follow'}" />`);
            html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/g, `<link rel="canonical" href="${escapeHtml(urlSlug)}" />`);

            html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/g, `<meta property="og:title" content="${escapedTitle}" />`);
            html = html.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/g, `<meta property="og:description" content="${escapedShortDesc}" />`);
            html = html.replace(/<meta property="og:image" content="[^"]*"\s*\/?>/g, `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`);
            html = html.replace(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/g, `<meta property="og:image:alt" content="${escapedTitle}" />`);
            html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/g, `<meta property="og:url" content="${escapeHtml(urlSlug)}" />`);

            html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/g, `<meta name="twitter:title" content="${escapedTitle}" />`);
            html = html.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/g, `<meta name="twitter:description" content="${escapedShortDesc}" />`);
            html = html.replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/g, `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`);
            html = html.replace(/<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/g, `<meta name="twitter:image:alt" content="${escapedTitle}" />`);

            // 2. Inject JSON-LD TechArticle + BreadcrumbList schema
            const schemaHtml = testPage
                ? ''
                : buildStructuredData({
                    title: rawTitle,
                    description: shortDesc,
                    imageUrl,
                    urlSlug,
                    datePublished,
                    dateModified,
                    toolsUsed: post.toolsUsed
                });
            html = html.replace('<!-- STRUCTURED_DATA_PLACEHOLDER -->', schemaHtml);

            // 3. Inject Content directly into HTML body so it loads instantly & is fully crawlable
            const dateStr = formatDate(post.publishedAt);
            const bodyHtml = renderPortableText(post.body, rawTitle);

            let structuredFieldsHtml = '';
            if (post.clientIndustry || post.toolsUsed?.length || post.businessProblem || post.metricMoved) {
                structuredFieldsHtml = `
                <div class="case-study-meta" style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); padding: 1.5rem; border-radius: 8px; margin: 2rem 0;">
                    ${post.clientIndustry ? `<div><strong>Industry:</strong> ${escapeHtml(post.clientIndustry)}</div>` : ''}
                    ${post.toolsUsed?.length ? `<div><strong>Tools Used:</strong> ${escapeHtml(post.toolsUsed.join(', '))}</div>` : ''}
                    ${post.businessProblem ? `<div style="margin-top:0.5rem;"><strong>The Problem:</strong> ${escapeHtml(post.businessProblem)}</div>` : ''}
                    ${post.metricMoved ? `<div style="margin-top:0.5rem; color: var(--accent); font-weight:600;"><strong>Result:</strong> ${escapeHtml(post.metricMoved)}</div>` : ''}
                    ${post.liveDemoUrl ? `<div style="margin-top:1rem;"><a href="${escapeHtml(post.liveDemoUrl)}" target="_blank" rel="noopener noreferrer" class="btn-dark" style="display:inline-block; padding: 0.5rem 1rem; font-size: 0.9rem;">View Live Demo <i data-lucide="external-link" style="width:14px;"></i></a></div>` : ''}
                </div>`;
            }

            html = html.replace('<script src="assets/js/post.js"></script>', '');
            html = html.replace('<div id="status" class="status-box">Loading post...</div>', '');
            html = html.replace('style="display:none;"', 'style="display:block;"');

            html = html.replace('<h1 id="postTitle" class="article-title"></h1>', `<h1 id="postTitle" class="article-title">${escapedTitle}</h1>`);
            html = html.replace('<span id="postDate" class="article-date"></span>', `<span id="postDate" class="article-date">${escapeHtml(dateStr)}</span>`);
            html = html.replace('<p id="postExcerpt" class="article-excerpt"></p>', `<p id="postExcerpt" class="article-excerpt">${escapedExcerpt}</p>${structuredFieldsHtml}`);

            if (post.coverImage?.asset?.url) {
                const dimAttrs = imageDims ? ` width="${imageDims.width}" height="${imageDims.height}"` : '';
                html = html.replace('<div id="coverWrap" class="article-cover-wrap" style="display:none;">', '<div id="coverWrap" class="article-cover-wrap" style="display:block;">');
                html = html.replace('<img id="postImage" class="article-cover" alt="" />', `<img id="postImage" class="article-cover" src="${escapeHtml(imageUrl)}" alt="${escapedTitle}"${dimAttrs} />`);
            }

            html = html.replace('<div id="postBody" class="content"></div>', `<div id="postBody" class="content">${bodyHtml}</div>`);

            // 4. Write HTML file
            const outPath = path.join(__dirname, fileName);
            fs.writeFileSync(outPath, html, 'utf8');

            if (!testPage) {
                publishedPosts.push({ title: rawTitle, shortDesc, fileName, urlSlug, dateStr });
                sitemapUrls.push(`  <url>
    <loc>${urlSlug}</loc>
    <lastmod>${dateModified || today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
            }
        }

        // Update blog.html static fallback + CollectionPage schema
        console.log('Updating blog.html static SEO listing...');
        updateBlogHtml(publishedPosts);

        // Build new Sitemap with lastmod
        console.log('Generating sitemap.xml...');
        const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/blog.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/zoho-analytics-consultant.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/zoho-books-xero-financial-analytics.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/power-bi-developer.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/zoho-analytics-vs-power-bi.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${SITE_URL}/zoho-crm-sales-dashboard.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>
${sitemapUrls.join('\n')}
</urlset>`;

        fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemapXml, 'utf8');
        console.log('Done! Static case studies, blog.html SEO, and sitemap.xml updated.');

    } catch (err) {
        console.error('Build failed:', err);
        process.exit(1);
    }
}

build();
