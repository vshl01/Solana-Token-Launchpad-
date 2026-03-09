# Testing Guide

## Automated Test Suite

This project includes a comprehensive automated test suite that covers all API endpoints and business logic.

### Quick Start

```bash
# Install test dependencies
npm install

# Run all tests
npm test

# Run tests in watch mode (for development)
npm run test:watch
```

### What's Tested

The test suite includes **9 comprehensive test suites** with **30+ test cases** covering:

#### ✅ 1. Health Check

- API health endpoint verification

#### ✅ 2. Authentication

- User registration with validation
- Duplicate email prevention
- User login
- Invalid credentials handling
- JWT token generation

#### ✅ 3. Token Launches

- Creating launches with tiers and vesting
- Field validation
- Authentication requirements
- Listing launches with pagination
- Filtering by status (ACTIVE, UPCOMING, ENDED, SOLD_OUT)
- Getting specific launch details
- Updating launches (creator only)

#### ✅ 4. Whitelist Management

- Adding wallet addresses
- Duplicate address handling
- Retrieving whitelist
- Removing addresses
- Creator-only access control

#### ✅ 5. Referral Codes

- Creating referral codes
- Duplicate code prevention
- Listing referral codes with usage count
- Creator-only access control

#### ✅ 6. Token Purchases

- Purchasing with tiered pricing calculation
- Applying referral code discounts
- Duplicate transaction prevention
- Sybil protection (maxPerWallet per user)
- Retrieving purchases (creator sees all, users see own)

#### ✅ 7. Vesting Schedule

- Calculating vesting amounts
- TGE (Token Generation Event) amount
- Linear vesting after cliff period
- Locked and claimable amounts

#### ✅ 8. Computed Launch Status

- ACTIVE status for ongoing launches
- UPCOMING status for future launches
- ENDED status for past launches
- SOLD_OUT status when supply exhausted

#### ✅ 9. Error Handling

- 401 for missing/invalid authentication
- 400 for invalid requests
- 404 for non-existent resources
- 409 for conflicts (duplicates)

### Test Output Example

```
PASS  __tests__/api.test.ts
  Solana Token Launchpad API Tests
    1. Health Check
      ✓ GET /api/health - should return status ok (25ms)
    2. Authentication
      ✓ POST /api/auth/register - should register a new user (156ms)
      ✓ POST /api/auth/register - should reject duplicate email (45ms)
      ✓ POST /api/auth/register - should reject missing fields (12ms)
      ✓ POST /api/auth/login - should login successfully (98ms)
      ✓ POST /api/auth/login - should reject invalid credentials (87ms)
    3. Token Launches
      ✓ POST /api/launches - should create a new launch (234ms)
      ✓ POST /api/launches - should reject missing fields (15ms)
      ✓ POST /api/launches - should reject without authentication (8ms)
      ✓ GET /api/launches - should list all launches (67ms)
      ✓ GET /api/launches?status=ACTIVE - should filter by status (54ms)
      ✓ GET /api/launches/:id - should get specific launch (43ms)
      ✓ PUT /api/launches/:id - should update launch (89ms)
    ... and 17 more tests

Test Suites: 1 passed, 1 total
Tests:       30 passed, 30 total
Time:        4.852s
```

### Test Architecture

The tests follow a **sequential flow** that mimics real-world usage:

1. **Register a user** → Get JWT token
2. **Create a launch** → Get launch ID
3. **Add whitelist** → Prepare for purchases
4. **Create referral codes** → Enable discounts
5. **Make purchases** → Test pricing & discounts
6. **Check vesting** → Verify calculations
7. **Verify status** → Test computed fields

This approach ensures:

- **Realistic testing** - Tests actual user workflows
- **Data integrity** - Each test builds on previous results
- **Easy debugging** - Clear progression through features

### Running Individual Test Suites

You can run specific test suites by using Jest's pattern matching:

```bash
# Run only authentication tests
npm test -- -t "Authentication"

# Run only purchase tests
npm test -- -t "Purchases"

# Run only vesting tests
npm test -- -t "Vesting"
```

### Continuous Integration

These tests are designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Run Tests
  run: npm test
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
    JWT_SECRET: ${{ secrets.JWT_SECRET }}
```

### Test Database

Tests use the same database configuration from your `.env` file. For production testing:

1. Create a separate test database
2. Set `DATABASE_URL` in your environment
3. Run migrations: `npx prisma db push`
4. Execute tests: `npm test`

### Why Automated Tests Matter

✅ **For Reviewers:**

- One command (`npm test`) to verify everything works
- Clear documentation of expected behavior
- Confidence that all features are functional

✅ **For You:**

- Catch bugs before deployment
- Safe refactoring with regression testing
- Professional portfolio demonstration

✅ **For Maintenance:**

- Easy to add new tests for new features
- Quick verification after changes
- Living documentation of API behavior

---

## Manual Testing (Alternative)

If you prefer manual testing, refer to the detailed curl commands in [readme.md](./readme.md).

The automated tests cover the same scenarios as the manual tests, but execute them automatically.
