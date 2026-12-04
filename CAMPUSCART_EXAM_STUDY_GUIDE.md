# CampusCart Exam Study Guide

This guide follows the exam rubric and the source code in this workspace. The rubric is the examiner's scoring guide; it is not a list of instructions to change the project. The report describes the submitted project, while the checked source code is the best evidence of what the implementation actually does.

## 1. The project in one minute

CampusCart is a student-to-student marketplace for RV University. A student can find a used campus item, ask about it, request to buy it, and meet the seller at a campus location. Sellers can publish and manage their own listings. The app uses React in the browser, an Express API in Node.js, MongoDB accessed through Mongoose, and JWT tokens to identify logged-in students.

**Problem:** General marketplaces are not designed around one campus, its student community, or convenient on-campus exchanges.

**Solution:** A campus-focused listing catalog with student-email checks, search and category filters, enquiries, purchase requests, seller approval, and activity history.

**User journey:** Open marketplace → search/filter → view details → register/login → enquire or request purchase → seller confirms or declines → check history.

## 2. Match your presentation to the rubric

The attached rubric allocates 15 marks to presentation, 10 to viva-voce, 15 to the project report, and 10 to write-up/documentation. For the top presentation band it asks for a clear explanation of the flow, features, UI, and logic with a proper demonstration. For viva it names React, Node.js, Express.js, MongoDB, REST APIs, GitHub, and deployment. For the report it names problem statement, design (ER/UI), methodology, and explanation. For documentation it asks for clear, concise application logic, components, and workflow.

### A short demonstration plan

1. Start on the marketplace. Explain the problem and show a category, search, availability filter, and sort choice.
2. Open a product. Point out price, condition, seller, location, and enquiries.
3. Sign in as a student, create a listing, and point out the form validation and pickup choices.
4. Explain enquiry versus purchase request: an enquiry records interest; purchase changes the listing to pending seller confirmation.
5. Show seller confirmation or decline, then the history page. Explain that the server checks identity and listing ownership.
6. Close with the stack and deployment: React/Vite frontend, Express API, MongoDB/Mongoose storage, and Vercel hosting.

Use prepared demo accounts/data if available. Do not seed a database during an exam demonstration unless you intend to replace its existing Users and Listings: the seeder deletes both collections first.

### Sample opening

“CampusCart is a campus-only marketplace concept for RV University students. It helps students pass on useful books, calculators, electronics, and lab items to other students. The main technical idea is a React frontend calling a protected Express REST API, which stores users and listings in MongoDB. I’ll demonstrate discovery, listing creation, and the seller-controlled purchase flow.”

## 3. Architecture: how a click reaches the database

```text
Browser UI (React page/component)
        ↓ calls
Service module (Axios)
        ↓ HTTP request, sometimes with Bearer JWT
Express route (URL + HTTP method)
        ↓ protect middleware for private routes
Controller (validation, permissions, business rules)
        ↓ Mongoose model
MongoDB (User and Listing documents)
        ↑ JSON response travels back to the UI
```

Example: clicking **Request Purchase** in `ProductDetails.jsx` calls `productService.purchaseProduct(id)`. The service posts to `/products/:id/purchase`. `productRoutes.js` requires `protect`. The middleware verifies the JWT and sets `req.user`. `productController.js` checks the listing and changes its status to `pending_confirmation`; Mongoose saves it. The controller returns JSON, and the page updates what the student sees.

## 4. Important terms, in plain language

