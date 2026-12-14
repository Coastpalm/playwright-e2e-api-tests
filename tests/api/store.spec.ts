import { test, expect, expectOrderTypes, expectApiResponseTypes } from './fixtures';
import { petStatus, uniqueId } from '../../test-data/pets';
import { buildOrder, type Order } from '../../test-data/orders';
import { apiMessages } from '../../test-data/api-messages';

const plan = (scenario: string) => ({ type: 'test-plan', description: scenario });

/** The server echoes shipDate as '+0000' instead of 'Z', so compare instants, not strings. */
function expectSameOrder(actual: Order, expected: Order) {
  const { shipDate: actualShipDate, ...actualRest } = actual;
  const { shipDate: expectedShipDate, ...expectedRest } = expected;
  expect(actualRest).toEqual(expectedRest);
  expect(typeof actualShipDate).toBe('string');
  expect(new Date(actualShipDate!).getTime()).toBe(new Date(expectedShipDate!).getTime());
}

test('should place an order when a valid body is posted @smoke @api', { annotation: plan('2.1') }, async ({ storeApi, cleanup }) => {
  const order = buildOrder();
  cleanup.order(order.id);

  // 1. POST store/order with a valid body
  const response = await storeApi.placeOrder(order);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  const body = await response.json();
  expectSameOrder(body, order);
  expectOrderTypes(body);
});

test('should return the order when it is requested by id @smoke @api', { annotation: plan('2.2') }, async ({ storeApi, createOrder }) => {
  // 1. Arrange: create an order via the fixture
  const order = await createOrder();

  // 2. GET store/order/{id}
  const response = await storeApi.getOrder(order.id);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expectSameOrder(body, order);
  expectOrderTypes(body);
});

test('should delete the order when it is deleted by id @smoke @api', { annotation: plan('2.3') }, async ({ storeApi, createOrder }) => {
  // 1. Arrange: create an order via the fixture
  const order = await createOrder();

  // 2. DELETE store/order/{id}
  const response = await storeApi.deleteOrder(order.id);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual(apiMessages.deleted(order.id));
  expectApiResponseTypes(body);

  // 3. GET store/order/{id}
  expect((await storeApi.getOrder(order.id)).status()).toBe(404);
});

test('should return stock counts by status when the inventory is requested @smoke @api', { annotation: plan('2.4') }, async ({ storeApi, createPet }) => {
  // 1. Arrange: create an available pet, so 'available' exists whatever other users do
  await createPet({ status: petStatus.available });

  // 2. GET store/inventory (no exact counts, key sets or count changes: shared server)
  const response = await storeApi.getInventory();
  expect(response.status()).toBe(200);
  const inventory = await response.json();
  expect(typeof inventory).toBe('object');
  expect(Array.isArray(inventory)).toBe(false);
  for (const count of Object.values(inventory)) {
    expect(Number.isInteger(count)).toBe(true);
    expect(count).toBeGreaterThanOrEqual(0);
  }
  expect(inventory[petStatus.available]).toBeGreaterThanOrEqual(1);
});

test('should return not found when a non-existent order id is requested @regression @api', { annotation: plan('2.5') }, async ({ storeApi }) => {
  // 1. GET store/order/{id} for an id that was never created
  const response = await storeApi.getOrder(uniqueId());
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(apiMessages.orderNotFound);
});

test('should return not found when a non-existent order is deleted @regression @api', { annotation: plan('2.6') }, async ({ storeApi }) => {
  // 1. DELETE store/order/{id} for an id that was never created
  const response = await storeApi.deleteOrder(uniqueId());
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(apiMessages.orderNotFoundOnDelete);
});
