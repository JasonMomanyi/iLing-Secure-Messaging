interface Env {
    DB: D1Database;
    MPESA_CONSUMER_KEY?: string;
    MPESA_CONSUMER_SECRET?: string;
    MPESA_SHORTCODE?: string;
    MPESA_PASSKEY?: string;
    MPESA_TRANSACTION_TYPE?: string;
    MPESA_ENV?: string;
    ILING_PASS_SECRET?: string;
}

const MERCHANT_LOCAL_NUMBER = "0794463828";
const MERCHANT_MSISDN = "254794463828";
const MERCHANT_DISPLAY = "+254 794 463 828";
const FX_KES_PER_USD = 130;

interface PlanSpec {
    id: string;
    label: string;
    minKes: number;
    defaultUsdCents: number;
    durationDays: number;
}

const PLANS: Record<string, PlanSpec> = {
    test_pass: {
        id: "test_pass",
        label: "iLing Test Service",
        minKes: 10,
        defaultUsdCents: 8,
        durationDays: 7,
    },
    pro_monthly: {
        id: "pro_monthly",
        label: "iLing Pro Monthly",
        minKes: 259,
        defaultUsdCents: 199,
        durationDays: 30,
    },
    pro_lifetime: {
        id: "pro_lifetime",
        label: "iLing Vault Lifetime",
        minKes: 1299,
        defaultUsdCents: 999,
        durationDays: 3650,
    },
};

const ALLOWED_METHODS = new Set([
    "mpesa_kenya",
    "airtel_kenya",
    "card_global",
    "paypal_global",
    "crypto_usdt",
]);

const CORS_HEADERS: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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

async function ensureSchema(db: D1Database): Promise<void> {
    await db.batch([
        db.prepare(
            `CREATE TABLE IF NOT EXISTS payment_orders (
                id TEXT PRIMARY KEY,
                recipient_hash TEXT NOT NULL,
                plan_id TEXT NOT NULL,
                method TEXT NOT NULL,
                amount_kes INTEGER NOT NULL,
                amount_usd_cents INTEGER NOT NULL,
                payer_phone TEXT,
                merchant_number TEXT NOT NULL DEFAULT '254794463828',
                external_ref TEXT,
                checkout_request_id TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                mode TEXT NOT NULL DEFAULT 'direct_send_money',
                created_at INTEGER DEFAULT (strftime('%s', 'now')),
                updated_at INTEGER DEFAULT (strftime('%s', 'now'))
            )`
        ),
        db.prepare(
            `CREATE TABLE IF NOT EXISTS pro_passes (
                recipient_hash TEXT PRIMARY KEY,
                plan_id TEXT NOT NULL,
                pass_token TEXT NOT NULL,
                order_id TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                expires_at INTEGER NOT NULL,
                updated_at INTEGER DEFAULT (strftime('%s', 'now'))
            )`
        ),
    ]);
}

function normalizeKenyaPhone(raw: string): string | null {
    const cleaned = raw.replace(/[\s\-+()]/g, "");
    if (!cleaned) return null;
    if (/^254[17]\d{8}$/.test(cleaned)) return cleaned;
    if (/^0[17]\d{8}$/.test(cleaned)) return "254" + cleaned.slice(1);
    if (/^[17]\d{8}$/.test(cleaned)) return "254" + cleaned;
    return null;
}

function parseTransactionRef(method: string, rawProof: string): { ok: boolean; ref?: string; error?: string } {
    const trimmed = rawProof.trim();
    if (!trimmed) {
        return { ok: false, error: "Enter the transaction reference or M-Pesa confirmation SMS." };
    }

    if (method === "mpesa_kenya") {
        const upper = trimmed.toUpperCase();
        // Extract standard 10-character M-Pesa receipt code (e.g. SJ72X9K1PQ)
        const mpesaCodeMatch = upper.match(/\b([A-Z][A-Z0-9]{9})\b/);
        if (!mpesaCodeMatch) {
            return {
                ok: false,
                error: "Enter a valid 10-character M-Pesa code (e.g. TJ48X9P2KQ) or full confirmation SMS.",
            };
        }
        // If pasted full SMS text, verify recipient matches test merchant number if phone appears in SMS
        if (upper.includes("SENT TO") && /\b0?7\d{8}\b|\b2547\d{8}\b/.test(upper)) {
            const matchesMerchant =
                upper.includes(MERCHANT_LOCAL_NUMBER) ||
                upper.includes(MERCHANT_MSISDN) ||
                upper.includes("794463828");
            if (!matchesMerchant) {
                return {
                    ok: false,
                    error: `SMS recipient does not match test M-Pesa number ${MERCHANT_LOCAL_NUMBER} (${MERCHANT_DISPLAY}).`,
                };
            }
        }
        return { ok: true, ref: mpesaCodeMatch[1] };
    }

    if (method === "airtel_kenya") {
        const cleaned = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (cleaned.length < 8) {
            return { ok: false, error: "Enter a valid Airtel Money transaction ID (8+ characters)." };
        }
        return { ok: true, ref: cleaned.slice(0, 32) };
    }

    const refClean = trimmed.replace(/\s+/g, "");
    if (refClean.length < 6 || refClean.length > 120) {
        return { ok: false, error: "Enter a valid transaction reference (6–120 characters)." };
    }
    return { ok: true, ref: refClean };
}

