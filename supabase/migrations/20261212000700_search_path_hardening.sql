-- Pin the search_path of the append-only guard raised by the immutable triggers.
-- The function body only raises, but an explicit path removes the mutable
-- search_path advisory and keeps trigger behaviour independent of caller state.
alter function concordat.immutable() set search_path = pg_catalog;
