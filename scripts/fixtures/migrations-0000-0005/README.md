# The old migration chain (0000–0005)

The six migrations phases 2–5 wrote, kept only as a fixture. In phase 6a, before any production
database existed, they were folded into one `server/db/migrations/0000_init.sql`.
`scripts/test-migrations-fold.mjs` applies these six in order to one empty database and the folded
`0000` to another, and checks that the two schemas are the same. Nothing runs them otherwise.