| Term | Meaning in this project |
|---|---|
| Full stack | The user interface, server/API, and data store working together. |
| Frontend | The React pages and components running in the browser. |
| Backend | The Node.js/Express application that receives requests and applies rules. |
| Runtime | The environment that runs JavaScript; Node.js runs the server-side JavaScript. |
| Framework | A set of structure and tools; Express handles HTTP routes and middleware. |
| React component | A reusable UI building block, such as `ProductCard` or `Navbar`. |
| JSX | JavaScript syntax that describes React UI using HTML-like tags. |
| Props | Values passed from a parent component to a child component. |
| State | Data that can change and cause React to redraw a component. `useState` manages local state. |
| Effect | Work tied to rendering or changes, such as loading data when a page opens; `useEffect` does this. |
| Context | Shared React state available to many components; `AuthContext` shares login state. |
| Client-side routing | Showing different pages without a full browser reload; React Router handles it. |
| API | A defined way for one program to request data or an action from another. |
| REST | A common API style using URLs for resources and HTTP verbs such as GET, POST, PUT, DELETE. |
| Endpoint | One method and URL combination, such as `GET /api/products`. |
| Request/response | The browser sends a method, URL, headers, and optional body; the API returns a status and data. |
| JSON | A text format used for request and response data. |
| Middleware | A function in Express's request pipeline; it can check a token, parse a body, or handle errors. |
| Controller | Code that carries out an endpoint's work: validation, rules, data access, and response. |
| Database | Persistent structured storage; this project uses MongoDB. |
| Document | A MongoDB record, similar to a JSON object. |
| Schema/model | Mongoose's description of allowed fields and rules, plus a way to query the collection. |
| ODM | Object Document Mapper; Mongoose maps JavaScript objects to MongoDB documents. |
| ObjectId/reference | MongoDB's ID value; a listing's `seller` refers to a User document. |
| CRUD | Create, Read, Update, Delete. Listing endpoints implement these operations. |
| Authentication | Checking who a user is (login/token verification). |
| Authorization | Checking what that user may do (for example, edit only their own listing). |
| JWT | Signed token carrying an identity claim; sent as `Authorization: Bearer <token>`. It is signed, not encrypted. |
| Hash/salt | One-way password transformation; bcrypt uses a salt so stored passwords are not plain text in the database path. |
| Interceptor | Axios hook that can add a token to requests or react to error responses. |
| Environment variable | Configuration kept outside source code, such as database URL or JWT secret. |
| Build | Turning the source frontend into deployable static files. Vite performs this job. |
| Serverless function | A hosted function invoked for requests instead of one continuously running server process. |
| Deployment | Publishing the built app and API to a hosting service; this project configures Vercel. |
| CORS | Browser rule controlling which website origins may call an API. |
| Seed data | Example records inserted to make a demo database useful. |

## 5. How the folders fit together

### Root of the repository

- `package.json`: convenience scripts for building/running client and server packages.
- `README.md`: project overview, setup, advertised features, models, and endpoints. Check the actual code for final accuracy.
- `.env.example`: names and sample values for local configuration. Use a private, strong secret for a real deployment; never commit a real `.env`.
- `vercel.json`: build/output settings and rewrites for the API and browser-side routes.
- `api/index.js`: serverless entry point that exports the Express app.

### Frontend: `campuscart/client`

- `src/main.jsx`: creates the React root and renders `App`.
- `src/App.jsx`: wraps the UI in `AuthProvider`, sets routes, and places the shared navigation/footer around pages.
- `src/pages/`: screens: `Marketplace`, `ProductDetails`, `CreateListing`, `Login`, `Register`, and `HistoryDashboard`.
- `src/components/`: reusable UI such as `Navbar`, `ProductCard`, `SearchBar`, category filter, buttons, inputs, loading/error/empty states, and footer.
- `src/context/AuthContext.jsx`: shares current user, token, loading state, and login/register/logout functions.
- `src/services/api.js`: shared Axios client; adds the stored JWT to outgoing requests and clears stored credentials after a 401.
- `src/services/authService.js`: register/login/current-user/logout HTTP and browser-storage operations.
- `src/services/productService.js`: listing, enquiry, purchase, confirmation, history, update, and delete HTTP calls.
- `src/index.css`: global styles, color/type variables, responsive layouts, and component styling.
- `vite.config.js`: Vite development setup and local `/api` proxy to port 5000.
- `public/items/`: sample listing images served as static assets.

### Backend: `campuscart/server`

- `server.js`: creates Express, configures CORS/body parsing, database connection, health endpoint, route mounting, errors, and local listening.
- `config/db.js`: connects Mongoose to `MONGODB_URI` or the local default.
- `models/User.js`: user schema, bcrypt password hashing hook, and password comparison method.
- `models/Listing.js`: listing schema, validation, seller/buyer references, enquiries, status, timestamps, and a search index.
- `routes/authRoutes.js`, `routes/productRoutes.js`: map HTTP methods/paths to controllers and add `protect` to private routes.
- `controllers/authController.js`: registration, login, and current-user logic.
- `controllers/productController.js`: catalog, history, create/read/update/delete, enquiry, and purchase workflow logic.
- `middleware/authMiddleware.js`: verifies JWT and attaches the current user to the request.
- `middleware/errorMiddleware.js`: handles missing routes and converts common Mongoose errors to JSON responses.
- `config/demoStore.js`: sample users/listings used when MongoDB is disconnected.
- `seeders/seed.js`: fills a connected database with demo records; it first clears Users and Listings.
- `test_flow.js`: a script containing 14 API assertions; its existence alone does not prove those checks passed on this exact run.
- `inspect_db.js`: utility for inspecting a live local MongoDB database; it requires a working database connection.

