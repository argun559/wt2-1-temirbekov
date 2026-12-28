const { pool } = require('../db/pool');

const SORT_WHITELIST = {
    id: 'b.id',
    title: 'b.title',
    author: 'b.author',
    isbn: 'b.isbn',
    created_at: 'b.created_at',
    copies_available: 'b.copies_available',
};

async function findAll({ q, status, sort = 'id', order = 'asc', page = 1, limit = 20 }) {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const sortCol = SORT_WHITELIST[sort] || 'b.id';
    const sortDir = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    const values = [];
    const where = [];

    if (q) {
        values.push(`%${q}%`);
        where.push(`(b.title ILIKE $${values.length} OR b.author ILIKE $${values.length} OR b.isbn ILIKE $${values.length})`);
    }

    if (status === 'available') {
        where.push('b.copies_available > 0');
    } else if (status === 'unavailable') {
        where.push('b.copies_available = 0');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM books b ${whereSql}`, values);
    const total = countRes.rows[0].total;

    values.push(safeLimit, offset);
    const dataRes = await pool.query(
        `SELECT b.* FROM books b ${whereSql} ORDER BY ${sortCol} ${sortDir} LIMIT $${values.length - 1} OFFSET $${values.length}`,
        values
    );

    return { data: dataRes.rows, meta: { page: safePage, limit: safeLimit, total } };
}

async function findByIdWithLoans(id) {
    const res = await pool.query(
        `SELECT
       b.*,
       COALESCE(
         json_agg(
           json_build_object(
             'id', l.id,
             'member_id', l.member_id,
             'member_name', m.full_name,
             'borrowed_at', l.borrowed_at,
             'due_at', l.due_at,
             'returned_at', l.returned_at,
             'fine_kzt', l.fine_kzt,
             'status', l.status
           ) ORDER BY l.id DESC
         ) FILTER (WHERE l.id IS NOT NULL),
         '[]'::json
       ) AS loans
     FROM books b
     LEFT JOIN loans l ON l.book_id = b.id
     LEFT JOIN members m ON m.id = l.member_id
     WHERE b.id = $1
     GROUP BY b.id`,
        [id]
    );
    return res.rows[0] || null;
}

async function create({ isbn, title, author, is_rare = false, copies_total, copies_available }) {
    const avail = copies_available ?? copies_total;
    const res = await pool.query(
        `INSERT INTO books (isbn, title, author, is_rare, copies_total, copies_available)
         VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
        [isbn, title, author, Boolean(is_rare), copies_total, avail]
    );
    return res.rows[0];
}

async function update(id, { isbn, title, author, is_rare, copies_total, copies_available }) {
    const res = await pool.query(
        `UPDATE books
         SET isbn = $1, title = $2, author = $3, is_rare = $4, copies_total = $5, copies_available = $6
         WHERE id = $7
             RETURNING *`,
        [isbn, title, author, Boolean(is_rare), copies_total, copies_available, id]
    );
    return res.rows[0] || null;
}

async function remove(id) {
    const res = await pool.query('DELETE FROM books WHERE id = $1 RETURNING id', [id]);
    return res.rowCount > 0;
}

module.exports = { findAll, findByIdWithLoans, create, update, remove };
