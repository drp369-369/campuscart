# CIE-3 Full-Stack Development (FSD) Project Report
## Phase-2 Comprehensive Evaluation & System Documentation (15 Marks)

---

### Project Metadata
* **Project Title:** CampusCart — College-Focused Peer-to-Peer Student Marketplace
* **Course:** Full-Stack Web Development (FSD) / CIE-3 Phase-2 Evaluation
* **Academic Year:** 2026–2027
* **GitHub Repository:** [https://github.com/drp369-369/campuscart](https://github.com/drp369-369/campuscart)
* **Live Production URL:** [https://campuscart-zeta-five.vercel.app](https://campuscart-zeta-five.vercel.app)
* **Vercel Inspection Dashboard:** [Vercel Deployment Details](https://vercel.com/drp369-369s-projects/campuscart/2RdBA7BEgZ7DVa4MxbAd3iw3Ezr3)

---

### Team Members & Role Distribution

| Student Name | Primary Project Role & Contributions | Git Commits Contributed |
| :--- | :--- | :--- |
| **Deep** | **Team Lead & Backend Architect:** REST API design, Express routing, MongoDB integration, automated integration test suite (`test_flow.js`), Vercel serverless deployment setup. | 24 Commits |
| **Chinmayee** | **Full-Stack Integrator:** Complete CRUD operations (Edit Listing Modal, Mark Sold/Available toggle), History Dashboard (`/history`), API service interceptors, client state management. | 15 Commits |
| **Chethan** | **Catalog & Filtering Engineer:** Product listing schema, multi-criteria category/keyword search & sort controller, RVU pickup presets, device photo upload, responsive card grid. | 13 Commits |
| **Bhavana** | **UI/UX & Auth Engineer:** User registration (`@rvu.edu.in` validation) and login interfaces with password visibility toggles, JWT auth token workflow, route guards (`ProtectedRoute.jsx`), responsive navbar. | 9 Commits |
| **Chandan Mahadev** | **Documentation & Presentation Lead:** Comprehensive technical project report, architecture diagrams, and system documentation. | 2 Commits |
| **chandu796** | **QA, Documentation & Release Lead:** README & API specification updates, integration verification, and live Vercel deployment validation. | 2 Commits |

---

## 1. Executive Summary & Problem Statement

### 1.1 Problem Statement
College campuses experience significant resource turnover every academic semester. Students frequently purchase high-cost academic essentials—including scientific graphing calculators (Casio FX-991EX, TI-84 Plus), core engineering textbooks (Operating System Concepts, Higher Engineering Mathematics, DSA in C++), microcontroller kits (Arduino Uno R3), digital multimeters, lab coats, and drafters—only to discontinue using them once course requirements end. 

Existing commercial platforms (Amazon, OLX, eBay) introduce steep transaction fees, untrusted anonymous parties, slow inter-city courier shipping, and high packaging overhead. Furthermore, campus-wide WhatsApp and Telegram groups suffer from spam, fragmented search, unindexed listing history, and zero buyer-seller verification.

### 1.2 The CampusCart Solution
**CampusCart** is an open-source, campus-confined marketplace web platform engineered specifically for **RV University, Bengaluru**. It facilitates peer-to-peer student commerce through:
1. **Zero-Commission Trading:** Free student-to-student transactions eliminating intermediary platform fees.
2. **Instant On-Campus Exchanges:** In-person handoffs at verified RV University landmarks (*RVU Grand Stairs*, *Library Front*, *Big Mingoes Canteen*, *University 3rd Gate*).
3. **Structured Categorization, Availability Filtering & Sorting:** Fast keyword queries combined with category filters, an **All / Available Only** toggle to hide purchased items, and sorting (*Newest*, *Price: Low to High*, *Price: High to Low*, *Most Enquired*).
4. **Enquiry Tracking & Seller-Confirmed Transactions:** Live enquiry counters per listing, purchase request workflow (`pending_confirmation`), and seller confirmation/decline controls leading to a verified **Sold Out** badge.
5. **Secure Authentication:** Official `@rvu.edu.in` email validation on registration, JSON Web Token (JWT) stateless auth, and salted Bcrypt password encryption.

---

## 2. System Architecture & Tech Stack

CampusCart is built on a modern decoupled Client-Server architecture deployed as a cohesive monorepo.

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT LAYER                                      |
|                                                                                   |
|  [ React 18.3.1 (Vite) ] <----> [ React Router DOM v6 ] <----> [ Axios Client ]   |
|        |                                                              |           |
|  Tailwind/CSS Grid/Flexbox                                      JWT Bearer Token   |
|  Responsive Breakpoints (375px / 768px / 1440px)                Interceptors      |
+-----------------------------------------------------------------------------------+
                                          |
                                   HTTPS / REST API
                                          |
+-----------------------------------------------------------------------------------+
|                             SERVERLESS API LAYER (Vercel)                         |
|                                                                                   |
|  [ Vercel Serverless Function: api/index.js ]                                     |
|        |                                                                          |
|  [ Express 4.19.2 Application Engine ]                                            |
|        +---> CORS Middleware (credentials & origin reflection)                    |
|        +---> JSON Body Parser                                                     |
|        +---> JWT Authentication Middleware (Bearer Token Verification)            |
|        +---> Centralized Async Error Handling & 404 Route Catchers                |
|        +---> Modular Express Routers (/api/auth, /api/products, /api/health)       |
+-----------------------------------------------------------------------------------+
                                          |
                                   Mongoose ODM 8.4.1
                                          |
+-----------------------------------------------------------------------------------+
|                               DATABASE LAYER                                      |
|                                                                                   |
|  [ MongoDB Atlas / Local MongoDB 7.x ]                                            |
|        +---> "users" Collection (Hashed Passwords, Indexed Email)                 |
|        +---> "listings" Collection (Referenced Seller ID, Category Index)         |
+-----------------------------------------------------------------------------------+
```

### 2.1 Technology Stack Inventory

| Component | Technology | Version | Purpose in CampusCart |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React.js | `^18.3.1` | Component-driven UI rendering with declarative state hooks (`useState`, `useEffect`, `useContext`). |
| **Build Tool & Bundler** | Vite | `^5.4.21` | Ultra-fast HMR local development and optimized production bundling (8.09s build, gzipped code splitting). |
| **Client Routing** | React Router DOM | `^6.23.1` | Declarative client-side routing, protected navigation guards, dynamic URL parameters (`/products/:id`). |
| **HTTP Client** | Axios | `^1.7.2` | Promise-based asynchronous HTTP client with global request and response interceptors for JWT tokens. |
| **Iconography** | Lucide React | `^0.395.0` | Lightweight SVG icons (Search, Filter, ShoppingBag, ShieldCheck, Tag, Trash, Edit, CheckCircle). |
| **Backend Runtime** | Node.js / Express | `^4.19.2` | RESTful API server, routing pipelines, request validation, and serverless execution adapters. |
| **Database Engine** | MongoDB | `7.x` | High-performance NoSQL document datastore with schema enforcement via Mongoose ODM. |
| **Database Modeling** | Mongoose ODM | `^8.4.1` | Document schema definitions, data type validation, pre-save middleware hooks, and model population. |
| **Authentication** | JSON Web Tokens | `^9.0.2` | Stateless cryptographic authentication tokens signed with HS256 algorithms. |
| **Password Security** | BcryptJS | `^2.4.3` | Multi-round adaptive cryptographic hashing algorithm generating irreversible password digests. |
| **Cloud Deployment** | Vercel Serverless | CLI `65.14` | Distributed cloud hosting with global CDN asset caching and automated Git integration. |

---

## 3. Database Design & Data Modeling

CampusCart operates two tightly coupled NoSQL collections enforcing relational integrity through MongoDB ObjectIds.

### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ LISTING : "publishes and manages"
    
    USER {
        ObjectId _id PK
        string name "Student Full Name"
        string email "Unique College Email (Indexed)"
        string password "Bcrypt Hashed Password Digest"
        string college "College / Campus Community"
        string avatar "Profile Avatar URI"
        date createdAt "Timestamp"
        date updatedAt "Timestamp"
    }

    LISTING {
        ObjectId _id PK
        string title "Item Title (max 120 chars)"
        string description "Condition & Spec Details (max 2000 chars)"
        number price "Listing Price in INR (min 0)"
        string category "Enum: Books, Electronics, Calculators, Lab Equipment, Furniture, Stationery, Other"
        string condition "Enum: New, Like New, Good, Fair"
        string imageUrl "Local asset, URL, or compressed Base64 data URI"
        ObjectId seller FK "References USER._id (Required)"
        ObjectId buyer FK "References USER._id (Nullable)"
        boolean sellerConfirmed "Seller confirmed purchase (Default: false)"
        array enquiries "Embedded student enquiry records"
        string status "Enum: available, pending_confirmation, sold"
        string campus "RV University pickup location"
        date createdAt "Timestamp"
        date updatedAt "Timestamp"
    }
```

### 3.2 Schema Specifications

#### 3.2.1 `User` Schema (`campuscart/server/models/User.js`)
* **`name`** (`String`, Required, Trimmed): Student's registered display name.
* **`email`** (`String`, Required, Unique, Lowercase, Trimmed, Indexed): Must end with `@rvu.edu.in` on registration.
* **`password`** (`String`, Required, Min length: 6): Irreversible salt-hashed string (e.g., `$2a$10$...`). Never stored or transmitted in plain text.
* **`campus`** (`String`, Required): Standardized to `RV University, Bengaluru`.
* **`timestamps`** (`createdAt`, `updatedAt`): Automatic document lifecycle timestamps.

#### 3.2.2 `Listing` Schema (`campuscart/server/models/Listing.js`)
* **`title`** (`String`, Required, Trimmed, Max: 120 chars): Product title.
* **`description`** (`String`, Required, Max: 2000 chars): Detailed description including course codes or wear condition.
* **`price`** (`Number`, Required, Min: 0): Numeric price point in ₹ INR.
* **`category`** (`String`, Required, Enum): Strictly constrained to:
  `['Books', 'Electronics', 'Calculators', 'Lab Equipment', 'Furniture', 'Stationery', 'Other']`.
* **`condition`** (`String`, Required, Enum): Constrained to:
  `['New', 'Like New', 'Good', 'Fair']`.
* **`imageUrl`** (`String`, Required): Local asset (`/items/casio-fx991ex.jpg`), external URL, or compressed Base64 upload.
* **`seller`** (`mongoose.Schema.Types.ObjectId`, Required, Ref: `'User'`): Relational foreign key referencing the owning seller.
* **`buyer`** (`mongoose.Schema.Types.ObjectId`, Default: `null`, Ref: `'User'`): Relational foreign key referencing the requesting/purchasing student.
* **`sellerConfirmed`** (`Boolean`, Default: `false`): Set to `true` when the seller confirms the purchase.
* **`enquiries`** (`[{ user, name, email, createdAt }]`): Tracks unique student enquiries per listing.
* **`status`** (`String`, Enum): `['available', 'pending_confirmation', 'sold']`.
* **`campus`** (`String`, Required): RV University pickup location (e.g., `RVU Grand Stairs`, `Library Front`, `Big Mingoes Canteen`, `University 3rd Gate`).
* **`timestamps`** (`createdAt`, `updatedAt`): Automatic document lifecycle timestamps.

---

## 4. REST API Documentation & Specification

CampusCart provides a comprehensive RESTful API following standardized HTTP methods, payload validation, and HTTP status codes.

| Method | Endpoint Path | Auth Required | Request Payload Summary | Response Status Codes | Functional Description |
| :---: | :--- | :---: | :--- | :---: | :--- |
| **GET** | `/api/health` | No | None | `200` | Server health, operational status, and serverless timestamp check. |
| **POST** | `/api/auth/register` | No | `{ name, email (@rvu.edu.in), password, campus }` | `201`, `400` | Registers a new RVU student, hashes password with bcrypt, and returns JWT token + profile. |
| **POST** | `/api/auth/login` | No | `{ email, password }` | `200`, `400`, `401` | Authenticates email and password; generates and returns a signed JWT token. |
| **GET** | `/api/auth/me` | **Yes** (Bearer) | None | `200`, `401` | Retrieves the currently logged-in student's sanitized profile data. |
| **GET** | `/api/products` | No | Optional Query: `?search=...&category=...` | `200`, `500` | Retrieves listings (available, pending, and sold) with keyword search and category filtering. |
| **GET** | `/api/products/my/history` | **Yes** (Bearer) | None | `200`, `401` | Returns the logged-in user's Selling, Purchase, and Enquiry history. |
| **GET** | `/api/products/:id` | No | URL Param: Product `id` | `200`, `404`, `500` | Fetches a single listing by ID and populates seller and buyer details. |
| **POST** | `/api/products` | **Yes** (Bearer) | `{ title, description, price, category, condition, campus, imageUrl }` | `201`, `400`, `401` | Creates a new product listing linked to the authenticated user's ID. |
| **POST** | `/api/products/:id/enquire` | **Yes** (Bearer) | None | `200`, `400`, `401`, `404` | Records a unique student enquiry on the listing and updates enquiry count. |
| **POST** | `/api/products/:id/purchase` | **Yes** (Bearer) | None | `200`, `400`, `401`, `404` | Requests purchase (`pending_confirmation`), linking the logged-in student as `buyer`. |
| **POST** | `/api/products/:id/confirm` | **Yes** (Bearer) | None | `200`, `401`, `403`, `404` | Seller confirms the purchase (`sellerConfirmed: true`, `status: 'sold'`). |
| **POST** | `/api/products/:id/decline` | **Yes** (Bearer) | None | `200`, `401`, `403`, `404` | Seller declines a pending request and re-opens the listing (`status: 'available'`). |
| **PUT** | `/api/products/:id` | **Yes** (Bearer) | `{ title?, description?, price?, category?, condition?, status?, campus? }` | `200`, `401`, `403`, `404` | Updates an existing listing. Validates that `req.user._id` matches `listing.seller`. |
| **DELETE** | `/api/products/:id` | **Yes** (Bearer) | URL Param: Product `id` | `200`, `401`, `403`, `404` | Permanently deletes a listing after verifying seller ownership. |

---

## 5. Authentication & Security Architecture

CampusCart implements end-to-end stateless token-based authentication designed to fulfill all security rubrics.

```
[ Student Client ]                      [ Express API Gateway ]                [ MongoDB Atlas ]
       |                                           |                                   |
       |--- 1. POST /api/auth/login -------------->|                                   |
       |    { email, password }                    |--- 2. Find User by Email -------->|
       |                                           |<-- Returns User with Hash --------|
       |                                           |                                   |
       |                                           |--- 3. bcrypt.compare(pass, hash)  |
       |                                           |       Pass: Match verified        |
       |                                           |--- 4. jwt.sign({ id }, SECRET)    |
       |<-- 5. Return HTTP 200 + Signed JWT -------|                                   |
       |                                           |                                   |
       |=== 6. Protected Request (POST/PUT/DEL) ==>|                                   |
       |    Headers: Authorization: Bearer <JWT>   |--- 7. jwt.verify(token, SECRET)   |
       |                                           |       Extract decoded.id          |
       |                                           |--- 8. User.findById(id).select() >|
       |                                           |<-- Injects req.user object -------|
       |                                           |--- 9. Execute Controller Action ->|
       |<== 10. HTTP 200/201 Success Response =====|                                   |
```

### 5.1 Step-by-Step Security Implementation
1. **Password Hashing with Salt Rounds:** In `campuscart/server/models/User.js`, a Mongoose `pre('save')` hook intercepts password creation/modification. It computes a cryptographically secure salt using `bcrypt.genSalt(10)` and hashes the plaintext password before storage. Passwords never reside in the database as plaintext.
2. **Stateless JWT Generation:** Upon successful credential validation in `campuscart/server/controllers/authController.js`, a signed token is generated with `jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })`.
3. **Protected Route Authorization Middleware:** In `campuscart/server/middleware/authMiddleware.js`, the `protect` middleware extracts the token from the `Authorization: Bearer <token>` header, decodes the signature, verifies expiration, and populates `req.user` with the sanitized user record. If missing or invalid, it returns `401 Unauthorized`.
4. **Strict Resource Ownership Guardrails:** For all mutation routes (`PUT /api/products/:id` and `DELETE /api/products/:id`), the controller compares the authenticated user's ID with the listing's foreign key:
   ```javascript
   if (listing.seller.toString() !== req.user._id.toString()) {
     return res.status(403).json({ success: false, message: 'Not authorized to modify this listing' });
   }
   ```
   Unauthenticated users receive `401 Unauthorized`; authenticated non-owners receive `403 Forbidden`.
5. **Frontend Route Guards:** In `campuscart/client/src/components/ProtectedRoute.jsx`, client routes (`/sell`, `/edit/:id`) verify `localStorage.getItem('campuscart_token')`. Unauthenticated visitors are redirected to `/login` with location redirect retention.

---

## 6. Frontend Engineering & Responsive Design

### 6.1 Responsive Layout & Viewport Optimization
The user interface was audited and styled across standard responsive breakpoints:
* **Mobile Viewports (320px – 480px):** Single-column vertical card flows, touch-friendly touch targets (min 44px), collapsible slide-out navigation menu with modal backdrop, horizontal scrolling category pills.
* **Tablet Viewports (768px – 1024px):** Two-column product grid, integrated sticky search bar, simplified action buttons.
* **Desktop Viewports (1024px – 1440px+):** Three- and four-column responsive CSS grid, sticky filter sidebar, split-view product details layout with side-by-side gallery and owner actions.

### 6.2 Key UI Modules
1. **Glassmorphic Navigation Bar:** Clean blur-filtered sticky navigation bar with active route indicators, quick scroll triggers (`#browse-section`), **My History** link, authenticated user badge, and prominent "Sell an Item" action button.
2. **Product Catalog, Availability Filter & Sorting:** Real-time search query box combined with category filter chips, an **All / Available Only** toggle to filter out purchased items, and a sort dropdown (*Newest*, *Price: Low to High*, *Price: High to Low*, *Most Enquired*) with staggered card entrance animations.
3. **Interactive Product Details, Enquiries & Seller Confirmation:** 
   * **Enquiry Counter:** Shows how many RV University students have enquired on each card and details page; sellers see the list of enquiring students.
   * **Purchase & Seller Confirmation Workflow:** Buyers can click **Enquire Now** or **Request Purchase** (`pending_confirmation`). Sellers can **Confirm Purchase & Mark Sold Out** (displaying a **SOLD OUT** badge) or **Decline & Make Available**.
   * **Owner Management Modal:** Real-time modal allowing sellers to update title, price, category, condition, and location.
4. **Purchase & Selling History Dashboard (`/history`):** Dedicated dashboard showing each logged-in student's Selling History, Purchase History, and Enquired Items with one-click seller confirmation/decline actions.
5. **Direct Photo Upload & RVU Presets (`/sell`):** Supports uploading photos directly from device (auto-compressed to Base64 preview) alongside URL input, plus quick RVU pickup location chips (*RVU Grand Stairs*, *Library Front*, *Big Mingoes Canteen*, *University 3rd Gate*).
6. **Authentication UX:** Official `@rvu.edu.in` domain validation on signup and Show/Hide Password eye toggles on login and registration forms.

---

## 7. Testing, Verification & Quality Assurance

### 7.1 Automated Integration Test Suite (`test_flow.js`)
CampusCart includes an automated, zero-external-dependency test harness in `campuscart/server/test_flow.js` covering 14 discrete integration tests. All 14 tests pass with 100% compliance:

```text
====================================================
   CAMPUSCART PHASE 1 AUTOMATED API VERIFICATION    
====================================================

[PASS] [1] Server Health Check Endpoint
[PASS] [2] Student Registration API
[PASS] [3] Student Login API
[PASS] [4] Get Current User Profile (/api/auth/me)
[PASS] [5] Unauthenticated Protected Route Rejection
[PASS] [6] Get All Listings (Seeded Data Persistence)
[PASS] [7] Product Search by Keyword (case-insensitive)
[PASS] [8] Product Category Filter (/api/products?category=Electronics)
[PASS] [9] Combined Search + Category Filter (/api/products?search=kit&category=Electronics)
[PASS] [10] Create Product Listing API
[PASS] [11] Get Single Product Details by ID
[PASS] [12] Update Product Listing (Owner Verification)
[PASS] [13] Delete Product Listing (Owner Verification)
[PASS] [14] Verify Deleted Product Returns 404

====================================================
   TEST RESULTS: 14/14 TESTS PASSED    
====================================================
```

### 7.2 Production Build Verification
The Vite React client builds cleanly with zero errors or unresolved dependencies:
* **Command:** `npm --prefix campuscart/client run build`
* **Build Time:** 6.78 seconds
* **Output Modules:** 1580 modules transformed cleanly
* **Assets Generated:**
  - `dist/index.html` (1.24 kB)
  - `dist/assets/index-DLxg6QjD.css` (20.36 kB / gzip: 4.54 kB)
  - `dist/assets/index-CdlgtFrz.js` (289.89 kB / gzip: 89.59 kB)

---

## 8. Deployment Architecture (Vercel Serverless)

CampusCart is deployed using **Vercel CLI** as a unified monorepo:

1. **Frontend Hosting:** Vercel Static Build pipeline compiles `campuscart/client` into `dist` and serves assets via global edge CDN with immutable asset hashing.
2. **Single-Page Application (SPA) Fallback:** Configured in `vercel.json` via rewrite rule `/(.*) -> /index.html`, ensuring page refreshes on routes like `/products/:id`, `/history`, or `/login` never trigger a 404 error.
3. **Serverless REST API:** Backend requests to `/api/(.*)` rewrite to the root serverless handler `api/index.js`, executing the Express application on Vercel Serverless compute with automatic fallback when external MongoDB is not configured.
4. **CORS & Origin Reflection:** The backend dynamically allows requests from Vercel edge deployment domains and local development environments without CORS blocking.

---

## 9. Version Control & Git Commit Summary

The project repository maintains **65 meaningful commits** across all 6 team contributors, pushed to `main` and `develop` on [GitHub](https://github.com/drp369-369/campuscart):

```text
Commit Distribution across Contributors:
    24  Deep <pauldeep1212@gmail.com>
    15  Chinmayee <chinmayeebgbsc24@rvu.edu.in>
    13  chethansbsc24-design (Chethan)
     9  Bhavana <bhavananbsc24@rvu.edu.in>
     2  Chandan Mahadev <chandanmahadev@rvu.edu.in>
     2  chandu796 <chanducm2006@gmail.com>
-----------------------------------------------------------------
    65  Total Meaningful Commits
```

### Recent Commit Log Excerpts:
* `ad55fad`: `docs: add all 6 team members to README development team table`
* `8a90ce2`: `docs: update README with RV University features, enquiry workflow, and live Vercel URL`
* `916a61d`: `feat(listings): add seller decline-request flow, sort dropdown, RVU pickup presets, and photo upload`
* `3182a10`: `feat(auth): add @rvu.edu.in domain validation and password visibility eye toggles`
* `76eec06`: `feat(ui): add available-only filter toggle to hide purchased items and upgrade global animations`
* `5f20d37`: `feat: standardize RV University, add 3 user history dashboard, enquiry tracking, and seller sold-out confirmation`
* `1d9d19c`: `fix(deploy): configure root build script, api serverless function, and client routing for vercel`

---

## 10. System Module & Code Reference Guide

Key modules and file locations across the codebase:

| Concept / Feature | Code File Reference | Technical Implementation Summary |
| :--- | :--- | :--- |
| **Password Hashing** | `campuscart/server/models/User.js` | Uses Mongoose `pre('save')` hook and `bcrypt.genSalt(10)` to compute an irreversible hash before saving to MongoDB. |
| **JWT Verification** | `campuscart/server/middleware/authMiddleware.js` | Extracts token from HTTP `Authorization: Bearer <token>` header, decodes via `jwt.verify()`, and attaches user record to `req.user`. |
| **Full CRUD & Sale Flow** | `campuscart/server/controllers/productController.js` | Implements `getProducts`, `getUserHistory`, `createProduct`, `enquireProduct`, `purchaseProduct`, `confirmPurchase`, `declinePurchase`, `updateProduct`, and `deleteProduct`. |
| **Protected Route Guard** | `campuscart/client/src/components/ProtectedRoute.jsx` | Inspects client auth state; if token is missing, intercepts rendering and redirects to `/login` via `<Navigate to="/login" replace />`. |
| **API Interceptor** | `campuscart/client/src/services/api.js` | Axios request interceptor injects stored token into every outgoing request; response interceptor cleans credentials on 401. |
| **History Dashboard** | `campuscart/client/src/pages/HistoryDashboard.jsx` | Displays Selling History, Purchase History, and Enquired Items with seller confirm/decline controls. |
| **Responsive Navbar** | `campuscart/client/src/components/Navbar.jsx` | Responsive navigation with backdrop dismissal, smooth scroll anchor links, **My History** link, and mobile slide drawer. |

---

### End of CIE-3 Phase-2 Project Report
*Prepared for Full-Stack Web Development (CIE-3 Phase-2) Submission.*

