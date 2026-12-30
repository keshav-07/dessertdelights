-- Public product reviews are independent of order reviews and may include customer photos.
CREATE TABLE product_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product TEXT NOT NULL,
  name TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
  text TEXT NOT NULL DEFAULT '',
  photos TEXT NOT NULL DEFAULT '[]',
  shown INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL
);
CREATE INDEX product_reviews_product ON product_reviews(product, shown, id);
