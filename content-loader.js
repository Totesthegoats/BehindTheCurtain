// Renders the markdown that Decap CMS (admin/config.yml) commits to content/.
// Lists come from the GitHub contents API; files come from raw.githubusercontent.com.
// Needs vendor/js-yaml.min.js, plus vendor/marked.min.js on article.html.

const REPO = 'Totesthegoats/BehindTheCurtain';
// Cloudflare Pages previews live at <branch>.<project>.pages.dev; read that branch's content there.
const previewMatch = location.hostname.match(/^([\w-]+)\.behindthecurtain\.pages\.dev$/);
const BRANCH = previewMatch && !/^[0-9a-f]{8}$/.test(previewMatch[1]) ? previewMatch[1] : 'main';

const CATEGORIES = {
    'day-job': 'Day job',
    'client-work': 'Client work',
    'builds': 'Builds',
    'notes': 'Notes',
};

const WORK_SECTIONS = {
    'client-work': 'Client work',
    'side-builds': 'Side build',
};

const STATUSES = {
    active: 'Active',
    completed: 'Completed',
    archived: 'Archived',
};

const COLLECTIONS = {
    blog: { dir: 'content/blog', backHref: 'blog.html', backLabel: 'Back to the blog' },
    work: { dir: 'content/work', backHref: 'work.html', backLabel: 'Back to work' },
};

const SHOW_DRAFTS = new URLSearchParams(location.search).get('drafts') === '1';
const LOAD_ERROR = '<p class="error">Couldn\'t load this right now. Please try again later.</p>';

function articleUrl(collection, slug) {
    return `article.html?c=${collection}&slug=${encodeURIComponent(slug)}${SHOW_DRAFTS ? '&drafts=1' : ''}`;
}

function parseEntry(slug, text) {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) return { slug, data: {}, body: text };
    return { slug, data: jsyaml.load(match[1]) || {}, body: match[2] };
}

function isVisible(entry) {
    return SHOW_DRAFTS || entry.data.draft !== true;
}

async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} fetching ${url}`);
    return response.text();
}

// The home page reads the blog list twice (latest posts and the "now" strip), so each list loads once.
const entryLists = {};

function listEntries(collection) {
    entryLists[collection] ||= loadEntries(collection);
    return entryLists[collection];
}

async function loadEntries(collection) {
    const response = await fetch(`https://api.github.com/repos/${REPO}/contents/${COLLECTIONS[collection].dir}?ref=${BRANCH}`);
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
    const files = (await response.json()).filter((file) => file.type === 'file' && file.name.endsWith('.md'));
    const entries = await Promise.all(files.map(async (file) =>
        parseEntry(file.name.slice(0, -'.md'.length), await fetchText(file.download_url))));
    return entries.filter(isVisible);
}

