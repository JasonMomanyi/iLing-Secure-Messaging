interface Env {
    DB: D1Database;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { request, env } = context;

    try {
        const body = await request.json() as any;
        const { id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl } = body;

        if (!id || !recipient_hash || !encrypted_blob || !iv) {
            return new Response("Missing required fields", { status: 400 });
        }

        const info = await env.DB.prepare(
            "INSERT INTO messages (id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
            .bind(id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl || 86400)
            .run();

        return new Response(JSON.stringify({ success: true }), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), { status: 500 });
    }
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    const url = new URL(request.url);
    const recipientHash = url.searchParams.get("recipient_hash");

    if (!recipientHash) {
        return new Response("Missing recipient_hash", { status: 400 });
    }

    // 1. Delete expired messages first (Lazy cleanup)
    // 1. Delete expired messages first (Lazy cleanup) - Probabilistic (5% chance)
    // This prevents database locks on every read request under load.
    if (Math.random() < 0.05) {
        await env.DB.prepare("DELETE FROM messages WHERE (created_at + ttl) < strftime('%s', 'now')").run();
    }

    // 2. Fetch messages
    const { results } = await env.DB.prepare(
        "SELECT * FROM messages WHERE recipient_hash = ? ORDER BY created_at DESC"
    )
        .bind(recipientHash)
        .all();

    return new Response(JSON.stringify(results), {
        headers: { "Content-Type": "application/json" }
    });
}

export const onRequestDelete: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
        return new Response("Missing id", { status: 400 });
    }

    await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();

    return new Response(JSON.stringify({ success: true }), { status: 200 });
}
