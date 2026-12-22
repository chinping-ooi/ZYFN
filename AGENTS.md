# ZYFN

## Collaboration

- Reply to the user in a natural English and Chinese mix.
- Requirements planning continues. The user has authorized desktop Dashboard, bank transaction, TNG transaction, and bank-specific fixed deposit UI prototypes using sample data. Authentication and database integration await implementation scope confirmation.
- Record unresolved requirements explicitly. Confirm material scope decisions with the user.
- Use `public/Transaction.xlsx` as the supplied source for HLB and PBE savings when preparing the statement SQL import; inspect all relevant sheets and reconcile overlapping periods.
- The user clarified that the transaction Excel's handling/descriptions are mostly correct and should guide classification and transfer review. Its balances may be inaccurate: preserve workbook values as supplied, distinguish calculated balances from printed statement evidence, and do not require workbook balance equality to recognize a transaction or infer that formula consistency proves correctness. Monthly reconciliation still uses verified supplied statement balances.
- Use monthly balances for reconciliation; this supersedes the earlier latest-statement-balance rule. November 2026 is provisional until the month is confirmed complete. Do not invent balancing transactions.
- The user has authorized a fresh database structure and SQL preparation using only supplied data, without an existing-record export. This does not authorize deleting existing database records or executing a database reset.
- Subsequent explicit authorization: remove the six existing tables shown by the user (`zyfn_accounts`, `zyfn_credit_cards`, `zyfn_fixed_deposits`, `zyfn_monthly_balances`, `zyfn_transactions`, `zyfn_transactions_backup_pbe_20261125`) and their attached constraints before rebuilding. A targeted cleanup SQL script is prepared; live execution has not been performed. This reset exception does not change the no-delete rule for normal application records.
- Historical data preparation covers November 2025 through October 2026, plus partial November 2026, including TNG. Interpret screenshot capture dates as November 24, 2026 per the user; derive transaction dates from the contents and period context.
- Do not create screenshot, statement, or source-row tracking tables. Use `zyfn_monthly_balances` for monthly balances and `zyfn_transactions_a` for transaction audit history.
- Use the supplied Downloads CSV exports `zyfn_accounts_rows.csv`, `zyfn_credit_cards_rows.csv`, and `zyfn_fixed_deposits_rows.csv` as additional migration inputs; preserve their account IDs and flag source conflicts rather than silently correcting them.
- Maybank Visa and Amex share one RM10,000 credit limit; model it once and associate both card accounts with that facility.
- Latest approved ERD uses `zyfn_sub_accounts`: one TNG main account with eWallet and GO+ sub-accounts, and one sub-account for each bank/card account. Preserve old account IDs as sub-account IDs for migration; main account 5 is merged into TNG main account 4.
- Omit currency columns and transaction version counters. Use short readable fields, including `balance_date` for monthly balances and `status_date` for FD status observations.
- Screenshot statement balances are authoritative supplied values. Preserve per-transaction balances where provided, use monthly balances for monthly reconciliation, and investigate differences rather than overwriting source balances.
- The user requested creation SQL plus account/card seeds. `sql/zyfn_create_tables_and_seed.sql` supersedes the earlier schema draft. No live database execution has been performed by the agent; the user reported completing the earlier table cleanup.
- FD seed preparation: the user clarified the MBB RM2,000 and RM2,500 early withdrawals (CSV IDs 18 and 20) as withdrawn; map these to `redeemed`. Other source status-0 FDs remain `unknown` pending lifecycle evidence. Source update dates are not actual withdrawal dates. Generated financial SQL stays under ignored `private/sql/`.
- Follow the old transaction CSV's human-readable `detail` style for system display, e.g. `Payment to <name>`, `To MBB`, `To TNG`, `From <account>`, and `Rental Sep 2026`. Keep raw bank wording in `description`; do not invent counterparties when evidence is missing.
- Use the supplied transaction CSV's type vocabulary: `cc_payment`, `fd_placement`, `fd_withdrawal`, `interest`, `ptptn`, `purchase`, `refund`, `rental`, `salary`, `telco`, `transfer`, `transport`, `travel`. The new SQL transaction column `type` maps from old CSV `txn_type`. Adopt its vocabulary/display style, but verify each classification and transfer match against supplied sources rather than treating the old CSV as accurate.
- Historical staging confirmations: PBE Visa last4 is 4104 and MBB Visa last4 is 1697 (screenshots override CSV); PBE May 2026 Paid Card 400, Total TNG Reload 750, and Spend 707.39 are monthly aggregates, retained with a pending-breakdown detail and excluded from individual transfer matching. Annual fees/service taxes use `purchase`; finance charges use `interest`.
- The user confirmed May 2026 is the PBE month missing transaction detail. `PBE 6-11` supplies detailed transactions to reconcile the main PBE sheet's monthly summaries; do not assume it is merely duplicate data. Reconcile detail totals against the corresponding summaries before replacing summary representation, avoid counting both, and retain May's three aggregates pending breakdown without inventing detail.
- PBE receipt 64 on July 1, 2026 is additional salary. Defer classification and pairing of the July 20 outgoing 20 and August 26 incoming 20, keeping original records. HLB November 7 FD 2,000 funding remains unknown. Do not generate the 11 inferred GO+ debit counterparts; retain missing-counterpart status per the user.
- The authoritative current TNG original is `C:/Users/TMS-ChinOoiX5/Downloads/data.txt`, explicitly confirmed accurate by the user. It supersedes the older `public/data.txt` (which ended Aug 2026). The new text contains 2,757 actual transaction headers through Nov 23, including Sep 82, Oct 115, Nov 67; repeated dates in transaction details are not additional records. All 49 actual PDF rows overlap the new text and must not be duplicated. Do not create unprinted GO+ debit counterparts or substitute the old CSV.
- MBB Amex gross reloads versus net TNG credits differ by a user-confirmed 1% reload fee. Record candidates for review; adding fee support to the transfer structure is explicitly deferred. Do not force gross/net values into equal-amount confirmed transfers.
- The user clarified the nine MBB Amex 8060 -> TNG funding transactions should display as `Card Charge`. This display label does not make the own-account principal Spending; the previously confirmed embedded fee remains a separate deferred issue.
- The requested imports are four independent data-only SQL files (TNG, HLB, MBB savings/cards, PBE savings/cards) built by `scripts/build_account_history_seeds.mjs`. They import transactions and supplied monthly balances only; omit transfer matching records and FD links. PBE descriptions include uniquely matched `PBE 6-11` continuation details. Use these instead of the combined historical SQL. ALL supplied TNG history from Apr 22, 2025 is authorized. The latest original produces 2,757 TNG records. Of 2,542 existing occurrences, 2,539 match exactly; three require direction-only corrections from the explicit printed type (two Payment receipts become out, one GO+ Cash In becomes in). `private/sql/zyfn_update_tng_from_latest_source.sql` prepares these guarded corrections, 215 additional rows (Sep 82, Oct 115, Nov 18), plus 4 new and 2 updated TNG monthly checkpoints. Existing amounts/printed balances are preserved. For an already-imported DB use this incremental SQL instead of the fresh full TNG seed. No live writes by the agent. Other banks retain their prior scope.

