const { pool } = require('../db/pool');

async function findAll() {
    const res = await pool.query('SELECT * FROM members ORDER BY id ASC');
    return res.rows;
}

async function findById(id) {
    const res = await pool.query('SELECT * FROM members WHERE id = $1', [id]);
    return res.rows[0] || null;
}

module.exports = { findAll, findById };