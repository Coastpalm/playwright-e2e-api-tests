import { test, expect } from './fixtures';
import { buildUser } from '../../test-data/api-users';

test('should create, get and delete a user @smoke @api', async ({ userApi, cleanup }) => {
  // Creating is what we test here, so the test does it itself
  const user = buildUser();
  cleanup.user(user.username);

  // 1. POST user
  const createResponse = await userApi.create(user);
  expect(createResponse.status()).toBe(200);

  // 2. GET user by username
  const getResponse = await userApi.get(user.username);
  expect(getResponse.status()).toBe(200);
  const body = await getResponse.json();
  expect(body.username).toBe(user.username);
  expect(body.email).toBe(user.email);

  // 3. DELETE user by username
  const deleteResponse = await userApi.delete(user.username);
  expect(deleteResponse.status()).toBe(200);

  // 4. GET after delete: user should not be found
  const afterDelete = await userApi.get(user.username);
  expect(afterDelete.status()).toBe(404);
  expect(await afterDelete.json()).toEqual({ code: 1, type: 'error', message: 'User not found' });
});

test('should return the user when it is requested by username @regression @api', async ({ userApi, createUser }) => {
  // The user is only a precondition here, so the fixture creates and cleans it up
  const user = await createUser();

  const response = await userApi.get(user.username);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  });
});