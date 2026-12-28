INSERT INTO books (isbn, title, author, is_rare, copies_total, copies_available)
VALUES
    ('9780132350884', 'Clean Code', 'Robert C. Martin', FALSE, 4, 3),
    ('9780201633610', 'Design Patterns', 'Erich Gamma et al.', TRUE, 2, 1),
    ('9780134685991', 'Effective Java', 'Joshua Bloch', FALSE, 3, 3),
    ('9781491950357', 'Designing Data-Intensive Applications', 'Martin Kleppmann', FALSE, 2, 2),
    ('9780262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', TRUE, 1, 1)
    ON CONFLICT (isbn) DO NOTHING;

INSERT INTO members (email, full_name, card_number, status)
VALUES
    ('argyn.t@example.edu', 'Temirbekov Argyn', 'LIB-251091', 'active'),
    ('nurkhan.k@example.edu', 'Kylyshbay Nurkhan', 'LIB-251092', 'active'),
    ('aigerim.s@example.edu', 'Aigerim Serik', 'LIB-251093', 'active'),
    ('dias.m@example.edu', 'Dias Murat', 'LIB-251094', 'suspended')
    ON CONFLICT (email) DO NOTHING;

INSERT INTO loans (book_id, member_id, borrowed_at, due_at, returned_at, fine_kzt, status)
SELECT b.id, m.id, CURRENT_DATE - 10, CURRENT_DATE + 4, NULL, 0, 'borrowed'
FROM books b, members m
WHERE b.isbn = '9780132350884' AND m.card_number = 'LIB-251091'
  AND NOT EXISTS (
    SELECT 1 FROM loans l WHERE l.book_id = b.id AND l.member_id = m.id
);

INSERT INTO loans (book_id, member_id, borrowed_at, due_at, returned_at, fine_kzt, status)
SELECT b.id, m.id, CURRENT_DATE - 20, CURRENT_DATE - 6, NULL, 200, 'overdue'
FROM books b, members m
WHERE b.isbn = '9780201633610' AND m.card_number = 'LIB-251092'
  AND NOT EXISTS (
    SELECT 1 FROM loans l WHERE l.book_id = b.id AND l.member_id = m.id
);