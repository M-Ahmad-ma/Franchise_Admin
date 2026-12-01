# Admin App API

API for the admin mobile app: 236 endpoints. It covers the Admin panel's
leads, employees, companies, website content, invoices and accounts, employee
monitoring and roles.

| | |
|---|---|
| Base URL | `https://www.example.com/api/admin` |
| Local (XAMPP) | `http://localhost/example/api/admin` |
| Postman | [admin-app.postman_collection.json](admin-app.postman_collection.json): import it, set `email` and `password`, run **POST auth/login** |
| Who can log in | Admin panel accounts only. Employees use `api/team`, website users `api/auth` |

Paths below are relative to the base URL. Always use `https://www.` on the
live site: the session cookie belongs to that host.

## Quick start

```bash
# 1. Log in and keep the cookie
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"your-password"}' \
  https://www.franchisepk.com/api/admin/auth/login

# 2. Use it
curl -b cookies.txt -c cookies.txt "https://www.franchisepk.com/api/admin/leads?pipeline=1&per_page=20"

# 3. Change something
curl -b cookies.txt -c cookies.txt -H "Content-Type: application/json" \
  -d '{"pipeline":2}' https://www.franchisepk.com/api/admin/leads/101/update
```

Login answer:

```json
{
  "status": true,
  "message": "Login successful",
  "data": {
    "admin": {"id": 1, "firstname": "Main", "lastname": "Admin", "name": "Main Admin",
              "email": "admin@example.com", "contact": "03000000000", "image": "", "image_url": null},
    "is_super_admin": true,
    "roles": ["Super Admin"],
    "permission_keys": ["dashboard.view", "leads.view"],
    "idle_logout_minutes": 10
  }
}
```

## Session

- Login sets a `ci_session` cookie. Send it with every request and **save the
  new value whenever an answer sets one**: the server changes it every few
  minutes. Use your HTTP client's cookie jar (Dio `CookieManager`, OkHttp
  `CookieJar`, `HTTPCookieStorage`).
- There is no token. A browser login to the Admin panel does not open this API.
- The session ends after 2 hours without a request, after
  `idle_logout_minutes` without activity, on logout, or at once when the
  account is disabled. Then every request answers **401**: show the login screen.
- Keep the session cookie in secure storage (Keychain / Keystore) and do not
  store the password.

When the app opens: call `auth/me`. 200 → home screen. 401 → login screen.

## Requests

- **GET** reads, **POST** changes. A change sent as GET answers 405.
- POST bodies are JSON (`Content-Type: application/json`). Requests with a
  file are `multipart/form-data`; send lists and objects there as JSON text.
- **Updates are partial:** send only the fields that change. Other fields keep
  their values.
- Dates are `YYYY-MM-DD`, times `HH:MM`. Switches are `0` / `1`.
- Values are checked against the database: too long, not a number, wrong date
  or not in the list answers 400 and nothing is saved. Emoji cannot be saved.
- Field names are the database column names, so the names you read are the
  names you send back (including old spellings such as `j_keyResponsiblities`).

## Answers

```json
{"status": true, "message": "Success", "data": {}}
```

Lists marked *Paginated* also have `meta`; `data` is the list, or an object
that holds it (day book, cheques, petty cash, recovery):

```json
{"status": true, "message": "Success", "data": [],
 "meta": {"total": 240, "page": 1, "per_page": 20, "pages": 12}}
```

- **Numbers from the database arrive as strings** (`"e_id": "101"`,
  `"total": "260.00"`). Parse them; do not rely on the JSON type.
- `..._url` next to a file field is the full address to load, or null.
- Adding answers **201** with the new record; updating answers the changed
  record.
- Passwords are never in an answer.

| Code | Meaning | What the app does |
|---|---|---|
| 200, 201 | Done | |
| 400 | Something in the request is missing or wrong | Show `message` |
| 401 | Not logged in, or logged out. With `"reason": "idle"`: too long without activity | Login screen (on `auth/login`: wrong email or password) |
| 403 | The admin's roles do not allow it; `permission` says which one is missing | Show `message`, hide the feature |
| 404 | Record or endpoint not found | |
| 405 | Use POST | |
| 409 | Not possible in the current state: already exists, in use, not in the Bin, over the balance | Show `message` |
| 429 | Too many failed logins | Wait 15 minutes |
| 500, 503 | Server error | Show "try again" |

```json
{"status": false, "message": "'amount' must be greater than 0", "data": null}
```

## Permissions

Each endpoint lists its permission. Show a feature when
`permission_keys` contains it, or when `is_super_admin` is true (then
everything is allowed). Call `auth/me` again after roles change.

## Retries

Do not repeat a POST automatically after a timeout, above all
`invoices/{id}/payment`: the first one may have been saved. Read the record
again, then let the admin decide. Disable the button while a request runs.

## Not in the API

Done in the Admin panel only: sending bulk SMS, database backup, PDF exports,
CSV import, paying salaries, opening balances, data repair, the franchise card
image designer, and editing which pages a permission opens.

Emails to subscribers and leads have older endpoints outside this API
(`api/admin/email/subscribers`, `api/admin/email/requests`); they are not
described here.

## Endpoints

