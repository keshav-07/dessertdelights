-- Costs that come every month. day: the day of the month. last: the newest month (YYYY-MM) already written in the money book.
CREATE TABLE repeats (id INTEGER PRIMARY KEY, name TEXT NOT NULL, about TEXT NOT NULL, amount INTEGER NOT NULL, day INTEGER NOT NULL, last TEXT NOT NULL);
-- What a cake needs, in the thing's own measure: for each pound of cake, or for each cake when it is counted in pieces or packets. 0 means not written.
ALTER TABLE stock ADD COLUMN uses REAL NOT NULL DEFAULT 0;
-- The flavours it is used in, by English name. Empty means every cake.
ALTER TABLE stock ADD COLUMN flavours TEXT NOT NULL DEFAULT '[]';