## Product

ZYFN is a new personal finance system informed by the existing Coinflow project at `/Users/chin/Documents/GitHub/coinflow`.

Confirmed requirements

- Support access across multiple devices using shared database records.
- Import PDF and Excel exports from TNG and different banks each month.
- Retain and track all historical financial data.
- Revisit financial calculations and behavior because the existing system may contain issues.
- Support creating, reading, and updating records. Record deletion is prohibited.
- Transaction type vocabulary follows the supplied old CSV; per-row classification rules and any additional categories remain to be defined.

## Architecture decisions

- Host the application and backend on Cloudflare Workers using the user's domain. Target the free plan and validate resource limits during design.
- Use Supabase exclusively for its PostgreSQL database.
- Supabase Auth, Storage, Realtime, Edge Functions, and other non-database services are prohibited.
- Use Google OAuth 2.0 with OpenID Connect for login. Implement authentication and session handling outside Supabase.
- Keep database credentials on the backend.
- The user authorized adapting the current app's loaders and import data access to the approved new schema while preserving the UI. Configure runtime values only in `.env`; do not use `.env.local`. Backend-only tables require a valid server-only `SUPABASE_SERVICE_ROLE_KEY`, never a public SELECT policy or browser-exposed secret. Google login remains deferred.
- Independent monthly-balance preparation uses `scripts/build_monthly_balance_seed.mjs`: 68 supplied checkpoints (12 verified MBB month-end closings, 56 provisional), SQL under `private/sql/zyfn_insert_monthly_balances.sql` and human review under `private/staging/monthly_balance_review.txt`. These match the current bank-specific imports; identical rows skip, differing saved values stop without overwriting. Credit-card calendar-month balances remain unresolved; never treat statement-cycle closings as calendar-month closings automatically.
- The user subsequently standardized every monthly `balance_date` to its calendar month-end (30/31, or February 28/29 with leap-year handling). This is month labeling, not proof of completeness: preserve amounts and statuses, keep November provisional, and retain original observation dates only in local review metadata. `sql/zyfn_standardize_monthly_balance_dates.sql` updates existing dates and enforces this rule; fresh creation SQL and all current account/monthly generators follow it. Never change actual transaction dates to month-end.
- All Dashboard amounts must follow its selected month. Savings/TNG assets use the exact month's `zyfn_monthly_balances`, including zero-activity months; never substitute a newer/older balance. Missing values display as unavailable and aggregate known amounts separately from a complete total. FD register rows alone must not contribute to Dashboard assets: wait for actual linked placement transactions, use actual redemption transactions where supplied, and do not treat a status observation as the withdrawal date.
- Dashboard display refinement: the user requested missing balances show `0.00` instead of an em dash; preserve internal missing/incomplete flags and explanations, without certifying zero or fabricating monthly data. For TNG, if that month's monthly row is absent but actual same-month transaction balances exist, use the last such supplied balance provisionally; never borrow from a different month. Sum eWallet/GO+ in 4dp before rounding the displayed combined total.
- Dashboard recalculation now uses `lib/dashboard/calculate_month.ts` for KPIs, daily chart, breakdown and overview. Exclude classified transfers/reloads even when unmatched, card payments and FD principal; include actual external credits (including refunds) and interest, and exclude unresolved new-schema types. Use integer 4dp units then reconcile cent rounding across daily/category subtotals. Never infer new-schema credit-card direction from balance changes. A combined TNG balance needs both pockets; an incomplete asset list must not be labeled as a complete numeric total. Missing placeholders remain visibly marked, provisional text replaces unexplained asterisks, and total assets stays pending until required data exists.
- Explicit TNG printed transaction types take precedence over balance-delta inference in the parser. Missing GO+ counterparts, rounding and incomplete steps must never flip Payment/Receive/Reload/Cash In directions. Source balance-rollforward differences remain review items, not permission to alter source amounts or invent balancing entries.
- The frontend framework and database connection method remain to be selected.