- [Login & profile](#login--profile) (4)
- [Dashboard](#dashboard) (1)
- [Leads](#leads) (13)
- [Follow-ups](#follow-ups) (4)
- [Pipeline statuses](#pipeline-statuses) (4)
- [Daily reports](#daily-reports) (3)
- [Tasks](#tasks) (6)
- [Brands, meetings & shows](#brands-meetings--shows) (10)
- [Employees](#employees) (7)
- [Website users](#website-users) (3)
- [Companies](#companies) (6)
- [Company media & franchise cards](#company-media--franchise-cards) (10)
- [Website content](#website-content) (88)
- [Invoices & receipts](#invoices--receipts) (11)
- [Commission](#commission) (5)
- [Accounts](#accounts) (27)
- [Employee monitoring](#employee-monitoring) (7)
- [Roles & permissions](#roles--permissions) (9)
- [WhatsApp](#whatsapp) (18)


## Login & profile

### POST `auth/login`

Log in. Permission: no login

| Body | Type | Required | Notes |
|---|---|---|---|
| `email` | string | yes | Admin account email |
| `password` | string | yes | Password |

Keep the `ci_session` cookie from this answer and send it with every request. After 5 wrong passwords for one email from one address (25 from any address) the answer is 429 for up to 15 minutes.

```json
{"email": "admin@example.com", "password": "your-password"}
```

### POST `auth/logout`

Log out. Permission: no login

### GET `auth/me`

Logged-in admin: profile, roles, permissions. Permission: any admin

`idle_logout_minutes` is how long the app may be unused before the server logs it out (null = never). Call this when the app opens.

### GET `options`

Lists for dropdowns. Permission: any admin

| Query | Meaning |
|---|---|
| `include` | Comma-separated: cities, companies, employees, categories, countries, pipeline, media_options, meeting_types, meeting_statuses. Default: all except countries |


## Dashboard

### GET `dashboard`

Counts, leads, invoices, who is online. Permission: `dashboard.view`

`leads`, `followups_due`, `invoices`, `website_revenue` and `employees_now` are only there when the admin has that permission.


## Leads

### GET `leads`

List and filter leads. Permission: `leads.view`

| Query | Meaning |
|---|---|
| `q` | Words in name or phone |
| `city` | City id |
| `brand` | Company id (co_id) |
| `employee` | Employee id |
| `unassigned` | 1 = only leads without an employee |
| `pipeline` | Pipeline status id |
| `deal_done` | 0 or 1 |
| `meeting_type` | 1, 2, 3 or none |
| `lead_type` | For example property, investor, user |
| `comment` | Text in the comments |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

`e_date_iso` is the lead date as YYYY-MM-DD; `last_comment` is the newest comment or null.

### GET `leads/{id}`

One lead with comments, follow-ups, meetings, images. Permission: `leads.list`

### POST `leads/{id}/update`

Change pipeline, deal done or brand. Permission: `leads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `pipeline` | int |  | Pipeline status id |
| `deal_done` | int |  | 0 or 1 |
| `company_id` | int |  | Brand (co_id) the lead belongs to |

Send at least one.

```json
{"pipeline": 2}
```

### POST `leads/{id}/comment`

Add a comment. Permission: `leads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `comment` | string | yes | Text |

Saved with the name "Admin", as in the Admin panel.

```json
{"comment": "Called, wants details by email"}
```

### POST `leads/assign`

Assign or transfer leads to an employee. Permission: `leads.assign`

| Body | Type | Required | Notes |
|---|---|---|---|
| `lead_ids` | int[] | yes | 1 to 500 lead ids |
| `employee_id` | int | yes | Active employee |

Only the ids you send change; there is no "transfer everything that matches a filter".

```json
{"lead_ids": [101, 102], "employee_id": 12}
```

### GET `leads/duplicates`

Groups of leads with the same name and phone. Permission: `leads.view`

Paginated (`page`, `per_page`).

### POST `leads/mark-same`

Mark leads as "Same Lead". Permission: `leads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `lead_ids` | int[] | yes | 1 to 500 lead ids |

```json
{"lead_ids": [101, 102]}
```

### POST `leads/{id}/delete`

Delete a lead that is in the Bin. Permission: `leads.delete`

409 when the lead is not in the Bin (pipeline 8). Cannot be undone.

### POST `leads/empty-bin`

Delete every lead in the Bin. Permission: `leads.delete`

| Body | Type | Required | Notes |
|---|---|---|---|
| `confirm` | string | yes | Must be DELETE |

Cannot be undone. Ask the admin to confirm first.

```json
{"confirm": "DELETE"}
```

### POST `leads/{id}/images`

Add an image to a lead. Permission: `leads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | Title |
| `image` | file | yes | jpg, png, gif, webp, up to 5 MB |

Send as `multipart/form-data`.

### POST `leads/{id}/images/{image_id}/delete`

Delete a lead image. Permission: `leads.delete`

### GET `leads/investor-requests`

Investor requests. Permission: `leads.list`

Paginated (`page`, `per_page`).

### GET `leads/summary`

Totals per employee and per brand. Permission: `leads.view`

| Query | Meaning |
|---|---|
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |
| `employee` | Employee id |
| `brand` | Company id |
| `pipeline` | Status ids, comma-separated: adds a pipeline_{id} count |
| `meeting_type` | Types, comma-separated: adds a meeting_{id} count |


## Follow-ups

### GET `followups`

List follow-ups. Permission: `followups.view`

| Query | Meaning |
|---|---|
| `status` | active (due, default), upcoming, done, all |
| `employee` | Employee id |

Paginated (`page`, `per_page`).

### GET `followups/bell`

Number due and the first 5. Permission: `followups.view`

Safe to poll: it does not count as activity.

### POST `followups/create`

Add a follow-up. Permission: `followups.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `lead_id` | int | yes | Lead |
| `followup_date` | string | yes | YYYY-MM-DD |
| `followup_time` | string | yes | HH:MM |
| `comment` | string | yes | Text |

```json
{"lead_id": 101, "followup_date": "2026-12-01", "followup_time": "11:30", "comment": "Call back"}
```

### POST `followups/{id}/done`

Mark as done. Permission: `followups.edit`


## Pipeline statuses

### GET `pipeline`

List statuses. Permission: `leads.view`

`is_protected` statuses cannot be deleted.

### POST `pipeline/create`

Add a status. Permission: `pipeline.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | Name |
| `color` | string |  | Like #5bc0de |
| `employee_visible` | int |  | 0 or 1, default 1 |

```json
{"name": "Site visit", "color": "#34a1eb"}
```

### POST `pipeline/{id}/update`

Change a status. Permission: `pipeline.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string |  |  |
| `color` | string |  |  |
| `employee_visible` | int |  | 0 or 1 |

```json
{"color": "#34eb7a"}
```

### POST `pipeline/{id}/delete`

Delete a status. Permission: `pipeline.manage`

409 when it is protected or leads use it.


## Daily reports

### GET `reports`

List daily reports. Permission: `reports.view`

| Query | Meaning |
|---|---|
| `employee` | Employee id |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

### GET `reports/totals`

Totals per employee. Permission: `reports.view`

| Query | Meaning |
|---|---|
| `employee` | Employee id |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

### GET `reports/{id}`

One report. Permission: `reports.view`


## Tasks

### GET `tasks`

List tasks. Permission: `tasks.view`

| Query | Meaning |
|---|---|
| `status` | 0 open, 1 done |
| `q` | Search: title |

Paginated (`page`, `per_page`).

### GET `tasks/{id}`

One task with assignments and comments. Permission: `tasks.view`

### POST `tasks/create`

Add a task. Permission: `tasks.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | Up to 100 characters |
| `due_date` | string | yes | YYYY-MM-DD |
| `details` | string |  |  |

```json
{"title": "Prepare brochure", "due_date": "2026-12-05", "details": "For the Lahore show"}
```

### POST `tasks/{id}/update`

Change a task, or mark it done / open. Permission: `tasks.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string |  |  |
| `details` | string |  |  |
| `due_date` | string |  | YYYY-MM-DD |
| `status` | int |  | 0 open, 1 done |

```json
{"status": 1}
```

### POST `tasks/{id}/assign`

Assign to an employee. Permission: `tasks.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `employee_id` | int | yes | Active employee |
| `due_date` | string | yes | YYYY-MM-DD |
| `description` | string |  |  |

409 when already assigned to this employee.

```json
{"employee_id": 12, "due_date": "2026-12-05", "description": "Please start today"}
```

### POST `tasks/{id}/comment`

Comment on a task. Permission: `tasks.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `comment` | string | yes | Up to 300 characters |

```json
{"comment": "Looks good"}
```


## Brands, meetings & shows

### GET `brands`

List brands. Permission: `brands.view`

| Query | Meaning |
|---|---|
| `q` | Search: brand_name, brand_contactperson, brand_mobile |
| `brand_empid` | Exact value |
| `brand_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `brands/{id}`

One brand. Permission: `brands.view`

### POST `brands/create`

Add brand. Permission: `brands.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `brand_name` | string | yes | up to 45 characters |
| `brand_officeno` | string |  | up to 45 characters |
| `brand_contactperson` | string |  | up to 45 characters |
| `brand_designation` | string |  | up to 45 characters |
| `brand_email` | string |  | up to 45 characters |
| `brand_mobile` | string |  | up to 45 characters |
| `brand_address` | string |  | up to 300 characters |
| `brand_desc` | string |  | up to 200 characters |
| `brand_status` | int |  |  |

```json
{"brand_name": "Example"}
```

### POST `brands/{id}/update`

Change brand. Permission: `brands.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `brand_name` | string |  | up to 45 characters |
| `brand_officeno` | string |  | up to 45 characters |
| `brand_contactperson` | string |  | up to 45 characters |
| `brand_designation` | string |  | up to 45 characters |
| `brand_email` | string |  | up to 45 characters |
| `brand_mobile` | string |  | up to 45 characters |
| `brand_address` | string |  | up to 300 characters |
| `brand_desc` | string |  | up to 200 characters |
| `brand_status` | int |  |  |

```json
{"brand_name": "New text"}
```

### GET `brand-meetings`

List brand meetings. Permission: `brands.view`

| Query | Meaning |
|---|---|
| `q` | Search: emp_name, com_contact_person |
| `emp_id` | Exact value |
| `meeting_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `meetings`

List meetings. Permission: `meetings.view`

| Query | Meaning |
|---|---|
| `status` | 1 scheduled, 2 deal done, 3 cancelled |
| `employee` | Employee id |
| `lead` | Lead id |
| `meeting_type` | 1 physical, 2 conference call, 3 Zoom |
| `q` | Search: company, franchisee, employee |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

### GET `meetings/{id}`

One meeting. Permission: `meetings.view`

### POST `meetings/{id}/update`

Change the status. Permission: `meetings.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `status` | int | yes | 1 scheduled, 2 deal done, 3 cancelled |

```json
{"status": 2}
```

### GET `shows`

Franchise show entries. Permission: `shows.view`

| Query | Meaning |
|---|---|
| `city` | lahore, karachi, islamabad, peshawar |
| `status` | 0 or 1 (confirmed) |

Paginated (`page`, `per_page`).

### POST `shows/{id}/update`

Confirm or unconfirm. Permission: `shows.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `status` | int | yes | 0 or 1 |

```json
{"status": 1}
```


## Employees

### GET `employees`

List employees. Permission: `employees.view`

| Query | Meaning |
|---|---|
| `status` | 1 active, 0 inactive |
| `website` | 1 = shown on website |
| `q` | Search: name, email, phone |

Paginated (`page`, `per_page`).

### GET `employees/{id}`

One employee with roles and assigned companies. Permission: `employees.view`

### POST `employees/create`

Add an employee. Permission: `employees.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `u_firstname` | string | yes | Up to 50 |
| `u_email` | string | yes | Login email, up to 50 |
| `password` | string | yes | At least 8 characters |
| `u_lastname` | string |  | Up to 50 |
| `u_bio` | string |  |  |
| `u_contact` | string |  | Phone |
| `u_city` | string |  |  |
| `a_position` | string |  | Job title |
| `access` | object |  | Object of access settings, for example {"a_company":1,"a_request":0}; the keys are the ones in the employee's `access` |
| `image` | file |  | Photo |

The employee gets the Employee (Basic) role, plus one role per access setting.

```json
{"u_firstname": "Test", "u_lastname": "Employee", "u_email": "employee@example.com", "password": "at-least-8", "a_position": "Consultant", "access": {"a_request": 1}}
```

### POST `employees/{id}/update`

Change an employee. Permission: `employees.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `u_firstname` | string |  |  |
| `u_email` | string |  |  |
| `password` | string |  | New password, at least 8 characters |
| `status` | int |  | 1 active, 0 inactive (cannot log in) |
| `employee_show_website` | int |  | 0 or 1 |
| `u_lastname` | string |  | Up to 50 |
| `u_bio` | string |  |  |
| `u_contact` | string |  | Phone |
| `u_city` | string |  |  |
| `a_position` | string |  | Job title |
| `access` | object |  | Object of access settings, for example {"a_company":1,"a_request":0}; the keys are the ones in the employee's `access` |
| `image` | file |  | Photo |

```json
{"status": 0}
```

### POST `employees/{id}/vcard`

Upload the v-card image. Permission: `employees.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `vcard` | file | yes | Image |

Send as `multipart/form-data`.

### POST `employees/{id}/companies`

Assign companies. Permission: `employees.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `company_ids` | int[] | yes | 1 to 200 company ids |

A company belongs to one employee: assigning it here takes it from the other employee.

```json
{"company_ids": [5, 6]}
```

### POST `employees/{id}/companies/{company_id}/remove`

Remove an assigned company. Permission: `employees.edit`


## Website users

### GET `users`

List users. Permission: `users.view`

| Query | Meaning |
|---|---|
| `status` | 0 or 1 |
| `payment_status` | payment status |
| `visibility` | 0 or 1 |
| `q` | Search: name, email, phone, company |

Paginated (`page`, `per_page`).

### GET `users/{id}`

One user with their companies. Permission: `users.view`

### POST `users/{id}/update`

Change a user. Permission: `users.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `u_firstname` | string |  |  |
| `u_lastname` | string |  |  |
| `u_bio` | string |  |  |
| `u_email` | string |  |  |
| `u_contact` | string |  |  |
| `u_city` | string |  |  |
| `u_company` | string |  |  |
| `orderno` | string |  |  |
| `payment_status` | int |  |  |
| `visibility` | int |  | 0 or 1 |
| `status` | int |  | 1 = may log in, 0 = blocked |
| `password` | string |  | New password, at least 8 characters |

```json
{"status": 1}
```


## Companies

### GET `companies`

List companies. Permission: `companies.view`

| Query | Meaning |
|---|---|
| `status` | 0, 1 (active), 2, 3 |
| `category` | Category id |
| `owner` | User id |
| `q` | Search: name |

Paginated (`page`, `per_page`).

### GET `companies/{id}`

One company with contact and images. Permission: `companies.view`

### POST `companies/create`

Add a company. Permission: `companies.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `co_name` | string | yes | up to 50 characters |
| `brand_slogan` | string |  | up to 400 characters |
| `company_year` | string |  | up to 50 characters |
| `franchise_years` | string |  | up to 50 characters |
| `franchise_turnover` | string |  | up to 50 characters |
| `average_turnover` | string |  | up to 50 characters |
| `co_slug` | string |  | up to 50 characters |
| `co_office_number` | string |  | up to 50 characters |
| `co_website_url` | string |  | up to 50 characters |
| `co_cash_required` | number |  |  |
| `co_security_fee` | string |  | up to 50 characters |
| `co_franchise_fee` | string |  | up to 50 characters |
| `co_total_investment` | string |  | up to 50 characters |
| `co_royalty_fee` | string |  | up to 50 characters |
| `commision_type` | string |  | up to 50 characters |
| `co_postal_address` | string |  | up to 500 characters |
| `co_description` | string |  | text |
| `co_category_id` | int |  |  |
| `co_city` | string |  | up to 100 characters |
| `co_province` | string |  | up to 100 characters |
| `co_country_id` | string |  | up to 50 characters |
| `type_of_company` | int |  |  |
| `type_currency` | string |  | up to 50 characters |
| `video_link` | string |  | up to 200 characters |
| `top_10_companies` | int |  |  |
| `home_page` | int |  |  |
| `uid` | int |  | Owner (website user id) |
| `co_status` | int |  |  |
| `co_website_status` | int |  |  |
| `con_p_name` | string |  | Contact person, up to 50 characters |
| `con_desgnation` | string |  | Contact person, up to 50 characters |
| `con_email` | string |  | Contact person, up to 50 characters |
| `con_mobilenumber` | string |  | Contact person, up to 50 characters |
| `logo` | file |  | Image |
| `image_1 ... image_4` | file |  | Gallery images |

`co_slug` is made from the name when empty. 409 when the name exists. Send multipart/form-data with files.

```json
{"co_name": "Example Brand", "co_category_id": 3, "co_total_investment": "5000000", "con_p_name": "Contact Person", "con_mobilenumber": "03000000000"}
```

### POST `companies/{id}/update`

Change a company. Permission: `companies.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `co_name` | string |  | up to 50 characters |
| `brand_slogan` | string |  | up to 400 characters |
| `company_year` | string |  | up to 50 characters |
| `franchise_years` | string |  | up to 50 characters |
| `franchise_turnover` | string |  | up to 50 characters |
| `average_turnover` | string |  | up to 50 characters |
| `co_slug` | string |  | up to 50 characters |
| `co_office_number` | string |  | up to 50 characters |
| `co_website_url` | string |  | up to 50 characters |
| `co_cash_required` | number |  |  |
| `co_security_fee` | string |  | up to 50 characters |
| `co_franchise_fee` | string |  | up to 50 characters |
| `co_total_investment` | string |  | up to 50 characters |
| `co_royalty_fee` | string |  | up to 50 characters |
| `commision_type` | string |  | up to 50 characters |
| `co_postal_address` | string |  | up to 500 characters |
| `co_description` | string |  | text |
| `co_category_id` | int |  |  |
| `co_city` | string |  | up to 100 characters |
| `co_province` | string |  | up to 100 characters |
| `co_country_id` | string |  | up to 50 characters |
| `type_of_company` | int |  |  |
| `type_currency` | string |  | up to 50 characters |
| `video_link` | string |  | up to 200 characters |
| `top_10_companies` | int |  |  |
| `home_page` | int |  |  |
| `uid` | int |  | Owner (website user id) |
| `co_status` | int |  |  |
| `co_website_status` | int |  |  |
| `con_p_name` | string |  | Contact person, up to 50 characters |
| `con_desgnation` | string |  | Contact person, up to 50 characters |
| `con_email` | string |  | Contact person, up to 50 characters |
| `con_mobilenumber` | string |  | Contact person, up to 50 characters |
| `logo` | file |  | Image |
| `image_1 ... image_4` | file |  | Gallery images |

`logo` replaces the logo; image_1 to image_4 are added to the gallery.

```json
{"co_status": 1}
```

### POST `companies/{id}/poster`

Upload the poster. Permission: `employees.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `poster` | file | yes | Image |

Send as `multipart/form-data`.

### POST `companies/{id}/images/{image_id}/delete`

Remove an image. Permission: `companies.edit`


## Company media & franchise cards

### GET `companies/{id}/media`

Media files of a company. Permission: `company_media.view`

### POST `companies/{id}/media`

Upload media. Permission: `company_media.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `option_id` | int | yes | Media option |
| `file` | file |  | One file |
| `files[]` | file |  | Or up to 20 files |
| `location_url` | string |  | Map link; only for the option "Brand Location" |

Send as `multipart/form-data`.

jpg, png, gif, mp4, avi, mov, webm, pdf; up to 100 MB each (the server may allow less).

### POST `media/{id}/delete`

Delete a media file. Permission: `company_media.delete`

### GET `media/options`

List media options. Permission: `company_media.view`

### POST `media/options/create`

Add a media option. Permission: `company_media.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | Name |

```json
{"name": "Menu"}
```

### POST `media/options/{id}/delete`

Delete a media option. Permission: `company_media.manage`

409 when it is in use.

### GET `leads/{id}/cards`

Franchise space cards of a lead. Permission: `franchise_cards.manage`

### POST `leads/{id}/cards`

Add a card. Permission: `franchise_cards.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `company_id` | int | yes | Company |
| `city` | string | yes |  |
| `area` | string | yes |  |
| `rent_range` | string |  |  |
| `employee_name` | string |  |  |
| `call_phone` | string |  |  |

```json
{"company_id": 5, "city": "Lahore", "area": "Gulberg", "rent_range": "200k - 300k"}
```

### POST `cards/{id}/update`

Change a card. Permission: `franchise_cards.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `company_id` | int |  | Company |
| `city` | string |  |  |
| `area` | string |  |  |
| `rent_range` | string |  |  |
| `employee_name` | string |  |  |
| `call_phone` | string |  |  |

```json
{"area": "DHA"}
```

### POST `cards/{id}/delete`

Delete a card. Permission: `franchise_cards.manage`


## Website content

### GET `categories`

List categorys. Permission: `categories.view`

| Query | Meaning |
|---|---|
| `q` | Search: c_name |

Paginated (`page`, `per_page`).

### GET `categories/{id}`

One category. Permission: `categories.view`

### POST `categories/create`

Add category. Permission: `categories.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `c_name` | string | yes | up to 50 characters |
| `c_slug` | string | yes | up to 50 characters |
| `c_description` | string |  | up to 50 characters |
| `c_place_home` | int |  |  |
| `c_image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"c_name": "Example", "c_slug": "example-slug"}
```

### POST `categories/{id}/update`

Change category. Permission: `categories.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `c_name` | string |  | up to 50 characters |
| `c_slug` | string |  | up to 50 characters |
| `c_description` | string |  | up to 50 characters |
| `c_place_home` | int |  |  |
| `c_image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"c_name": "New text"}
```

### POST `categories/{id}/delete`

Delete category. Permission: `categories.delete`

### GET `events`

List events. Permission: `events.view`

| Query | Meaning |
|---|---|
| `q` | Search: e_name, e_address |

Paginated (`page`, `per_page`).

### GET `events/{id}`

One event. Permission: `events.view`

### POST `events/create`

Add event. Permission: `events.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `e_name` | string | yes | up to 50 characters |
| `e_date` | string | yes | up to 50 characters |
| `e_image` | file | yes | jpg, jpeg, png, gif, webp, up to 5 MB |
| `e_about` | string |  | up to 500 characters |
| `e_address` | string |  | up to 500 characters |
| `e_time` | string |  | up to 50 characters |
| `e_to_date` | string |  | up to 50 characters |
| `e_to_time` | string |  | up to 50 characters |

Send as `multipart/form-data`.

### POST `events/{id}/update`

Change event. Permission: `events.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `e_name` | string |  | up to 50 characters |
| `e_about` | string |  | up to 500 characters |
| `e_address` | string |  | up to 500 characters |
| `e_date` | string |  | up to 50 characters |
| `e_time` | string |  | up to 50 characters |
| `e_to_date` | string |  | up to 50 characters |
| `e_to_time` | string |  | up to 50 characters |
| `e_image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"e_name": "New text"}
```

### POST `events/{id}/delete`

Delete event. Permission: `events.delete`

### GET `jobs`

List jobs. Permission: `jobs.view`

| Query | Meaning |
|---|---|
| `q` | Search: j_brandName, j_jobTitle |
| `j_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `jobs/{id}`

One job. Permission: `jobs.view`

### POST `jobs/create`

Add job. Permission: `jobs.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `j_brandName` | string | yes | up to 50 characters |
| `j_jobTitle` | string | yes | up to 50 characters |
| `j_salary` | string |  | up to 50 characters |
| `j_qualification` | string |  | up to 50 characters |
| `j_keyResponsiblities` | string |  | up to 50 characters |
| `j_status` | int |  |  |
| `j_image_name` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"j_brandName": "Example", "j_jobTitle": "Example"}
```

### POST `jobs/{id}/update`

Change job. Permission: `jobs.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `j_brandName` | string |  | up to 50 characters |
| `j_jobTitle` | string |  | up to 50 characters |
| `j_salary` | string |  | up to 50 characters |
| `j_qualification` | string |  | up to 50 characters |
| `j_keyResponsiblities` | string |  | up to 50 characters |
| `j_status` | int |  |  |
| `j_image_name` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"j_brandName": "New text"}
```

### POST `jobs/{id}/delete`

Delete job. Permission: `jobs.delete`

### GET `resale`

List resale franchises. Permission: `resale.view`

| Query | Meaning |
|---|---|
| `q` | Search: f_brandName, f_brand_location |
| `f_status` | Exact value |
| `f_brandCategory` | Exact value |

Paginated (`page`, `per_page`).

### GET `resale/{id}`

One resale franchise. Permission: `resale.view`

### POST `resale/create`

Add resale franchise. Permission: `resale.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `f_brandName` | string | yes | up to 50 characters |
| `f_brand_location` | string |  | up to 50 characters |
| `f_brandCategory` | int |  |  |
| `f_brandAbout` | string |  | text |
| `f_status` | int |  |  |
| `f_brandLogo` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"f_brandName": "Example"}
```

### POST `resale/{id}/update`

Change resale franchise. Permission: `resale.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `f_brandName` | string |  | up to 50 characters |
| `f_brand_location` | string |  | up to 50 characters |
| `f_brandCategory` | int |  |  |
| `f_brandAbout` | string |  | text |
| `f_status` | int |  |  |
| `f_brandLogo` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"f_brandName": "New text"}
```

### POST `resale/{id}/delete`

Delete resale franchise. Permission: `resale.delete`

### GET `properties`

List propertys. Permission: `properties.view`

| Query | Meaning |
|---|---|
| `q` | Search: pName, pPhone, sAddress, Pcity |
| `pstatus` | Exact value |
| `is_featured` | Exact value |

Paginated (`page`, `per_page`).

### GET `properties/{id}`

One property. Permission: `properties.view`

### POST `properties/create`

Add property. Permission: `properties.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `pName` | string | yes | up to 50 characters |
| `pPhone` | string | yes | up to 50 characters |
| `pimage` | file | yes | jpg, jpeg, png, gif, webp, up to 5 MB |
| `pEmail` | string |  | up to 50 characters |
| `pSize` | string |  | up to 50 characters |
| `Pcity` | string |  | up to 300 characters |
| `pFloor` | string |  | up to 50 characters |
| `sAddress` | string |  | up to 50 characters |
| `pMessage` | string |  | up to 50 characters |
| `pstatus` | int |  |  |
| `is_featured` | int |  |  |

Send as `multipart/form-data`.

### POST `properties/{id}/update`

Change property. Permission: `properties.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `pName` | string |  | up to 50 characters |
| `pEmail` | string |  | up to 50 characters |
| `pPhone` | string |  | up to 50 characters |
| `pSize` | string |  | up to 50 characters |
| `Pcity` | string |  | up to 300 characters |
| `pFloor` | string |  | up to 50 characters |
| `sAddress` | string |  | up to 50 characters |
| `pMessage` | string |  | up to 50 characters |
| `pstatus` | int |  |  |
| `is_featured` | int |  |  |
| `pimage` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"pName": "New text"}
```

### POST `properties/{id}/delete`

Delete property. Permission: `properties.delete`

### GET `ads`

List advertisements. Permission: `ads.view`

| Query | Meaning |
|---|---|
| `q` | Search: a_name |
| `a_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `ads/{id}`

One advertisement. Permission: `ads.view`

### POST `ads/create`

Add advertisement. Permission: `ads.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `a_name` | string | yes | up to 500 characters |
| `a_img` | file | yes | jpg, jpeg, png, gif, webp, up to 5 MB |
| `a_description` | string |  | up to 500 characters |
| `a_small` | int |  |  |
| `a_large` | int |  |  |
| `center_slider` | int |  |  |
| `a_status` | int |  |  |
| `assign_to` | string |  | up to 40 characters |

Send as `multipart/form-data`.

### POST `ads/{id}/update`

Change advertisement. Permission: `ads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `a_name` | string |  | up to 500 characters |
| `a_description` | string |  | up to 500 characters |
| `a_small` | int |  |  |
| `a_large` | int |  |  |
| `center_slider` | int |  |  |
| `a_status` | int |  |  |
| `assign_to` | string |  | up to 40 characters |
| `a_img` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"a_name": "New text"}
```

### POST `ads/{id}/delete`

Delete advertisement. Permission: `ads.delete`

### GET `downloads`

List downloads. Permission: `downloads.view`

| Query | Meaning |
|---|---|
| `q` | Search: d_name |

Paginated (`page`, `per_page`).

### GET `downloads/{id}`

One download. Permission: `downloads.view`

### POST `downloads/create`

Add download. Permission: `downloads.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `d_name` | string | yes | up to 500 characters |
| `d_file` | file | yes | pdf, jpg, jpeg, png, up to 20 MB |
| `d_description` | string |  | up to 500 characters |
| `d_status` | string |  | up to 500 characters |
| `d_img` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

Send as `multipart/form-data`.

### POST `downloads/{id}/update`

Change download. Permission: `downloads.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `d_name` | string |  | up to 500 characters |
| `d_description` | string |  | up to 500 characters |
| `d_status` | string |  | up to 500 characters |
| `d_img` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |
| `d_file` | file |  | pdf, jpg, jpeg, png, up to 20 MB |

```json
{"d_name": "New text"}
```

### POST `downloads/{id}/delete`

Delete download. Permission: `downloads.delete`

### GET `testimonials`

List testimonials. Permission: `testimonials.view`

| Query | Meaning |
|---|---|
| `q` | Search: t_name |
| `t_type` | Exact value |
| `t_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `testimonials/{id}`

One testimonial. Permission: `testimonials.view`

### POST `testimonials/create`

Add testimonial. Permission: `testimonials.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `t_name` | string | yes | up to 500 characters |
| `t_description` | string | yes | up to 5000 characters |
| `t_position` | string |  | up to 100 characters |
| `t_type` | int |  |  |
| `t_status` | int |  |  |
| `t_img` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"t_name": "Example", "t_description": "Example"}
```

### POST `testimonials/{id}/update`

Change testimonial. Permission: `testimonials.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `t_name` | string |  | up to 500 characters |
| `t_position` | string |  | up to 100 characters |
| `t_type` | int |  |  |
| `t_description` | string |  | up to 5000 characters |
| `t_status` | int |  |  |
| `t_img` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"t_name": "New text"}
```

### POST `testimonials/{id}/delete`

Delete testimonial. Permission: `testimonials.delete`

### GET `stories`

List success storys. Permission: `stories.view`

| Query | Meaning |
|---|---|
| `q` | Search: story_name, story_brand |

Paginated (`page`, `per_page`).

### GET `stories/{id}`

One success story. Permission: `stories.view`

### POST `stories/create`

Add success story. Permission: `stories.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `story_name` | string | yes | up to 45 characters |
| `story_desc` | string | yes | text |
| `story_city` | string |  | up to 45 characters |
| `story_brand` | string |  | up to 45 characters |
| `story_status` | int |  |  |
| `story_image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"story_name": "Example", "story_desc": "Example"}
```

### POST `stories/{id}/update`

Change success story. Permission: `stories.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `story_name` | string |  | up to 45 characters |
| `story_desc` | string |  | text |
| `story_city` | string |  | up to 45 characters |
| `story_brand` | string |  | up to 45 characters |
| `story_status` | int |  |  |
| `story_image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"story_name": "New text"}
```

### POST `stories/{id}/delete`

Delete success story. Permission: `stories.delete`

### GET `articles`

List articles. Permission: `articles.view`

| Query | Meaning |
|---|---|
| `q` | Search: title |
| `status` | Exact value |

Paginated (`page`, `per_page`).

### GET `articles/{id}`

One article. Permission: `articles.view`

### POST `articles/create`

Add article. Permission: `articles.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | up to 255 characters |
| `slug` | string | yes | up to 255 characters |
| `description` | string |  | text |
| `link` | string |  | text |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "Example", "slug": "example-slug"}
```

### POST `articles/{id}/update`

Change article. Permission: `articles.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string |  | up to 255 characters |
| `description` | string |  | text |
| `link` | string |  | text |
| `slug` | string |  | up to 255 characters |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "New text"}
```

### POST `articles/{id}/delete`

Delete article. Permission: `articles.delete`

### GET `news`

List news items. Permission: `news.view`

| Query | Meaning |
|---|---|
| `q` | Search: title |
| `status` | Exact value |

Paginated (`page`, `per_page`).

### GET `news/{id}`

One news item. Permission: `news.view`

### POST `news/create`

Add news item. Permission: `news.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | up to 255 characters |
| `slug` | string | yes | up to 255 characters |
| `description` | string |  | text |
| `link` | string |  | text |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "Example", "slug": "example-slug"}
```

### POST `news/{id}/update`

Change news item. Permission: `news.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string |  | up to 255 characters |
| `description` | string |  | text |
| `link` | string |  | text |
| `slug` | string |  | up to 255 characters |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "New text"}
```

### POST `news/{id}/delete`

Delete news item. Permission: `news.delete`

### GET `blogs`

List blogs. Permission: `blogs.view`

| Query | Meaning |
|---|---|
| `q` | Search: title |
| `status` | Exact value |

Paginated (`page`, `per_page`).

### GET `blogs/{id}`

One blog. Permission: `blogs.view`

### POST `blogs/create`

Add blog. Permission: `blogs.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | up to 255 characters |
| `description` | string | yes | text |
| `slug` | string | yes | up to 255 characters |
| `link` | string |  | text |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "Example", "description": "Example", "slug": "example-slug"}
```

### POST `blogs/{id}/update`

Change blog. Permission: `blogs.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `title` | string |  | up to 255 characters |
| `description` | string |  | text |
| `link` | string |  | text |
| `slug` | string |  | up to 255 characters |
| `status` | int |  |  |
| `date2` | string |  | YYYY-MM-DD HH:MM:SS |
| `image` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"title": "New text"}
```

### POST `blogs/{id}/delete`

Delete blog. Permission: `blogs.delete`

### GET `resale/requests`

Requests for resale franchises. Permission: `resale.view`

Paginated (`page`, `per_page`).

### GET `property-leads`

Property leads. Permission: `properties.view`

| Query | Meaning |
|---|---|
| `q` | Search: name, email, phone, pname |
| `status` | Exact value |
| `pid` | Exact value |

Paginated (`page`, `per_page`).

### GET `partners`

List partners. Permission: `partners.view`

| Query | Meaning |
|---|---|
| `q` | Search: partner_name |

Paginated (`page`, `per_page`).

### POST `partners/create`

Add partner. Permission: `partners.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `partner_name` | string | yes | up to 255 characters |
| `partner_logo` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"partner_name": "Example"}
```

### POST `partners/{id}/update`

Change partner. Permission: `partners.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `partner_name` | string |  | up to 255 characters |
| `partner_logo` | file |  | jpg, jpeg, png, gif, webp, up to 5 MB |

```json
{"partner_name": "New text"}
```

### POST `partners/{id}/delete`

Delete partner. Permission: `partners.delete`

### GET `cities`

List citys. Permission: `cities.view`

| Query | Meaning |
|---|---|
| `q` | Search: name |

Paginated (`page`, `per_page`).

### POST `cities/create`

Add city. Permission: `cities.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | up to 255 characters |

```json
{"name": "Example"}
```

### POST `cities/{id}/update`

Change city. Permission: `cities.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string |  | up to 255 characters |

```json
{"name": "New text"}
```

### POST `cities/{id}/delete`

Delete city. Permission: `cities.delete`

### GET `offices`

List offices. Permission: `offices.view`

| Query | Meaning |
|---|---|
| `q` | Search: title, address |

Paginated (`page`, `per_page`).

### POST `offices/create`

Add office. Permission: `offices.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `type` | string | yes | one of head, branch |
| `title` | string | yes | up to 150 characters |
| `address` | string | yes | text |
| `google_map_url` | string |  | up to 512 characters |
| `lat` | number |  |  |
| `lng` | number |  |  |
| `phone_primary` | string |  | up to 50 characters |
| `phone_alt` | string |  | up to 50 characters |
| `whatsapp` | string |  | up to 50 characters |
| `email` | string |  | up to 120 characters |
| `sort_order` | int |  |  |
| `is_active` | int |  |  |

```json
{"type": "branch", "title": "Example", "address": "Example"}
```

### POST `offices/{id}/update`

Change office. Permission: `offices.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `type` | string |  | one of head, branch |
| `title` | string |  | up to 150 characters |
| `address` | string |  | text |
| `google_map_url` | string |  | up to 512 characters |
| `lat` | number |  |  |
| `lng` | number |  |  |
| `phone_primary` | string |  | up to 50 characters |
| `phone_alt` | string |  | up to 50 characters |
| `whatsapp` | string |  | up to 50 characters |
| `email` | string |  | up to 120 characters |
| `sort_order` | int |  |  |
| `is_active` | int |  |  |

```json
{"title": "New text"}
```

### POST `offices/{id}/delete`

Delete office. Permission: `offices.delete`

### GET `contacts`

Contact messages. Permission: `contacts.view`

| Query | Meaning |
|---|---|
| `q` | Search: cr_name, cr_email, cr_subject |
| `cr_status` | Exact value |

Paginated (`page`, `per_page`).

### GET `contacts/{id}`

One contact message. Permission: `contacts.view`

### GET `mail-sent`

Sent mail. Permission: `contacts.view`

| Query | Meaning |
|---|---|
| `q` | Search: m_email, m_subject |

Paginated (`page`, `per_page`).

### GET `subscribers`

Newsletter subscribers. Permission: `subscribers.view`

| Query | Meaning |
|---|---|
| `q` | Search: s_email |
| `s_status` | Exact value |

Paginated (`page`, `per_page`).

### POST `subscribers/{id}/delete`

Delete a subscriber. Permission: `subscribers.delete`

### GET `website-revenue`

List website revenue entrys. Permission: `website_revenue.view`

| Query | Meaning |
|---|---|
| `q` | Search: re_company, on_account |

Paginated (`page`, `per_page`).

### POST `website-revenue/create`

Add website revenue entry. Permission: `website_revenue.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `re_company` | string | yes | up to 200 characters |
| `re_amount` | string | yes | up to 45 characters |
| `on_account` | string |  | up to 75 characters |
| `re_date` | string |  | YYYY-MM-DD HH:MM:SS |

```json
{"re_company": "Example", "re_amount": "Example"}
```

### POST `website-revenue/{id}/delete`

Delete website revenue entry. Permission: `website_revenue.delete`

### GET `payment-info`

List payment informations. Permission: `payment_info.view`

Paginated (`page`, `per_page`).

### POST `payment-info/create`

Add payment information. Permission: `payment_info.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `amount` | string | yes | up to 20 characters |
| `description` | string |  | text |
| `comment` | string |  | text |

```json
{"amount": "Example"}
```

### POST `payment-info/{id}/update`

Change payment information. Permission: `payment_info.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `amount` | string |  | up to 20 characters |
| `description` | string |  | text |
| `comment` | string |  | text |

```json
{"amount": "New text"}
```

### POST `payment-info/{id}/delete`

Delete payment information. Permission: `payment_info.delete`

### GET `settings`

Website settings. Permission: `settings.manage`

### POST `settings/update`

Change a setting. Permission: `settings.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `key` | string | yes | Setting key |
| `value` | string |  | For text settings |
| `image` | file |  | For settings with is_image = true |

Image settings need multipart/form-data.

```json
{"key": "social_facebook", "value": "https://www.facebook.com/example"}
```


## Invoices & receipts

### GET `invoices`

List invoices. Permission: `invoices.view`

| Query | Meaning |
|---|---|
| `type` | outgoing or incoming |
| `status` | draft, sent, paid, partial, overdue |
| `bill_to` | Exact brand name |
| `employee` | Employee id |
| `unpaid` | 1 = balance left |
| `q` | Search: brand, invoice number, id |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

### GET `invoices/brands`

Names used in bill_to. Permission: `invoices.view`

### GET `invoices/{id}`

One invoice with items, receipts, commission. Permission: `invoices.view`

### POST `invoices/create`

Add an invoice. Permission: `invoices.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `bill_to` | string | yes | Brand / customer |
| `invoice_date` | string | yes | YYYY-MM-DD |
| `items` | object[] | yes | List of {description, quantity, rate} |
| `discount` | number |  | Amount |
| `tax` | number |  | Amount |
| `due_date` | string |  | YYYY-MM-DD |
| `bill_from` | string |  |  |
| `ship_to` | string |  |  |
| `payment_terms` | string |  |  |
| `po_number` | string |  |  |
| `notes` | string |  |  |
| `terms` | string |  |  |
| `lead_id` | int |  |  |
| `assigned_to` | int |  | Employee id |
| `commission_rate` | number |  | Percent, 0 to 100 |

The server works out subtotal, total and balance: total = sum(quantity x rate) - discount + tax.

```json
{"bill_to": "Example Brand", "invoice_date": "2026-11-24", "items": [{"description": "Franchise marketing", "quantity": 1, "rate": 50000}], "discount": 0, "tax": 0}
```

### POST `invoices/{id}/update`

Change an invoice. Permission: `invoices.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `bill_to` | string |  | Brand / customer |
| `invoice_date` | string |  | YYYY-MM-DD |
| `items` | object[] |  | List of {description, quantity, rate} |
| `discount` | number |  | Amount |
| `tax` | number |  | Amount |
| `due_date` | string |  | YYYY-MM-DD |
| `bill_from` | string |  |  |
| `ship_to` | string |  |  |
| `payment_terms` | string |  |  |
| `po_number` | string |  |  |
| `notes` | string |  |  |
| `terms` | string |  |  |
| `lead_id` | int |  |  |
| `assigned_to` | int |  | Employee id |
| `commission_rate` | number |  | Percent, 0 to 100 |

`items` replaces all items. 409 when the new total is less than what was already paid.

```json
{"notes": "Sent by courier"}
```

### POST `invoices/{id}/payment`

Record a payment. Permission: `invoices.payment`

| Body | Type | Required | Notes |
|---|---|---|---|
| `amount` | number | yes | More than 0, up to the balance |
| `payment_date` | string | yes | YYYY-MM-DD |
| `payment_method` | string | yes | cash, bank, cheque, card, other |
| `bank_name` | string |  | Name of a ledger account; needed for bank and cheque |
| `cheque_number` | string |  | Needed for cheque |
| `cheque_date` | string |  | YYYY-MM-DD |
| `attachment` | file |  | Image or PDF |

Creates the receipt, the day book entry, the cheque, employee revenue and (when fully paid) the commission.

```json
{"amount": 25000, "payment_date": "2026-11-24", "payment_method": "cash"}
```

### POST `invoices/{id}/delete`

Delete an invoice and reverse its payments. Permission: `invoices.delete`

| Body | Type | Required | Notes |
|---|---|---|---|
| `reason` | string | yes | Kept in the deletion log |

Show `warning` to the admin when it is not null.

```json
{"reason": "Duplicate"}
```

### GET `receipts`

List receipts. Permission: `receipts.view`

| Query | Meaning |
|---|---|
| `invoice` | Invoice id |
| `q` | Search: received from, receipt number |
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

### GET `receipts/{id}`

One receipt. Permission: `receipts.view`

### GET `receipts/{id}/attachment`

The attached file. Permission: `receipts.view`

Answers the file itself, not JSON. Send the session cookie.

### POST `receipts/{id}/delete`

Delete a receipt and reverse the payment. Permission: `receipts.delete`

| Body | Type | Required | Notes |
|---|---|---|---|
| `reason` | string | yes | Kept in the deletion log |

```json
{"reason": "Wrong amount"}
```


## Commission

### GET `commission`

Commission report. Permission: `commission.view`

| Query | Meaning |
|---|---|
| `employee` | Employee id |
| `brand` | Brand name |
| `status` | pending, approved, paid |

Paginated (`page`, `per_page`).

### GET `commission/rules`

List rules. Permission: `commission.view`

| Query | Meaning |
|---|---|
| `q` | Search: brand_name |
| `status` | Exact value |

Paginated (`page`, `per_page`).

### POST `commission/rules/save`

Add a rule, or change the brand's rule. Permission: `commission.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `brand_name` | string | yes |  |
| `commission_type` | string | yes | percentage or fixed |
| `commission_value` | number | yes | More than 0 |

```json
{"brand_name": "Example Brand", "commission_type": "percentage", "commission_value": 5}
```

### POST `commission/rules/{id}/update`

Switch a rule on or off. Permission: `commission.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `status` | string | yes | active or inactive |

```json
{"status": "inactive"}
```

### POST `commission/rules/{id}/delete`

Delete a rule. Permission: `commission.manage`


## Accounts

### GET `transactions`

Day book. Permission: `transactions.view`

| Query | Meaning |
|---|---|
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |
| `type` | income, expense, transfer, payment |
| `category` | category |
| `account` | Account id |
| `q` | Search: description, category |

Paginated (`page`, `per_page`).

Default dates: this month. `summary` covers all pages.

### GET `transactions/{id}`

One entry. Permission: `transactions.view`

### POST `transactions/create`

Add an entry. Permission: `transactions.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `transaction_date` | string | yes | YYYY-MM-DD |
| `transaction_type` | string | yes | income, expense, transfer, payment |
| `account_id` | int | yes | Ledger account |
| `amount` | number | yes | More than 0 |
| `to_account_id` | int |  | For transfer |
| `category` | string |  |  |
| `description` | string |  |  |
| `payment_method` | string |  | cash (default), bank, cheque, card, other |

Account balances change with it.

```json
{"transaction_date": "2026-11-24", "transaction_type": "expense", "account_id": 1, "amount": 1500, "category": "Office Supplies", "description": "Paper"}
```

### POST `transactions/{id}/update`

Change an entry. Permission: `transactions.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `transaction_date` | string |  | YYYY-MM-DD |
| `transaction_type` | string |  | income, expense, transfer, payment |
| `account_id` | int |  | Ledger account |
| `amount` | number |  | More than 0 |
| `to_account_id` | int |  | For transfer |
| `category` | string |  |  |
| `description` | string |  |  |
| `payment_method` | string |  | cash (default), bank, cheque, card, other |

409 for entries made by an invoice, receipt or salary.

```json
{"description": "Paper and pens"}
```

### POST `transactions/{id}/delete`

Delete an entry. Permission: `transactions.delete`

409 for entries made by an invoice, receipt or salary.

### GET `ledgers`

Accounts and balances. Permission: `ledgers.view`

| Query | Meaning |
|---|---|
| `type` | asset, liability, income, expense, equity |

### GET `ledgers/{id}`

Account statement. Permission: `ledgers.view`

| Query | Meaning |
|---|---|
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Default dates: this month.

### POST `ledgers/create`

Add an account. Permission: `ledgers.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `account_code` | string | yes | Unique |
| `account_name` | string | yes |  |
| `account_type` | string | yes | asset, liability, income, expense, equity |
| `parent_id` | int |  |  |

```json
{"account_code": "5010", "account_name": "Travel", "account_type": "expense"}
```

### GET `cheques`

List cheques. Permission: `cheques.view`

| Query | Meaning |
|---|---|
| `status` | pending, cleared, bounced, returned |

Paginated (`page`, `per_page`).

### POST `cheques/{id}/update`

Mark cleared or bounced. Permission: `cheques.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `status` | string | yes | cleared or bounced |
| `clearing_date` | string |  | YYYY-MM-DD, needed for cleared |

```json
{"status": "cleared", "clearing_date": "2026-11-24"}
```

### GET `petty-cash`

Expenses and cash balance. Permission: `petty_cash.view`

| Query | Meaning |
|---|---|
| `start_date` | From, YYYY-MM-DD |
| `end_date` | To, YYYY-MM-DD |

Paginated (`page`, `per_page`).

### POST `petty-cash/create`

Add a petty cash expense. Permission: `petty_cash.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `transaction_date` | string | yes | YYYY-MM-DD |
| `account_id` | int | yes | Asset account it is paid from |
| `category` | string | yes |  |
| `amount` | number | yes | More than 0 |
| `description` | string |  |  |

```json
{"transaction_date": "2026-11-24", "account_id": 1, "category": "Tea", "amount": 500}
```

### GET `expense-categories`

List expense categorys. Permission: `expense_categories.manage`

| Query | Meaning |
|---|---|
| `q` | Search: name |
| `type` | Exact value |
| `status` | Exact value |

Paginated (`page`, `per_page`).

### POST `expense-categories/create`

Add expense category. Permission: `expense_categories.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | up to 100 characters |
| `type` | string | yes | one of expense, income |
| `status` | string |  | one of active, inactive |

```json
{"name": "Example", "type": "expense"}
```

### POST `expense-categories/{id}/update`

Change expense category. Permission: `expense_categories.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string |  | up to 100 characters |
| `type` | string |  | one of expense, income |
| `status` | string |  | one of active, inactive |

```json
{"name": "New text"}
```

### POST `expense-categories/{id}/delete`

Delete expense category. Permission: `expense_categories.manage`

### GET `accounts/reports`

Monthly report. Permission: `account_reports.view`

| Query | Meaning |
|---|---|
| `type` | revenue (default), expense, salary |
| `month` | YYYY-MM |

### GET `accounts/brands`

Invoice totals per brand. Permission: `account_brands.view`

| Query | Meaning |
|---|---|
| `brand` | Name: that brand's invoices and totals |

### GET `recovery`

Unpaid invoices. Permission: `recovery.view`

| Query | Meaning |
|---|---|
| `q` | Search: brand, id |

Paginated (`page`, `per_page`).

### POST `recovery/{id}/note`

Save recovery notes of an invoice. Permission: `recovery.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `notes` | string | yes | Text, may be empty |

```json
{"notes": "Will pay on Friday"}
```

### GET `employee-revenue`

Revenue per employee for a month. Permission: `employee_revenue.view`

| Query | Meaning |
|---|---|
| `month` | YYYY-MM |
| `employee` | Employee id |

### GET `employee-revenue/year`

Revenue per employee and month for a year. Permission: `employee_revenue.view`

| Query | Meaning |
|---|---|
| `year` | YYYY |

### POST `employee-revenue/create`

Add revenue. Permission: `employee_revenue.add`

| Body | Type | Required | Notes |
|---|---|---|---|
| `employee_id` | int | yes |  |
| `revenue_date` | string | yes | YYYY-MM-DD |
| `amount` | number | yes | More than 0 |
| `notes` | string |  |  |

```json
{"employee_id": 12, "revenue_date": "2026-11-24", "amount": 10000}
```

### POST `employee-revenue/{id}/update`

Change revenue. Permission: `employee_revenue.edit`

| Body | Type | Required | Notes |
|---|---|---|---|
| `employee_id` | int |  |  |
| `revenue_date` | string |  | YYYY-MM-DD |
| `amount` | number |  | More than 0 |
| `notes` | string |  |  |

```json
{"amount": 12000}
```

### POST `employee-revenue/{id}/delete`

Delete revenue. Permission: `employee_revenue.delete`

### GET `payroll/employees`

Employees with salary details. Permission: `payroll.view`

Read only. Salaries are paid in the Admin panel.

### GET `payroll/sheet`

Salary sheet of a month. Permission: `payroll.view`

| Query | Meaning |
|---|---|
| `month` | YYYY-MM |


## Employee monitoring

### GET `monitoring`

Team: who is online, hours, calls, targets. Permission: `monitoring.view`

| Query | Meaning |
|---|---|
| `range` | today (default), yesterday, week, last_week, month, last_month, custom |
| `from` | YYYY-MM-DD, for custom |
| `to` | YYYY-MM-DD, for custom |
| `group` | website (default), not_website, inactive |
| `who` | admins = admin accounts instead |

Times are in seconds; dates are Pakistan time.

### GET `monitoring/{id}`

One employee: progress, sessions, activity, calls, feedback. Permission: `monitoring.view`

| Query | Meaning |
|---|---|
| `range` | today (default), yesterday, week, last_week, month, last_month, custom |
| `from` | YYYY-MM-DD, for custom |
| `to` | YYYY-MM-DD, for custom |
| `type` | Activity type: view, action or session |

### POST `monitoring/{id}/feedback`

Send feedback to an employee. Permission: `monitoring.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `message` | string | yes | Text |
| `for_date` | string |  | YYYY-MM-DD |

```json
{"message": "Great work today"}
```

### POST `monitoring/feedback/{id}/delete`

Delete feedback. Permission: `monitoring.manage`

### GET `monitoring/settings`

Settings and default targets. Permission: `monitoring.manage`

### POST `monitoring/settings/update`

Change settings. Permission: `monitoring.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `idle_minutes` | int |  | 1 to 240 |
| `track_admins` | int |  | 0 or 1 |
| `admin_idle_logout` | int |  | 0 or 1 |
| `off_days` | int[] |  | Days off, 0 (Sunday) to 6 |
| `targets` | object |  | Default daily targets: calls, talk_minutes, active_minutes, comments, meetings |

```json
{"idle_minutes": 10, "off_days": [0], "targets": {"calls": 30}}
```

### POST `monitoring/{id}/targets`

Set an employee's targets. Permission: `monitoring.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `targets` | object |  | Same keys as above |
| `use_default` | int |  | 1 = remove their own targets |

```json
{"targets": {"calls": 40}}
```


## Roles & permissions

### GET `roles`

List roles. Permission: `roles.manage`

### GET `roles/permissions`

All permissions by module. Permission: `roles.manage`

### GET `roles/{id}`

One role with its permission ids. Permission: `roles.manage`

### POST `roles/create`

Add a role. Permission: `roles.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes |  |
| `description` | string |  |  |
| `permission_ids` | int[] |  |  |

```json
{"name": "Content team", "description": "", "permission_ids": [1, 2]}
```

### POST `roles/{id}/update`

Change a role. Permission: `roles.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `name` | string |  |  |
| `description` | string |  |  |
| `permission_ids` | int[] |  | Replaces all |

```json
{"permission_ids": [1, 2, 3]}
```

### POST `roles/{id}/delete`

Delete a role. Permission: `roles.manage`

### GET `roles/users`

Staff and their roles. Permission: `roles.manage`

| Query | Meaning |
|---|---|
| `q` | Search: name, email |

Paginated (`page`, `per_page`).

### GET `roles/users/{id}`

One staff member's roles. Permission: `roles.manage`

### POST `roles/users/{id}/update`

Set a staff member's roles and panel. Permission: `roles.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `role_ids` | int[] | yes | Replaces all |
| `panel` | string |  | admin or employee |

Same rules as the Admin panel: only a Super Admin can give or remove Super Admin, never from the own account, and one must always remain.

```json
{"role_ids": [2], "panel": "employee"}
```


## WhatsApp

### GET `whatsapp/conversations`

List chats, newest first. Permission: `whatsapp.view`

| Query | Meaning |
|---|---|
| `filter` | unread, waiting, unassigned, brand, employee |
| `q` | Search: name, number |

Paginated (`page`, `per_page`).

`data` has `conversations`, `total`, `page`, `per_page` (max 100) and `unread`. Poll every 10 to 15 seconds while the list is open.

### GET `whatsapp/conversations/{id}`

One chat with its leads. Permission: `whatsapp.view`

### GET `whatsapp/conversations/{id}/messages`

Messages, oldest first. Permission: `whatsapp.view`

| Query | Meaning |
|---|---|
| `after` | Only messages after this id; also returns `recent` with the new status of the last 30 |
| `before` | Older messages |
| `limit` | Default 50, max 100 |

Poll with `after` every 5 seconds while the chat is open. Status: received, sending, sent, delivered, read, failed, unknown (no answer from WhatsApp: do not send again before checking).

### POST `whatsapp/conversations/{id}/read`

Mark as read. Permission: `whatsapp.view`

### POST `whatsapp/conversations/{id}/send`

Send text or a file. Permission: `whatsapp.send`

| Body | Type | Required | Notes |
|---|---|---|---|
| `client_id` | string | yes | A new random id (8 to 64 letters, numbers, -) for every message. Send the same id when you try the same message again: it is never sent twice |
| `text` | string |  | Up to 4096 characters; with a file up to 1024 |
| `file` | file |  | jpg, png (5 MB), mp4, 3gp, mp3, m4a, ogg (16 MB), pdf, doc(x), xls(x), ppt(x) (20 MB) |
| `reply_to` | int |  | Message id |

409 when more than 24 hours have passed since the customer wrote (`window_open` is false): use a template. 502: WhatsApp refused it, `message` says why.

```json
{"client_id": "a1b2c3d4e5f6", "text": "Hello"}
```

### GET `whatsapp/templates`

Approved templates. Permission: `whatsapp.view`

### POST `whatsapp/conversations/{id}/template`

Send a template (paid). Permission: `whatsapp.send`

| Body | Type | Required | Notes |
|---|---|---|---|
| `client_id` | string | yes | A new random id (8 to 64 letters, numbers, -) for every message. Send the same id when you try the same message again: it is never sent twice |
| `template_id` | int | yes | From whatsapp/templates |
| `params` | string[] |  | One value for each {{1}}, {{2}}... |

409 when no consent is recorded or the person wrote STOP.

```json
{"client_id": "a1b2c3d4e5f7", "template_id": 1, "params": ["Ali", "Ahmed", "Example Brand"]}
```

### POST `whatsapp/conversations/{id}/optin`

Record that the person agreed to WhatsApp messages. Permission: `whatsapp.send`

| Body | Type | Required | Notes |
|---|---|---|---|
| `source` | string | yes | call, in_person or written |

```json
{"source": "call"}
```

### POST `whatsapp/conversations/{id}/optout`

Record that the person wants no messages. Permission: `whatsapp.send`

### POST `whatsapp/leads/{id}`

Open (or create) the chat of a lead. Permission: `whatsapp.view`

409 when the lead has no usable mobile number.

### GET `whatsapp/share/targets`

Who a file or a lead's details can be sent to (the "Send on WhatsApp" box). Permission: `whatsapp.send`

| Query | Type | Required | Notes |
|---|---|---|---|
| `lead` | int |  | A lead: answers the lead and its brand |
| `company` | int |  | A brand (`co_id`) without a lead: answers the brand and its leads |
| `q` | string |  | With `company`: search the leads by name or number |

`data`: `lead` (`id`, `name`, `phone`, `window`, `agreed`, `stopped`, `conversation_id`), `brand` (`co_id`, `name`; with `can_brand` also the saved `phone`, `auto_leads`, `agreed`, `stopped`, `window`, and `contacts` to choose a number from), `leads` (with `company`, up to 50), `can_brand` (has `whatsapp.brand`).

```json
{"status": true, "message": "Success", "data": {"lead": {"id": 101, "name": "Ali Khan", "phone": "+923001234567", "agreed": true, "stopped": false, "window": false, "conversation_id": 12},
 "brand": {"co_id": 5, "name": "Example Brand", "phone": "+923211234567", "auto_leads": false, "agreed": true, "stopped": false, "window": false, "contacts": [{"phone": "+923211234567", "name": "Owner"}]},
 "leads": [], "can_brand": true}}
```

### POST `whatsapp/share`

Send a file of the website (company media, poster, V-card, franchise card) or the details of a lead, from the company number. Within 24 hours of the person's last message it goes as it is (free); otherwise as a template (paid, needs their agreement). Permission: `whatsapp.send`; to a brand also `whatsapp.brand`

| Body | Type | Required | Notes |
|---|---|---|---|
| `client_id` | string | yes | As for `send`: the same id is never sent twice |
| `to` | string | yes | `lead` or `brand` |
| `what` | string |  | `file` (default) or `details` (only with `to` = `brand`) |
| `lead_id` | int |  | Required for `to` = `lead` and for `details`; for a brand, its brand is used |
| `co_id` | int |  | The brand when there is no lead (company media) |
| `file` | string |  | With `file`: full address of a file under `uploads/company_media/` or `public/admin/leads/` |
| `caption` | string |  | Text under the file, up to 1024 characters (only within 24 hours) |
| `phone` | string |  | Brand number; the saved one is used when empty |
| `agreed` | 0/1 |  | 1 = the brand agreed to WhatsApp messages (needed the first time) |
| `auto` | 0/1 |  | `details`: send new website leads of this brand automatically |

201: `data` = `conversation_id`, `status`, `template` (true = sent as a paid template). 400: a field is wrong. 403: no `whatsapp.brand`. 409: not possible now (`message` says why: no agreement, template not approved, video after 24 hours). 502: WhatsApp refused it.

```json
{"client_id": "a1b2c3d4e5f6", "to": "brand", "what": "details", "lead_id": 101, "phone": "0321 1234567", "agreed": 1}
```

### POST `whatsapp/conversations/{id}/assign`

Give a chat to an employee. Permission: `whatsapp.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `employee_id` | int | yes | 0 = nobody, use the lead |

```json
{"employee_id": 12}
```

### POST `whatsapp/conversations/{id}/link`

Connect a chat to a lead. Permission: `whatsapp.manage`

| Body | Type | Required | Notes |
|---|---|---|---|
| `lead_id` | int | yes |  |

```json
{"lead_id": 101}
```

### POST `whatsapp/conversations/{id}/delete`

Delete a chat and its files. Permission: `whatsapp.manage`

Cannot be undone.

### GET `whatsapp/media/{id}`

The file of a message (message id). Permission: `whatsapp.view`

Answers the file itself, not JSON. Send the session cookie.

### POST `whatsapp/invoices/{id}`

Send an invoice to the brand as PDF. Permission: `whatsapp.invoice`

| Body | Type | Required | Notes |
|---|---|---|---|
| `client_id` | string | yes | A new random id (8 to 64 letters, numbers, -) for every message. Send the same id when you try the same message again: it is never sent twice |
| `phone` | string | yes | 0300 1234567 or +971 50 1234567 |
| `agreed` | int |  | 1 = the brand agreed (needed the first time) |
| `auto` | int |  | 1 = also send this brand's new invoices automatically |

```json
{"client_id": "a1b2c3d4e5f8", "phone": "03001234567", "agreed": 1}
```

### GET `whatsapp/unread`

Number of unread chats. Permission: `whatsapp.view`
