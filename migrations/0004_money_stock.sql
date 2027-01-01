-- One money book. kind: 'order' money for an order (minus when given back), 'sale' sold without an order, 'spend' money spent (kept as a plus number).
-- day is the day in India. about is the kind of spending, or what was sold.
CREATE TABLE money (
  id INTEGER PRIMARY KEY, day TEXT NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, about TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  order_id INTEGER, stock_id INTEGER, qty REAL, created TEXT NOT NULL);
CREATE INDEX money_day ON money(day);
CREATE INDEX money_order ON money(order_id);
-- What is in the kitchen. low: say so when only this much is left.
CREATE TABLE stock (id INTEGER PRIMARY KEY, name TEXT NOT NULL, unit TEXT NOT NULL DEFAULT '', qty REAL NOT NULL DEFAULT 0, low REAL NOT NULL DEFAULT 0, updated TEXT NOT NULL);
-- Payments from before this book: on the days they were marked, where the order's history adds up to what was paid.
INSERT INTO money (day, kind, amount, order_id, created)
  SELECT date(e.at, '+330 minutes'), 'order', CAST(REPLACE(SUBSTR(e.what, 7), ',', '') AS INTEGER), e.order_id, e.at FROM events e JOIN orders o ON o.id = e.order_id
  WHERE e.what LIKE 'paid ₹%' AND e.what != 'paid ₹0' AND o.paid = (SELECT SUM(CAST(REPLACE(SUBSTR(x.what, 7), ',', '') AS INTEGER)) FROM events x WHERE x.order_id = o.id AND x.what LIKE 'paid ₹%');
-- Otherwise in one line, on the order's date or the day it was last changed, whichever came first.
INSERT INTO money (day, kind, amount, order_id, created)
  SELECT MIN(o.due, date(o.updated, '+330 minutes')), 'order', o.paid, o.id, o.updated FROM orders o WHERE o.paid > 0 AND NOT EXISTS (SELECT 1 FROM money m WHERE m.order_id = o.id);
