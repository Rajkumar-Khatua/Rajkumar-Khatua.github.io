const projectId = 'kj3bgy2n';
        const dataset = 'production';

        const query = encodeURIComponent(`*[_type == "post"] | order(publishedAt desc){
      title,
      slug,
      excerpt,
      publishedAt,
      coverImage{
        asset->{
          url
        }
      }
    }`);

        const url = `https://${projectId}.api.sanity.io/v2023-05-03/data/query/${dataset}?query=${query}`;

        const statusEl = document.getElementById('status');
        const blogGrid = document.getElementById('blogGrid');

        function formatDate(dateString) {
            if (!dateString) return 'No date';
            return new Date(dateString).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        }

        function escapeHtml(text = '') {
            return String(text)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        function isTestSlug(slug = '') {
            return /test-auto-deployment|draft/i.test(slug);
        }

        function isSafeUrl(url = '') {
            try {
                const parsed = new URL(url, window.location.origin);
                return parsed.protocol === 'https:' || parsed.protocol === 'http:';
            } catch (e) {
                return false;
            }
        }

        function optimizeSanityImage(url) {
            if (!url || !isSafeUrl(url)) return '';
            const separator = url.includes('?') ? '&' : '?';
            return `${url}${separator}auto=format&fit=max&w=720`;
        }

        async function loadPosts() {
            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const posts = (data.result || []).filter(post => {
                    const slug = post.slug?.current || '';
                    return slug && !isTestSlug(slug);
                });

                if (statusEl) statusEl.style.display = 'none';

                if (!posts.length) {
                    if (statusEl) {
                        statusEl.style.display = 'block';
                        statusEl.className = 'empty-box';
                        statusEl.textContent = 'No published Case Studies found yet.';
                    }
                    return;
                }

                blogGrid.innerHTML = posts.map(post => {
                    const imageUrl = optimizeSanityImage(post.coverImage?.asset?.url || '');
                    const slug = encodeURIComponent(post.slug?.current || '');
                    const postTitle = escapeHtml(post.title || 'Untitled Post');
                    const excerpt = escapeHtml(post.excerpt || 'No excerpt available yet.');
                    const postDate = escapeHtml(formatDate(post.publishedAt));
                    const href = `case-study-${slug}.html`;

                    return `
            <article class="blog-card">
              <div class="blog-card-media">
                ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${postTitle}" loading="lazy" decoding="async">` : ''}
              </div>
              <div class="blog-card-body">
                <div class="blog-meta">
                  <span class="blog-date">${postDate}</span>
                  <span class="blog-dot"></span>
                 <span class="blog-label">Case Study</span>
                </div>
                <h3 class="blog-card-title"><a href="${href}" style="color: inherit; text-decoration: none;">${postTitle}</a></h3>
                <p class="blog-card-excerpt">${excerpt}</p>
                <a class="blog-read" href="${href}">
                  View Case Study <i data-lucide="arrow-right" style="width: 16px; height: 16px;"></i>
                </a>
              </div>
            </article>
          `;
                }).join('');
                
                // Render the newly added lucide icons
                if (window.lucide) {
                    lucide.createIcons();
                }
            } catch (error) {
                console.error('Blog load error:', error);
                if (statusEl) {
                    // Keep static pre-rendered cards visible instead of showing a blocking error
                    statusEl.style.display = 'none';
                }
            }
        }

        loadPosts();

        // Mobile menu moved to navbar.js


// Calendly moved to navbar.js
