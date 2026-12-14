# Finara — Requirements Specification

A demo online-banking web application, used as the **System Under Test** for the STLC automation
pipeline. This spec is written to be consumed by the `requirement-analyst` agent: feed it alongside
the running URL — `/stlc REQUIREMENTS.md http://localhost:7080` — to produce an RTM, test plan,
cases, and an executed suite.

**Demo login:** `demo` / `demo123` (seeded with a Checking and a Savings account + history).

## Scope

A single customer can register, sign in, view accounts, move money (transfer / bill pay), open
new accounts, search transactions, update their profile, apply for a loan, upload supporting
documents, and download account statements. A public loan calculator and a rates/offers page
(with interactive components) are available without signing in. All money inputs and key fields
are validated server-side.

---

## Functional requirements

| ID | Requirement | Acceptance criteria |
|----|-------------|---------------------|
| FR-01 | **Public landing** | `/` shows product info and links to register, log in, and the loan calculator. Reachable without a session. |
| FR-02 | **Loan calculator (public)** | `/calculator` accepts amount, annual rate %, and term (years) and returns the monthly payment, total of payments, and total interest. Uses standard amortization: `M = P·r·(1+r)^n / ((1+r)^n − 1)`. No sign-in required. |
| FR-03 | **Registration** | `/register` creates a user from first/last name, email, username, password + confirm, and an optional opening deposit. On success a Checking account is created and the user is signed in. |
| FR-04 | **Registration validation** | Reject when required fields are blank, when password ≠ confirm, or when the username already exists (compared **case-insensitively, after trimming surrounding whitespace** — `DEMO`, `demo`, and `" demo "` are the same username); show a clear error and preserve entered values. |
| FR-05 | **Login** | `/login` authenticates username + password and starts a session (cookie). Valid demo creds land on the dashboard. |
| FR-06 | **Login validation** | Invalid credentials return an "Invalid username or password" error and HTTP 401; no session is created. |
| FR-07 | **Logout** | `/logout` ends the session and returns to the landing page; gated pages are no longer reachable. |
| FR-08 | **Accounts overview** | `/dashboard` lists the user's accounts with type and balance and shows a total-deposits figure (Loan balances excluded from the deposit total). |
| FR-09 | **Open new account** | `/accounts/open` opens a Checking or Savings account funded from an existing account; the opening deposit moves via a double-entry transfer. |
| FR-10 | **Transfer funds** | `/transfer` moves an amount between two of the user's accounts: debit the source, credit the destination, both recorded as transactions. |
| FR-11 | **Transfer validation** | Reject non-positive amounts, same source/destination, and amounts exceeding the source balance ("Insufficient funds"). |
| FR-12 | **Bill pay** | `/billpay` sends a payment to a named payee from a selected account, recorded as a Payment debit. |
| FR-13 | **Bill pay validation** | Reject a blank payee, non-positive amount, or amount exceeding the account balance. |
| FR-14 | **Find transactions** | `/transactions` lists transactions for a selected account, newest first, with date, description, type, amount, and running balance. |
| FR-15 | **Transaction search** | Filter the list by minimum and/or maximum amount; an empty result shows a "no transactions match" message. |
| FR-16 | **Update profile** | `/profile` updates first/last name, email, phone, and address; changes persist for the session. |
| FR-17 | **Request loan** | `/loan` accepts a loan amount, down payment, and deposit account. Approve when the down payment is ≥ 20% of the amount: create a Loan account and disburse the principal to the chosen account. Otherwise deny with a reason. |
| FR-18 | **Balance integrity** | Every money movement is double-entry where applicable; account balances always equal opening balance plus the sum of posted transactions. Money is stored in integer cents (no floating-point drift). |
| FR-19 | **Numeric field validation** | Monetary inputs (transfer, bill pay, opening deposit, loan amount & down payment, registration deposit, calculator) reject non-numeric characters, negative values, zero where a positive is required, and more than two decimal places — each with a specific error message. The browser restricts the field but the server is the authority. |
| FR-20 | **Email format validation** | Registration and profile require a well-formed email address, and the contact form validates it when one is supplied; a malformed address is rejected with a clear message. |
| FR-21 | **Payee account format** | Bill pay requires a payee name and a digits-only account number of 4–20 digits; letters, symbols, or an out-of-range length are rejected with a specific message. |
| FR-22 | **Activity filter validation** | Transaction search rejects a non-numeric, negative, or min-greater-than-max range with a visible error (`data-testid="filter-error"`) instead of silently returning an empty list. |
| FR-23 | **Document upload & download** | `/documents` accepts a supporting document (PDF, PNG, or JPG), non-empty, ≤ 5 MB; other types, empty files, a missing file, and oversize files are each rejected with a specific message. An uploaded document can be downloaded again only by the user who owns it. |
| FR-24 | **Statement export** | `/documents/statement.csv?account=<id>` returns the account's transactions as a CSV download (`Content-Disposition: attachment`) for an account the user owns; a non-owned account returns HTTP 404. |
| FR-25 | **Interactive UI components** | The site exposes a dropdown menu, a modal dialog, a cookie-consent banner, a predictive-text (typeahead) search, product cards, and a sortable table. Each behaves correctly (open/close/sort/filter) and exposes `data-testid` hooks, and interactive-only content (suggestions, menu items, the modal) renders only after its triggering interaction. |
| FR-26 | **Personal information at registration** | Registration (`/register`) collects the applicant's **date of birth, phone, and mailing address** (street, city, state, ZIP) in addition to name and login. Each is required and validated with a specific message: date of birth must be a real past date and the applicant must be **at least 18** (and not over 120); phone must be 10–15 digits (common separators `( ) + - .` allowed); ZIP must be exactly 5 digits; state must be one of the 50 states or DC; street and city must be non-blank. Phone and the combined address are stored on the customer; the date of birth is stored and shown **read-only** on `/profile` (it cannot be changed there). |

## Non-functional requirements

| ID | Requirement | Acceptance criteria |
|----|-------------|---------------------|
| NFR-01 | **Access control** | All of `/dashboard`, `/accounts/open`, `/transfer`, `/billpay`, `/transactions`, `/profile`, `/loan` redirect to `/login` when there is no valid session. A user can only act on their own accounts. |
| NFR-02 | **Session management** | A successful login sets an `HttpOnly`, `SameSite=Lax` session cookie; logout clears it. |
| NFR-03 | **Input handling** | All user-supplied values are HTML-escaped on output (no script injection via names, payees, etc.). |
| NFR-04 | **Accessibility / testability** | Every form control has an associated `<label>`; actionable controls expose a clear accessible name; key elements carry `data-testid` hooks (e.g. `login-submit`, `transfer-amount`, `balance-<id>`, `total-balance`, `flash`). |
| NFR-05 | **Usability feedback** | Success and error outcomes are shown as a visible status message (`data-testid="flash"`). |
| NFR-06 | **Availability** | `/health` returns `200 ok` for readiness checks. |
| NFR-07 | **Link integrity** | Every in-app link resolves to a valid page; the production (clean) build contains no broken or dead links — a link to a non-existent route returns HTTP 404. |

---

## Suggested test coverage (for the pipeline)

- **Positive paths:** register → dashboard; login → transfer → balance updated; bill pay; open account; loan approved; calculator result.
- **Negative paths:** blank/duplicate registration; bad login (401); transfer over balance / same account / zero; bill pay with no payee; loan denied (< 20% down).
- **Boundary:** transfer of exactly the full balance; down payment of exactly 20%; calculator at 0% rate.
- **Non-functional:** gated routes redirect when signed out; HTML-escaping of a payee/name containing `<script>`; cookie flags on login.
