# Claims Workbench API

Express demo backend using a JSON file as its datastore. It seeds 20,000 claims on first start, uses bcrypt password hashes, JWT authentication, and enforces roles on every protected endpoint.

## Run

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

The API starts on `http://localhost:4000`. Seeded credentials:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@abc-insurance.demo` | `Admin@123` |
| Adjuster | `adjuster@abc-insurance.demo` | `Adjuster@123` |
| Viewer | `viewer@abc-insurance.demo` | `Viewer@123` |

Send the returned login token in `Authorization: Bearer <token>`.

## Main endpoints

- `POST /auth/login`, `GET /auth/me`
- `GET /claims?page=1&pageSize=50&search=&status=&sortBy=&sortDirection=`
- `GET/PATCH/DELETE /claims/:claimId`; `POST /claims/:claimId/assign`
- `GET /claims/:claimId/documents`; `GET /documents/:documentId/stream`
- `GET/POST /documents/:documentId/comments`
- `POST /documents/:documentId/operations`; `GET /jobs/:jobId`

Place `sample-claim.pdf` in `uploads/` to enable streaming for the seeded document. JSON writes are serialized and committed by temporary-file rename so concurrent requests cannot leave a partial `db.json` file.
