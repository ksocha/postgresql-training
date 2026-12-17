// Generates datasets/bookstore.sql — the sample database used throughout the course.
// Deterministic (seeded PRNG): re-running produces the same file.
// Usage: node scripts/gen-bookstore.mjs
import { writeFileSync } from 'node:fs'

let seed = 20240917
function rand() {
  // mulberry32
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1))
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)

const genres = [
  [1, 'Classics'], [2, 'Science Fiction'], [3, 'Fantasy'], [4, 'Mystery'],
  [5, 'Dystopian'], [6, 'Literary Fiction'], [7, 'Poetry'], // Poetry has no books
]

const authors = [
  [1, 'Jane', 'Austen', 1775, 'United Kingdom'],
  [2, 'George', 'Orwell', 1903, 'United Kingdom'],
  [3, 'J.R.R.', 'Tolkien', 1892, 'United Kingdom'],
  [4, 'Agatha', 'Christie', 1890, 'United Kingdom'],
  [5, 'Fyodor', 'Dostoevsky', 1821, 'Russia'],
  [6, 'Stanisław', 'Lem', 1921, 'Poland'],
  [7, 'Ursula K.', 'Le Guin', 1929, 'United States'],
  [8, 'Haruki', 'Murakami', 1949, 'Japan'],
  [9, 'Toni', 'Morrison', 1931, 'United States'],
  [10, 'Gabriel', 'García Márquez', 1927, 'Colombia'],
  [11, 'Olga', 'Tokarczuk', 1962, 'Poland'],
  [12, 'Isaac', 'Asimov', 1920, 'United States'],
  [13, 'Mary', 'Shelley', 1797, 'United Kingdom'],
  [14, 'Elena', 'Ferrante', null, 'Italy'], // pseudonymous: birth year unknown
  [15, 'Andrzej', 'Sapkowski', 1948, 'Poland'], // no books in stock yet
]

// id, title, author_id, genre_id, published_year, price, pages, in_stock, tags
const books = [
  [1, 'Pride and Prejudice', 1, 1, 1813, 9.99, 432, 25, ['classic', 'romance', 'bestseller']],
  [2, 'Emma', 1, 1, 1815, 8.99, 474, 12, ['classic', 'romance']],
  [3, 'Sense and Sensibility', 1, 1, 1811, 8.49, 409, 0, ['classic', 'romance']],
  [4, 'Nineteen Eighty-Four', 2, 5, 1949, 12.50, 328, 40, ['classic', 'bestseller']],
  [5, 'Animal Farm', 2, 5, 1945, 7.99, 112, 33, ['classic', 'short']],
  [6, 'The Hobbit', 3, 3, 1937, 14.99, 310, 18, ['classic', 'bestseller', 'gift']],
  [7, 'The Fellowship of the Ring', 3, 3, 1954, 19.99, 423, 9, ['series', 'bestseller']],
  [8, 'Murder on the Orient Express', 4, 4, 1934, 10.99, 256, 21, ['classic', 'series']],
  [9, 'And Then There Were None', 4, 4, 1939, 10.49, 272, 15, ['classic', 'bestseller']],
  [10, 'The Murder of Roger Ackroyd', 4, 4, 1926, 9.49, 312, 0, ['classic', 'series']],
  [11, 'Crime and Punishment', 5, 1, 1866, 13.99, 671, 7, ['classic', 'translated']],
  [12, 'The Brothers Karamazov', 5, 1, 1880, 17.50, 824, 4, ['classic', 'translated']],
  [13, 'Solaris', 6, 2, 1961, 11.99, 204, 14, ['translated', 'classic']],
  [14, 'The Cyberiad', 6, 2, 1965, 13.49, 295, 6, ['translated', 'short']],
  [15, "His Master's Voice", 6, 2, 1968, 12.99, 199, 3, ['translated']],
  [16, 'The Left Hand of Darkness', 7, 2, 1969, 15.99, 304, 11, ['award-winner']],
  [17, 'A Wizard of Earthsea', 7, 3, 1968, 11.49, 183, 16, ['series', 'gift']],
  [18, 'The Dispossessed', 7, 2, 1974, 16.49, 387, 5, ['award-winner']],
  [19, 'Norwegian Wood', 8, 6, 1987, 14.49, 296, 20, ['translated', 'bestseller']],
  [20, 'Kafka on the Shore', 8, 6, 2002, 16.99, 505, 8, ['translated']],
  [21, 'Beloved', 9, 6, 1987, 15.49, 324, 10, ['award-winner']],
  [22, 'One Hundred Years of Solitude', 10, 6, 1967, 17.99, 417, 13, ['translated', 'classic', 'bestseller']],
  [23, 'Flights', 11, 6, 2007, 18.99, 403, 6, ['translated', 'award-winner']],
  [24, 'Drive Your Plow Over the Bones of the Dead', 11, 4, 2009, 16.49, 274, 9, ['translated']],
  [25, 'Foundation', 12, 2, 1951, 13.99, 255, 22, ['series', 'classic']],
  [26, 'I, Robot', 12, 2, 1950, 11.99, 253, 0, ['short']],
  [27, 'Frankenstein', 13, 1, 1818, 7.49, 280, 19, ['classic', 'gift']],
  [28, 'My Brilliant Friend', 14, null, 2011, 15.99, 331, 12, ['translated', 'series']], // genre not assigned yet
  [29, 'The Story of a New Name', 14, 6, 2012, 16.49, 471, 0, ['translated', 'series']],
  [30, 'The Books of Jacob', 11, 6, 2014, 29.99, 965, 2, ['translated', 'award-winner']],
]
const neverOrdered = new Set([15, 29, 30])

