// Tables and columns of the bookstore dataset — used for editor autocompletion and the schema diagram.
// tests/content.test.ts verifies this matches datasets/bookstore.sql.

export interface ColumnInfo {
  name: string
  type: string
  pk?: boolean
  /** "table.column" this column references */
  fk?: string
  nullable?: boolean
}

export const BOOKSTORE_SCHEMA: Record<string, ColumnInfo[]> = {
  genres: [
    { name: 'genre_id', type: 'integer', pk: true },
    { name: 'name', type: 'text' },
  ],
  authors: [
    { name: 'author_id', type: 'integer', pk: true },
    { name: 'first_name', type: 'text' },
    { name: 'last_name', type: 'text' },
    { name: 'birth_year', type: 'integer', nullable: true },
    { name: 'country', type: 'text', nullable: true },
  ],
  books: [
    { name: 'book_id', type: 'integer', pk: true },
    { name: 'title', type: 'text' },
    { name: 'author_id', type: 'integer', fk: 'authors.author_id' },
    { name: 'genre_id', type: 'integer', fk: 'genres.genre_id', nullable: true },
    { name: 'published_year', type: 'integer', nullable: true },
    { name: 'price', type: 'numeric(6,2)' },
    { name: 'pages', type: 'integer', nullable: true },
    { name: 'in_stock', type: 'integer' },
    { name: 'tags', type: 'text[]' },
  ],
  customers: [
    { name: 'customer_id', type: 'integer', pk: true },
    { name: 'first_name', type: 'text' },
    { name: 'last_name', type: 'text' },
    { name: 'email', type: 'text' },
    { name: 'city', type: 'text', nullable: true },
    { name: 'country', type: 'text' },
    { name: 'phone', type: 'text', nullable: true },
    { name: 'signup_date', type: 'date' },
  ],
  employees: [
    { name: 'employee_id', type: 'integer', pk: true },
    { name: 'first_name', type: 'text' },
    { name: 'last_name', type: 'text' },
    { name: 'title', type: 'text' },
    { name: 'manager_id', type: 'integer', fk: 'employees.employee_id', nullable: true },
    { name: 'hire_date', type: 'date' },
    { name: 'salary', type: 'numeric(8,2)' },
  ],
  orders: [
    { name: 'order_id', type: 'integer', pk: true },
    { name: 'customer_id', type: 'integer', fk: 'customers.customer_id' },
    { name: 'order_date', type: 'date' },
    { name: 'status', type: 'text' },
    { name: 'shipped_date', type: 'date', nullable: true },
    { name: 'employee_id', type: 'integer', fk: 'employees.employee_id', nullable: true },
  ],
  order_items: [
    { name: 'order_id', type: 'integer', pk: true, fk: 'orders.order_id' },
    { name: 'book_id', type: 'integer', pk: true, fk: 'books.book_id' },
    { name: 'quantity', type: 'integer' },
    { name: 'unit_price', type: 'numeric(6,2)' },
  ],
  reviews: [
    { name: 'review_id', type: 'integer', pk: true },
    { name: 'book_id', type: 'integer', fk: 'books.book_id' },
    { name: 'customer_id', type: 'integer', fk: 'customers.customer_id' },
    { name: 'rating', type: 'integer' },
    { name: 'review_date', type: 'date' },
    { name: 'comment', type: 'text', nullable: true },
    { name: 'details', type: 'jsonb' },
  ],
}
