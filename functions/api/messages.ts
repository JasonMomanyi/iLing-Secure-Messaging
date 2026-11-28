interface Env {
    DB: D1Database;
}

const CORS_HEADERS: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json",
            ...CORS_HEADERS,
        },
    });
}

export const onRequestOptions: PagesFunction<Env> = async () => {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { request, env } = context;

    try {
        const body = await request.json() as any;
        const { id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl } = body;

        if (!id || !recipient_hash || !encrypted_blob || !iv) {
            return new Response("Missing required fields", { status: 400, headers: CORS_HEADERS });
        }

        const safeTtl = typeof ttl === "number" && ttl > 0 ? Math.floor(ttl) : 86400;

        await env.DB.prepare(
            "INSERT OR REPLACE INTO messages (id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
            .bind(id, recipient_hash, encrypted_blob, iv, session_key ?? "", sender_fp ?? "SEALED", safeTtl)
            .run();

        return jsonResponse({ success: true });
    } catch (err: any) {
        return jsonResponse({ error: err?.message || "Relay insert failed" }, 500);
    }
};

export const onRequestGet: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    const url = new URL(request.url);
    const recipientHash = url.searchParams.get("recipient_hash");

    if (!recipientHash) {
        return new Response("Missing recipient_hash", { status: 400, headers: CORS_HEADERS });
    }

    if (Math.random() < 0.05) {
        await env.DB.prepare("DELETE FROM messages WHERE (created_at + ttl) < strftime('%s', 'now')").run();
    }

    const { results } = await env.DB.prepare(
        "SELECT id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, created_at, ttl FROM messages WHERE recipient_hash = ? AND (created_at + ttl) >= strftime('%s', 'now') ORDER BY created_at ASC"
    )
        .bind(recipientHash)
        .all();

    return jsonResponse(results);
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
        return new Response("Missing id", { status: 400, headers: CORS_HEADERS });
    }

    await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();

    return jsonResponse({ success: true });
};
