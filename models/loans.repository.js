const { pool } = require('../db/pool');

async function findByBookId(bookId) {
    const res = await pool.query(
        `SELECT l.*, m.full_name AS member_name, m.card_number
     FROM loans l
     JOIN members m ON m.id = l.member_id
     WHERE l.book_id = $1
     ORDER BY l.id DESC`,
        [bookId]
    );
    return res.rows;
}

async function createLoanTx({ bookId, memberId, dueAt, fineKzt = 0 }) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const bookRes = await client.query(
            'SELECT id, copies_available FROM books WHERE id = $1 FOR UPDATE',
            [bookId]
        );
        const book = bookRes.rows[0];
        if (!book) {
            const err = new Error('Book not found');
            err.status = 404;
            throw err;
        }
        if (book.copies_available <= 0) {
            const err = new Error('No copies available');
            err.status = 409;
            throw err;
        }

        const memberRes = await client.query(
            'SELECT id, status FROM members WHERE id = $1 FOR UPDATE',
            [memberId]
        );
        const member = memberRes.rows[0];
        if (!member) {
            const err = new Error('Member not found');
            err.status = 404;
            throw err;
        }
        if (member.status !== 'active') {
            const err = new Error('Member is not active');
            err.status = 409;
            throw err;
        }

        const loanRes = await client.query(
            `INSERT INTO loans (book_id, member_id, due_at, fine_kzt, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING *`,
            [bookId, memberId, dueAt, fineKzt]
        );

        await client.query(
            'UPDATE books SET copies_available = copies_available - 1 WHERE id = $1',
            [bookId]
        );

        await client.query('COMMIT');
        return loanRes.rows[0];
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

async function getMemberLoansReport({ from, to } = {}) {
    const values = [];
    const filters = [];

    if (from) {
        values.push(from);
        filters.push(`l.borrowed_at >= $${values.length}`);
    }
    if (to) {
        values.push(to);
        filters.push(`l.borrowed_at <= $${values.length}`);
    }

    const whereSql = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const res = await pool.query(
        `SELECT
       m.id AS member_id,
       m.full_name,
       COUNT(l.id)::int AS loans_count,
       COALESCE(SUM(l.fine_kzt), 0)::numeric(10, 2) AS total_fines_kzt
     FROM members m
     LEFT JOIN loans l ON l.member_id = m.id
     ${whereSql}
     GROUP BY m.id, m.full_name
     ORDER BY loans_count DESC, m.id ASC`,
        values
    );

    return res.rows;
}

module.exports = { findByBookId, createLoanTx, getMemberLoansReport };