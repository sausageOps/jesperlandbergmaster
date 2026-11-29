# Runtime patches

## DZyj3ghP.js
- `https://graphql.datocms.com/` -> `/api/graphql` (1 occurrence)
- Reason: guarantees content fetches never reach the upstream CMS even on a payload cache miss. The local shim serves the identical dataset from content/.
- Pristine original preserved at vendor/original/DZyj3ghP.js