// id, first, last, email, city, country, phone, signup_date
const customers = [
  [1, 'Anna', 'Nowak', 'anna.nowak@example.com', 'Warsaw', 'Poland', '+48 501 234 567', '2023-02-14'],
  [2, 'James', 'Smith', 'james.smith@example.com', 'London', 'United Kingdom', '+44 20 7946 0001', '2023-03-02'],
  [3, 'Marta', 'Wiśniewska', 'Marta.W@Example.com', 'Kraków', 'Poland', null, '2023-04-21'],
  [4, 'Lukas', 'Müller', 'lukas.mueller@example.de', 'Berlin', 'Germany', '+49 30 1234567', '2023-05-09'],
  [5, 'Sofia', 'Rossi', 'sofia.rossi@example.it', 'Milan', 'Italy', '+39 02 1234 5678', '2023-06-30'],
  [6, 'Piotr', 'Kowalczyk', 'piotr.k@example.com', 'Gdańsk', 'Poland', '+48 600 100 200', '2023-08-11'],
  [7, 'Emily', 'Johnson', 'emily.j@example.com', 'New York', 'United States', '+1 212 555 0101', '2023-09-05'],
  [8, 'Hiro', 'Tanaka', 'hiro.tanaka@example.jp', 'Tokyo', 'Japan', null, '2023-10-17'],
  [9, 'Ewa', 'Lewandowska', 'EWA.LEWANDOWSKA@EXAMPLE.COM', 'Warsaw', 'Poland', '+48 502 345 678', '2023-11-23'],
  [10, 'Carlos', 'García', 'carlos.garcia@example.es', 'Madrid', 'Spain', '+34 91 123 4567', '2024-01-08'],
  [11, 'Olivia', 'Brown', 'olivia.brown@example.co.uk', 'Manchester', 'United Kingdom', '+44 161 496 0002', '2024-02-19'],
  [12, 'Tomasz', 'Zając', 'tomasz.zajac@example.com', 'Wrocław', 'Poland', '+48 503 456 789', '2024-03-27'],
  [13, 'Chloe', 'Martin', 'chloe.martin@example.fr', 'Paris', 'France', '+33 1 23 45 67 89', '2024-05-02'],
  [14, 'Noah', 'Williams', 'noah.w@example.com', 'Chicago', 'United States', '+1 312 555 0199', '2024-06-14'],
  [15, 'Zofia', 'Kamińska', 'zofia.kaminska@example.com', 'Poznań', 'Poland', null, '2024-07-30'],
  [16, 'Liam', 'Murphy', 'liam.murphy@example.ie', 'Dublin', 'Ireland', '+353 1 234 5678', '2024-09-12'],
  [17, 'Ingrid', 'Larsen', 'ingrid.larsen@example.no', 'Oslo', 'Norway', '+47 22 12 34 56', '2024-11-03'],
  [18, 'Mateusz', 'Krawczyk', 'mateusz.krawczyk@example.com', null, 'Poland', '+48 504 567 890', '2025-01-20'], // city unknown, no orders
  [19, 'Grace', 'Lee', 'grace.lee@example.com', 'Toronto', 'Canada', '+1 416 555 0123', '2025-03-15'], // no orders
  [20, 'Julia', 'Dąbrowska', 'julia.dabrowska@example.com', 'Łódź', 'Poland', '+48 505 678 901', '2025-05-28'], // no orders
]
const buyers = customers.slice(0, 17).map((c) => c[0])
// some customers buy a lot more often than others
const weights = { 1: 5, 2: 3, 3: 2, 4: 3, 5: 1, 6: 4, 7: 3, 8: 1, 9: 2, 10: 2, 11: 1, 12: 3, 13: 1, 14: 2, 15: 1, 16: 1, 17: 1 }
const weighted = buyers.flatMap((id) => Array(weights[id]).fill(id))

