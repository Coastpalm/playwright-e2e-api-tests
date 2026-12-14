import { test, expect, expectPetTypes, expectApiResponseTypes } from './fixtures';
import { buildPet, invalidPetBodies, petStatus, uniqueId, type Pet } from '../../test-data/pets';
import { apiMessages, knownIssues } from '../../test-data/api-messages';

const plan = (scenario: string) => ({ type: 'test-plan', description: scenario });
const issue = (description: string) => ({ type: 'issue', description });

test('should create a pet when a valid body is posted @smoke @api', { annotation: plan('1.1') }, async ({ petApi, cleanup }) => {
  const pet = buildPet();
  cleanup.pet(pet.id);

  // 1. POST pet with a valid body
  const response = await petApi.create(pet);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  const body = await response.json();
  expect(body).toEqual(pet);
  expectPetTypes(body);
});

test('should return the pet when it is requested by id @smoke @api', { annotation: plan('1.2') }, async ({ petApi, createPet }) => {
  // 1. Arrange: create a pet via the fixture
  const pet = await createPet();

  // 2. GET pet/{id}
  const response = await petApi.get(pet.id);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual(pet);
  expectPetTypes(body);
});

test('should update the pet when a changed body is sent with PUT @smoke @api', { annotation: plan('1.3') }, async ({ petApi, createPet }) => {
  // 1. Arrange: create a pet via the fixture (status 'available')
  const pet = await createPet({ status: petStatus.available });

  // 2. PUT pet with a new name and status
  const updated: Pet = { ...pet, name: `${pet.name}-updated`, status: petStatus.sold };
  const response = await petApi.update(updated);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(updated);

  // 3. GET pet/{id}
  const read = await petApi.get(pet.id);
  expect(read.status()).toBe(200);
  expect(await read.json()).toEqual(expect.objectContaining({ name: updated.name, status: updated.status }));
});

test('should include the created pet when pets are found by its status @regression @api', { annotation: plan('1.4') }, async ({ petApi, createPet }) => {
  // 1. Arrange: create a pet via the fixture with status 'pending'
  const pet = await createPet({ status: petStatus.pending });

  // 2. GET pet/findByStatus?status=pending (no list-size checks: shared server)
  const response = await petApi.findByStatus(petStatus.pending);
  expect(response.status()).toBe(200);
  const pets: Pet[] = await response.json();
  expect(Array.isArray(pets)).toBe(true);
  expect(pets.find((p) => p.id === pet.id)).toEqual(pet);
  for (const p of pets) expect(p.status).toBe(petStatus.pending);
});

test('should delete the pet when it is deleted by id @smoke @api', { annotation: plan('1.5') }, async ({ petApi, createPet }) => {
  // 1. Arrange: create a pet via the fixture
  const pet = await createPet();

  // 2. DELETE pet/{id}
  const response = await petApi.delete(pet.id);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual(apiMessages.deleted(pet.id));
  expectApiResponseTypes(body);

  // 3. GET pet/{id}
  expect((await petApi.get(pet.id)).status()).toBe(404);
});

test('should return not found when a non-existent pet id is requested @regression @api', { annotation: plan('1.6') }, async ({ petApi }) => {
  // 1. GET pet/{id} for an id that was never created
  const response = await petApi.get(uniqueId());
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(apiMessages.petNotFound);
});

test('should return not found when a deleted pet is requested @regression @api', { annotation: plan('1.7') }, async ({ petApi, createPet }) => {
  // 1. Arrange: create a pet via the fixture, then delete it
  const pet = await createPet();
  expect((await petApi.delete(pet.id)).status()).toBe(200);

  // 2. GET pet/{id}
  const response = await petApi.get(pet.id);
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(apiMessages.petNotFound);
});

test.describe('invalid body', () => {
  test.fail('should reject pet creation when the body is malformed JSON @regression @api', { annotation: [plan('1.8.1'), issue(knownIssues.malformedJson)] }, async ({ petApi }) => {
    // 1. POST pet with a malformed JSON body
    const response = await petApi.createRaw(invalidPetBodies.malformedJson, { 'Content-Type': 'application/json' });
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });

  test.fail('should reject pet creation when id has the wrong type @regression @api', { annotation: [plan('1.8.2'), issue(knownIssues.wrongIdType)] }, async ({ petApi }) => {
    // 1. POST pet with id: 'abc'
    const response = await petApi.create(invalidPetBodies.wrongIdType);
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });

  test.fail('should reject pet creation when required name and photoUrls are missing @regression @api', { annotation: [plan('1.8.3'), issue(knownIssues.missingRequired)] }, async ({ petApi, cleanup }) => {
    const id = uniqueId();
    cleanup.pet(id); // the server creates it despite the missing fields

    // 1. POST pet with only id and status
    const response = await petApi.create(invalidPetBodies.missingRequired(id));
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
    expect((await petApi.get(id)).status()).toBe(404);
  });
});

test.describe('missing Content-Type', () => {
  test('should return unsupported media type when a pet is created without Content-Type @regression @api', { annotation: plan('1.9.1') }, async ({ petApi, cleanup }) => {
    const pet = buildPet();
    cleanup.pet(pet.id);

    // 1. POST pet with a JSON string body and no Content-Type header
    const response = await petApi.createRaw(JSON.stringify(pet));
    expect(response.status()).toBe(415);
    expect((await petApi.get(pet.id)).status()).toBe(404);
  });

  test('should return unsupported media type when a pet is updated without Content-Type @regression @api', { annotation: plan('1.9.2') }, async ({ petApi, createPet }) => {
    // 1. Arrange: create a pet via the fixture
    const pet = await createPet();

    // 2. PUT pet with a JSON string body and no Content-Type header
    const response = await petApi.updateRaw(JSON.stringify({ ...pet, name: `${pet.name}-updated` }));
    expect(response.status()).toBe(415);
    const read = await petApi.get(pet.id);
    expect(read.status()).toBe(200);
    expect((await read.json()).name).toBe(pet.name);
  });
});
