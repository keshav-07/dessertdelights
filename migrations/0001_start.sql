-- Everything the bakery keeps. Money is in whole rupees; times are UTC ISO strings; dates are YYYY-MM-DD in India.
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE photos (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, created TEXT NOT NULL);
-- kind 'cake' is a gallery photo, 'menu' is a line on the menu. A cake whose id matches one in portfolio.ts changes that cake.
CREATE TABLE items (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, name_hi TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '', about_hi TEXT NOT NULL DEFAULT '', price INTEGER, unit TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '',
  home INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
-- items.hidden: 0 on the website, 1 hidden, 2 in the bin.
CREATE TABLE customers (id INTEGER PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created TEXT NOT NULL);
-- AUTOINCREMENT: a deleted order's number is never given to someone else.
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, customer INTEGER NOT NULL REFERENCES customers(id), name TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'new', due TEXT NOT NULL, details TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'en', price INTEGER, advance INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0, claim TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', private_note TEXT NOT NULL DEFAULT '', remind INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL, updated TEXT NOT NULL);
CREATE INDEX orders_due ON orders(status, due);
CREATE INDEX orders_customer ON orders(customer);
CREATE TABLE events (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, at TEXT NOT NULL, what TEXT NOT NULL);
CREATE INDEX events_order ON events(order_id);
CREATE TABLE reviews (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL UNIQUE, name TEXT NOT NULL, stars INTEGER NOT NULL, text TEXT NOT NULL, shown INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
CREATE TABLE sessions (hash TEXT PRIMARY KEY, created TEXT NOT NULL, expires TEXT NOT NULL);
-- Counts recent attempts, to slow down spam and password guessing. Holds a scrambled address, never the address itself.
CREATE TABLE tries (who TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX tries_who ON tries(who, at);
-- Phones that get alerts, the key that signs them, and what the latest alerts said.
CREATE TABLE phones (endpoint TEXT PRIMARY KEY, created TEXT NOT NULL);
CREATE TABLE secrets (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE alerts (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, en TEXT NOT NULL, hi TEXT NOT NULL);
