interface Env {
    DB: D1Database;
    // Safaricom Daraja Lipa Na M-Pesa Express
    MPESA_CONSUMER_KEY?: string;
    MPESA_CONSUMER_SECRET?: string;
    MPESA_SHORTCODE?: string;
    MPESA_PASSKEY?: string;
    MPESA_TRANSACTION_TYPE?: string;
    MPESA_ENV?: string;
    // PayHero Kenya v2 STK Push (direct personal/till channel routing)
    PAYHERO_API_USERNAME?: string;
    PAYHERO_API_PASSWORD?: string;
    PAYHERO_CHANNEL_ID?: string;
    ILING_LICENSE_SALT?: string;
}

type TierId = "pro" | "max";

interface PlanConfig {
    id: TierId;
    name: string;
    kesAmount: number;
    billingCycle: "one-time" | "yearly";
    durationDays: number;
    activeSupport: boolean;
}

const PLANS: Record<TierId, PlanConfig> = {
    pro: {
        id: "pro",
        name: "iLing Pro",
        kesAmount: 200,
        billingCycle: "one-time",
        durationDays: 0,
        activeSupport: false,
    },
    max: {
        id: "max",
        name: "iLing Max",
        kesAmount: 800,
        billingCycle: "yearly",
        durationDays: 365,
        activeSupport: true,
    },
};

const PRO_FOREVER_EXPIRY_MS = 4102444800000; // 2100-01-01 UTC
const CORS_HEADERS: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

async function ensureSchema(db: D1Database): Promise<void> {
    await db.batch([
        db.prepare(
            `CREATE TABLE IF NOT EXISTS anonymous_licenses (
                token_hash TEXT PRIMARY KEY,
                tier TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'active',
                sandbox INTEGER NOT NULL DEFAULT 0,
                expires_at INTEGER NOT NULL,
                issued_at INTEGER NOT NULL
            )`
        ),
        db.prepare(
            `CREATE TABLE IF NOT EXISTS stk_sessions (
                id TEXT PRIMARY KEY,
                plan_id TEXT NOT NULL,
                gateway TEXT NOT NULL,
                checkout_request_id TEXT,
                external_ref TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                result_desc TEXT,
                issued_key TEXT,
                created_at INTEGER NOT NULL
            )`
        ),
        db.prepare(
            `CREATE TABLE IF NOT EXISTS support_tickets (
                id TEXT PRIMARY KEY,
                license_hash TEXT NOT NULL,
                tier TEXT NOT NULL,
                preferred_channel TEXT NOT NULL,
                contact_handle TEXT,
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'open',
                created_at INTEGER NOT NULL
            )`
        ),
    ]);
}

function normalizeKenyaMsisdn(raw: string): string | null {
    const cleaned = raw.replace(/[\s\-+()]/g, "");
    if (/^254[17]\d{8}$/.test(cleaned)) return cleaned;
    if (/^0[17]\d{8}$/.test(cleaned)) return "254" + cleaned.slice(1);
    if (/^[17]\d{8}$/.test(cleaned)) return "254" + cleaned;
    return null;
}

// Strict East Africa Time (UTC+3) YYYYMMDDHHmmss required by Safaricom Daraja
function getEatTimestamp(): string {
    const now = new Date();
    const eat = new Date(now.getTime() + 3 * 3600_000);
    const p = (n: number) => String(n).padStart(2, "0");
    return (
        eat.getUTCFullYear() +
        p(eat.getUTCMonth() + 1) +
        p(eat.getUTCDate()) +
        p(eat.getUTCHours()) +
        p(eat.getUTCMinutes()) +
        p(eat.getUTCSeconds())
    );
}

function hasDaraja(env: Env): boolean {
    return Boolean(
        env.MPESA_CONSUMER_KEY &&
            env.MPESA_CONSUMER_SECRET &&
            env.MPESA_SHORTCODE &&
            env.MPESA_PASSKEY
    );
}

function hasPayHero(env: Env): boolean {
    return Boolean(env.PAYHERO_API_USERNAME && env.PAYHERO_API_PASSWORD && env.PAYHERO_CHANNEL_ID);
}

