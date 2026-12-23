# Google Sheet Setup Instructions
## Delhivery HR & Operations Admin Panel

---

## ChatGPT ko dene wala prompt

Neeche wala poora prompt copy karke ChatGPT ko do:

---

### PROMPT START

**Task:** Mujhe ek Google Sheets spreadsheet banana hai jo ek React admin panel ka database hai. Spreadsheet mein **24 sheets (tabs)** honge — har ek ka naam, columns, data types, aur sample rows neeche diye hain.

**Rules:**
- Har sheet ka pehla row **header row** hoga — bold, red background (#d0112b), white text
- Header row freeze hoga (freeze row 1)
- Har column ka naam exactly waise hi hoga jaisa neeche likha hai (case-sensitive)
- Sample data realistic Indian HR/operations data hoga
- Koi extra columns nahi, koi column rename nahi

**Please ek Google Apps Script likho** jo:
1. Ek function `createFullSpreadsheet()` define kare
2. Jab run karo toh sabhi 24 sheets create kare
3. Har sheet mein correct headers + 3-5 sample rows add kare
4. Header row ko red (#d0112b) background aur white bold font de
5. Row 1 freeze kare har sheet mein
6. Last mein alert box dikhaiye "✅ All sheets created!"

---

## Sheet Details

### Sheet 1 — `Users`
**Purpose:** Admin panel ke sab logged-in users

| Column | Type | Example |
|---|---|---|
| email | String | rohit.kumar214@delhivery.com |
| password | String | Rohit@321 |
| role | String | admin |
| name | String | Rohit Singh |
| phone | String | +91 98765 43210 |
| active | String (true/false) | true |
| permissions | JSON String | {} |

**Sample rows (3):**
```
rohit.kumar214@delhivery.com | Rohit@321      | admin          | Rohit Singh    | +91 98765 43210 | true | {}
priya.sharma@delhivery.com   | Priya@456      | executive      | Priya Sharma   | +91 87654 32109 | true | {}
amit.verma@delhivery.com     | Amit@789       | supervisor     | Amit Verma     | +91 76543 21098 | true | {}
```

---

### Sheet 2 — `Roles`
**Purpose:** System roles aur unki permissions

| Column | Type | Example |
|---|---|---|
| key | String | admin |
| label | String | Admin |
| description | String | Full system access |
| color | String | red |
| active | String (true/false) | true |
| permissions | JSON String | {"view":true,"edit":true} |
| accessScope | String | all_centers |
| modulePermissions | JSON String | {} |

**Sample rows (5):**
```
admin           | Admin          | Full system access — manage users, roles, settings and all operations.  | red    | true | {"view":true,"edit":true,"update":true,"delete":true,"markAttendance":true,"exportData":true}  | all_centers | {}
executive       | Executive      | View, edit and update operational data. Cannot delete records.          | purple | true | {"view":true,"edit":true,"update":true,"delete":false,"markAttendance":true,"exportData":true} | all_centers | {}
supervisor      | Supervisor     | View and edit field reports. No delete or update.                       | blue   | true | {"view":true,"edit":true,"update":false,"delete":false,"markAttendance":true,"exportData":false}| all_centers | {}
field_executive | Field Executive| Read-only access to assigned field reports.                             | green  | true | {"view":true,"edit":false,"update":false,"delete":false,"markAttendance":true,"exportData":false}| own_center | {}
jumbo_loader    | Jumbo Loader   | Read-only inventory and assigned tasks.                                 | orange | true | {"view":true,"edit":false,"update":false,"delete":false,"markAttendance":false,"exportData":false}| own_center| {}
```

---

### Sheet 3 — `JLMaster`
**Purpose:** Jumbo Loader employees ka master record

| Column | Type | Example |
|---|---|---|
| employeeId | String | JL1001 |
| name | String | Raju Meena |
| center | String | Jodhpur Main |
| shift | String | 09:00-17:00 |
| manpowerOwner | String | Direct payroll |
| vendorName | String | Team Horizon |
| mobile | String | +91 94512 33456 |
| aadhar | String | 1234 5678 9012 |
| dob | String | 15 Mar 1992 |
| city | String | Jodhpur |
| state | String | Rajasthan |
| status | String | Active |

**Sample rows (5):**
```
JL1001 | Raju Meena      | Jodhpur Main | 06:00-14:00 | Direct payroll | Team Horizon   | +91 94512 33456 | 1234 5678 9012 | 15 Mar 1992 | Jodhpur | Rajasthan | Active
JL1002 | Suresh Patel    | Jaipur Hub   | 14:00-22:00 | Team Horizon   | Team Horizon   | +91 93456 78901 | 2345 6789 0123 | 22 Jun 1990 | Jaipur  | Rajasthan | Active
JL1003 | Dinesh Sharma   | Jodhpur Main | 22:00-06:00 | Workforce Plus | Workforce Plus | +91 92345 67890 | 3456 7890 1234 | 08 Nov 1988 | Jodhpur | Rajasthan | Active
JL1004 | Mohan Lal       | Jaipur Hub   | 06:00-14:00 | Direct payroll | Team Alpha     | +91 91234 56789 | 4567 8901 2345 | 30 Jan 1995 | Jaipur  | Rajasthan | Inactive
JL1005 | Ramesh Yadav    | Pune Central | 14:00-22:00 | Team Alpha     | Team Alpha     | +91 90123 45678 | 5678 9012 3456 | 14 Aug 1993 | Pune    | Maharashtra| Active
```

---

### Sheet 4 — `JLAttendance`
**Purpose:** JL employees ki daily attendance

| Column | Type | Example |
|---|---|---|
| date | String | 25 Jun 2025 |
| employeeId | String | JL1001 |
| name | String | Raju Meena |
| center | String | Jodhpur Main |
| shift | String | 06:00-14:00 |
| manpowerOwner | String | Direct payroll |
| manual | String (true/false) | true |
| biometric | String (true/false) | true |
| type | String (regular/adhoc) | regular |

**Sample rows (5):**
```
25 Jun 2025 | JL1001 | Raju Meena    | Jodhpur Main | 06:00-14:00 | Direct payroll | true  | true  | regular
25 Jun 2025 | JL1002 | Suresh Patel  | Jaipur Hub   | 14:00-22:00 | Team Horizon   | true  | false | regular
25 Jun 2025 | JL1003 | Dinesh Sharma | Jodhpur Main | 22:00-06:00 | Workforce Plus | true  | true  | regular
25 Jun 2025 | JL1005 | Ramesh Yadav  | Pune Central | 14:00-22:00 | Team Alpha     | false | true  | regular
25 Jun 2025 | JL-ADH-JDP-001 | Extra Worker 1 | Jodhpur Main | 06:00-14:00 | Workforce Plus | true | false | adhoc
```

---

### Sheet 5 — `FEMaster`
**Purpose:** Field Executive employees ka master record

| Column | Type | Example |
|---|---|---|
| employeeId | String | FE1001 |
| name | String | Ankit Sharma |
| center | String | Jodhpur Main |
| department | String | FM |
| shift | String | 09:00-18:00 |
| manpowerOwner | String | Direct payroll |
| phone | String | +91 98765 11111 |
| status | String | Active |

**Sample rows (5):**
```
FE1001 | Ankit Sharma  | Jodhpur Main | FM | 09:00-18:00 | Direct payroll | +91 98765 11111 | Active
FE1002 | Neha Gupta    | Jaipur Hub   | LM | 09:00-18:00 | Team Horizon   | +91 97654 22222 | Active
FE1003 | Vikas Singh   | Pune Central | FM | 09:00-18:00 | Direct payroll | +91 96543 33333 | Active
FE1004 | Pooja Mehta   | Jodhpur Main | LM | 14:00-22:00 | Workforce Plus | +91 95432 44444 | Inactive
FE1005 | Rohit Joshi   | Jaipur Hub   | FM | 09:00-18:00 | Team Alpha     | +91 94321 55555 | Active
```

---

### Sheet 6 — `FEAttendance`
**Purpose:** FE employees ki daily attendance

| Column | Type | Example |
|---|---|---|
| date | String | 25 Jun 2025 |
| employeeId | String | FE1001 |
| name | String | Ankit Sharma |
| center | String | Jodhpur Main |
| department | String | FM |
| shift | String | 09:00-18:00 |
| manpowerOwner | String | Direct payroll |
| manual | String (true/false) | true |
| biometric | String (true/false) | true |
| type | String | regular |

**Sample rows (4):**
```
25 Jun 2025 | FE1001 | Ankit Sharma | Jodhpur Main | FM | 09:00-18:00 | Direct payroll | true  | true  | regular
25 Jun 2025 | FE1002 | Neha Gupta   | Jaipur Hub   | LM | 09:00-18:00 | Team Horizon   | true  | false | regular
25 Jun 2025 | FE1003 | Vikas Singh  | Pune Central | FM | 09:00-18:00 | Direct payroll | false | true  | regular
25 Jun 2025 | FE1005 | Rohit Joshi  | Jaipur Hub   | FM | 09:00-18:00 | Team Alpha     | true  | true  | regular
```

---

### Sheet 7 — `CenterDirectory`
**Purpose:** Operations centers ki directory

| Column | Type | Example |
|---|---|---|
| centerId | String | CTR-001 |
| name | String | Jodhpur Main |
| centerCode | String | JDH-01 |
| city | String | Jodhpur |
| state | String | Rajasthan |
| address | String | NH-62, Basni Phase 2 |
| status | String | Active |

**Sample rows (4):**
```
CTR-001 | Jodhpur Main    | JDH-01 | Jodhpur | Rajasthan   | NH-62, Basni Phase 2, Jodhpur 342005        | Active
CTR-002 | Jaipur Hub      | JPR-01 | Jaipur  | Rajasthan   | Mahindra SEZ, Jaipur 302017                 | Active
CTR-003 | Pune Central    | PNE-01 | Pune    | Maharashtra | Chakan Industrial Area, Pune 410501         | Active
CTR-004 | Udaipur Center  | UDR-01 | Udaipur | Rajasthan   | RIICO Industrial Area, Udaipur 313001       | Active
```

---

### Sheet 8 — `ShiftTimings`
**Purpose:** Har center ke shift timings

| Column | Type | Example |
|---|---|---|
| id | String | SHF-001 |
| center | String | Jodhpur Main |
| shift | String | Morning |
| startTime | String (HH:MM) | 06:00 |
| endTime | String (HH:MM) | 14:00 |
| breakMin | Number | 30 |
| graceMin | Number | 15 |
| nextDay | String (true/false) | false |
| status | String | Active |

**Sample rows (6):**
```
SHF-001 | Jodhpur Main   | Morning   | 06:00 | 14:00 | 30 | 15 | false | Active
SHF-002 | Jodhpur Main   | Evening   | 14:00 | 22:00 | 30 | 15 | false | Active
SHF-003 | Jodhpur Main   | Night     | 22:00 | 06:00 | 30 | 15 | true  | Active
SHF-004 | Jaipur Hub     | Morning   | 06:00 | 14:00 | 30 | 15 | false | Active
SHF-005 | Jaipur Hub     | Evening   | 14:00 | 22:00 | 30 | 15 | false | Active
SHF-006 | Pune Central   | Morning   | 09:00 | 18:00 | 60 | 15 | false | Active
```

---

### Sheet 9 — `Contacts`
**Purpose:** Center-wise contact directory

| Column | Type | Example |
|---|---|---|
| id | String | CON-001 |
| name | String | Suresh Kumar |
| center | String | Jodhpur Main |
| category | String | Vendor |
| company | String | Team Horizon |
| mobile | String | +91 98001 12345 |
| email | String | suresh@teamhorizon.in |
| status | String | Active |

**Sample rows (4):**
```
CON-001 | Suresh Kumar  | Jodhpur Main | Vendor       | Team Horizon   | +91 98001 12345 | suresh@teamhorizon.in   | Active
CON-002 | Meena Joshi   | Jaipur Hub   | HR Contact   | Workforce Plus | +91 97002 23456 | meena@workforceplus.in  | Active
CON-003 | Arvind Nair   | Pune Central | Maintenance  | FastFix India  | +91 96003 34567 | arvind@fastfix.in       | Active
CON-004 | Kavita Rawat  | Jodhpur Main | Security     | SafeGuard Pvt  | +91 95004 45678 | kavita@safeguard.in     | Active
```

---

### Sheet 10 — `VendorBills`
**Purpose:** Vendor invoice tracking

| Column | Type | Example |
|---|---|---|
| id | String | VB-001 |
| billNo | String | VB-001 |
| vendorName | String | Team Horizon |
| center | String | Jodhpur Main |
| billPeriod | String (YYYY-MM) | 2025-05 |
| billAmount | Number | 125000 |
| paidAmount | Number | 100000 |
| status | String | Partially paid |

**Sample rows (4):**
```
VB-ID-001 | VB-001 | Team Horizon   | Jodhpur Main | 2025-05 | 125000 | 125000 | Paid
VB-ID-002 | VB-002 | Workforce Plus | Jaipur Hub   | 2025-05 | 98000  | 50000  | Partially paid
VB-ID-003 | VB-003 | Team Alpha     | Pune Central | 2025-05 | 87500  | 0      | Pending
VB-ID-004 | VB-004 | Team Horizon   | Jodhpur Main | 2025-06 | 130000 | 130000 | Paid
```

---

### Sheet 11 — `OtherExpenses`
**Purpose:** Center-wise operational expenses

| Column | Type | Example |
|---|---|---|
| id | String | EXP-ID-001 |
| expenseId | String | EXP-001 |
| date | String | 2025-06-10 |
| center | String | Jodhpur Main |
| category | String | Transport |
| description | String | Fuel reimbursement |
| amount | Number | 3500 |
| paymentStatus | String | Paid |
| receiptUrl | String | https://drive.google.com/... |

**Sample rows (4):**
```
EXP-ID-001 | EXP-001 | 2025-06-10 | Jodhpur Main | Transport      | Fuel reimbursement for delivery vans | 3500  | Paid    | 
EXP-ID-002 | EXP-002 | 2025-06-12 | Jaipur Hub   | Maintenance    | Generator servicing                  | 8200  | Pending | 
EXP-ID-003 | EXP-003 | 2025-06-14 | Pune Central | Office supplies| Stationery and printing              | 1200  | Paid    | 
EXP-ID-004 | EXP-004 | 2025-06-15 | Jodhpur Main | Utilities      | Electricity bill June 2025           | 15600 | Paid    | 
```

---

### Sheet 12 — `OperationsTasks`
**Purpose:** Task tracker for operations team

| Column | Type | Example |
|---|---|---|
| id | String | TSK-001 |
| title | String | Reconcile biometric records |
| description | String | Match manual vs biometric for June |
| status | String | Pending / In process / Complete |
| priority | String | High / Medium / Low |
| frequency | String | Daily / Weekly / Monthly |
| assignedTo | String | Priya Sharma |
| dueDate | String | 30 Jun 2025 |
| center | String | All |
| icon | String | 🔄 |

**Sample rows (5):**
```
TSK-001 | Reconcile biometric records  | Match manual vs biometric data for June 2025        | Pending    | High   | Monthly   | Priya Sharma | 30 Jun 2025 | All          | 🔄
TSK-002 | Review FM deployment plan    | Check FE deployment across all centers for July     | In process | Medium | Weekly    | Amit Verma   | 28 Jun 2025 | Jodhpur Main | 📋
TSK-003 | Update JL shift roster       | Update July shift schedule for all JL employees     | Complete   | Low    | Monthly   | Rohit Singh  | 25 Jun 2025 | All          | ✅
TSK-004 | Vendor bill reconciliation   | Match vendor invoices with payment receipts May 2025| Pending    | High   | Monthly   | Priya Sharma | 05 Jul 2025 | All          | 💳
TSK-005 | Center compliance audit      | Quarterly audit of Jodhpur and Jaipur centers       | Pending    | Medium | Quarterly | Amit Verma   | 15 Jul 2025 | Jaipur Hub   | 🏢
```

---

### Sheet 13 — `SupportRequests`
**Purpose:** All attendance complaints (FE + JL combined view)

| Column | Type | Example |
|---|---|---|
| id | String | SR-ID-001 |
| requestId | String | SR-001 |
| employeeId | String | FE1001 |
| employeeName | String | Ankit Sharma |
| type | String | FE / JL |
| center | String | Jodhpur Main |
| attendanceDate | String | 24 Jun 2025 |
| issue | String | Attendance not marked |
| status | String | Pending / In progress / Resolved |
| submittedOn | String | 25 Jun 2025 |
| remarks | String | (blank until resolved) |
| resolvedOn | String | (blank until resolved) |
| resolvedBy | String | (blank until resolved) |

**Sample rows (3):**
```
SR-ID-001 | SR-001 | FE1001 | Ankit Sharma | FE | Jodhpur Main | 24 Jun 2025 | Attendance not marked    | Pending    | 25 Jun 2025 |                      |             |
SR-ID-002 | SR-002 | JL1002 | Suresh Patel | JL | Jaipur Hub   | 23 Jun 2025 | Biometric mismatch       | In progress| 24 Jun 2025 |                      |             |
SR-ID-003 | SR-003 | FE1003 | Vikas Singh  | FE | Pune Central | 22 Jun 2025 | Manual not recorded      | Resolved   | 23 Jun 2025 | Record updated       | 23 Jun 2025 | Amit Verma
```

---

### Sheet 14 — `FESupportRequests`
**Purpose:** Attendance complaints specifically from Field Executives

**Columns:** `id, requestId, employeeId, employeeName, department, center, attendanceDate, issue, status, submittedOn, remarks, resolvedOn, resolvedBy`

**Sample rows (3):**
```
FE-SR-ID-001 | FE-SR-001 | FE1001 | Ankit Sharma | FM | Jodhpur Main | 24 Jun 2025 | Attendance not marked | Pending     | 25 Jun 2025 |                   |             |
FE-SR-ID-002 | FE-SR-002 | FE1002 | Neha Gupta   | LM | Jaipur Hub   | 23 Jun 2025 | Biometric mismatch    | In progress | 24 Jun 2025 |                   |             |
FE-SR-ID-003 | FE-SR-003 | FE1005 | Rohit Joshi  | FM | Jaipur Hub   | 20 Jun 2025 | Manual not recorded   | Resolved    | 21 Jun 2025 | Record corrected  | 21 Jun 2025 | Priya Sharma
```

---

### Sheet 15 — `JLSupportRequests`
**Purpose:** Attendance complaints specifically from Jumbo Loaders

**Columns:** `id, requestId, employeeId, employeeName, workerType, center, attendanceDate, issue, status, submittedOn, remarks, resolvedOn, resolvedBy`

**Sample rows (3):**
```
JL-SR-ID-001 | JL-SR-001 | JL1001 | Raju Meena    | Permanent | Jodhpur Main | 24 Jun 2025 | Biometric not captured  | Pending     | 25 Jun 2025 |                     |             |
JL-SR-ID-002 | JL-SR-002 | JL1002 | Suresh Patel  | Permanent | Jaipur Hub   | 23 Jun 2025 | Attendance not marked   | In progress | 24 Jun 2025 |                     |             |
JL-SR-ID-003 | JL-SR-003 | JL-ADH-JDP-001 | Extra Worker 1 | Ad-hoc | Jodhpur Main | 22 Jun 2025 | Manual entry missing | Resolved  | 22 Jun 2025 | Added manually | 22 Jun 2025 | Amit Verma
```

---

### Sheet 16 — `PublicLinks`
**Purpose:** Public form links for FE/JL complaint submission

| Column | Type | Example |
|---|---|---|
| id | String | LNK-001 |
| type | String | FE / JL |
| center | String | Jodhpur Main |
| url | String | https://... |
| enabled | String (true/false) | true |

**Sample rows (3):**
```
LNK-001 | FE | Jodhpur Main | https://yourdomain.example/support/fe/jodhpur-main | true
LNK-002 | JL | Jodhpur Main | https://yourdomain.example/support/jl/jodhpur-main | true
LNK-003 | FE | Jaipur Hub   | https://yourdomain.example/support/fe/jaipur-hub   | false
```

---

### Sheet 17 — `WorkspaceSettings`
**Purpose:** App-level configuration (key-value store)

| Column | Type | Example |
|---|---|---|
| key | String | name |
| value | String | Delhivery HR & Operations |

**Sample rows (6):**
```
name            | Delhivery HR & Operations
timezone        | Asia/Kolkata (IST)
dateFormat      | DD MMM YYYY
theme           | Light
formAccess_fe   | true
formAccess_jl   | true
```

---

### Sheet 18 — `AttendanceSettings`
**Purpose:** Attendance rule configuration (key-value store)

| Column | Type | Example |
|---|---|---|
| key | String | rememberCenters |
| value | String | true |

**Sample rows (3):**
```
rememberCenters  | true
requireBothMarks | true
allowAdhoc       | true
```

---

### Sheet 19 — `DashboardSummary`
**Purpose:** Pre-aggregated daily stats for dashboard (optional — app can compute live)

**Columns:** `date, total, present, mismatch, centers, manual, biometric`

**Sample rows (3):**
```
25 Jun 2025 | 48 | 36 | 4 | 4 | 30 | 28
24 Jun 2025 | 48 | 34 | 6 | 4 | 28 | 25
23 Jun 2025 | 48 | 38 | 2 | 4 | 32 | 30
```

---

### Sheet 20 — `DashboardCenters`
**Purpose:** Center-wise attendance count per day

**Columns:** `date, center, fe, jl, total`

**Sample rows (4):**
```
25 Jun 2025 | Jodhpur Main   | 8 | 6 | 14
25 Jun 2025 | Jaipur Hub     | 7 | 5 | 12
25 Jun 2025 | Pune Central   | 6 | 4 | 10
25 Jun 2025 | Udaipur Center | 5 | 3 | 8
```

---

### Sheet 21 — `DashboardChart`
**Purpose:** 7-day attendance trend for bar chart

**Columns:** `date, label, fe, jl`

**Sample rows (7):**
```
19 Jun 2025 | 19 Jun | 18 | 12
20 Jun 2025 | 20 Jun | 20 | 14
21 Jun 2025 | 21 Jun | 17 | 11
22 Jun 2025 | 22 Jun | 21 | 15
23 Jun 2025 | 23 Jun | 22 | 16
24 Jun 2025 | 24 Jun | 19 | 13
25 Jun 2025 | 25 Jun | 26 | 18
```

---

### Sheet 22 — `DashboardBilling`
**Purpose:** Monthly billing summary for dashboard

**Columns:** `month, defcom, vendor, other`

**Sample rows (3):**
```
2025-06 | 0 | 440500 | 28500
2025-05 | 0 | 310000 | 22000
2025-04 | 0 | 290000 | 18500
```

---

### Sheet 23 — `FieldReports`
**Purpose:** Field executive daily reports

| Column | Type | Example |
|---|---|---|
| id | String | RPT-ID-001 |
| reportId | String | RPT-001 |
| date | String | 25 Jun 2025 |
| center | String | Jodhpur Main |
| employeeId | String | FE1001 |
| employeeName | String | Ankit Sharma |
| category | String | Delivery / Pickup / Exception |
| details | String | Report details |
| status | String | Submitted / Reviewed / Closed |
| submittedOn | String | 25 Jun 2025 |

**Sample rows (3):**
```
RPT-ID-001 | RPT-001 | 25 Jun 2025 | Jodhpur Main | FE1001 | Ankit Sharma | Delivery   | 42 parcels delivered, 3 returned | Submitted | 25 Jun 2025
RPT-ID-002 | RPT-002 | 25 Jun 2025 | Jaipur Hub   | FE1002 | Neha Gupta   | Exception  | 2 parcels lost in transit        | Reviewed  | 25 Jun 2025
RPT-ID-003 | RPT-003 | 24 Jun 2025 | Pune Central | FE1003 | Vikas Singh  | Pickup     | 28 pickups completed             | Closed    | 24 Jun 2025
```

---

### Sheet 24 — `Inventory`
**Purpose:** Center-wise inventory tracking

| Column | Type | Example |
|---|---|---|
| id | String | INV-ID-001 |
| itemId | String | INV-001 |
| itemName | String | Hand Scanner |
| center | String | Jodhpur Main |
| category | String | Equipment |
| quantity | Number | 12 |
| unit | String | Pcs |
| lastUpdated | String | 25 Jun 2025 |
| status | String | Active |

**Sample rows (5):**
```
INV-ID-001 | INV-001 | Hand Scanner      | Jodhpur Main | Equipment    | 12 | Pcs  | 25 Jun 2025 | Active
INV-ID-002 | INV-002 | Delivery Bags     | Jaipur Hub   | Consumables  | 200| Pcs  | 24 Jun 2025 | Active
INV-ID-003 | INV-003 | Barcode Printer   | Pune Central | Equipment    | 3  | Pcs  | 23 Jun 2025 | Active
INV-ID-004 | INV-004 | Safety Vests      | Jodhpur Main | Uniform      | 50 | Pcs  | 22 Jun 2025 | Active
INV-ID-005 | INV-005 | Office Chair      | Jaipur Hub   | Furniture    | 8  | Pcs  | 20 Jun 2025 | Inactive
```

---

### PROMPT END

---

## Setup Steps (ChatGPT se script milne ke baad)

### Step 1 — Naya Google Sheet banao
1. [sheets.google.com](https://sheets.google.com) kholo
2. **+ Blank** click karo
3. Sheet ka naam do: `Delhivery HR & Operations DB`

### Step 2 — Apps Script kholo
1. Menu mein **Extensions → Apps Script** click karo
2. Jo code wahan already hai usse poora delete karo
3. ChatGPT se mila hua `createFullSpreadsheet()` function wala code paste karo
4. **Ctrl+S** se save karo (project name: `DelOpsBackend`)

### Step 3 — Script run karo
1. Function dropdown mein `createFullSpreadsheet` select karo
2. **Run (▶)** button dabao
3. Permissions maangega — **Allow** karo
4. ✅ Alert aane tak wait karo — sab sheets ban jayenge

### Step 4 — `code.gs` paste karo
1. Apps Script mein **+ (New file)** click karo
2. File name: `Code` (ya existing `Code.gs` replace karo)
3. `c:\Users\Rohit\Desktop\Ops-Admin-panel\code.gs` ka **poora content** paste karo
4. **Ctrl+S** save karo

### Step 5 — Deploy karo
1. Apps Script mein upar **Deploy → New deployment** click karo
2. Settings:
   - **Type:** Web app
   - **Execute as:** Me
   - **Who has access:** Anyone
3. **Deploy** click karo
4. **Authorization** maangega → Allow karo
5. **Deployment URL** copy karo — kuch aisa dikhega:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```

### Step 6 — `.env` update karo
Project folder mein `.env` file mein URL update karo:
```env
VITE_GSHEET_API_KEY=https://script.google.com/macros/s/YOUR_NEW_URL/exec
VITE_ADMIN_EMAIL=rohit.kumar214@delhivery.com
VITE_ADMIN_PASSWORD=Rohit@321
```

### Step 7 — Test karo
Browser mein ye URL open karo (apna URL daalo):
```
https://script.google.com/macros/s/YOUR_URL/exec?action=getUsers
```
Agar JSON response mein users data aaye → sab sahi hai ✅

---

## Important Notes

| Cheez | Value |
|---|---|
| Total Sheets | 24 |
| Total API Actions | 76 |
| Admin Email | rohit.kumar214@delhivery.com |
| Admin Password | Rohit@321 |
| Env Variable | `VITE_GSHEET_API_KEY` |
| Deploy Type | Web App — Anyone |
| Execute As | Me (account owner) |

### Common Errors aur Fix

| Error | Reason | Fix |
|---|---|---|
| `Script function not found: setupSheets` | Wrong function selected | Dropdown mein `createFullSpreadsheet` select karo |
| `You do not have permission` | Deployment nahi hua | New deployment banao, "Anyone" access do |
| `Bad response` frontend pe | Old deployment URL | Naya deployment banao, naya URL `.env` mein daalo |
| Data nahi aa raha | Sheet name galat | Sheet names exactly `SHEETS` object se match honge chahiye |
| `CORS error` | Direct fetch se | Sirf Apps Script Web App URL use karo, direct sheet URL nahi |

### Har baar code update karne pe
1. Apps Script mein code paste karo → Save
2. **Deploy → New deployment** (redeploy nahi, **NEW** deployment)
3. Naya URL copy karo → `.env` update karo
4. Frontend restart karo: `npm run dev`

---

## Sheet Names Quick Reference

```
Users               — Login accounts
Roles               — Role & permissions config
JLMaster            — JL employee records
JLAttendance        — JL daily attendance
FEMaster            — FE employee records
FEAttendance        — FE daily attendance
CenterDirectory     — Operations centers
ShiftTimings        — Shift configurations
Contacts            — Center contacts
VendorBills         — Vendor invoices
OtherExpenses       — Operational expenses
OperationsTasks     — Task tracker
SupportRequests     — All support tickets
FESupportRequests   — FE complaints only
JLSupportRequests   — JL complaints only
PublicLinks         — Public form URLs
WorkspaceSettings   — App configuration
AttendanceSettings  — Attendance rules
DashboardSummary    — Dashboard stats
DashboardCenters    — Center-wise counts
DashboardChart      — 7-day chart data
DashboardBilling    — Monthly billing totals
FieldReports        — FE daily reports
Inventory           — Center inventory
```
