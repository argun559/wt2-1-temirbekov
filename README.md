## ER Diagram (R1)

```mermaid
erDiagram
    BOOKS ||--o{ LOANS : "1:N (has loans)"
    MEMBERS ||--o{ LOANS : "1:N (borrows)"
    BOOKS }o--o{ MEMBERS : "M:N (via loans)"

    BOOKS {
        bigint id PK
        varchar isbn UK
        varchar title
        varchar author
        boolean is_rare
        int copies_total
        int copies_available
        timestamptz created_at
    }
    MEMBERS {
        bigint id PK
        varchar email UK
        varchar full_name
        varchar card_number UK
        varchar status
        timestamptz created_at
    }
    LOANS {
        bigint id PK
        bigint book_id FK
        bigint member_id FK
        date borrowed_at
        date due_at
        date returned_at
        numeric fine_kzt
        varchar status
        timestamptz created_at
    }
