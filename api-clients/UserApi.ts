import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { accept } from './headers';

/** User endpoints. User are found by username, not by ID. */
export class UserApi {
    constructor(private readonly request: APIRequestContext) { }

    create(user: object): Promise<APIResponse> {
        return this.request.post('user', { data: user, headers: accept });
    }

    get(username: string): Promise<APIResponse> {
        return this.request.get(`user/${username}`, { headers: accept });
    }

    delete(username: string): Promise<APIResponse> {
        return this.request.delete(`user/${username}`, { headers: accept });
    }
}