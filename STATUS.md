# Status

The lead updates this after each merge. Five lines, plain words. Newest on top.

## 2026-12-16 (D11 corrected after Codex review)
1. Works: still research only; no code yet.
2. Fixed: window setback for a building over 9 m and under 23 m is 3 m on every floor, not 2 m below 9 m. Codex caught it (MR 55 cl.50(2)). D11 updated.
3. Effect: on a narrow-road plot the envelope no longer steps in at 9 m; the side setback depends on the design's height class (2 m, 3 m or 6 m).
4. Next: T2 rules engine and T4 map shell; T3 tests should include a 9–23 m case with a ground-floor opening at 2.5 m (must fail).
5. Risk unchanged: national rules read from consolidations; T9 checks the Gazette.

## 2026-12-16 (after the research merge, e778dcf and follow-up)
1. Works: nothing runs yet. The rules for a condo in zone Y.10 are researched from primary text and recorded with clauses in DECISIONS.md.
2. Checked on Arka's questions: MR 33's 18 m is the road's right-of-way (frontage stays 12 m), the road setback line is the centreline under 10 m and the road boundary from 10 m up, the plan adds no extra condo condition in Y.10, and the window setbacks (2 m / 3 m) are now in D11.
3. Open: no zone boundary data yet (BMA map server blocked from India). T1 traces it by hand.
4. Next: T2 (rules engine) and T4 (map shell) in parallel, then T3 tests from DECISIONS.md.
5. Risk: the national rules were read from the architects' association's consolidations, not the Gazette. T9 spot-checks them.
