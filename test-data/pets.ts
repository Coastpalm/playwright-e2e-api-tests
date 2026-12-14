export type Category = { id: number; name: string };
export type Tag = { id: number; name: string };
export type Pet = {
  id: number;
  category?: Category;
  name?: string;
  photoUrls?: string[];
  tags?: Tag[];
  status?: string;
};

let lastId = 0;

/**
 * Unique id for data on the shared public server: Date.now() * 1000 + random(0..999).
 * Stays below 2^53, so it is exact as a JS number. Strictly increasing within one worker.
 */
export function uniqueId(): number {
  const id = Math.max(Date.now() * 1000 + Math.floor(Math.random() * 1000), lastId + 1);
  lastId = id;
  return id;
}

export const petStatus = {
  available: 'available',
  pending: 'pending',
  sold: 'sold',
} as const;

/** A full valid pet with a unique id. The 'e2e-' prefix marks our data on the shared server. */
export function buildPet(overrides: Partial<Pet> = {}): Pet {
  const id = overrides.id ?? uniqueId();
  return {
    id,
    category: { id: 1, name: 'dogs' },
    name: `e2e-dog-${id}`,
    photoUrls: ['https://example.com/dog.png'],
    tags: [{ id: 1, name: 'e2e' }],
    status: petStatus.available,
    ...overrides,
  };
}

export const invalidPetBodies = {
  malformedJson: '{"id": 1, "name": ',
  wrongIdType: { id: 'abc', name: 'e2e-dog', photoUrls: [] },
  /** Only id and status: the required name and photoUrls are missing. */
  missingRequired: (id: number) => ({ id, status: petStatus.available }),
} as const;