async function getDarajaAccessToken(env: Env): Promise<{ token: string; baseUrl: string }> {
    const baseUrl =
        env.MPESA_ENV === "production"
            ? "https://api.safaricom.co.ke"
            : "https://sandbox.safaricom.co.ke";
    const creds = btoa(`${env.MPESA_CONSUMER_KEY}:${env.MPESA_CONSUMER_SECRET}`);
    const res = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: {
            Authorization: `Basic ${creds}`,
            "User-Agent": "iLing-Cloudflare-Payments/3.0",
        },
    });
    if (!res.ok) {
        throw new Error(`Daraja auth rejected (${res.status})`);
    }
    const data = (await res.json()) as { access_token?: string };
    if (!data.access_token) throw new Error("Daraja returned no access token");
    return { token: data.access_token, baseUrl };
}

async function initiateDarajaStk(
    env: Env,
    callbackUrl: string,
    phoneMsisdn: string,
    amountKes: number,
    sessionId: string,
    planLabel: string
): Promise<{ checkoutRequestId: string; customerMessage: string }> {
    const { token, baseUrl } = await getDarajaAccessToken(env);
    const ts = getEatTimestamp();
    const shortcode = env.MPESA_SHORTCODE!.trim();
    const password = btoa(`${shortcode}${env.MPESA_PASSKEY!.trim()}${ts}`);
    const txType = env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline";

    const res = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "User-Agent": "iLing-Cloudflare-Payments/3.0",
        },
        body: JSON.stringify({
            BusinessShortCode: shortcode,
            Password: password,
            Timestamp: ts,
            TransactionType: txType,
            Amount: Math.round(amountKes),
            PartyA: phoneMsisdn,
            PartyB: shortcode,
            PhoneNumber: phoneMsisdn,
            CallBackURL: callbackUrl,
            AccountReference: sessionId.slice(0, 12),
            TransactionDesc: planLabel.slice(0, 13),
        }),
    });
    const out = (await res.json()) as any;
    if (!res.ok || String(out.ResponseCode) !== "0" || !out.CheckoutRequestID) {
        throw new Error(out.errorMessage || out.ResponseDescription || "Daraja STK rejected");
    }
    return {
        checkoutRequestId: String(out.CheckoutRequestID),
        customerMessage: String(out.CustomerMessage || "Enter your M-Pesa PIN on your phone."),
    };
}

async function queryDarajaStk(
    env: Env,
    checkoutRequestId: string
): Promise<{ state: "pending" | "confirmed" | "failed"; desc: string }> {
    const { token, baseUrl } = await getDarajaAccessToken(env);
    const ts = getEatTimestamp();
    const shortcode = env.MPESA_SHORTCODE!.trim();
    const password = btoa(`${shortcode}${env.MPESA_PASSKEY!.trim()}${ts}`);

    const res = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "User-Agent": "iLing-Cloudflare-Payments/3.0",
        },
        body: JSON.stringify({
            BusinessShortCode: shortcode,
            Password: password,
            Timestamp: ts,
            CheckoutRequestID: checkoutRequestId,
        }),
    });
    const out = (await res.json()) as any;
    const errCode = String(out.errorCode || "");
    const resultCode = out.ResultCode !== undefined ? String(out.ResultCode) : "";
    const resultDesc = String(out.ResultDesc || out.errorMessage || "");

    // 4999 & 500.001.1001 mean STK popup is still awaiting PIN confirmation
    if (errCode === "500.001.1001" || resultCode === "4999" || resultCode === "") {
        return { state: "pending", desc: resultDesc || "Awaiting M-Pesa PIN confirmation..." };
    }
    if (resultCode === "0") {
        return { state: "confirmed", desc: resultDesc || "M-Pesa payment confirmed." };
    }
    return { state: "failed", desc: resultDesc || `M-Pesa request ended (${resultCode})` };
}

