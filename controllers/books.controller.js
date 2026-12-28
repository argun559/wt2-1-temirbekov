const booksRepo = require('../models/books.repository');

const bookSchema = {
    title: {
        type: 'string',
        required: true,
        min: 2,
        max: 200,
        message: 'Title is required',
    },
    author: {
        type: 'string',
        required: true,
        min: 2,
        max: 120,
        message: 'Author is required',
    },
    isbn: {
        type: 'string',
        required: true,
        pattern: /^(?:\d{10}|\d{13})$/,
        patternMessage: 'ISBN must contain 10 or 13 digits',
        message: 'ISBN is required',
    },
    year: {
        type: 'integer',
        required: true,
        min: 1450,
        max: 2026,
        message: 'Publication year is required',
    },
    genre: {
        type: 'enum',
        required: true,
        values: ['fiction', 'non-fiction', 'science', 'history', 'tech', 'other'],
        message: 'Genre is required',
    },
    copiesTotal: {
        type: 'integer',
        required: true,
        min: 1,
        max: 10000,
        message: 'Total copies is required',
    },
};

function parsePositiveInt(raw) {
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizeBookPayload(body = {}) {
    const copiesTotal = Number(body.copies_total ?? body.copiesTotal ?? 1);
    const copiesAvailable = Number(
        body.copies_available ?? body.copiesAvailable ?? copiesTotal
    );

    return {
        isbn: String(body.isbn || '').trim(),
        title: String(body.title || '').trim(),
        author: String(body.author || '').trim(),
        is_rare: Boolean(body.is_rare ?? body.isRare ?? false),
        copies_total: copiesTotal,
        copies_available: copiesAvailable,
    };
}

async function list(req, res, next) {
    try {
        const result = await booksRepo.findAll(req.query);
        return res.json(result);
    } catch (err) {
        return next(err);
    }
}

async function getById(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({ error: 'Invalid book id' });
        }

        const book = await booksRepo.findByIdWithLoans(id);
        if (!book) {
            return res.status(404).json({ error: 'Book not found' });
        }

        return res.json({ data: book });
    } catch (err) {
        return next(err);
    }
}

async function create(req, res, next) {
    try {
        const payload = normalizeBookPayload(req.body);
        const created = await booksRepo.create(payload);
        res.set('Location', `/api/books/${created.id}`);
        return res.status(201).json({ data: created });
    } catch (err) {
        return next(err);
    }
}

async function update(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({ error: 'Invalid book id' });
        }

        const payload = normalizeBookPayload(req.body);
        const updated = await booksRepo.update(id, payload);
        if (!updated) {
            return res.status(404).json({ error: 'Book not found' });
        }

        return res.json({ data: updated });
    } catch (err) {
        return next(err);
    }
}

async function remove(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({ error: 'Invalid book id' });
        }

        const deleted = await booksRepo.remove(id);
        if (!deleted) {
            return res.status(404).json({ error: 'Book not found' });
        }

        return res.status(204).send();
    } catch (err) {
        return next(err);
    }
}

async function apiListBooks(req, res, next) {
    return list(req, res, next);
}

async function apiGetBook(req, res, next) {
    return getById(req, res, next);
}

async function createBook(req, res, next) {
    try {
        const payload = normalizeBookPayload(req.body);
        const created = await booksRepo.create(payload);
        return res.redirect(`/books/${created.id}`);
    } catch (err) {
        return next(err);
    }
}

async function updateBook(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).send('Invalid book id');
        }

        const payload = normalizeBookPayload(req.body);
        const updated = await booksRepo.update(id, payload);
        if (!updated) {
            return res.status(404).send('Book not found');
        }

        return res.redirect(`/books/${id}`);
    } catch (err) {
        return next(err);
    }
}

async function deleteBook(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).send('Invalid book id');
        }

        const deleted = await booksRepo.remove(id);
        if (!deleted) {
            return res.status(404).send('Book not found');
        }

        return res.redirect('/books');
    } catch (err) {
        return next(err);
    }
}

async function renderList(req, res, next) {
    try {
        const result = await booksRepo.findAll(req.query);
        return res.render('books/index', { books: result.data, meta: result.meta });
    } catch (err) {
        return next(err);
    }
}

function renderNewForm(req, res) {
    return res.render('books/new', { book: null, bookSchema });
}

async function renderShow(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).send('Invalid book id');
        }

        const book = await booksRepo.findByIdWithLoans(id);
        if (!book) {
            return res.status(404).send('Book not found');
        }

        return res.render('books/show', { book });
    } catch (err) {
        return next(err);
    }
}

async function renderEditForm(req, res, next) {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).send('Invalid book id');
        }

        const book = await booksRepo.findByIdWithLoans(id);
        if (!book) {
            return res.status(404).send('Book not found');
        }

        return res.render('books/edit', { book, bookSchema });
    } catch (err) {
        return next(err);
    }
}
const { fetchBookByIsbn } = require('../services/openlibrary.client');

router.get('/external/books', async (req, res, next) => {
    try {
        const data = await fetchBookByIsbn(req.query.isbn);
        return res.json({ data });
    } catch (err) {
        return next(err);
    }
});

module.exports = {
    bookSchema,
    renderList,
    renderNewForm,
    createBook,
    renderShow,
    renderEditForm,
    updateBook,
    deleteBook,
    apiListBooks,
    apiGetBook,
    list,
    getById,
    create,
    update,
    remove,
};