async function getEntry(collection, slug) {
    if (!COLLECTIONS[collection] || !/^[\w-]+$/.test(slug || '')) return null;
    const response = await fetch(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${COLLECTIONS[collection].dir}/${slug}.md`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`${response.status} fetching ${collection}/${slug}`);
    const entry = parseEntry(slug, await response.text());
    return isVisible(entry) ? entry : null;
}

function byDateDesc(a, b) {
    return new Date(b.data.date) - new Date(a.data.date);
}

function byFeaturedThenTitle(a, b) {
    return Number(Boolean(b.data.featured)) - Number(Boolean(a.data.featured))
        || String(a.data.title).localeCompare(String(b.data.title));
}

function formatDate(value) {
    if (!value) return '';
    return new Date(value).toLocaleDateString('en-IE', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

const chips = (items, className) => (items || []).map((item) => `<span class="${className}">${item}</span>`).join('');
const checklist = (items) => (items || []).length
    ? `<ul class="project-highlights">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
    : '';
const draftBadge = (data) => (data.draft ? '<span class="draft-badge">Draft</span>' : '');

function postCard(entry, { featured = false } = {}) {
    const { title, date, category, tags, excerpt = '', readTime = '' } = entry.data;
    const href = articleUrl('blog', entry.slug);
    return `
        <article class="writing-card${featured ? ' featured' : ''}">
            <div class="writing-header">
                ${category ? `<span class="writing-category">${CATEGORIES[category] || category}</span>` : ''}
                ${draftBadge(entry.data)}
                <span class="writing-date">${formatDate(date)}</span>
                ${readTime ? `<span class="read-time">${readTime}</span>` : ''}
            </div>
            <h3 class="writing-title"><a href="${href}">${title}</a></h3>
            <p class="writing-excerpt">${excerpt}</p>
            ${(tags || []).length ? `<div class="writing-tags">${chips(tags, 'tag')}</div>` : ''}
        </article>`;
}

function workCard(entry) {
    const { title, summary = '', technologies, status, image, imageAlt, highlights, links = {} } = entry.data;
    const href = articleUrl('work', entry.slug);
    return `
        <article class="project-card">
            ${image ? `<a class="project-image-wrapper" href="${href}"><img class="project-image" src="${image}" alt="${imageAlt || title}" loading="lazy"></a>` : ''}
            <div class="project-content">
                <div class="project-header">
                    ${status ? `<span class="project-category">${STATUSES[status] || status}</span>` : ''}
                    ${draftBadge(entry.data)}
                </div>
                <h3 class="project-title"><a href="${href}">${title}</a></h3>
                <p class="project-description">${summary}</p>
                ${checklist(highlights)}
                <div class="project-tech">${chips(technologies, 'tech-tag')}</div>
                <div class="project-links">
                    <a class="project-link" href="${href}">Read more →</a>
                    ${links.liveUrl ? `<a class="project-link" href="${links.liveUrl}" target="_blank" rel="noopener">Live site →</a>` : ''}
                    ${links.githubUrl ? `<a class="project-link" href="${links.githubUrl}" target="_blank" rel="noopener">GitHub →</a>` : ''}
                </div>
            </div>
        </article>`;
}

function caseStudyCard(entry) {
    const { title, summary = '', technologies, highlights } = entry.data;
    return `
        <div class="case-study-main">
            <span class="project-category">${WORK_SECTIONS[entry.data.section]}</span>
            <h3>${title}</h3>
            <p>${summary}</p>
            <div class="project-tech">${chips(technologies, 'tech-tag')}</div>
            <a class="project-link" href="${articleUrl('work', entry.slug)}">Read the case study →</a>
        </div>
        ${checklist(highlights)}`;
}

async function renderBlog(list) {
    const filters = document.getElementById('blog-filters');
    filters.innerHTML = Object.entries({ all: 'All', ...CATEGORIES })
        .map(([key, label]) => `<button class="filter-tab" data-filter="${key}">${label}</button>`)
        .join('');

    let posts;
    try {
        posts = [...await listEntries('blog')].sort(byDateDesc);
    } catch (error) {
        console.error(error);
        list.innerHTML = LOAD_ERROR;
        return;
    }
    const show = (category) => {
        const shown = category === 'all' ? posts : posts.filter((post) => post.data.category === category);
        list.innerHTML = shown.length
            ? shown.map((post) => postCard(post, { featured: post.data.featured })).join('')
            : '<p class="no-results">No posts here yet.</p>';
        filters.querySelectorAll('.filter-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.filter === category));
    };
    filters.addEventListener('click', (event) => {
        const tab = event.target.closest('.filter-tab');
        if (tab) show(tab.dataset.filter);
    });
    show('all');
}

async function renderLatestPosts(list) {
    try {
        const posts = [...await listEntries('blog')].sort(byDateDesc).slice(0, Number(list.dataset.limit) || 3);
        list.innerHTML = posts.length ? posts.map((post) => postCard(post)).join('') : '<p class="no-results">No posts yet.</p>';
    } catch (error) {
        console.error(error);
        list.innerHTML = LOAD_ERROR;
    }
}

async function renderLatestPostLink(link) {
    try {
        const [latest] = [...await listEntries('blog')].sort(byDateDesc);
        if (!latest) return;
        link.textContent = latest.data.title;
        link.setAttribute('href', articleUrl('blog', latest.slug));
    } catch (error) {
        console.warn('Latest post unavailable, keeping the default link.', error);
    }
}

async function renderWorkSections(lists) {
    let items;
    try {
        items = [...await listEntries('work')].sort(byFeaturedThenTitle);
    } catch (error) {
        console.error(error);
        lists.forEach((list) => { list.innerHTML = LOAD_ERROR; });
        return;
    }
    lists.forEach((list) => {
        const shown = items.filter((item) => item.data.section === list.dataset.workSection);
        list.innerHTML = shown.length ? shown.map(workCard).join('') : '<p class="no-results">Nothing here yet.</p>';
    });
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

async function renderFeaturedWork(card) {
    try {
        const clientWork = (await listEntries('work')).filter((item) => item.data.section === 'client-work');
        const item = clientWork.find((entry) => entry.data.featured) || clientWork[0];
        if (item) card.innerHTML = caseStudyCard(item);
    } catch (error) {
        console.warn('Featured case study unavailable, keeping the default card.', error);
    }
}

function renderNotFound(container, back) {
    document.title = 'Not found | Behind the Curtain';
    container.innerHTML = `
        <div class="article-not-found">
            <h1>Nothing here</h1>
            <p>That page doesn't exist, or it has moved.</p>
            <a class="btn btn-primary" href="${back.backHref}">${back.backLabel}</a>
        </div>`;
}

async function renderArticle(container) {
    const params = new URLSearchParams(location.search);
    const collection = params.get('c');
    const back = COLLECTIONS[collection] || COLLECTIONS.blog;
    const backLink = document.getElementById('article-back');
    backLink.setAttribute('href', back.backHref);
    backLink.textContent = `← ${back.backLabel}`;
    document.querySelector(`.nav-links a[href="${back.backHref}"]`)?.classList.add('active');

    let entry;
    try {
        entry = await getEntry(collection, params.get('slug'));
    } catch (error) {
        console.error(error);
        container.innerHTML = LOAD_ERROR;
        return;
    }
    if (!entry) {
        renderNotFound(container, back);
        return;
    }

    const { data } = entry;
    const label = CATEGORIES[data.category] || WORK_SECTIONS[data.section] || '';
    const lead = data.excerpt || data.summary || '';
    const links = data.links || {};
    if (data.section) backLink.setAttribute('href', `${back.backHref}#${data.section}`);

    document.title = `${data.title} | Behind the Curtain`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', lead);

    container.innerHTML = `
        <header class="article-header">
            <div class="article-meta">
                ${label ? `<span class="writing-category">${label}</span>` : ''}
                ${data.status ? `<span class="tag">${STATUSES[data.status] || data.status}</span>` : ''}
                ${draftBadge(data)}
                ${data.date ? `<span class="writing-date">${formatDate(data.date)}</span>` : ''}
                ${data.readTime ? `<span class="read-time">${data.readTime}</span>` : ''}
            </div>
            <h1>${data.title}</h1>
            ${lead ? `<p class="article-lead">${lead}</p>` : ''}
            <div class="writing-tags">${chips(data.tags, 'tag')}${chips(data.technologies, 'tech-tag')}</div>
        </header>
        ${data.image ? `<img class="article-image" src="${data.image}" alt="${data.imageAlt || data.title}">` : ''}
        ${checklist(data.highlights)}
        <div class="article-body">${marked.parse(entry.body)}</div>
        ${links.liveUrl || links.githubUrl || data.post ? `
            <div class="project-links">
                ${links.liveUrl ? `<a class="project-link" href="${links.liveUrl}" target="_blank" rel="noopener">Live site →</a>` : ''}
                ${links.githubUrl ? `<a class="project-link" href="${links.githubUrl}" target="_blank" rel="noopener">GitHub →</a>` : ''}
                ${data.post ? `<a class="project-link" href="${articleUrl('blog', data.post)}">Read the related post →</a>` : ''}
            </div>` : ''}`;
}

document.addEventListener('DOMContentLoaded', () => {
    const renderers = {
        'blog-posts': renderBlog,
        'latest-posts': renderLatestPosts,
        'latest-post-link': renderLatestPostLink,
        'featured-work': renderFeaturedWork,
        'article': renderArticle,
    };
    Object.entries(renderers).forEach(([id, render]) => {
        const element = document.getElementById(id);
        if (element) render(element);
    });
    const workLists = document.querySelectorAll('[data-work-section]');
    if (workLists.length) renderWorkSections(workLists);
});