## Existing functionality to review

Use Coinflow as a reference when defining requirements for monthly summaries, statement filtering, bank account views, TNG wallet and GO+ tracking, fixed deposits, transfer exploration, charts, and Excel export.

Review the existing behavior with the user before carrying calculations or categorization rules into ZYFN.

## Proposed design awaiting agreement

- Represent accounts, transactions, monthly balances, transfers, and fixed deposits explicitly. Source-record and statement tracking tables have been declined by the user.
- Normalize different export layouts through source-specific parsers.
- Provide import preview, validation, correction, and duplicate review before confirmation.
- Creation SQL uses exact `numeric(20,4)` major-unit amounts for the reviewed ERD and GO+ precision, with no currency columns as requested.
- Track own-account transfers separately from income and expenses.
- Cashback and refund credits both count as Income in their actual credit month. Labels must explicitly distinguish `Cashback` from `Refund`; do not deduct either from Spending or merge them under an ambiguous generic label. Preserve raw descriptions and source evidence when distinguishing the two; unresolved distinctions stay pending. Credit-card spending belongs to the calendar month of the transaction date, not the posted date or statement cycle.
- FD interest is recognized entirely in the calendar month of the actual interest credit transaction. Do not accrue, amortize or divide interest/principal across the deposit term. A three-month FD whose interest is credited in June contributes the full credited interest to June only. Monthly FD interest summaries must use dated actual interest transactions, not cumulative register interest, placement dates, scheduled maturity dates or status observations. Missing actual credit dates stay unresolved.
- Summary rule explicitly confirmed: own-account to own-account movements are excluded from Income/Spending on both legs, while retained in ledger Total in/out and account balances. A generic `transfer` label alone does not establish ownership; external payments/receipts require purpose classification, and unresolved ownership stays pending rather than being silently treated as an own-account transfer. Account Summary currently still uses gross ledger flow and requires alignment with this rule.
- Keep transaction edit history in `zyfn_transactions_a`. The user explicitly declined version counters; concurrent-edit conflict behavior remains unresolved.

These proposals are planning inputs and require refinement before implementation.

## Open requirements

