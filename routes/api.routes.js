const express = require('express');
const booksController = require('../controllers/books.controller');
const loansController = require('../controllers/loans.controller');

const router = express.Router();

router.get('/books', booksController.list);
router.get('/books/:id', booksController.getById);
router.post('/books', booksController.create);
router.put('/books/:id', booksController.update);
router.delete('/books/:id', booksController.remove);

router.get('/books/:id/loans', loansController.listByBook);
router.post('/books/:id/loans', loansController.create);

router.get('/reports/member-loans', loansController.memberLoansReport);

module.exports = router;