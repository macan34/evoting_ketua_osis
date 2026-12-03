# Project memory

## Product intent & audience

- E-Voting app for school organization chairperson elections (Pemilihan Ketua OSIS), built as a practicum/exam-ready project ("ujian praktik").
- Three user roles/flows: voter login via token or RFID UID, digital voting booth, and admin panel (candidates, voters, election settings, dashboard, quick count).
- Data lives in MySQL (`evoting_db`); backend REST API is PHP PDO deployed to XAMPP `htdocs/evoting/api/` (Node/Express alternative allowed but PHP was chosen).
- Frontend runs in Bolt preview without MySQL/PHP; full data flow works only when backend is deployed to XAMPP and `API_BASE` in `src/lib/types.ts` points to it (e.g. `http://localhost/evoting/api`).

## Brand personality & voice

- Clear, formal, trustworthy tone appropriate for an official school election tool.
- Indonesian-language UI copy; friendly error message used consistently: "Anda sudah menggunakan hak pilih."

## Visual design & UX direction

- Modern dark mode: `slate-950`/`slate-900` backgrounds, `slate-800` cards with thin borders, accents of `blue-600` and `emerald-500`.
- Voter side: tabbed Login (Token / RFID); RFID input auto-focuses so card taps/typing are test-ready.
- Voting booth shows ≥3 candidates (photo, number, name, class, visi/misi) with a confirmation modal before submitting the vote; post-vote re-login shows "sudah menggunakan hak pilih" message.
- Admin panel: tabbed sections — Dashboard stats (totals + participation %), Candidate CRUD (photo URL, nomor urut, visi/misi), Voters table (token, RFID UID, voting status), open/close toggle with confirmation, Quick Count with bar chart + winner marker (locked until election is closed).
- Tech: React (Vite) + Tailwind + lucide-react icons; modular structure with `@/` alias, API client and auth store under `src/lib/`.

## Decisions, constraints & rationale

- Anti-double-voting enforced at the DB level, not via React state: `votes.voter_id` is `UNIQUE` (rejects duplicates with `23000`/`ER_DUP_ENTRY`), plus transactional flow in `vote.php` — check `settings.status_pemilihan='dibuka'`, `SELECT ... FOR UPDATE` on voter row, insert vote, update `status_memilih=1`, rollBack on any error with a friendly message.
- Backend delivered as PHP PDO (`backend-php/evoting/api/`): `db.php` (PDO + CORS), `index.php` (admin login, CRUD, settings, stats, quick count), `vote.php` (voter login + ballot submission).
- SQL script at `database/evoting_db.sql` (InnoDB, utf8mb4) starts with `DROP DATABASE` — caution against overwriting important DBs. Seeds: 3 candidates, 1 settings row (`ditutup`).
- Quick Count results accessible only to admin after election closed; voters never see live results.
- RFID UID on voters is optional (nullable) since token-only login is supported.

## Open questions & assumptions

- Default admin credentials for `admins` table (username/password hash) are assumed seeded in the SQL script — verify.
- Candidate photos are handled via URL strings (`foto` VARCHAR(255)), not file upload storage; upload may be manual via XAMPP if needed.
- Node.js + Express backend was offered as an alternative but not built; only PHP PDO exists so far.
- No real RFID hardware integration — RFID mode assumes typed/pasted UID input for testing.