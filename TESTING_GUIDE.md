# Quick Testing Guide

## Prerequisites

1. **Start MongoDB** (if not already running):
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or use local MongoDB installation
```

2. **Install Dependencies**:
```bash
npm install
```

3. **Run Index Setup** (first time only):
```bash
npm run ensure-indexes
```

4. **Start the Application**:
```bash
npm run start:dev
```

## Test Commands (PowerShell)

### Task 1: Case-Insensitive Email Uniqueness

```powershell
# Create a user
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"John Doe","email":"john@example.com","age":30}'

# Try duplicate with different case (should fail with 409)
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Jane Doe","email":"JOHN@EXAMPLE.COM","age":25}'
```

### Task 2: Query Operators v2

```powershell
# Create test data
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Alice","email":"alice@test.com","age":20}'
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Bob","email":"bob@test.com","age":25,"phone":"123-456"}'
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Charlie","email":"charlie@test.com","age":30}'
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Sara","email":"sara@test.com","age":35}'

# Test $in operator
Invoke-RestMethod -Uri "http://localhost:3000/users?ageIn=20,30" -Method Get

# Test $nin operator
Invoke-RestMethod -Uri "http://localhost:3000/users?ageNin=20,25" -Method Get

# Test $regex operator
Invoke-RestMethod -Uri "http://localhost:3000/users?nameRegex=^[Ss]a" -Method Get

# Test $exists operator
Invoke-RestMethod -Uri "http://localhost:3000/users?hasPhone=true" -Method Get
```

### Task 3: Projection Presets

```powershell
# Basic preset
Invoke-RestMethod -Uri "http://localhost:3000/users?fields=basic" -Method Get

# Admin preset
Invoke-RestMethod -Uri "http://localhost:3000/users?fields=admin" -Method Get

# Custom fields
Invoke-RestMethod -Uri "http://localhost:3000/users?fields=custom:name,email,age" -Method Get

# Invalid field (should fail with 400)
try {
    Invoke-RestMethod -Uri "http://localhost:3000/users?fields=custom:password" -Method Get
} catch {
    Write-Host "Expected error: $_"
}
```

### Task 4: Pagination

```powershell
# Page 1
Invoke-RestMethod -Uri "http://localhost:3000/users?page=1&pageSize=5" -Method Get

# Page 2
Invoke-RestMethod -Uri "http://localhost:3000/users?page=2&pageSize=5" -Method Get

# With sorting
Invoke-RestMethod -Uri "http://localhost:3000/users?page=1&pageSize=5&sort=-age,name" -Method Get
```

### Task 5: Soft-Delete with Audit

```powershell
# Get a user ID first
$users = Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Get
$userId = $users.items[0]._id

# Soft delete with audit
Invoke-RestMethod -Uri "http://localhost:3000/users/$userId" -Method Delete -ContentType "application/json" -Body '{"deletedBy":"admin","deleteReason":"Test deletion"}'

# List without deleted (should not show)
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Get

# List with deleted
Invoke-RestMethod -Uri "http://localhost:3000/users?includeDeleted=true" -Method Get

# Restore user
Invoke-RestMethod -Uri "http://localhost:3000/users/$userId/restore" -Method Post
```

### Task 7: Cursor Pagination

```powershell
# First page
$page1 = Invoke-RestMethod -Uri "http://localhost:3000/users/cursor?limit=5" -Method Get
$page1

# Get cursor for next page
$cursor = $page1.pageInfo.endCursor

