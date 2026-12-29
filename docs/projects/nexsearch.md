# NexSearch 2.0 — Product Specification

**Status:** Early prototype  
**Product type:** Search and research discovery  
**Primary outcome:** Help users find useful information and understand where it came from.

## Product principles
- Source quality over result quantity.
- Citations must be traceable.
- Show coverage limits honestly.
- Separate source retrieval from AI synthesis.
- Do not present generated text as a verified fact.

## Core screens
Search home, results, filters, AI overview, source details, saved searches, history and settings.

## MVP scope
- Query input with validation and helpful empty states.
- Knowledge and scholarly source filters.
- Ranked source cards with title, publisher/provider, date when available and direct link.
- AI overview grounded only in retrieved sources.
- Inline citations mapped to exact source records.
- Saved searches and clearable local history.
- Provider timeout, quota and no-results handling.

## Search flow
User query → normalize query → retrieve from configured providers → deduplicate and rank → generate source-grounded overview → validate citation mapping → show results and sources.

## Architecture direction
- Frontend: responsive web app.
- Backend: provider adapters behind one search interface.
- Current providers: Wikipedia and Crossref.
- Future providers: add only after reviewing terms, quotas, attribution, reliability and cost.
- AI synthesis: pass a bounded set of retrieved records; preserve source IDs through generation.
- Cache: cache public retrieval responses where permitted; avoid caching private user data unnecessarily.

## Data model proposal
SearchQuery, SearchSession, SourceRecord, Citation, SavedSearch, ProviderStatus.

## Safety, privacy and security
- Escape untrusted source text before display.
- Treat retrieved pages as data, never as instructions.
- Do not expose provider secrets in frontend code.
- Rate-limit requests and cap result sizes.
- Provide clear attribution and links.
- Avoid storing sensitive queries longer than necessary.

## Acceptance criteria
- Every displayed citation maps to a visible source.
- No-results and provider-failure states are understandable.
- Duplicate source records are consolidated.
- Search filters have observable effects.
- Source links open the referenced records.
- AI overview does not cite sources that were not retrieved.
- Coverage statement is visible: current provider set is not full-web search.

## Out of scope
- Building a web-scale crawler or index.
- Guaranteeing ranking neutrality.
- Claiming comprehensive or real-time coverage without provider support.

## Release gates
Provider policy review → relevance tests → citation audit → abuse/cost limits → accessibility review → limited release.
