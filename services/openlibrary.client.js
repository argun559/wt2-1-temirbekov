const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map();

function createHttpError(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
}

function normalizeIsbn(raw) {
    const cleaned = String(raw || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    if (!/^(?:\d{10}|\d{13})$/.test(cleaned)) {
        throw createHttpError(400, 'ISBN must contain 10 or 13 digits');
    }
    return cleaned;
}

function computeAgeYears(publishDate) {
    const match = String(publishDate || '').match(/\b(1[4-9]\d\d|20\d\d)\b/);
    if (!match) return null;
    const year = Number(match[1]);
    return Math.max(0, new Date().getFullYear() - year);
}

async function fetchBookByIsbn(rawIsbn) {
    const isbn = normalizeIsbn(rawIsbn);
    const cacheKey = `isbn:${isbn}`;
    const cached = cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
        return { ...cached.data, cached: true };
    }

    const baseUrl = (process.env.EXTERNAL_API_BASE_URL || 'https://openlibrary.org').replace(/\/+$/, '');
    const url = `${baseUrl}/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`;

    const headers = {};
    if (process.env.EXTERNAL_API_KEY) {
        headers.Authorization = `Bearer ${process.env.EXTERNAL_API_KEY}`;
    }

    let response;
    try {
        response = await fetch(url, {
            headers,
            signal: AbortSignal.timeout(5000),
        });
    } catch (err) {
        if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
            throw createHttpError(504, 'External API request timed out');
        }
        throw createHttpError(502, 'External API unreachable');
    }

    if (response.status === 404) {
        throw createHttpError(404, 'Book not found in external API');
    }
    if (!response.ok) {
        throw createHttpError(502, `External API error: ${response.status}`);
    }

    let payload;
    try {
        payload = await response.json();
    } catch {
        throw createHttpError(502, 'Invalid JSON from external API');
    }

    const entry = payload[`ISBN:${isbn}`];
    if (!entry) {
        throw createHttpError(404, 'Book not found in external API');
    }

    const cleaned = {
        isbn,
        title: entry.title || null,
        authors: Array.isArray(entry.authors) ? entry.authors.map((a) => a.name).slice(0, 5) : [],
        publish_date: entry.publish_date || null,
        age_years: computeAgeYears(entry.publish_date),
        pages: entry.number_of_pages || null,
        cover_url: entry.cover?.medium || entry.cover?.small || null,
        source_url: entry.url || null,
    };

    cache.set(cacheKey, {
        data: cleaned,
        expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return { ...cleaned, cached: false };
}

module.exports = { fetchBookByIsbn };