// id, first, last, title, manager_id, hire_date, salary
const employees = [
  [1, 'Maria', 'Kowalska', 'CEO', null, '2018-03-01', 12000],
  [2, 'Tom', 'Becker', 'Head of Sales', 1, '2019-01-15', 8500],
  [3, 'Lena', 'Fischer', 'Head of Operations', 1, '2019-06-01', 8200],
  [4, 'Piotr', 'Zieliński', 'Sales Associate', 2, '2021-04-12', 5200],
  [5, 'Sara', 'Lind', 'Sales Associate', 2, '2022-09-01', 4900],
  [6, 'Jan', 'Wójcik', 'Warehouse Lead', 3, '2020-02-20', 5600],
  [7, 'Ola', 'Mazur', 'Warehouse Worker', 6, '2023-05-15', 4100],
  [8, 'Ben', 'Carter', 'Warehouse Worker', 6, '2024-01-08', 4000],
  [9, 'Eva', 'Novak', 'Customer Support', 3, '2022-11-30', 4600],
  [10, 'Adam', 'Nowicki', 'Junior Sales Associate', 4, '2025-02-03', 3900],
]
const salesStaff = [4, 5, 10]

// ---- orders + items ----
const pad = (n) => String(n).padStart(2, '0')
const addDays = (iso, d) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10) }
const orders = []
const items = []
const orderable = books.filter((b) => !neverOrdered.has(b[0]))
let day = '2024-01-05'
const TOTAL = 64
for (let id = 1; id <= TOTAL; id++) {
  day = addDays(day, int(4, 11))
  // only customers who had already signed up can order
  const pool = weighted.filter((cid) => customers.find((c) => c[0] === cid)[7] <= day)
  const customer = pick(pool)
  let status
  if (id > TOTAL - 3) status = id === TOTAL ? 'pending' : pick(['pending', 'shipped'])
  else status = rand() < 0.1 ? 'cancelled' : 'delivered'
  const shipped = status === 'shipped' || status === 'delivered' ? addDays(day, int(1, 4)) : null
  // ~40% of orders are online (no employee); Adam only joined 2025-02-03
  let employee = rand() < 0.4 ? null : pick(day >= '2025-02-03' ? salesStaff : [4, 5])
  orders.push([id, customer, day, status, shipped, employee])
  const n = int(1, 4)
  const chosen = new Set()
  while (chosen.size < n) chosen.add(pick(orderable)[0])
  for (const bookId of chosen) {
    const b = books.find((x) => x[0] === bookId)
    const discounted = rand() < 0.2
    const price = discounted ? Math.round(b[5] * 0.9 * 100) / 100 : b[5]
    items.push([id, bookId, rand() < 0.75 ? 1 : int(2, 3), price])
  }
}