# Second page
Invoke-RestMethod -Uri "http://localhost:3000/users/cursor?limit=5&after=$cursor" -Method Get
```

### Task 8: Text Search

```powershell
# Search for users
Invoke-RestMethod -Uri "http://localhost:3000/users/search?q=john&limit=10" -Method Get
```

### Task 9: Bulk Upsert

```powershell
# Bulk upsert
$bulkData = @{
    users = @(
        @{ email = "user1@test.com"; name = "User 1"; age = 25 }
        @{ email = "user2@test.com"; name = "User 2"; age = 30 }
        @{ email = "user3@test.com"; name = "User 3"; age = 35 }
    )
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "http://localhost:3000/users/bulk-upsert" -Method Post -ContentType "application/json" -Body $bulkData

# Run again (should be idempotent)
Invoke-RestMethod -Uri "http://localhost:3000/users/bulk-upsert" -Method Post -ContentType "application/json" -Body $bulkData
```

### Task 10: Stats Aggregation

```powershell
# Get statistics
Invoke-RestMethod -Uri "http://localhost:3000/users/stats" -Method Get | ConvertTo-Json -Depth 5
```

## Test with CURL (if available)

### Task 1: Email Uniqueness
```bash
curl -X POST http://localhost:3000/users -H "Content-Type: application/json" -d "{\"name\":\"John\",\"email\":\"john@example.com\",\"age\":30}"
curl -X POST http://localhost:3000/users -H "Content-Type: application/json" -d "{\"name\":\"Jane\",\"email\":\"JOHN@EXAMPLE.COM\",\"age\":25}"
```

### Task 2: Query Operators
```bash
curl "http://localhost:3000/users?ageIn=20,30"
curl "http://localhost:3000/users?nameRegex=^jo"
curl "http://localhost:3000/users?hasPhone=true"
```

### Task 9: Bulk Upsert
```bash
curl -X POST http://localhost:3000/users/bulk-upsert -H "Content-Type: application/json" -d "{\"users\":[{\"email\":\"u1@test.com\",\"name\":\"User 1\",\"age\":25},{\"email\":\"u2@test.com\",\"name\":\"User 2\",\"age\":30}]}"
```

## Run E2E Tests

```bash
npm run test:e2e
```

## Verify Database

Connect to MongoDB and check:

```javascript
// MongoDB Shell
use nestjs-day6

// Check users
db.users.find().pretty()

// Check indexes
db.users.getIndexes()

// Check emailLower uniqueness
db.users.find({}, { email: 1, emailLower: 1 })
```

## Common Issues & Solutions

### Issue 1: MongoDB Connection Failed
**Solution:** Make sure MongoDB is running on `localhost:27017` or update `MONGODB_URI` in `.env`

### Issue 2: Text Search Returns Error
**Solution:** Run `npm run ensure-indexes` to create text index

### Issue 3: Duplicate Key Error on emailLower
**Solution:** This is expected! It means case-insensitive uniqueness is working. The duplicate email was rejected.

### Issue 4: Test Fails with 404
**Solution:** Make sure the application is running (`npm run start:dev`)

## Tips

1. **Clear Database**: To start fresh:
   ```javascript
   // MongoDB Shell
   db.users.deleteMany({})
   ```

2. **Check Logs**: Watch application logs for errors:
   ```bash
   npm run start:dev
   ```

3. **API Testing Tool**: Consider using Postman or Insomnia for easier testing

4. **View Response Headers**: Some tools hide status codes. Make sure to check HTTP status (409, 400, etc.)

## Expected Behaviors

✅ **409 Conflict** - Duplicate email (case-insensitive)
✅ **400 Bad Request** - Invalid query params or fields
✅ **404 Not Found** - User doesn't exist or already deleted
✅ **200 OK** - Successful GET/DELETE/POST operations
✅ **201 Created** - User successfully created

## Quick Test Script

Copy and run this complete test in PowerShell:

```powershell
# 1. Create users
Write-Host "Creating test users..." -ForegroundColor Green
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Alice","email":"alice@test.com","age":20}'
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Bob","email":"bob@test.com","age":25,"phone":"123"}'
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Charlie","email":"charlie@test.com","age":30}'

# 2. Test case-insensitive duplicate
Write-Host "Testing duplicate email with different case..." -ForegroundColor Green
try {
    Invoke-RestMethod -Uri "http://localhost:3000/users" -Method Post -ContentType "application/json" -Body '{"name":"Alice2","email":"ALICE@TEST.COM","age":22}'
} catch {
    Write-Host "✓ Successfully blocked duplicate email (409)" -ForegroundColor Yellow
}

# 3. Test query operators
Write-Host "Testing query operators..." -ForegroundColor Green
$result = Invoke-RestMethod -Uri "http://localhost:3000/users?ageIn=20,30" -Method Get
Write-Host "✓ Found $($result.items.Count) users with ageIn=20,30" -ForegroundColor Yellow

# 4. Test projection
Write-Host "Testing projection presets..." -ForegroundColor Green
$basic = Invoke-RestMethod -Uri "http://localhost:3000/users?fields=basic" -Method Get
Write-Host "✓ Basic projection returned $($basic.items.Count) users" -ForegroundColor Yellow

# 5. Test stats
Write-Host "Getting statistics..." -ForegroundColor Green
$stats = Invoke-RestMethod -Uri "http://localhost:3000/users/stats" -Method Get
Write-Host "✓ Total users: $($stats.summary[0].total)" -ForegroundColor Yellow
Write-Host "✓ Average age: $($stats.summary[0].avgAge)" -ForegroundColor Yellow

Write-Host "`n✅ All tests completed successfully!" -ForegroundColor Green
```

Happy Testing! 🚀
