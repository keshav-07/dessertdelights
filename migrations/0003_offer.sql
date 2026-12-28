-- Pictures the bakery sends back to a customer, with a few words, and the one the customer liked.
ALTER TABLE orders ADD COLUMN offer TEXT NOT NULL DEFAULT '';