async function initiatePayHeroStk(
    env: Env,
    callbackUrl: string,
    phoneMsisdn: string,
    amountKes: number,
    sessionId: string
): Promise<{ externalRef: string; customerMessage: string }> {
    const creds = btoa(`${env.PAYHERO_API_USERNAME}:${env.PAYHERO_API_PASSWORD}`);
    const localPhone = "0" + phoneMsisdn.slice(3);
    const res = await fetch("https://backend.payhero.co.ke/api/v2/payments", {
        method: "POST",
        headers: {
            Authorization: `Basic ${creds}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            amount: Math.round(amountKes),
            phone_number: localPhone,
            channel_id: Number(env.PAYHERO_CHANNEL_ID),
            provider: "m-pesa",
            external_reference: sessionId,
            callback_url: callbackUrl,
        }),
    });
    const out = (await res.json()) as any;
    if (!res.ok || out.success === false) {
        throw new Error(out.error_message || out.message || "PayHero STK failed");
    }
    return {
        externalRef: String(out.reference || out.CheckoutRequestID || sessionId),
        customerMessage: "M-Pesa prompt sent to your phone. Enter PIN to activate.",
    };
}

async function queryPayHeroStk(
    env: Env,
    reference: string
): Promise<{ state: "pending" | "confirmed" | "failed"; desc: string; receipt?: string }> {
    const creds = btoa(`${env.PAYHERO_API_USERNAME}:${env.PAYHERO_API_PASSWORD}`);
    const res = await fetch(
        `https://backend.payhero.co.ke/api/v2/transaction-status?reference=${encodeURIComponent(reference)}`,
        {
            headers: {
                Authorization: `Basic ${creds}`,
                "Content-Type": "application/json",
            },
        }
    );
    if (!res.ok) return { state: "pending", desc: "Awaiting M-Pesa confirmation..." };
    const out = (await res.json()) as any;
    const st = String(out.status || "").toUpperCase();
    if (st === "SUCCESS") {
        return {
            state: "confirmed",
            desc: "Payment confirmed.",
            receipt: String(out.provider_reference || out.third_party_reference || reference),
        };
    }
    if (st === "FAILED") {
        return { state: "failed", desc: "Payment was cancelled or failed." };
    }
    return { state: "pending", desc: "Awaiting M-Pesa PIN confirmation..." };
}

async function sha256Hex(input: string): Promise<string> {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashLicenseKey(env: Env, licenseKey: string): Promise<string> {
    const salt = env.ILING_LICENSE_SALT || "iling-zero-link-v3";
    return await sha256Hex(`${salt}:${licenseKey.trim().toUpperCase()}`);
}

async function mintAnonymousLicense(
    db: D1Database,
    env: Env,
    plan: PlanConfig,
    sandbox: boolean
): Promise<{ licenseKey: string; tokenHash: string; tier: TierId; expiresAtMs: number }> {
    const rand = new Uint8Array(12);
    crypto.getRandomValues(rand);
    const chunks = Array.from(rand, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
    const prefix = sandbox ? "SBX" : plan.id.toUpperCase();
    const licenseKey = `ILNG-${prefix}-${chunks.slice(0, 4)}-${chunks.slice(4, 8)}-${chunks.slice(8, 12)}-${chunks.slice(12, 16)}`;
    const tokenHash = await hashLicenseKey(env, licenseKey);
    const now = Date.now();
    const expiresAtMs =
        plan.durationDays > 0 ? now + plan.durationDays * 86_400_000 : PRO_FOREVER_EXPIRY_MS;

    await db
        .prepare(
            `INSERT INTO anonymous_licenses (token_hash, tier, status, sandbox, expires_at, issued_at)
             VALUES (?, ?, 'active', ?, ?, ?)`
        )
        .bind(tokenHash, plan.id, sandbox ? 1 : 0, expiresAtMs, now)
        .run();

    return { licenseKey, tokenHash, tier: plan.id, expiresAtMs };
}

export const onRequestOptions: PagesFunction<Env> = async () =>
    new Response(null, { status: 204, headers: CORS_HEADERS });

export const onRequestGet: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    try {
        await ensureSchema(env.DB);
        const url = new URL(request.url);
        const sessionId = url.searchParams.get("session_id") || "";

        if (sessionId) {
            const session = (await env.DB.prepare(
                "SELECT id, plan_id, gateway, checkout_request_id, external_ref, status, result_desc, issued_key, created_at FROM stk_sessions WHERE id = ?"
            )
                .bind(sessionId)
                .first()) as any;
            if (!session) return json({ error: "STK session expired" }, 404);

            // Actively poll upstream gateway while pending so webhooks aren't a single point of failure
            if (session.status === "pending") {
                const plan = PLANS[session.plan_id as TierId] || PLANS.pro;
                if (session.gateway === "daraja" && hasDaraja(env) && session.checkout_request_id) {
                    const q = await queryDarajaStk(env, session.checkout_request_id);
                    if (q.state === "confirmed") {
                        const lic = await mintAnonymousLicense(env.DB, env, plan, false);
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'confirmed', result_desc = ?, issued_key = ? WHERE id = ?"
                        )
                            .bind(q.desc, lic.licenseKey, session.id)
                            .run();
                        return json({
                            sessionId: session.id,
                            status: "confirmed",
                            tier: lic.tier,
                            planName: plan.name,
                            licenseKey: lic.licenseKey,
                            expiresAtMs: lic.expiresAtMs,
                            resultDesc: q.desc,
                            sandbox: false,
                        });
                    } else if (q.state === "failed") {
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'failed', result_desc = ? WHERE id = ?"
                        )
                            .bind(q.desc, session.id)
                            .run();
                        return json({ sessionId: session.id, status: "failed", resultDesc: q.desc });
                    }
                } else if (session.gateway === "payhero" && hasPayHero(env) && session.external_ref) {
                    const q = await queryPayHeroStk(env, session.external_ref);
                    if (q.state === "confirmed") {
                        const lic = await mintAnonymousLicense(env.DB, env, plan, false);
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'confirmed', result_desc = ?, issued_key = ? WHERE id = ?"
                        )
                            .bind(q.desc, lic.licenseKey, session.id)
                            .run();
                        return json({
                            sessionId: session.id,
                            status: "confirmed",
                            tier: lic.tier,
                            planName: plan.name,
                            licenseKey: lic.licenseKey,
                            expiresAtMs: lic.expiresAtMs,
                            resultDesc: q.desc,
                            sandbox: false,
                        });
                    } else if (q.state === "failed") {
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'failed', result_desc = ? WHERE id = ?"
                        )
                            .bind(q.desc, session.id)
                            .run();
                        return json({ sessionId: session.id, status: "failed", resultDesc: q.desc });
                    }
                } else if (session.gateway === "sandbox" && Date.now() - Number(session.created_at) >= 1800) {
                    const lic = await mintAnonymousLicense(env.DB, env, plan, true);
                    await env.DB.prepare(
                        "UPDATE stk_sessions SET status = 'confirmed', result_desc = 'Sandbox STK PIN confirmed', issued_key = ? WHERE id = ?"
                    )
                        .bind(lic.licenseKey, session.id)
                        .run();
                    return json({
                        sessionId: session.id,
                        status: "confirmed",
                        tier: lic.tier,
                        planName: plan.name,
                        licenseKey: lic.licenseKey,
                        expiresAtMs: lic.expiresAtMs,
                        resultDesc: "Sandbox STK PIN confirmed",
                        sandbox: true,
                    });
                }
            }

            if (session.status === "confirmed" && session.issued_key) {
                const plan = PLANS[session.plan_id as TierId] || PLANS.pro;
                const tokenHash = await hashLicenseKey(env, session.issued_key);
                const licRow = (await env.DB.prepare(
                    "SELECT expires_at, sandbox FROM anonymous_licenses WHERE token_hash = ?"
                )
                    .bind(tokenHash)
                    .first()) as any;
                const keyToDeliver = String(session.issued_key);
                // Clear issued_key from transient stk_sessions once retrieved for forward privacy
                await env.DB.prepare("UPDATE stk_sessions SET issued_key = '' WHERE id = ?")
                    .bind(session.id)
                    .run();
                return json({
                    sessionId: session.id,
                    status: "confirmed",
                    tier: plan.id,
                    planName: plan.name,
                    licenseKey: keyToDeliver,
                    expiresAtMs: Number(licRow?.expires_at || PRO_FOREVER_EXPIRY_MS),
                    resultDesc: session.result_desc || "Confirmed",
                    sandbox: Boolean(licRow?.sandbox),
                });
            }

            return json({
                sessionId: session.id,
                status: session.status,
                resultDesc: session.result_desc || "Awaiting M-Pesa PIN confirmation...",
            });
        }

        const gateway = hasPayHero(env) ? "payhero" : hasDaraja(env) ? "daraja" : "sandbox_ready";
        return json({
            stkConfigured: gateway !== "sandbox_ready",
            gateway,
            plans: Object.values(PLANS),
        });
    } catch (err: any) {
        return json({ error: err?.message || "Payment gateway error" }, 500);
    }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    try {
        await ensureSchema(env.DB);
        const url = new URL(request.url);
        const queryAction = url.searchParams.get("action");
        const body = (await request.json()) as any;

        // 1. Daraja or PayHero callback webhook
        if (queryAction === "daraja_callback" || body?.Body?.stkCallback) {
            const cb = body?.Body?.stkCallback;
            if (!cb?.CheckoutRequestID) return json({ ResultCode: 0, ResultDesc: "Ignored" });
            const session = (await env.DB.prepare(
                "SELECT id, plan_id, status FROM stk_sessions WHERE checkout_request_id = ?"
            )
                .bind(String(cb.CheckoutRequestID))
                .first()) as any;

            if (session && session.status === "pending") {
                if (Number(cb.ResultCode) === 0) {
                    const plan = PLANS[session.plan_id as TierId] || PLANS.pro;
                    const lic = await mintAnonymousLicense(env.DB, env, plan, false);
                    await env.DB.prepare(
                        "UPDATE stk_sessions SET status = 'confirmed', result_desc = ?, issued_key = ? WHERE id = ?"
                    )
                        .bind(String(cb.ResultDesc || "Payment confirmed"), lic.licenseKey, session.id)
                        .run();
                } else {
                    await env.DB.prepare(
                        "UPDATE stk_sessions SET status = 'failed', result_desc = ? WHERE id = ?"
                    )
                        .bind(String(cb.ResultDesc || "Payment cancelled"), session.id)
                        .run();
                }
            }
            return json({ ResultCode: 0, ResultDesc: "Accepted" });
        }

        if (queryAction === "payhero_callback" || body?.response?.ExternalReference) {
            const resp = body?.response || body;
            const extRef = String(resp.ExternalReference || resp.external_reference || "");
            const statusStr = String(resp.Status || resp.status || "").toUpperCase();
            if (extRef) {
                const session = (await env.DB.prepare(
                    "SELECT id, plan_id, status FROM stk_sessions WHERE id = ?"
                )
                    .bind(extRef)
                    .first()) as any;
                if (session && session.status === "pending") {
                    if (statusStr === "SUCCESS" || Number(resp.ResultCode) === 0) {
                        const plan = PLANS[session.plan_id as TierId] || PLANS.pro;
                        const lic = await mintAnonymousLicense(env.DB, env, plan, false);
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'confirmed', result_desc = 'M-Pesa confirmed', issued_key = ? WHERE id = ?"
                        )
                            .bind(lic.licenseKey, session.id)
                            .run();
                    } else if (statusStr === "FAILED") {
                        await env.DB.prepare(
                            "UPDATE stk_sessions SET status = 'failed', result_desc = 'M-Pesa payment failed' WHERE id = ?"
                        )
                            .bind(session.id)
                            .run();
                    }
                }
            }
            return json({ ok: true });
        }

        const action = String(body?.action || "initiate_stk");

        // 2. Initiate M-Pesa STK Push (Pro = KES 200 once, Max = KES 800/yr)
        if (action === "initiate_stk") {
            const planId = String(body?.plan_id || "pro") as TierId;
            const plan = PLANS[planId];
            if (!plan) return json({ error: "Select Pro (KES 200) or Max (KES 800/yr)." }, 400);

            const msisdn = normalizeKenyaMsisdn(String(body?.phone || ""));
            if (!msisdn) {
                return json({ error: "Enter your M-Pesa number (07XXXXXXXX or 2547XXXXXXXX)." }, 400);
            }

            // Prune stale sessions (> 2h) cleanly
            await env.DB.prepare("DELETE FROM stk_sessions WHERE created_at < ?")
                .bind(Date.now() - 2 * 3600_000)
                .run();

            const sessionId = "STK" + crypto.randomUUID().replace(/-/g, "").slice(0, 9).toUpperCase();

            if (hasPayHero(env)) {
                const ph = await initiatePayHeroStk(
                    env,
                    `${url.origin}/api/payments?action=payhero_callback`,
                    msisdn,
                    plan.kesAmount,
                    sessionId
                );
                await env.DB.prepare(
                    "INSERT INTO stk_sessions (id, plan_id, gateway, external_ref, status, result_desc, created_at) VALUES (?, ?, 'payhero', ?, 'pending', ?, ?)"
                )
                    .bind(sessionId, plan.id, ph.externalRef, ph.customerMessage, Date.now())
                    .run();
                return json({
                    success: true,
                    sessionId,
                    gateway: "payhero",
                    status: "pending",
                    message: ph.customerMessage,
                });
            }

            if (hasDaraja(env)) {
                const dk = await initiateDarajaStk(
                    env,
                    `${url.origin}/api/payments?action=daraja_callback`,
                    msisdn,
                    plan.kesAmount,
                    sessionId,
                    plan.name
                );
                await env.DB.prepare(
                    "INSERT INTO stk_sessions (id, plan_id, gateway, checkout_request_id, status, result_desc, created_at) VALUES (?, ?, 'daraja', ?, 'pending', ?, ?)"
                )
                    .bind(sessionId, plan.id, dk.checkoutRequestId, dk.customerMessage, Date.now())
                    .run();
                return json({
                    success: true,
                    sessionId,
                    gateway: "daraja",
                    status: "pending",
                    message: dk.customerMessage,
                });
            }

            if (body?.sandbox_fallback === true) {
                await env.DB.prepare(
                    "INSERT INTO stk_sessions (id, plan_id, gateway, status, result_desc, created_at) VALUES (?, ?, 'sandbox', 'pending', 'Simulating STK PIN prompt...', ?)"
                )
                    .bind(sessionId, plan.id, Date.now())
                    .run();
                return json({
                    success: true,
                    sessionId,
                    gateway: "sandbox",
                    sandbox: true,
                    status: "pending",
                    message: "Sandbox STK preview sent. Completing prompt in ~2 seconds...",
                });
            }

            return json(
                {
                    code: "GATEWAY_NOT_CONFIGURED",
                    error: "M-Pesa STK gateway credentials (Daraja or PayHero) are not configured on Cloudflare Pages yet.",
                },
                503
            );
        }

        // 3. Privacy-preserving zero-identity license verification (for login/restore)
        if (action === "verify_license") {
            const rawKey = String(body?.license_key || "").trim();
            if (rawKey.length < 12) {
                return json({ error: "Enter a valid iLing license key (ILNG-...)." }, 400);
            }
            const tokenHash = await hashLicenseKey(env, rawKey);
            const row = (await env.DB.prepare(
                "SELECT tier, status, sandbox, expires_at FROM anonymous_licenses WHERE token_hash = ?"
            )
                .bind(tokenHash)
                .first()) as any;

            if (!row || row.status !== "active") {
                return json({ error: "License key not found or revoked." }, 404);
            }
            const expiresAtMs = Number(row.expires_at);
            if (expiresAtMs <= Date.now()) {
                return json({ error: "License expired. Renew cleanly via M-Pesa STK." }, 403);
            }
            const tier = (row.tier === "max" ? "max" : "pro") as TierId;
            return json({
                valid: true,
                tier,
                planName: PLANS[tier].name,
                expiresAtMs,
                activeSupport: tier === "max",
                sandbox: Boolean(row.sandbox),
            });
        }

        // 4. Priority Active Support Ticket (gated strictly by anonymous Max license hash)
        if (action === "submit_support") {
            const rawKey = String(body?.license_key || "").trim();
            const subject = String(body?.subject || "").trim().slice(0, 120);
            const message = String(body?.message || "").trim().slice(0, 2000);
            const preferredChannel = String(body?.channel || "telegram").slice(0, 24);
            const contactHandle = String(body?.contact_handle || "").trim().slice(0, 80);

            if (!subject || !message) {
                return json({ error: "Subject and details are required." }, 400);
            }
            const tokenHash = await hashLicenseKey(env, rawKey);
            const row = (await env.DB.prepare(
                "SELECT tier, status, expires_at FROM anonymous_licenses WHERE token_hash = ?"
            )
                .bind(tokenHash)
                .first()) as any;
            if (!row || row.status !== "active" || row.tier !== "max" || Number(row.expires_at) <= Date.now()) {
                return json({ error: "Active iLing Max license required for priority support." }, 403);
            }

            const ticketId = "SUP-" + crypto.randomUUID().slice(0, 8).toUpperCase();
            await env.DB.prepare(
                "INSERT INTO support_tickets (id, license_hash, tier, preferred_channel, contact_handle, subject, message, status, created_at) VALUES (?, ?, 'max', ?, ?, ?, ?, 'open', ?)"
            )
                .bind(ticketId, tokenHash, preferredChannel, contactHandle, subject, message, Date.now())
                .run();

            return json({
                success: true,
                ticketId,
                status: "open",
                message: "Priority ticket logged for active Max support.",
            });
        }

        return json({ error: "Unknown payment action" }, 400);
    } catch (err: any) {
        return json({ error: err?.message || "Payment error" }, 500);
    }
};