function resolvePlanByAmount(requestedPlanId: string, customKes?: number): {
    plan: PlanSpec;
    amountKes: number;
    amountUsdCents: number;
} {
    const requested = PLANS[requestedPlanId] || PLANS.test_pass;
    const kes =
        typeof customKes === "number" && Number.isFinite(customKes) && customKes >= 10
            ? Math.round(customKes)
            : requested.minKes;

    let plan = requested;
    if (kes >= PLANS.pro_lifetime.minKes) {
        plan = PLANS.pro_lifetime;
    } else if (kes >= PLANS.pro_monthly.minKes) {
        plan = PLANS.pro_monthly;
    } else {
        plan = PLANS.test_pass;
    }

    const usdCents = Math.max(8, Math.round((kes / FX_KES_PER_USD) * 100));
    return { plan, amountKes: kes, amountUsdCents: usdCents };
}

function darajaTimestamp(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
        d.getUTCFullYear() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds())
    );
}

function hasDarajaConfig(env: Env): boolean {
    return Boolean(
        env.MPESA_CONSUMER_KEY &&
            env.MPESA_CONSUMER_SECRET &&
            env.MPESA_SHORTCODE &&
            env.MPESA_PASSKEY
    );
}

async function initiateDarajaStkPush(
    env: Env,
    callbackUrl: string,
    phoneMsisdn: string,
    amountKes: number,
    orderId: string
): Promise<{
    ok: boolean;
    checkoutRequestId?: string;
    customerMessage?: string;
    error?: string;
}> {
    const base =
        env.MPESA_ENV === "production"
            ? "https://api.safaricom.co.ke"
            : "https://sandbox.safaricom.co.ke";

    const auth = btoa(`${env.MPESA_CONSUMER_KEY}:${env.MPESA_CONSUMER_SECRET}`);
    const tokenRes = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${auth}` },
    });
    if (!tokenRes.ok) {
        return { ok: false, error: `Daraja OAuth failed (${tokenRes.status})` };
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
        return { ok: false, error: "Daraja returned empty access token" };
    }

    const ts = darajaTimestamp();
    const shortcode = env.MPESA_SHORTCODE!;
    const password = btoa(`${shortcode}${env.MPESA_PASSKEY!}${ts}`);

    const stkBody = {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: ts,
        TransactionType: env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline",
        Amount: amountKes,
        PartyA: phoneMsisdn,
        PartyB: shortcode,
        PhoneNumber: phoneMsisdn,
        CallBackURL: callbackUrl,
        AccountReference: orderId,
        TransactionDesc: "iLing Pro Service",
    };

    const stkRes = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(stkBody),
    });
    const stkJson = (await stkRes.json()) as any;
    if (!stkRes.ok || stkJson.ResponseCode !== "0") {
        return {
            ok: false,
            error: stkJson.errorMessage || stkJson.ResponseDescription || "Daraja STK push declined",
        };
    }

    return {
        ok: true,
        checkoutRequestId: stkJson.CheckoutRequestID,
        customerMessage: stkJson.CustomerMessage || "Check your phone and enter M-Pesa PIN.",
    };
}

async function grantProPass(
    db: D1Database,
    recipientHash: string,
    plan: PlanSpec,
    orderId: string,
    envSecret?: string
): Promise<{ passToken: string; expiresAtMs: number }> {
    const expiresAtMs = Date.now() + plan.durationDays * 86_400_000;
    const raw = `${recipientHash.slice(0, 10)}:${plan.id}:${orderId}:${expiresAtMs}`;
    const msgBytes = new TextEncoder().encode((envSecret || "iling-public-pass-v1") + ":" + raw);
    const digest = await crypto.subtle.digest("SHA-256", msgBytes);
    const hex = Array.from(new Uint8Array(digest))
        .slice(0, 6)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    const passToken = `ILPRO-${plan.id.toUpperCase()}-${hex}`;

    await db
        .prepare(
            `INSERT INTO pro_passes (recipient_hash, plan_id, pass_token, order_id, active, expires_at, updated_at)
             VALUES (?, ?, ?, ?, 1, ?, strftime('%s', 'now'))
             ON CONFLICT(recipient_hash) DO UPDATE SET
               plan_id = excluded.plan_id,
               pass_token = excluded.pass_token,
               order_id = excluded.order_id,
               active = 1,
               expires_at = excluded.expires_at,
               updated_at = strftime('%s', 'now')`
        )
        .bind(recipientHash, plan.id, passToken, orderId, expiresAtMs)
        .run();

    return { passToken, expiresAtMs };
}

export const onRequestOptions: PagesFunction<Env> = async () => {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const onRequestGet: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    try {
        await ensureSchema(env.DB);
        const url = new URL(request.url);
        const recipientHash = url.searchParams.get("recipient_hash") || "";
        const orderId = url.searchParams.get("order_id") || "";

        if (orderId) {
            const order = await env.DB.prepare(
                "SELECT id, recipient_hash, plan_id, method, amount_kes, amount_usd_cents, payer_phone, merchant_number, external_ref, status, mode, created_at FROM payment_orders WHERE id = ?"
            )
                .bind(orderId)
                .first();
            const passRow = recipientHash
                ? await env.DB.prepare(
                      "SELECT recipient_hash, plan_id, pass_token, order_id, active, expires_at FROM pro_passes WHERE recipient_hash = ?"
                  )
                      .bind(recipientHash)
                      .first()
                : null;
            return jsonResponse({ order: order ?? null, activePass: passRow ?? null });
        }

        let activePass: Record<string, unknown> | null = null;
        let recentOrders: Record<string, unknown>[] = [];
        if (recipientHash) {
            activePass = await env.DB.prepare(
                "SELECT recipient_hash, plan_id, pass_token, order_id, active, expires_at FROM pro_passes WHERE recipient_hash = ? AND active = 1 AND expires_at > ?"
            )
                .bind(recipientHash, Date.now())
                .first();

            const ordersRes = await env.DB.prepare(
                "SELECT id, plan_id, method, amount_kes, amount_usd_cents, payer_phone, merchant_number, external_ref, status, mode, created_at FROM payment_orders WHERE recipient_hash = ? ORDER BY created_at DESC LIMIT 10"
            )
                .bind(recipientHash)
                .all();
            recentOrders = ordersRes.results as Record<string, unknown>[];
        }

        return jsonResponse({
            merchantLocalNumber: MERCHANT_LOCAL_NUMBER,
            merchantMsisdn: MERCHANT_MSISDN,
            merchantDisplay: MERCHANT_DISPLAY,
            fxKesPerUsd: FX_KES_PER_USD,
            minDepositKes: 10,
            minDepositUsd: 0.08,
            darajaLive: hasDarajaConfig(env),
            plans: Object.values(PLANS),
            activePass: activePass ?? null,
            recentOrders,
        });
    } catch (err: any) {
        return jsonResponse({ error: err?.message || "Payment status error" }, 500);
    }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
    const { request, env } = context;
    try {
        await ensureSchema(env.DB);
        const url = new URL(request.url);
        const queryAction = url.searchParams.get("action");
        const body = (await request.json()) as any;

        // Safaricom Daraja STK callback webhook
        if (queryAction === "daraja_callback" || body?.Body?.stkCallback) {
            const cb = body?.Body?.stkCallback;
            if (!cb?.CheckoutRequestID) {
                return jsonResponse({ ResultCode: 0, ResultDesc: "Ignored invalid payload" });
            }
            const checkoutId = String(cb.CheckoutRequestID);
            const order = (await env.DB.prepare(
                "SELECT id, recipient_hash, plan_id FROM payment_orders WHERE checkout_request_id = ?"
            )
                .bind(checkoutId)
                .first()) as { id: string; recipient_hash: string; plan_id: string } | null;

            if (order && cb.ResultCode === 0) {
                const items: any[] = cb?.CallbackMetadata?.Item || [];
                const receipt =
                    items.find((i) => i.Name === "MpesaReceiptNumber")?.Value || checkoutId;
                await env.DB.prepare(
                    "UPDATE payment_orders SET status = 'confirmed', external_ref = ?, updated_at = strftime('%s', 'now') WHERE id = ?"
                )
                    .bind(String(receipt), order.id)
                    .run();
                const plan = PLANS[order.plan_id] || PLANS.test_pass;
                await grantProPass(env.DB, order.recipient_hash, plan, order.id, env.ILING_PASS_SECRET);
            } else if (order) {
                await env.DB.prepare(
                    "UPDATE payment_orders SET status = 'failed', updated_at = strftime('%s', 'now') WHERE id = ?"
                )
                    .bind(order.id)
                    .run();
            }
            return jsonResponse({ ResultCode: 0, ResultDesc: "Accepted" });
        }

        const action = String(body?.action || "create_intent");
        const recipientHash = String(body?.recipient_hash || "").trim();
        if (!recipientHash || recipientHash.length < 8) {
            return jsonResponse({ error: "Missing device recipient_hash identity" }, 400);
        }

        if (action === "create_intent") {
            const method = String(body?.method || "mpesa_kenya");
            if (!ALLOWED_METHODS.has(method)) {
                return jsonResponse({ error: "Unsupported payment method" }, 400);
            }
            const customKes = body?.amount_kes !== undefined ? Number(body.amount_kes) : undefined;
            if (customKes !== undefined && (!Number.isFinite(customKes) || customKes < 10)) {
                return jsonResponse({ error: "Minimum deposit is 10 KES (0.08 USD)." }, 400);
            }

            const { plan, amountKes, amountUsdCents } = resolvePlanByAmount(
                String(body?.plan_id || "test_pass"),
                customKes
            );

            let normalizedPayerPhone: string | null = null;
            if (method === "mpesa_kenya" || method === "airtel_kenya") {
                const rawPhone = String(body?.phone || "");
                normalizedPayerPhone = normalizeKenyaPhone(rawPhone);
                if (!normalizedPayerPhone) {
                    return jsonResponse(
                        { error: "Enter a valid Kenya mobile number (e.g. 07XXXXXXXX or 2547XXXXXXXX)." },
                        400
                    );
                }
            }

            const orderId = "ILP-" + crypto.randomUUID().slice(0, 8).toUpperCase();
            let mode = "direct_send_money";
            let checkoutRequestId: string | null = null;
            let instruction = `Send ${amountKes} KES directly via M-Pesa / Airtel Money to ${MERCHANT_LOCAL_NUMBER} (${MERCHANT_DISPLAY}), then enter your transaction code below to activate ${plan.label}.`;

            if (method === "mpesa_kenya" && hasDarajaConfig(env) && normalizedPayerPhone) {
                const stk = await initiateDarajaStkPush(
                    env,
                    `${url.origin}/api/payments?action=daraja_callback`,
                    normalizedPayerPhone,
                    amountKes,
                    orderId
                );
                if (stk.ok && stk.checkoutRequestId) {
                    mode = "daraja_stk";
                    checkoutRequestId = stk.checkoutRequestId;
                    instruction = stk.customerMessage || "M-Pesa STK prompt sent to your phone.";
                }
            } else if (method === "card_global") {
                instruction = `Complete ${amountKes} KES ($${(amountUsdCents / 100).toFixed(2)} USD) card authorization or send directly via M-Pesa Global to ${MERCHANT_DISPLAY}, then submit your authorization ref.`;
            } else if (method === "paypal_global") {
                instruction = `Send $${(amountUsdCents / 100).toFixed(2)} USD (~${amountKes} KES) via PayPal / Xoom to mobile ${MERCHANT_DISPLAY}, then paste your PayPal Transaction ID.`;
            } else if (method === "crypto_usdt") {
                instruction = `Transfer $${(amountUsdCents / 100).toFixed(2)} USDT equiv (${amountKes} KES) or P2P KES to ${MERCHANT_LOCAL_NUMBER}, then paste your TxID hash.`;
            }

            await env.DB.prepare(
                `INSERT INTO payment_orders (id, recipient_hash, plan_id, method, amount_kes, amount_usd_cents, payer_phone, merchant_number, checkout_request_id, status, mode)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
            )
                .bind(
                    orderId,
                    recipientHash,
                    plan.id,
                    method,
                    amountKes,
                    amountUsdCents,
                    normalizedPayerPhone,
                    MERCHANT_MSISDN,
                    checkoutRequestId,
                    mode
                )
                .run();

            return jsonResponse({
                success: true,
                orderId,
                mode,
                status: "pending",
                planId: plan.id,
                planLabel: plan.label,
                amountKes,
                amountUsd: Number((amountUsdCents / 100).toFixed(2)),
                merchantLocalNumber: MERCHANT_LOCAL_NUMBER,
                merchantMsisdn: MERCHANT_MSISDN,
                merchantDisplay: MERCHANT_DISPLAY,
                checkoutRequestId,
                instruction,
            });
        }

        if (action === "confirm_reference") {
            const orderId = String(body?.order_id || "").trim();
            const rawProof = String(body?.reference || "");
            const order = (await env.DB.prepare(
                "SELECT id, recipient_hash, plan_id, method, amount_kes, status FROM payment_orders WHERE id = ? AND recipient_hash = ?"
            )
                .bind(orderId, recipientHash)
                .first()) as {
                id: string;
                recipient_hash: string;
                plan_id: string;
                method: string;
                amount_kes: number;
                status: string;
            } | null;

            if (!order) {
                return jsonResponse({ error: "Payment order not found for this device." }, 404);
            }

            const parsed = parseTransactionRef(order.method, rawProof);
            if (!parsed.ok || !parsed.ref) {
                return jsonResponse({ error: parsed.error || "Invalid payment reference" }, 400);
            }

            // Reject duplicate reuse of the same transaction code across different confirmed orders
            const dup = await env.DB.prepare(
                "SELECT id FROM payment_orders WHERE external_ref = ? AND status = 'confirmed' AND id != ?"
            )
                .bind(parsed.ref, order.id)
                .first();
            if (dup) {
                return jsonResponse({ error: "Transaction reference has already been redeemed." }, 409);
            }

            await env.DB.prepare(
                "UPDATE payment_orders SET status = 'confirmed', external_ref = ?, updated_at = strftime('%s', 'now') WHERE id = ?"
            )
                .bind(parsed.ref, order.id)
                .run();

            const plan = PLANS[order.plan_id] || PLANS.test_pass;
            const pass = await grantProPass(env.DB, recipientHash, plan, order.id, env.ILING_PASS_SECRET);

            return jsonResponse({
                success: true,
                status: "confirmed",
                orderId: order.id,
                planId: plan.id,
                planLabel: plan.label,
                reference: parsed.ref,
                passToken: pass.passToken,
                expiresAtMs: pass.expiresAtMs,
            });
        }

        if (action === "activate_sandbox") {
            const plan = PLANS[String(body?.plan_id || "test_pass")] || PLANS.test_pass;
            const orderId = "SANDBOX-" + crypto.randomUUID().slice(0, 6).toUpperCase();
            await env.DB.prepare(
                `INSERT INTO payment_orders (id, recipient_hash, plan_id, method, amount_kes, amount_usd_cents, payer_phone, merchant_number, external_ref, status, mode)
                 VALUES (?, ?, ?, 'sandbox_qa', ?, ?, ?, ?, ?, 'sandbox_active', 'sandbox_qa')`
            )
                .bind(
                    orderId,
                    recipientHash,
                    plan.id,
                    plan.minKes,
                    plan.defaultUsdCents,
                    MERCHANT_MSISDN,
                    MERCHANT_MSISDN,
                    orderId
                )
                .run();
            const pass = await grantProPass(env.DB, recipientHash, plan, orderId, env.ILING_PASS_SECRET);
            return jsonResponse({
                success: true,
                sandbox: true,
                orderId,
                planId: plan.id,
                planLabel: plan.label,
                passToken: pass.passToken,
                expiresAtMs: pass.expiresAtMs,
            });
        }

        return jsonResponse({ error: "Unknown action" }, 400);
    } catch (err: any) {
        return jsonResponse({ error: err?.message || "Payment operation failed" }, 500);
    }
};
