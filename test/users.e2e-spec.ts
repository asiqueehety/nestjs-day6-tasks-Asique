import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { Connection } from 'mongoose';
import { getConnectionToken } from '@nestjs/mongoose';

describe('UsersController (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    connection = moduleFixture.get<Connection>(getConnectionToken());
    await app.init();
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await connection.close();
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    const collections = connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  });

  describe('Task 1: Case-Insensitive Email Uniqueness', () => {
    it('should create a user successfully', () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          age: 30,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('John Doe');
          expect(res.body.email).toBe('john@example.com');
          expect(res.body.emailLower).toBe('john@example.com');
        });
    });

    it('should reject duplicate email with different case (409)', async () => {
      // Create first user
      await request(app.getHttpServer()).post('/users').send({
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
      });

      // Try to create with different case
      return request(app.getHttpServer())
        .post('/users')
        .send({
          name: 'Jane Doe',
          email: 'JOHN@EXAMPLE.COM',
          age: 25,
        })
        .expect(409);
    });
  });

  describe('Task 2: Query Operators v2', () => {
    beforeEach(async () => {
      // Create test users
      await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Alice', email: 'alice@test.com', age: 20 });
      await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Bob', email: 'bob@test.com', age: 25, phone: '123' });
      await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Charlie', email: 'charlie@test.com', age: 30 });
      await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Sara', email: 'sara@test.com', age: 35 });
    });

    it('should filter with $in operator', () => {
      return request(app.getHttpServer())
        .get('/users?ageIn=20,30')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBe(2);
        });
    });

    it('should filter with $nin operator', () => {
      return request(app.getHttpServer())
        .get('/users?ageNin=20,25')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBe(2);
        });
    });

    it('should filter with $regex operator', () => {
      return request(app.getHttpServer())
        .get('/users?nameRegex=^[Ss]a')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBeGreaterThan(0);
        });
    });

    it('should filter with $exists operator', () => {
      return request(app.getHttpServer())
        .get('/users?hasPhone=true')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBe(1);
          expect(res.body.items[0].name).toBe('Bob');
        });
    });
  });

  describe('Task 3: Projection Presets & Safe Fields', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Test User', email: 'test@example.com', age: 25 });
    });

    it('should return basic fields preset', () => {
      return request(app.getHttpServer())
        .get('/users?fields=basic')
        .expect(200)
        .expect((res) => {
          const user = res.body.items[0];
          expect(user.name).toBeDefined();
          expect(user.email).toBeDefined();
          expect(user.age).toBeDefined();
          expect(user.__v).toBeUndefined();
        });
    });

    it('should return admin fields preset', () => {
      return request(app.getHttpServer())
        .get('/users?fields=admin')
        .expect(200)
        .expect((res) => {
          const user = res.body.items[0];
          expect(user.name).toBeDefined();
          expect(user.emailLower).toBeDefined();
          expect(user.isDeleted).toBeDefined();
        });
    });

    it('should return custom fields', () => {
      return request(app.getHttpServer())
        .get('/users?fields=custom:name,age')
        .expect(200)
        .expect((res) => {
          const user = res.body.items[0];
          expect(user.name).toBeDefined();
          expect(user.age).toBeDefined();
          // Email should not be present
          expect(user.email).toBeUndefined();
        });
    });

    it('should reject invalid custom fields (400)', () => {
      return request(app.getHttpServer())
        .get('/users?fields=custom:password,secret')
        .expect(400);
    });
  });

  describe('Task 4: Reusable Pagination Utility', () => {
    beforeEach(async () => {
      // Create 15 users
      for (let i = 1; i <= 15; i++) {
        await request(app.getHttpServer())
          .post('/users')
          .send({
            name: `User ${i}`,
            email: `user${i}@test.com`,
            age: 20 + i,
          });
      }
    });

    it('should return paginated results with meta', () => {
      return request(app.getHttpServer())
        .get('/users?page=1&pageSize=5')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBe(5);
          expect(res.body.meta.total).toBe(15);
          expect(res.body.meta.page).toBe(1);
          expect(res.body.meta.pageSize).toBe(5);
          expect(res.body.meta.totalPages).toBe(3);
        });
    });

    it('should return second page', () => {
      return request(app.getHttpServer())
        .get('/users?page=2&pageSize=5')
        .expect(200)
        .expect((res) => {
          expect(res.body.items.length).toBe(5);
          expect(res.body.meta.page).toBe(2);
        });
    });
  });

  describe('Task 5: Soft-Delete Audit Fields', () => {
    let userId: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .send({ name: 'Test User', email: 'test@example.com', age: 25 });
      userId = res.body._id;
    });

    it('should soft delete user with audit fields', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/users/${userId}`)
        .send({
          deletedBy: 'admin',
          deleteReason: 'Test deletion',
        })
        .expect(200);

      expect(res.body.isDeleted).toBe(true);
      expect(res.body.deletedBy).toBe('admin');
      expect(res.body.deleteReason).toBe('Test deletion');
      expect(res.body.deletedAt).toBeDefined();
    });

    it('should exclude soft-deleted users from default list', async () => {
      await request(app.getHttpServer()).delete(`/users/${userId}`).send({});

      const res = await request(app.getHttpServer()).get('/users').expect(200);

      expect(res.body.items.length).toBe(0);
    });

    it('should include soft-deleted users with includeDeleted=true', async () => {
      await request(app.getHttpServer()).delete(`/users/${userId}`).send({});

      const res = await request(app.getHttpServer())
        .get('/users?includeDeleted=true')
        .expect(200);

      expect(res.body.items.length).toBe(1);
    });

    it('should restore soft-deleted user', async () => {
      await request(app.getHttpServer()).delete(`/users/${userId}`).send({});

      const res = await request(app.getHttpServer())
        .post(`/users/${userId}/restore`)
        .expect(200);

      expect(res.body.isDeleted).toBe(false);
      expect(res.body.deletedBy).toBeNull();
      expect(res.body.deleteReason).toBeNull();
    });
  });

  describe('Task 7: Cursor Pagination', () => {
    beforeEach(async () => {
      for (let i = 1; i <= 10; i++) {
        await request(app.getHttpServer())
          .post('/users')
          .send({ name: `User ${i}`, email: `user${i}@test.com`, age: 20 });
      }
    });

    it('should return first page with cursor', async () => {
      const res = await request(app.getHttpServer())
        .get('/users/cursor?limit=5')
        .expect(200);

      expect(res.body.items.length).toBe(5);
      expect(res.body.pageInfo.endCursor).toBeDefined();
      expect(res.body.pageInfo.hasNextPage).toBe(true);
    });

    it('should return next page with cursor', async () => {
      const firstPage = await request(app.getHttpServer())
        .get('/users/cursor?limit=5')
        .expect(200);

      const cursor = firstPage.body.pageInfo.endCursor;

      const res = await request(app.getHttpServer())
        .get(`/users/cursor?limit=5&after=${cursor}`)
        .expect(200);

      expect(res.body.items.length).toBe(5);
    });
  });

  describe('Task 9: Bulk Upsert', () => {
    it('should upsert multiple users', async () => {
      const res = await request(app.getHttpServer())
        .post('/users/bulk-upsert')
        .send({
          users: [
            { email: 'user1@test.com', name: 'User 1', age: 25 },
            { email: 'user2@test.com', name: 'User 2', age: 30 },
            { email: 'user3@test.com', name: 'User 3', age: 35 },
          ],
        })
        .expect(200);

      expect(res.body.upserted).toBe(3);
    });

    it('should be idempotent', async () => {
      const users = [
        { email: 'user1@test.com', name: 'User 1', age: 25 },
        { email: 'user2@test.com', name: 'User 2', age: 30 },
      ];

      // First upsert
      await request(app.getHttpServer())
        .post('/users/bulk-upsert')
        .send({ users })
        .expect(200);

      // Second upsert - should match, not create new
      const res = await request(app.getHttpServer())
        .post('/users/bulk-upsert')
        .send({ users })
        .expect(200);

      expect(res.body.matched).toBe(2);
      expect(res.body.upserted).toBe(0);
    });
  });

  describe('Task 10: Stats Aggregation', () => {
    beforeEach(async () => {
      const users = [
        { name: 'User 1', email: 'user1@test.com', age: 18 },
        { name: 'User 2', email: 'user2@test.com', age: 22 },
        { name: 'User 3', email: 'user3@test.com', age: 28 },
        { name: 'User 4', email: 'user4@test.com', age: 38 },
        { name: 'User 5', email: 'user5@test.com', age: 55 },
      ];

      for (const user of users) {
        await request(app.getHttpServer()).post('/users').send(user);
      }
    });

    it('should return stats with facets', async () => {
      const res = await request(app.getHttpServer())
        .get('/users/stats')
        .expect(200);

      expect(res.body.summary).toBeDefined();
      expect(res.body.byAgeRange).toBeDefined();
      expect(res.body.byCreatedMonth).toBeDefined();

      // Check summary
      expect(res.body.summary[0].total).toBe(5);
      expect(res.body.summary[0].avgAge).toBeCloseTo(32.2, 1);
    });

    it('should handle empty collection gracefully', async () => {
      // Delete all users
      const collections = connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }

      const res = await request(app.getHttpServer())
        .get('/users/stats')
        .expect(200);

      expect(res.body.summary).toBeDefined();
      expect(res.body.byAgeRange).toBeDefined();
      expect(res.body.byCreatedMonth).toBeDefined();
    });
  });
});
