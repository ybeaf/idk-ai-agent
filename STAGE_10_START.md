# Stage 10 — Optimization & Release — IN PROGRESS

## Planned Final Audit Checks
- RAM usage (idle)
- CPU usage (idle)
- Startup time
- Application size (dist/ bundle)
- Background processes / threads
- Session switching speed
- History loading speed
- Theme switching speed
- Behavior at large history
- Behavior at large workspace
- API unavailability handling
- MCP disconnection handling
- Compaction correctness
- Token usage tracking

## Commands to run
```
npx tsc --noEmit
npm run build
npx tsx testFull.js
npx tsx testStage3.ts
npx tsx testMemory.js
npx tsx testTheme.js
```

## After verification: create final production docs
