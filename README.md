# Day 6 - NestJS + MongoDB Advanced

This project implements advanced MongoDB features with NestJS including case-insensitive email uniqueness, advanced query operators, projection presets, cursor pagination, text search, bulk operations, and aggregation pipelines.

## Features Implemented

### 1. Case-Insensitive Email Uniqueness ✅
- **`emailLower`** field automatically populated via pre-save hook
- Unique index on `emailLower` ensures case-insensitive uniqueness
- Duplicate emails (different cases) return **409 Conflict**
- Migration script: `npm run backfill-emailLower`

### 2. Query Operators v2 ✅
Advanced query operators supported in `GET /users`:
- **`ageIn`**: e.g., `ageIn=20,25,30` → `$in` operator
- **`ageNin`**: e.g., `ageNin=30,40` → `$nin` operator
- **`nameRegex`**: e.g., `nameRegex=^sa.*` → `$regex` operator
- **`hasPhone`**: e.g., `hasPhone=true` → `$exists` operator
- ValidationPipe blocks invalid parameters

### 3. Projection Presets & Safe Fields ✅
Field projection via `fields` query parameter:
- **`basic`**: Minimal fields (name, email, age, createdAt)
- **`admin`**: All fields including audit fields
- **`custom:field1,field2`**: Custom field selection
- Default: Hides `__v`, `isDeleted`, `deletedAt`
- Whitelist validation blocks unauthorized fields → **400 Bad Request**

### 4. Reusable Pagination Utility ✅
Generic `paginate<T>()` utility in `common/utils/paginate.util.ts`:
```typescript
{
  items: [...],
  meta: {
    total: 100,
    page: 1,
    pageSize: 10,
    totalPages: 10
  }
}
```

### 5. Soft-Delete Audit Fields ✅
Enhanced soft-delete with audit tracking:
- **Fields**: `deletedBy`, `deleteReason`, `deletedAt`, `isDeleted`
- **DELETE** `/users/:id` - Soft delete with audit
- **POST** `/users/:id/restore` - Restore deleted users
- Default queries filter `isDeleted: false`
- Use `includeDeleted=true` to include deleted records

### 6. Global Index Ensure Script ✅
Run: `npm run ensure-indexes`
- Ensures **emailLower unique** index
- Creates **text index** on name and email (weighted: name=3, email=1)
- Creates **compound index** on `{age: 1, createdAt: -1}`
- Creates **isDeleted** index for soft-delete queries
- Logs index creation/verification status

### 7. Cursor Pagination Endpoint ✅
**GET** `/users/cursor?limit=20&after=<ObjectId>`
- Forward cursor pagination using `_id`
- Response:
```json
{
  "items": [...],
  "pageInfo": {
    "endCursor": "507f1f77bcf86cd799439011",
    "hasNextPage": true
  }
}
```

### 8. Text Search with Score ✅
**GET** `/users/search?q=keyword&limit=20`
- Uses MongoDB `$text` search
- Returns results sorted by relevance score (descending)
- Includes score in projection: `{ score: { $meta: 'textScore' } }`
- Requires text index (created by ensure-indexes script)

### 9. Bulk Upsert via bulkWrite ✅
**POST** `/users/bulk-upsert`
```json
{
  "users": [
    { "email": "user@example.com", "name": "User", "age": 25 },
    ...
  ]
}
```
- Deduplicates input by `emailLower`
- Uses `bulkWrite` with `upsert: true`
- Idempotent operation
- Response:
```json
{
  "matched": 5,
  "modified": 3,
  "upserted": 2,
  "errors": []
}
```

### 10. Stats Aggregation (Facet) ✅
**GET** `/users/stats`
- Uses `$facet` for multiple aggregations in one query
- Returns:
```json
{
  "summary": [{
    "total": 100,
    "avgAge": 32.5,
    "minAge": 18,
    "maxAge": 65
  }],
  "byAgeRange": [
    { "_id": 18, "count": 15 },
    { "_id": 25, "count": 30 },
    ...
  ],
  "byCreatedMonth": [
    { "_id": "2025-01", "count": 20 },
    { "_id": "2025-02", "count": 25 },
    ...
  ]
}
```
- Age ranges: 0-18, 18-25, 25-35, 35-50, 50-120, Others
- Handles empty collections gracefully

## Installation

```bash
npm install
```

## Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update MongoDB URI in `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/nestjs-day6
PORT=3000
```

## Database Setup

1. **Ensure Indexes** (run once after deployment):
```bash
npm run ensure-indexes
```

2. **Backfill emailLower** (run once for existing data):
```bash
npm run backfill-emailLower
```

## Running the App

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

## API Endpoints

### User CRUD
- **POST** `/users` - Create user
- **GET** `/users` - List users with pagination and filters
- **GET** `/users/:id` - Get user by ID
- **PATCH** `/users/:id` - Update user
- **DELETE** `/users/:id` - Soft delete user
- **POST** `/users/:id/restore` - Restore deleted user
- **DELETE** `/users/:id/hard` - Hard delete (testing only)

### Advanced Queries
- **GET** `/users?ageIn=20,25&nameRegex=^john&hasPhone=true`
- **GET** `/users?fields=basic`
- **GET** `/users?fields=admin`
- **GET** `/users?fields=custom:name,email,age`
- **GET** `/users?page=2&pageSize=20&sort=-createdAt,name`
- **GET** `/users?includeDeleted=true`

### Special Endpoints
- **GET** `/users/cursor?limit=20&after=507f1f77bcf86cd799439011`
- **GET** `/users/search?q=john&limit=20`
- **GET** `/users/stats`
- **POST** `/users/bulk-upsert`

## Project Structure

```
src/
├── common/
│   └── utils/
│       └── paginate.util.ts         # Generic pagination utility
├── users/
│   ├── constants/
│   │   └── field-whitelist.ts       # Field whitelist & presets
│   ├── dto/
│   │   └── user.dto.ts              # DTOs for all operations
│   ├── schemas/
│   │   └── user.schema.ts           # User schema with hooks
│   ├── users.controller.ts          # All endpoints
│   ├── users.service.ts             # Business logic
│   └── users.module.ts              # Module configuration
├── app.module.ts                     # App configuration
└── main.ts                          # Bootstrap with ValidationPipe

scripts/
├── ensure-indexes.ts                # Index creation script
└── backfill-emailLower.ts          # Data migration script
```

## Testing Examples

### 1. Case-Insensitive Email Uniqueness
```bash
# Create user
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com","age":30}'

# Try with different case - should fail with 409
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"JOHN@EXAMPLE.COM","age":30}'
```

### 2. Query Operators
```bash
# $in operator
curl "http://localhost:3000/users?ageIn=20,25,30"

# $regex operator
curl "http://localhost:3000/users?nameRegex=^jo"

# $exists operator
curl "http://localhost:3000/users?hasPhone=true"

# Combined
curl "http://localhost:3000/users?ageIn=20,30&nameRegex=^sa&hasPhone=false"
```

### 3. Projection Presets
```bash
# Basic preset
curl "http://localhost:3000/users?fields=basic"

# Admin preset
curl "http://localhost:3000/users?fields=admin"

# Custom fields
curl "http://localhost:3000/users?fields=custom:name,email,age"

# Invalid field - should fail with 400
curl "http://localhost:3000/users?fields=custom:password"
```

### 4. Soft-Delete with Audit
```bash
# Soft delete
curl -X DELETE http://localhost:3000/users/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -d '{"deletedBy":"admin","deleteReason":"Policy violation"}'

# List without deleted
curl "http://localhost:3000/users"

# List with deleted
curl "http://localhost:3000/users?includeDeleted=true"

# Restore
curl -X POST http://localhost:3000/users/507f1f77bcf86cd799439011/restore
```

### 5. Cursor Pagination
```bash
# First page
curl "http://localhost:3000/users/cursor?limit=10"

# Next page (use endCursor from previous response)
curl "http://localhost:3000/users/cursor?limit=10&after=507f1f77bcf86cd799439011"
```

### 6. Text Search
```bash
curl "http://localhost:3000/users/search?q=john&limit=20"
```

### 7. Bulk Upsert
```bash
curl -X POST http://localhost:3000/users/bulk-upsert \
  -H "Content-Type: application/json" \
  -d '{
    "users": [
      {"email":"user1@example.com","name":"User 1","age":25},
      {"email":"user2@example.com","name":"User 2","age":30},
      {"email":"user3@example.com","name":"User 3","age":35}
    ]
  }'
```

### 8. Stats Aggregation
```bash
curl "http://localhost:3000/users/stats"
```

## Key Technical Details

### Email Uniqueness
- Pre-save hook automatically sets `emailLower = email.toLowerCase()`
- Pre-insertMany hook handles bulk inserts
- Unique index on `emailLower` (not on `email`)
- No collation needed

### Query Filter Builder
- Validates all input via `ValidationPipe`
- Converts comma-separated values to arrays for `$in`/`$nin`
- Validates regex patterns
- Type-safe filter construction

### Projection Resolver
- Three modes: preset (basic/admin), custom, default
- Whitelist validation prevents information leakage
- Default hides internal fields (`__v`, soft-delete fields)

### Pagination Utility
- Generic type-safe implementation
- Standardized meta structure across all endpoints
- Configurable page size with max limit (100)
- Efficient parallel count/fetch queries

### Cursor Pagination
- Uses `_id` as cursor (naturally sorted)
- Fetches `limit + 1` to determine `hasNextPage`
- Returns opaque cursor (ObjectId as string)
- Efficient for large datasets

### Soft-Delete Pattern
- Default queries always filter `isDeleted: false`
- Audit fields track who/when/why
- Restore sets audit fields to null
- Supports includeDeleted flag

## License

UNLICENSED

<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
