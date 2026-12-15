import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { accept } from './headers';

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