// every buyer gets at least one order: steal a later order from the busiest customer
for (const cid of buyers) {
  if (orders.some((o) => o[1] === cid)) continue
  const signup = customers.find((c) => c[0] === cid)[7]
  const counts = {}
  orders.forEach((o) => (counts[o[1]] = (counts[o[1]] || 0) + 1))
  const victim = orders.filter((o) => o[2] >= signup && counts[o[1]] > 3).sort((a, b) => counts[b[1]] - counts[a[1]])[0]
  victim[1] = cid
}

// ---- reviews ----
const comments = {
  5: ['An absolute masterpiece.', 'Could not put it down!', 'A must-read.', null],
  4: ['Really enjoyed it.', 'Great, a bit slow in the middle.', null],
  3: ['It was okay.', 'Good ideas, average execution.', null],
  2: ['Not for me.', 'Expected more.'],
  1: ['Did not finish.', 'Boring.'],
}
const reviews = []
const seen = new Set()
let rid = 1
// reviews come from actual purchases (mostly) — pick random order items
while (reviews.length < 40) {
  const it = pick(items)
  const o = orders.find((x) => x[0] === it[0])
  if (o[3] === 'cancelled' || o[3] === 'pending') continue
  const key = `${o[1]}-${it[1]}`
  if (seen.has(key)) continue
  seen.add(key)
  const r = Math.min(5, Math.max(1, Math.round(3.7 + (rand() - 0.5) * 4.2)))
  const details = { verified_purchase: rand() < 0.85, helpful_votes: int(0, 25) }
  if (rand() < 0.7) details.format = pick(['paperback', 'hardcover', 'ebook', 'audiobook'])
  if (rand() < 0.4) details.tags = [...new Set([pick(['gift', 'reread', 'book-club', 'holiday']), pick(['gift', 'reread', 'book-club'])])]
  reviews.push([rid++, it[1], o[1], r, addDays(o[4] ?? o[2], int(5, 40)), pick(comments[r]), JSON.stringify(details)])
}
// make sure there is at least one 1-star review
reviews[6][3] = 1; reviews[6][5] = 'Did not finish.'
reviews.sort((a, b) => (a[4] < b[4] ? -1 : 1)).forEach((r, i) => (r[0] = i + 1))

