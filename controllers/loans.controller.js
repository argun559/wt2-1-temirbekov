const loansRepo = require('../models/loans.repository');

async function listByBook(req, res, next) {
    try {
        const bookId = Number(req.params.id);
        if (!Number.isInteger(bookId) || bookId <= 0) {
            return res.status(400).json({ error: 'Invalid book id' });
        }
        const loans = await loansRepo.findByBookId(bookId);
        return res.json({ data: loans });
    } catch (err) {
        return next(err);
    }
}

async function create(req, res, next) {
    try {
        const bookId = Number(req.params.id);
        const { member_id, due_at, fine_kzt } = req.body || {};

        if (!Number.isInteger(bookId) || bookId <= 0 || !member_id || !due_at) {
            return res.status(400).json({ error: 'book id, member_id, and due_at are required' });
        }

        const loan = await loansRepo.createLoanTx({
            bookId,
            memberId: Number(member_id),
            dueAt: due_at,
            fineKzt: fine_kzt ?? 0,
        });

        return res.status(201).json({ data: loan });
    } catch (err) {
        return next(err);
    }
}

async function memberLoansReport(req, res, next) {
    try {
        const { from, to } = req.query;
        const rows = await loansRepo.getMemberLoansReport({ from, to });
        return res.json({ data: rows });
    } catch (err) {
        return next(err);
    }
}

module.exports = { listByBook, create, memberLoansReport };