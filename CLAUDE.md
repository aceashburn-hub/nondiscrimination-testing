# ParityIQ notes for Claude

- Next.js App Router, TypeScript, no CSS framework. Design tokens live in `app/globals.css`; components use the `.card`, `.pill s-<status>`, `.btn`, `.btn2`, `.t` classes.
- The test engine in `engine/` must stay pure (no I/O, no Node APIs) because the browser runs it for what-if and Add plan.
- `npm test` must stay green: `engine/answer-key.test.ts` checks every engine result against `data/answer-key.json`.
- AI calls are only in `lib/ai.ts`. Never send census rows to the model; send `resultsContext()` and advisor output only.
- Advisor costs come from `lib/advisor.ts`, never from the model.
- Before committing, run `npm run typecheck && npm test && npm run build`.
