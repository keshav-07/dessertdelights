-- Photos on orders, the customer's request for another date, ingredient costs, and notes about customers.
ALTER TABLE orders ADD COLUMN pics TEXT NOT NULL DEFAULT '[]';
ALTER TABLE orders ADD COLUMN cake TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN wish TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN cost INTEGER;
ALTER TABLE customers ADD COLUMN note TEXT NOT NULL DEFAULT '';
