import { test, expect } from '@playwright/test';
import { UserApi } from '../../api-clients/UserApi';

test('should create, get and delete a user @smoke @api', async ({ request }) => {
  const userApi = new UserApi(request);
  const username = `e2e-yahor-${Date.now()}`;
  const user = {
    id: Date.now(),
    username: username,
    firstName: 'Yahor',
    lastName: 'Krasutski',
    email: 'yahor@example.com',
    password: 'test123',
    phone: '1234567890',
    userStatus: 1,
  };

  // 1. POST user
  const createResponse = await userApi.create(user);
  expect(createResponse.status()).toBe(200);

  // 2. GET user by username
  const getResponse = await userApi.get(username);
  expect(getResponse.status()).toBe(200);
  const body = await getResponse.json();
  expect(body.username).toBe(username);
  expect(body.email).toBe(user.email);

  // 3. DELETE user by username
  const deleteResponse = await userApi.delete(username);
  expect(deleteResponse.status()).toBe(200);

  // 4. GET after delete: user should not be found
  const afterDelete = await userApi.get(username);
  expect(afterDelete.status()).toBe(404);
  expect(await afterDelete.json()).toEqual({ "code": 1, "type": "error", "message": "User not found" });
});