- Single authorized Google account or multiple independently registered users.
- Whether voiding incorrect records is permitted under the no-delete requirement, and how voided records affect reports.
- Exact banks, export layouts, password-protected PDFs, and whether PDFs contain selectable text or scans.
- Whether original PDF and Excel files must be retained permanently, and which private file storage to use. Cloudflare R2 is a candidate.
- Whether external OCR or AI processing is allowed, and the available budget.
- Transaction classification rules, reporting definitions, supported currencies, and FD lifecycle behavior.
- Credit-card status code meanings remain unresolved; last-four conflicts were resolved in favor of screenshots (4104, 1697). Other FD status-0 meanings remain unresolved beyond the two user-confirmed early redemptions.
- Per-account historical data completeness and verified monthly balance values within the agreed migration period.
- Mobile workflows and additional institution support.

## Working practices

- Keep changes focused on the user's requested scope.
- Inspect the actual repository and installed dependency documentation before making framework-specific changes.
- When Next.js is selected and its bundled documentation is available, consult the relevant guides under `node_modules/next/dist/docs/`.
- Preserve the user's financial source files and avoid exposing their contents or secrets in logs and public assets.
- Verify changes using appropriate project checks once implementation and tooling exist. Report incomplete checks accurately.
- Update this guide as the user resolves requirements or changes architecture decisions.

## Approved UI scope

- Summary charts share the Dashboard calculation engine across bank, credit-card, combined MBB, TNG Wallet, GO+, and combined TNG views. Exclude own-account movements, card repayments, and FD principal from confirmed Income/Spending while retaining ledger records. Unclassified transactions remain pending and excluded from confirmed totals.
- Cashback and Refund are separate Income labels. Credit-card reporting uses transaction dates. Display identified card reload funding as Card Charge without changing its stored transfer type; embedded reload fees remain deferred.
- FD Interest Summary uses actual credited interest transactions in the selected month, with no term allocation. FD principal requires linked placement/withdrawal activity; incomplete lifecycle evidence displays Pending.

- Build the desktop Dashboard first, with English interface text.
- Prioritize monthly spending, fixed deposit status, and account balances.
- Follow the user's updated preference for a formal financial workspace. Use navy and neutral grays, white panels, small corner radii, clear borders, compact spacing, and restrained typography. Brand the product ZYFN.
- Tables require an outer border and a complete grid of horizontal and vertical cell borders.
- Use sample data for the layout preview. Authentication work is deferred based on the current interpretation of the user's scope.
- The sidebar has Dashboard, Transactions (Public Bank savings, Maybank savings, Hong Leong Bank), Credit cards (MBB Visa/Amex, PBE Visa/Mastercard), Wallets (TNG eWallet, TNG GO+), and Fixed deposits (All + per bank). All account transaction pages share one Supabase loader and one statement table layout; only account config differs (including GO+ 4 dp).
- Each FD page shows that bank's deposit register and FD activity, including placements, redemptions, and interest. The user has accepted the formal UI style.
- Sidebar groups use collapsible menus with borderless active tabs. Keep the header compact and the sidebar footer anchored at the viewport bottom. Use one shared content footer across pages.

- All tables use the reusable `components/data_table` React component, with sortable headers, global column search, and pagination sizes 25, 50, 100, 200, and All.
- Sidebar groups animate open and closed, including interrupted transitions, and respect reduced-motion preferences.

- The reusable table owns an Export action with weekly (Monday–Sunday), monthly, yearly, and inclusive custom date ranges. CSV export uses all matching loaded rows across pages, retaining current search and sort.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

- FD PDF import now has separate HLB/MBB/PBE register parsers and the existing statement-upload/preview/confirm flow. Apply `sql/zyfn_import_fixed_deposits.sql` for atomic register inserts, exact duplicate skips, and conflict rejection. New lifecycle status is unknown. Register snapshots do not create placement, withdrawal, or interest ledger transactions. Supplied sample PDFs verified with PDF.js text extraction; scanned-image OCR accuracy remains unverified.

- FD processing must use the existing statement upload UI with automatic bank/type detection. Do not add separate FD upload controls or a dedicated FD upload panel.

- UOB ONE savings uses account/sub-account ID 10 and ref UOB_SAVINGS, seeded by sql/zyfn_add_uob_account.sql. Dedicated UOB parser is in the existing PDF upload pipeline. Supplied November 2024 statement verified with PDF.js; direction requires reconciliation to printed balances.
