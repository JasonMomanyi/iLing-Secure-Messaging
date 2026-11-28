# iLing Secure Messaging

![iLing Shield](public/logo-hero.jpg)

**Speak Without Footprints.** Cross-platform end-to-end encrypted ephemeral messaging built with a **native Java + Kotlin Android app** (`android/`) and a **Cloudflare Pages + D1 Web Client & Blind-Drop Relay** at the root (`src/`, `functions/`).

- **Live Web App & Relay:** [https://iling-secure-v1.pages.dev/](https://iling-secure-v1.pages.dev/)
- **Latest Android APK Release:** [Download Latest iLing APK](https://github.com/JasonMomanyi/iLing-Secure-Messaging/releases/latest)
- **Native Android Entry Point:** [`android/`](android/) ([`android/app`](android/app), [`android/core-crypto`](android/core-crypto), [`android/core-protocol`](android/core-protocol), [`android/transport-core`](android/transport-core), [`android/transport-android`](android/transport-android))
- **Android APK Releases Workflow:** [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml)

---

## Developer
- **Author:** Jason Momanyi
- **Website:** [https://jasonmomanyi.co.ke](https://jasonmomanyi.co.ke)
- **Discord Profile:** [Discord User (1092210946547654730)](https://discord.com/users/1092210946547654730)
- **Discord Server:** [https://discord.gg/TaSkJfsf57](https://discord.gg/TaSkJfsf57)

---

## Project Layout

| Path | Stack | Purpose |
| :--- | :--- | :--- |
| [`android/core-crypto`](android/core-crypto) | **Pure Java** | X25519 ECDH, Ed25519 signatures, HKDF-SHA256, AES-256-GCM Sealed-Sender envelopes, 60-digit Safety Numbers, PBKDF2 backups. |
| [`android/core-protocol`](android/core-protocol) | **Pure Java** | Binary frame codec, `iling://v1/pair?...` QR pairing URI parser, group `adminBurnLimit` enforcement, DTN `OutboxQueue`, `PacketDeduplicator`. |
| [`android/transport-core`](android/transport-core) | **Java + Kotlin** | HTTP Blind-Drop relay client, embedded `LocalBlindDropRelay`, TCP `LanSocketTransport`, `AudioFskCodec` PCM modem, `TwoWayMessengerNode`. |
| [`android/transport-android`](android/transport-android) | **Java + Kotlin** | Android `NsdManager` LAN discovery, BLE GATT Mesh (`16B` chunking + multi-hop relay), `AudioTrack`/`AudioRecord` FSK driver, API 21–36 permission helpers. |
| [`android/app`](android/app) | **Kotlin + Java** | Jetpack Compose Material 3 UI, Room + SQLCipher encrypted DB, `KeyVaultManager` (API 21–36), `ScreenSecurityBridge` (`FLAG_SECURE`, `ScreenCaptureCallback`, `IME_FLAG_NO_PERSONALIZED_LEARNING`), CameraX + offline ZXing QR. |
| [`src/`](src/) | **Angular 18 + TS** | Web client upgraded to share the exact v2 E2EE wire protocol (`@noble/curves` X25519 + Ed25519, `@noble/hashes` HKDF/PBKDF2, WebCrypto AES-GCM), offline QR (`qrcode`), webcam QR scanner (`jsqr`), Web Bluetooth GATT mesh, Audio FSK modem, **iLing Pro M-Pesa / Card / Crypto checkout**, and embedded latest APK download. |
| [`functions/api/`](functions/api) & [`schema.sql`](schema.sql) | **Cloudflare Workers + D1** | Blind-drop relay API (`/api/messages`) and Pro checkout/M-Pesa payment verification API (`/api/payments`). |

---

## Local Verification & Release

### Web App & Relay
```bash
npm install
npm run build
```

### Native Android (API 21–36)
```bash
cd android
./gradlew :core-crypto:test :core-protocol:test :transport-core:test :app:testDebugUnitTest
./gradlew :app:assembleDebug :app:assembleRelease
```

### GitHub APK Release
Push a tag (e.g., `git tag v2.4.0 && git push origin v2.4.0`) to trigger [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml). Configure `ILING_KEYSTORE_BASE64`, `ILING_KEYSTORE_PASSWORD`, `ILING_KEY_ALIAS`, and `ILING_KEY_PASSWORD` in GitHub Repository Secrets for signed releases.