// ---- emit SQL ----
const out = []
out.push(`-- Bookstore sample database for the PostgreSQL course.
-- Generated by scripts/gen-bookstore.mjs — do not edit by hand.

CREATE TABLE genres (
  genre_id   integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name       text NOT NULL UNIQUE
);

CREATE TABLE authors (
  author_id  integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  first_name text NOT NULL,
  last_name  text NOT NULL,
  birth_year integer,
  country    text
);

CREATE TABLE books (
  book_id        integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  title          text NOT NULL,
  author_id      integer NOT NULL REFERENCES authors (author_id),
  genre_id       integer REFERENCES genres (genre_id),
  published_year integer,
  price          numeric(6,2) NOT NULL CHECK (price >= 0),
  pages          integer CHECK (pages > 0),
  in_stock       integer NOT NULL DEFAULT 0 CHECK (in_stock >= 0),
  tags           text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE customers (
  customer_id integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  first_name  text NOT NULL,
  last_name   text NOT NULL,
  email       text NOT NULL UNIQUE,
  city        text,
  country     text NOT NULL,
  phone       text,
  signup_date date NOT NULL DEFAULT current_date
);

CREATE TABLE employees (
  employee_id integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  first_name  text NOT NULL,
  last_name   text NOT NULL,
  title       text NOT NULL,
  manager_id  integer REFERENCES employees (employee_id),
  hire_date   date NOT NULL,
  salary      numeric(8,2) NOT NULL
);

CREATE TABLE orders (
  order_id     integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  customer_id  integer NOT NULL REFERENCES customers (customer_id),
  order_date   date NOT NULL,
  status       text NOT NULL CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled')),
  shipped_date date,
  employee_id  integer REFERENCES employees (employee_id)
);

CREATE TABLE order_items (
  order_id   integer NOT NULL REFERENCES orders (order_id),
  book_id    integer NOT NULL REFERENCES books (book_id),
  quantity   integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(6,2) NOT NULL,
  PRIMARY KEY (order_id, book_id)
);

CREATE TABLE reviews (
  review_id   integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  book_id     integer NOT NULL REFERENCES books (book_id),
  customer_id integer NOT NULL REFERENCES customers (customer_id),
  rating      integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_date date NOT NULL,
  comment     text,
  details     jsonb NOT NULL DEFAULT '{}'
);
`)
const ins = (table, cols, rows) =>
  out.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES\n` + rows.map((r) => '  (' + r.join(', ') + ')').join(',\n') + ';\n')

ins('genres', ['genre_id', 'name'], genres.map(([i, n]) => [i, q(n)]))
ins('authors', ['author_id', 'first_name', 'last_name', 'birth_year', 'country'], authors.map((a) => a.map(q)))
ins('books', ['book_id', 'title', 'author_id', 'genre_id', 'published_year', 'price', 'pages', 'in_stock', 'tags'],
  books.map((b) => [...b.slice(0, 5).map(q), b[5].toFixed(2), b[6], b[7], `'{${b[8].join(',')}}'`]))
ins('customers', ['customer_id', 'first_name', 'last_name', 'email', 'city', 'country', 'phone', 'signup_date'], customers.map((c) => c.map(q)))
ins('employees', ['employee_id', 'first_name', 'last_name', 'title', 'manager_id', 'hire_date', 'salary'], employees.map((e) => e.map(q)))
ins('orders', ['order_id', 'customer_id', 'order_date', 'status', 'shipped_date', 'employee_id'], orders.map((o) => o.map(q)))
ins('order_items', ['order_id', 'book_id', 'quantity', 'unit_price'], items.map((i) => [i[0], i[1], i[2], i[3].toFixed(2)]))
ins('reviews', ['review_id', 'book_id', 'customer_id', 'rating', 'review_date', 'comment', 'details'], reviews.map((r) => r.map(q)))

out.push(`-- make the identity columns continue after the explicit ids above
SELECT setval(pg_get_serial_sequence('genres', 'genre_id'), (SELECT max(genre_id) FROM genres));
SELECT setval(pg_get_serial_sequence('authors', 'author_id'), (SELECT max(author_id) FROM authors));
SELECT setval(pg_get_serial_sequence('books', 'book_id'), (SELECT max(book_id) FROM books));
SELECT setval(pg_get_serial_sequence('customers', 'customer_id'), (SELECT max(customer_id) FROM customers));
SELECT setval(pg_get_serial_sequence('employees', 'employee_id'), (SELECT max(employee_id) FROM employees));
SELECT setval(pg_get_serial_sequence('orders', 'order_id'), (SELECT max(order_id) FROM orders));
SELECT setval(pg_get_serial_sequence('reviews', 'review_id'), (SELECT max(review_id) FROM reviews));
ANALYZE;
`)
writeFileSync(new URL('../datasets/bookstore.sql', import.meta.url), out.join('\n'))
console.log(`orders=${orders.length} items=${items.length} reviews=${reviews.length} lastOrder=${orders.at(-1)[2]}`)
