import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { accept } from './headers';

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