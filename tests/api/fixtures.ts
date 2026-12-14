import { test as base, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { buildPet, type Pet } from '../../test-data/pets';
import { buildOrder, type Order } from '../../test-data/orders';

// Ask for JSON explicitly: the server can answer in XML otherwise.
const accept = { Accept: 'application/json' };

/** Pet endpoints. Paths have no leading slash: baseURL ends with /v2/. Returns raw responses so tests own their assertions. */
export class PetApi {
  constructor(private readonly request: APIRequestContext) {}

  create(pet: object): Promise<APIResponse> {
    return this.request.post('pet', { data: pet, headers: accept });
  }

  /** Sends the body as-is. With no Content-Type in `headers`, none is sent. */
  createRaw(body: string, headers: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.post('pet', { data: body, headers: { ...accept, ...headers } });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`pet/${id}`, { headers: accept });
  }

  update(pet: object): Promise<APIResponse> {
    return this.request.put('pet', { data: pet, headers: accept });
  }

  /** Sends the body as-is. With no Content-Type in `headers`, none is sent. */
  updateRaw(body: string, headers: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.put('pet', { data: body, headers: { ...accept, ...headers } });
  }

  findByStatus(status: string): Promise<APIResponse> {
    return this.request.get('pet/findByStatus', { params: { status }, headers: accept });
  }

  delete(id: number): Promise<APIResponse> {
    return this.request.delete(`pet/${id}`, { headers: accept });
  }
}

/** Store endpoints. */
export class StoreApi {
  constructor(private readonly request: APIRequestContext) {}

  placeOrder(order: object): Promise<APIResponse> {
    return this.request.post('store/order', { data: order, headers: accept });
  }

  getOrder(id: number): Promise<APIResponse> {
    return this.request.get(`store/order/${id}`, { headers: accept });
  }

  deleteOrder(id: number): Promise<APIResponse> {
    return this.request.delete(`store/order/${id}`, { headers: accept });
  }

  getInventory(): Promise<APIResponse> {
    return this.request.get('store/inventory', { headers: accept });
  }
}

/** Ids a test created directly (not through createPet/createOrder), deleted after the test. */
export type Cleanup = {
  pet(id: number): void;
  order(id: number): void;
};

type ApiFixtures = {
  petApi: PetApi;
  storeApi: StoreApi;
  cleanup: Cleanup;
  /** Creates a pet (expects 200) and deletes it after the test. */
  createPet: (overrides?: Partial<Pet>) => Promise<Pet>;
  /** Places an order (expects 200) and deletes it after the test. */
  createOrder: (overrides?: Partial<Order>) => Promise<Order>;
};

export const test = base.extend<ApiFixtures>({
  petApi: async ({ request }, use) => {
    await use(new PetApi(request));
  },

  storeApi: async ({ request }, use) => {
    await use(new StoreApi(request));
  },

  // Teardown runs even when the test fails. A 404 just means the test already deleted it.
  cleanup: async ({ petApi, storeApi }, use) => {
    const petIds = new Set<number>();
    const orderIds = new Set<number>();
    await use({
      pet: (id) => petIds.add(id),
      order: (id) => orderIds.add(id),
    });
    for (const id of petIds) await petApi.delete(id);
    for (const id of orderIds) await storeApi.deleteOrder(id);
  },

  createPet: async ({ petApi, cleanup }, use) => {
    await use(async (overrides = {}) => {
      const pet = buildPet(overrides);
      cleanup.pet(pet.id);
      const response = await petApi.create(pet);
      expect(response.status(), 'setup: create pet').toBe(200);
      return pet;
    });
  },

  createOrder: async ({ storeApi, cleanup }, use) => {
    await use(async (overrides = {}) => {
      const order = buildOrder(overrides);
      cleanup.order(order.id);
      const response = await storeApi.placeOrder(order);
      expect(response.status(), 'setup: place order').toBe(200);
      return order;
    });
  },
});

export { expect };

/** Checks the Pet model types from the Swagger spec. */
export function expectPetTypes(pet: Record<string, unknown>) {
  expect(Number.isInteger(pet.id)).toBe(true);
  expect(pet).toEqual(
    expect.objectContaining({
      name: expect.any(String),
      photoUrls: expect.any(Array),
      category: { id: expect.any(Number), name: expect.any(String) },
      tags: expect.any(Array),
      status: expect.stringMatching(/^(available|pending|sold)$/),
    }),
  );
  for (const url of pet.photoUrls as unknown[]) expect(typeof url).toBe('string');
  for (const tag of pet.tags as unknown[]) expect(tag).toEqual({ id: expect.any(Number), name: expect.any(String) });
}

/** Checks the Order model types from the Swagger spec. */
export function expectOrderTypes(order: Record<string, unknown>) {
  expect(Number.isInteger(order.id)).toBe(true);
  expect(Number.isInteger(order.petId)).toBe(true);
  expect(Number.isInteger(order.quantity)).toBe(true);
  expect(order).toEqual(
    expect.objectContaining({
      shipDate: expect.any(String),
      status: expect.stringMatching(/^(placed|approved|delivered)$/),
      complete: expect.any(Boolean),
    }),
  );
}

/** Checks the ApiResponse model types. */
export function expectApiResponseTypes(body: Record<string, unknown>) {
  expect(body).toEqual({ code: expect.any(Number), type: expect.any(String), message: expect.any(String) });
}
