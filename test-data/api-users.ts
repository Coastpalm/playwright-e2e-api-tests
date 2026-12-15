import { uniqueId } from './pets';

/** User model from the Swagger spec. */
export type User = {
  id: number;
  username: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  phone?: string;
  userStatus?: number;
};

/** A full valid user with a unique username. The 'e2e-' prefix marks our data on the shared server. */
export function buildUser(overrides: Partial<User> = {}): User {
  const id = overrides.id ?? uniqueId();
  return {
    id,
    username: `e2e-user-${id}`,
    firstName: 'Yahor',
    lastName: 'Test',
    email: `e2e-user-${id}@example.com`,
    password: 'test123',
    phone: '1234567890',
    userStatus: 1,
    ...overrides,
  };
}