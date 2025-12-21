
import { Injectable } from '@angular/core';

export interface TransportMessage {
    id: string;
    recipient_hash: string;
    encrypted_blob: string;
    iv: string;
    session_key?: string;
    sender_fp?: string;
    ttl?: number;
}

@Injectable({
    providedIn: 'root'
})
export class TransportService {

    private readonly API_URL = '/api/messages';

    constructor() { }

    async uploadMessage(msg: TransportMessage): Promise<boolean> {
        try {
            const res = await fetch(this.API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(msg)
            });
            return res.ok;
        } catch (e) {
            console.error('Transport Upload Error:', e);
            return false;
        }
    }

    async pollMessages(myHash: string): Promise<TransportMessage[]> {
        try {
            const res = await fetch(`${this.API_URL}?recipient_hash=${encodeURIComponent(myHash)}`);
            if (!res.ok) return [];
            return await res.json() as TransportMessage[];
        } catch (e) {
            console.error('Transport Poll Error:', e);
            return [];
        }
    }

    async deleteMessage(id: string): Promise<boolean> {
        try {
            const res = await fetch(`${this.API_URL}?id=${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return res.ok;
        } catch (e) {
            console.error('Transport Delete Error:', e);
            return false;
        }
    }
}
