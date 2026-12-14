import { uniqueId } from './pets';

export type Order = {
  id: number;
  petId?: number;
  quantity?: number;
  shipDate?: string;
  status?: string;
  complete?: boolean;
};

export const orderStatus = {
  placed: 'placed',
  approved: 'approved',
  delivered: 'delivered',
} as const;

/** A full valid order with a unique id. */
export function buildOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: uniqueId(),
    petId: uniqueId(),
    quantity: 2,
    shipDate: '2026-12-13T10:00:00.000Z',
    status: orderStatus.placed,
    complete: false,
    ...overrides,
  };
}