## 6. Data design

### User

Main fields: `name`, `email`, `password`, `campus`, `role`, and automatic `createdAt`/`updatedAt` timestamps. The schema makes email unique and lowercase, and password is excluded from ordinary query results by default (`select: false`). In the connected MongoDB flow, a pre-save hook hashes a changed password with bcrypt. The `comparePassword` method compares a login attempt with that hash.

### Listing

Main fields: `title`, `description`, `price`, `category`, `condition`, `imageUrl`, `campus`, `seller`, optional `buyer`, `sellerConfirmed`, `enquiries`, `status`, and timestamps. Category, condition, and status use allowed-value lists. Seller and buyer are references to User IDs. Each enquiry is embedded in the listing with user identity and date.

### Relationship sketch

```text
User 1 ───── creates ───── many Listing documents (seller reference)
User 1 ───── may request ─ one/many listings (buyer reference on listing)
Listing 1 ── contains ──── many enquiry records
```

This is a practical ER-style view, not a separate SQL relational database. MongoDB stores documents; Mongoose references connect related documents when needed.

## 7. API map to know for the viva

All paths below begin with `/api`.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /health` | Public | Check that the API responds. |
| `POST /auth/register` | Public | Validate and create a student, then return a token. |
| `POST /auth/login` | Public | Check credentials, then return a token. |
| `GET /auth/me` | Protected | Return the profile identified by the token. |
| `GET /products` | Public | List items; supports `search` and `category` query values. |
| `GET /products/:id` | Public | Return one listing and seller/buyer details. |
| `GET /products/my/history` | Protected | Return selling, purchased, and enquired items for the signed-in user. |
| `POST /products` | Protected | Create a listing owned by the signed-in user. |
| `POST /products/:id/enquire` | Protected | Add the student's enquiry, with checks against self-enquiry/sold item. |
| `POST /products/:id/purchase` | Protected | Start the pending-confirmation step. |
| `POST /products/:id/confirm` | Protected, seller only | Mark the pending sale as sold. |
| `POST /products/:id/decline` | Protected, seller only | Decline and make the item available again. |
| `PUT /products/:id` | Protected, owner only | Update an owned listing. |
| `DELETE /products/:id` | Protected, owner only | Delete an owned listing. |

HTTP verbs: GET reads; POST creates or starts an action; PUT updates; DELETE removes. Common response codes in this project include 200 success, 201 created, 400 invalid request, 401 missing/invalid login, 403 logged in but not allowed, 404 missing item, and 500 unexpected server failure.

## 8. Authentication and purchase logic

### Login path

1. Register page checks required values and matching passwords; the backend also checks required values, minimum password length, and the `@rvu.edu.in` suffix.
2. The database user path hashes the password when saved. During login, the controller retrieves the hidden hash and calls bcrypt comparison.
3. The server signs a JWT containing the user ID, with a 30-day expiration.
4. The client stores the token and profile in `localStorage`; the Axios interceptor sends the token in a Bearer authorization header.
5. `protect` verifies the signature/expiry and looks up the user. It sets `req.user` so the controller can check identity and ownership.
6. `ProtectedRoute` hides private pages from logged-out users, but the API's `protect` middleware is the real security boundary. Browser checks alone are not security.

### Listing state path

```text
available ── student requests to buy ──> pending_confirmation
pending_confirmation ── seller confirms ──> sold
pending_confirmation ── seller declines ──> available
```

An enquiry is separate from a purchase request. It records interest and can be shown to the seller; it does not reserve or sell an item. The seller confirmation makes the final status change to sold.

## 9. Likely viva questions with clear answers

**What does React do here?** It builds the browser interface from components. Pages use state for changing data and effects for loading data; React Router selects the page for the current URL.

**What does Node.js do?** It runs JavaScript outside the browser. The Express API is a Node.js application.

**What does Express do?** It defines HTTP endpoints and middleware. A route selects a controller; middleware can parse requests, check authentication, and format errors.

**Why MongoDB and Mongoose?** MongoDB stores flexible JSON-like documents. Mongoose adds schemas, validation, models, and convenient database operations.

**What is the difference between authentication and authorization?** Authentication verifies the student identity. Authorization decides whether that identity may do the requested action, such as editing their own listing.

**Why JWT?** After successful login, the server signs a token. The client sends it with later requests, and protected middleware verifies it without asking the student to log in on each request.

**Is a JWT encrypted?** No. It is signed to detect tampering, but its contents should not be treated as secret. The app puts an ID claim in it.

**What is a REST API?** It exposes resources and actions through URL paths and HTTP methods. For example, `GET /api/products` reads listings and `POST /api/products` creates one.

**How do you prevent one student editing another student's listing?** The protected route supplies `req.user`; the controller compares that user's ID with the listing seller ID before update/delete. The database path also permits an admin in those checks.

**How does search work?** Marketplace state puts the search text in the URL query string. The service sends it to `GET /products`; the controller filters listings by matching terms. Category can be sent with it.

**Where does sorting happen?** In `Marketplace.jsx`, in the browser, after the listings arrive. Price and enquiry counts are sorted client-side. The README makes this distinction useful: sorting is a UI feature, not an API query described in the service.

**What happens when a buyer requests an item?** The API checks the item exists, is not the buyer's own, and is not already sold/requested. It sets `pending_confirmation`; the seller later confirms or declines.

**What is Vite?** The frontend development server and build tool. It serves the client during development and creates static production assets.

**What is Git/GitHub for?** Git records changes as commits and supports branches/merging. GitHub hosts a Git repository and collaboration tools. Vercel deploys this project; GitHub is version control, not the application database or API runtime.

**How is it deployed?** The root Vercel config builds the client into static output and rewrites browser routes to the app entry. `api/index.js` exports the Express app for serverless API handling. Production behavior depends on environment variables and database configuration.

**What would you improve next?** Use persistent storage for all deployments, keep production secrets outside source, add pagination and notifications, and expand automated checks around enquiry and purchase permissions.

## 10. Report-to-code checks worth knowing

These are preparation notes, not an instruction from the report to modify anything.

1. **Fallback storage:** the report says MongoDB provides persistence with a `demoStore.js` in-memory fallback. That is broadly accurate, but in-memory data is temporary and can reset between serverless invocations. It should be described as demo fallback, not durable storage.
2. **Fallback passwords:** the connected database registration flow uses bcrypt, but the no-database demo path in `authController.js` puts the raw password in `DEMO_USERS` and compares it directly. So say “bcrypt is used for MongoDB-backed accounts”; do not claim every fallback account is bcrypt-hashed.
3. **Email restriction:** report says registration checks `@rvu.edu.in`; source enforces this on both registration and login. It checks the suffix, not proof of ownership via email verification.
4. **Sort and availability:** README/report describe the filters correctly as UI behavior. In `Marketplace.jsx`, available-only filtering and sort run on the fetched array in the browser. The product API supports keyword and category filtering.
5. **Test evidence:** the report records 14/14 API checks and a successful Vite build. `test_flow.js` contains 14 assertions, but the file itself is not proof of a fresh successful run. Present those results as report-recorded unless you have the actual run output.
6. **Model documentation:** README's older Listing table lists only `available` and `sold`; the actual schema also has `pending_confirmation`, buyer, seller confirmation, and enquiries. The attached report reflects the fuller workflow.
7. **Image storage:** image uploads are resized in the browser to a JPEG data URL and put in the listing's `imageUrl` field. That is simple for a small demo, but larger deployment would typically use an image-storage service instead of storing Base64 in a database document.
8. **Seed command:** `seeders/seed.js` intentionally deletes all existing User and Listing documents before inserting examples. Be careful about running it against any database with data you need.

If asked about a limitation, be calm and specific: “The code includes a fallback for demonstration, but it is in-memory and not a substitute for persistent production storage.” This shows you understand the design and its boundary.

## 11. A focused revision sequence

1. Memorize the one-minute overview, problem, and user journey.
2. Draw the request path from React page → Axios service → Express route → middleware/controller → Mongoose → MongoDB.
3. Learn the User and Listing fields and the three listing statuses.
4. Rehearse login/JWT and the request-confirm/decline flow aloud.
5. Practice the six-step UI demonstration and point to where each feature lives.
6. Review the report-to-code checks above so your explanations match the repository.
7. Quiz yourself with the viva questions; answer each in two or three sentences and connect it to one project file or feature.

## 12. Files to open while studying

Start with `README.md`, then read `campuscart/client/src/App.jsx`, `campuscart/client/src/pages/Marketplace.jsx`, `campuscart/client/src/pages/ProductDetails.jsx`, `campuscart/client/src/context/AuthContext.jsx`, and `campuscart/client/src/services/api.js`. For backend, read `campuscart/server/server.js`, `campuscart/server/routes/productRoutes.js`, `campuscart/server/middleware/authMiddleware.js`, `campuscart/server/controllers/authController.js`, `campuscart/server/controllers/productController.js`, and both files under `campuscart/server/models/`. Finish with `api/index.js`, root `vercel.json`, and `campuscart/server/test_flow.js`.
