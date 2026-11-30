/** Typed protocol, Tor routing, feature separation, and privacy filter specs for iLing v2.9.0. */
export type EntitlementTier = 'free' | 'pro' | 'max';
export type ProxyRouteMode = 'DIRECT' | 'EMBEDDED_TOR' | 'ORBOT_LOCAL' | 'CUSTOM_SOCKS5' | 'CUSTOM_HTTP';

export interface TrackerDomainRule {
  readonly host: string;
  readonly category: string;
}

export interface ProxyRouteSpec {
  readonly mode: ProxyRouteMode;
  readonly defaultHost: string;
  readonly defaultPort: number;
  readonly minTier: EntitlementTier;
  readonly supportsOnionDnsBypass: boolean;
  readonly description: string;
}

export interface FileEnvelopeSpec {
  readonly prefix: '::file1::';
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly sha256Hex: string;
  readonly viewOnce: boolean;
  readonly exifScrubbed: boolean;
  readonly burnTtlMs: number;
}

export interface BrowserSanitizeTestCase {
  readonly inputUrl: string;
  readonly expectedCleanUrl: string;
  readonly blockedTrackerSample: string;
}

export interface PrivacyComplianceVector {
  readonly vectorId: string;
  readonly tier: EntitlementTier;
  readonly pingId: string;
  readonly rttExpectedMs: number;
  readonly fileEnvelope: FileEnvelopeSpec;
  readonly browserSanitizeCase: BrowserSanitizeTestCase;
}

export const TRACKER_DOMAIN_RULES: readonly TrackerDomainRule[] = [
  {
    "host": "doubleclick.net",
    "category": "ad_network"
  },
  {
    "host": "googlesyndication.com",
    "category": "ad_network"
  },
  {
    "host": "googleadservices.com",
    "category": "ad_network"
  },
  {
    "host": "google-analytics.com",
    "category": "analytics"
  },
  {
    "host": "googletagmanager.com",
    "category": "tag_manager"
  },
  {
    "host": "adservice.google.com",
    "category": "ad_network"
  },
  {
    "host": "analytics.google.com",
    "category": "analytics"
  },
  {
    "host": "connect.facebook.net",
    "category": "social_pixel"
  },
  {
    "host": "pixel.facebook.com",
    "category": "social_pixel"
  },
  {
    "host": "analytics.tiktok.com",
    "category": "telemetry"
  },
  {
    "host": "scorecardresearch.com",
    "category": "analytics"
  },
  {
    "host": "quantserve.com",
    "category": "analytics"
  },
  {
    "host": "mixpanel.com",
    "category": "telemetry"
  },
  {
    "host": "segment.io",
    "category": "telemetry"
  },
  {
    "host": "api.segment.io",
    "category": "telemetry"
  },
  {
    "host": "hotjar.com",
    "category": "session_replay"
  },
  {
    "host": "ads-twitter.com",
    "category": "ad_network"
  },
  {
    "host": "analytics.twitter.com",
    "category": "analytics"
  },
  {
    "host": "criteo.com",
    "category": "retargeting"
  },
  {
    "host": "taboola.com",
    "category": "content_recommendation"
  },
  {
    "host": "outbrain.com",
    "category": "content_recommendation"
  },
  {
    "host": "amplitude.com",
    "category": "telemetry"
  },
  {
    "host": "sentry.io",
    "category": "telemetry"
  },
  {
    "host": "branch.io",
    "category": "attribution"
  },
  {
    "host": "appsflyer.com",
    "category": "attribution"
  },
  {
    "host": "adjust.com",
    "category": "attribution"
  },
  {
    "host": "omtrdc.net",
    "category": "analytics"
  }
];

export const PROXY_ROUTE_SPECS: readonly ProxyRouteSpec[] = [
  {
    "mode": "DIRECT",
    "defaultHost": "127.0.0.1",
    "defaultPort": 0,
    "minTier": "free",
    "supportsOnionDnsBypass": false,
    "description": "Direct TLS relay and WebView transport"
  },
  {
    "mode": "EMBEDDED_TOR",
    "defaultHost": "127.0.0.1",
    "defaultPort": 9050,
    "minTier": "pro",
    "supportsOnionDnsBypass": true,
    "description": "Embedded TorService SOCKS5 + HTTP tunnel + .onion resolution"
  },
  {
    "mode": "ORBOT_LOCAL",
    "defaultHost": "127.0.0.1",
    "defaultPort": 9050,
    "minTier": "pro",
    "supportsOnionDnsBypass": true,
    "description": "Local Orbot daemon SOCKS5 proxy at 127.0.0.1:9050"
  },
  {
    "mode": "CUSTOM_SOCKS5",
    "defaultHost": "127.0.0.1",
    "defaultPort": 1080,
    "minTier": "pro",
    "supportsOnionDnsBypass": true,
    "description": "User-configured SOCKS5 proxy router"
  },
  {
    "mode": "CUSTOM_HTTP",
    "defaultHost": "127.0.0.1",
    "defaultPort": 8118,
    "minTier": "pro",
    "supportsOnionDnsBypass": false,
    "description": "User-configured HTTP CONNECT proxy router"
  }
];

export const PRIVACY_COMPLIANCE_VECTORS: readonly PrivacyComplianceVector[] = [
  {
    "vectorId": "V29-0001",
    "tier": "free",
    "pingId": "ping-1dee6e3ec67dc803",
    "rttExpectedMs": 26,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-001.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 2048,
      "sha256Hex": "0c936681d6364549829376287dc38bec66c112eb6a7f95a65d129354715a540f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-1.org/doc?utm_source=camp&fbclid=abc1&q=tor&si=1",
      "expectedCleanUrl": "https://example-1.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=1"
    }
  },
  {
    "vectorId": "V29-0002",
    "tier": "pro",
    "pingId": "ping-b97db4a9f4329615",
    "rttExpectedMs": 27,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-002.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 3072,
      "sha256Hex": "b16eff2138b608206ad0260451a1f79bdeddd7b3b81b0334326a7fcaabe1a776",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-2.org/doc?utm_source=camp&fbclid=abc2&q=tor&si=2",
      "expectedCleanUrl": "https://example-2.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=2"
    }
  },
  {
    "vectorId": "V29-0003",
    "tier": "max",
    "pingId": "ping-094f5333853b2f38",
    "rttExpectedMs": 28,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-003.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 4096,
      "sha256Hex": "e1d84bf3c85163a13989686a955f03ea1376a3fdeaf6aea2cf0ac9c3a8701ca4",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-3.org/doc?utm_source=camp&fbclid=abc3&q=tor&si=3",
      "expectedCleanUrl": "https://example-3.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=3"
    }
  },
  {
    "vectorId": "V29-0004",
    "tier": "pro",
    "pingId": "ping-99df86594a989227",
    "rttExpectedMs": 29,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-004.png",
      "mimeType": "image/png",
      "sizeBytes": 5120,
      "sha256Hex": "2a27a73c84d1d8156a5e949bacdb846228cbbf5bc8d4193da267209a4bb8cd95",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-4.org/doc?utm_source=camp&fbclid=abc4&q=tor&si=4",
      "expectedCleanUrl": "https://example-4.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=4"
    }
  },
  {
    "vectorId": "V29-0005",
    "tier": "free",
    "pingId": "ping-014b941a777483aa",
    "rttExpectedMs": 30,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-005.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 6144,
      "sha256Hex": "b6bba71ae5838e468bafea0497615684161566842fde7bd3da7a645fc3c4efb4",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-5.org/doc?utm_source=camp&fbclid=abc5&q=tor&si=5",
      "expectedCleanUrl": "https://example-5.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=5"
    }
  },
  {
    "vectorId": "V29-0006",
    "tier": "max",
    "pingId": "ping-c432836760e319b0",
    "rttExpectedMs": 31,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-006.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 7168,
      "sha256Hex": "a735e6712fab5b33b336efec0c466cf5debbb58cc42928e6890e785d28f60379",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-6.org/doc?utm_source=camp&fbclid=abc6&q=tor&si=6",
      "expectedCleanUrl": "https://example-6.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=6"
    }
  },
  {
    "vectorId": "V29-0007",
    "tier": "free",
    "pingId": "ping-a8a56438d73bf036",
    "rttExpectedMs": 32,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-007.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 8192,
      "sha256Hex": "a0632839464bde63d23cac5629fa977420f31a945b551a6f58e15f9bfb1b3cd6",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-7.org/doc?utm_source=camp&fbclid=abc7&q=tor&si=7",
      "expectedCleanUrl": "https://example-7.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=7"
    }
  },
  {
    "vectorId": "V29-0008",
    "tier": "pro",
    "pingId": "ping-c7902d77ad80c5b2",
    "rttExpectedMs": 33,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-008.png",
      "mimeType": "image/png",
      "sizeBytes": 9216,
      "sha256Hex": "0e9a88226d0ea2801b3faec601b4ab36e0045a4995f2100c18e2236d480d0e8f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-8.org/doc?utm_source=camp&fbclid=abc8&q=tor&si=8",
      "expectedCleanUrl": "https://example-8.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=8"
    }
  },
  {
    "vectorId": "V29-0009",
    "tier": "max",
    "pingId": "ping-36bb3d09281744a5",
    "rttExpectedMs": 34,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-009.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 10240,
      "sha256Hex": "85db1823ec17a54aa496b30b3b90ae6808f3d366eb9d9041873c49fa5560f122",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-9.org/doc?utm_source=camp&fbclid=abc9&q=tor&si=9",
      "expectedCleanUrl": "https://example-9.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=9"
    }
  },
  {
    "vectorId": "V29-0010",
    "tier": "pro",
    "pingId": "ping-6769b2bd163892a5",
    "rttExpectedMs": 35,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-010.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 11264,
      "sha256Hex": "35006d2726b1f97b189fafbe7a3c250208ef9a4311a79cde4dc119ccbaceba7b",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-10.org/doc?utm_source=camp&fbclid=abc10&q=tor&si=10",
      "expectedCleanUrl": "https://example-10.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=10"
    }
  },
  {
    "vectorId": "V29-0011",
    "tier": "free",
    "pingId": "ping-f25524c44fef786b",
    "rttExpectedMs": 36,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-011.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 12288,
      "sha256Hex": "fe43e0a70dc15e24f513795fdbe448df83f9e9625515996b2bbee67ffb9b6a74",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-11.org/doc?utm_source=camp&fbclid=abc11&q=tor&si=11",
      "expectedCleanUrl": "https://example-11.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=11"
    }
  },
  {
    "vectorId": "V29-0012",
    "tier": "max",
    "pingId": "ping-6adc4de867b0dacf",
    "rttExpectedMs": 37,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-012.png",
      "mimeType": "image/png",
      "sizeBytes": 13312,
      "sha256Hex": "19d8a18dc26029d835dbde8fa4452b2e7afd59960ba57b3036c867fa3cec9312",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-12.org/doc?utm_source=camp&fbclid=abc12&q=tor&si=12",
      "expectedCleanUrl": "https://example-12.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=12"
    }
  },
  {
    "vectorId": "V29-0013",
    "tier": "free",
    "pingId": "ping-48221700a605ce54",
    "rttExpectedMs": 38,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-013.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 14336,
      "sha256Hex": "4b0c14f0d6296c3aeba928b98d52d49c53c60f9f00f5b4b01779560447058cf3",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-13.org/doc?utm_source=camp&fbclid=abc13&q=tor&si=13",
      "expectedCleanUrl": "https://example-13.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=13"
    }
  },
  {
    "vectorId": "V29-0014",
    "tier": "pro",
    "pingId": "ping-8f9fa6aaa5a944f1",
    "rttExpectedMs": 39,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-014.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 15360,
      "sha256Hex": "0dc8e85b81da0455fbf233a7dc657c484573fb8be7c8cab9ebafa2c14e6ca247",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-14.org/doc?utm_source=camp&fbclid=abc14&q=tor&si=14",
      "expectedCleanUrl": "https://example-14.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=14"
    }
  },
  {
    "vectorId": "V29-0015",
    "tier": "max",
    "pingId": "ping-57119a916ccde529",
    "rttExpectedMs": 40,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-015.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 16384,
      "sha256Hex": "e18ece06121b7075eea52f82b1a1ddc30dfaf3a51a469fb0de70dd34893ed7b5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-15.org/doc?utm_source=camp&fbclid=abc15&q=tor&si=15",
      "expectedCleanUrl": "https://example-15.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=15"
    }
  },
  {
    "vectorId": "V29-0016",
    "tier": "pro",
    "pingId": "ping-7116294d67a559c9",
    "rttExpectedMs": 41,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-016.png",
      "mimeType": "image/png",
      "sizeBytes": 17408,
      "sha256Hex": "e6c958d1654e4dca2508df85522de5175e890efac9484207735dc467d1588639",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-16.org/doc?utm_source=camp&fbclid=abc16&q=tor&si=16",
      "expectedCleanUrl": "https://example-16.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=16"
    }
  },
  {
    "vectorId": "V29-0017",
    "tier": "free",
    "pingId": "ping-04f990ad715154b1",
    "rttExpectedMs": 42,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-017.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 18432,
      "sha256Hex": "5c56b141485449af48f5c598ea2f9d84ba0a2311b3985ea66f510e2e2c11b9e6",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-17.org/doc?utm_source=camp&fbclid=abc17&q=tor&si=17",
      "expectedCleanUrl": "https://example-17.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=17"
    }
  },
  {
    "vectorId": "V29-0018",
    "tier": "max",
    "pingId": "ping-58900d6a134b5fd6",
    "rttExpectedMs": 43,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-018.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 19456,
      "sha256Hex": "b568c54046fcad038392ecfdc886ee92954600c4d00738bd328941a341945ea3",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-18.org/doc?utm_source=camp&fbclid=abc18&q=tor&si=18",
      "expectedCleanUrl": "https://example-18.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=18"
    }
  },
  {
    "vectorId": "V29-0019",
    "tier": "free",
    "pingId": "ping-23869e7ee3dda6d1",
    "rttExpectedMs": 44,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-019.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 20480,
      "sha256Hex": "86c97d859262e16f1bb58c67ec1665948b43568a8fec97dd94418ac70db8f69d",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-19.org/doc?utm_source=camp&fbclid=abc19&q=tor&si=19",
      "expectedCleanUrl": "https://example-19.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=19"
    }
  },
  {
    "vectorId": "V29-0020",
    "tier": "pro",
    "pingId": "ping-909e8b59212129dc",
    "rttExpectedMs": 45,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-020.png",
      "mimeType": "image/png",
      "sizeBytes": 21504,
      "sha256Hex": "a7991ce5c34dface4c946b6540f05ed390819784710e3b3aa5a98929d3a2aad4",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-20.org/doc?utm_source=camp&fbclid=abc20&q=tor&si=20",
      "expectedCleanUrl": "https://example-20.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=20"
    }
  },
  {
    "vectorId": "V29-0021",
    "tier": "max",
    "pingId": "ping-223b810c6df23a71",
    "rttExpectedMs": 46,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-021.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 22528,
      "sha256Hex": "f0d84f577ee241561bdce2046d910a8720e620e26783efab0aff92c83fc5a3a3",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-21.org/doc?utm_source=camp&fbclid=abc21&q=tor&si=21",
      "expectedCleanUrl": "https://example-21.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=21"
    }
  },
  {
    "vectorId": "V29-0022",
    "tier": "pro",
    "pingId": "ping-b9567250148d7d83",
    "rttExpectedMs": 47,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-022.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 23552,
      "sha256Hex": "ab9f70e908ee9b6e2f1c862a9589a184b4f2075eeceacbfdbdfbbc8252e9b2d0",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-22.org/doc?utm_source=camp&fbclid=abc22&q=tor&si=22",
      "expectedCleanUrl": "https://example-22.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=22"
    }
  },
  {
    "vectorId": "V29-0023",
    "tier": "free",
    "pingId": "ping-1132b2fcb9bd7e13",
    "rttExpectedMs": 48,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-023.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 24576,
      "sha256Hex": "9434a5a5c81caa606775711ce86dd6ea91469fe6368bd022e4b209f57f16a8ba",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-23.org/doc?utm_source=camp&fbclid=abc23&q=tor&si=23",
      "expectedCleanUrl": "https://example-23.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=23"
    }
  },
  {
    "vectorId": "V29-0024",
    "tier": "max",
    "pingId": "ping-2752a24d6b4907a2",
    "rttExpectedMs": 49,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-024.png",
      "mimeType": "image/png",
      "sizeBytes": 25600,
      "sha256Hex": "f044635ef0385d77e6fbf4a24180545c34d51a93723df39a93ce052ddb6cfac0",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-24.org/doc?utm_source=camp&fbclid=abc24&q=tor&si=24",
      "expectedCleanUrl": "https://example-24.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=24"
    }
  },
  {
    "vectorId": "V29-0025",
    "tier": "free",
    "pingId": "ping-0d6456f218acfe55",
    "rttExpectedMs": 50,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-025.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 26624,
      "sha256Hex": "a379312380e7b34a775f159cb58d51015e7bbb7273f52a7610cc9648e002136b",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-25.org/doc?utm_source=camp&fbclid=abc25&q=tor&si=25",
      "expectedCleanUrl": "https://example-25.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=25"
    }
  },
  {
    "vectorId": "V29-0026",
    "tier": "pro",
    "pingId": "ping-b1c87a958844e93f",
    "rttExpectedMs": 51,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-026.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 27648,
      "sha256Hex": "9ef507eadd244157eb2fff525c99e8a6a70b276f90be33a10f83f31467b92472",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-26.org/doc?utm_source=camp&fbclid=abc26&q=tor&si=26",
      "expectedCleanUrl": "https://example-26.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=26"
    }
  },
  {
    "vectorId": "V29-0027",
    "tier": "max",
    "pingId": "ping-9cacaca073b5605f",
    "rttExpectedMs": 52,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-027.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 28672,
      "sha256Hex": "b76f9986c1820f96e527436ba1b2dafe62935cee9e837efeaba38d193d845fb4",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-27.org/doc?utm_source=camp&fbclid=abc27&q=tor&si=27",
      "expectedCleanUrl": "https://example-27.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=27"
    }
  },
  {
    "vectorId": "V29-0028",
    "tier": "pro",
    "pingId": "ping-ef369d76fa7aa0b5",
    "rttExpectedMs": 53,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-028.png",
      "mimeType": "image/png",
      "sizeBytes": 29696,
      "sha256Hex": "e8582b0e4ed92c5175ac6c1f358d8c0db6b5565a83cc44eff0c7cd082dbc4219",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-28.org/doc?utm_source=camp&fbclid=abc28&q=tor&si=28",
      "expectedCleanUrl": "https://example-28.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=28"
    }
  },
  {
    "vectorId": "V29-0029",
    "tier": "free",
    "pingId": "ping-e75cd691bb0d0f77",
    "rttExpectedMs": 54,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-029.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 30720,
      "sha256Hex": "f8b93512a18164a79a6ae51413ededecfd9dd9b22a2125f914ad2b6f23177270",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-29.org/doc?utm_source=camp&fbclid=abc29&q=tor&si=29",
      "expectedCleanUrl": "https://example-29.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=29"
    }
  },
  {
    "vectorId": "V29-0030",
    "tier": "max",
    "pingId": "ping-86d912581f5d1008",
    "rttExpectedMs": 55,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-030.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 31744,
      "sha256Hex": "e96d8e0528e79f9dfc8cd6cd528f9093ffc1913fbd0c36c11020570b87644e87",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-30.org/doc?utm_source=camp&fbclid=abc30&q=tor&si=30",
      "expectedCleanUrl": "https://example-30.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=30"
    }
  },
  {
    "vectorId": "V29-0031",
    "tier": "free",
    "pingId": "ping-1611c030dd5743da",
    "rttExpectedMs": 56,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-031.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 32768,
      "sha256Hex": "4ff2bf7c39929a8a66b8b121d98befd03370a82483f3afa0f5628c27e611e855",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-31.org/doc?utm_source=camp&fbclid=abc31&q=tor&si=31",
      "expectedCleanUrl": "https://example-31.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=31"
    }
  },
  {
    "vectorId": "V29-0032",
    "tier": "pro",
    "pingId": "ping-47be55b77a90bb00",
    "rttExpectedMs": 57,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-032.png",
      "mimeType": "image/png",
      "sizeBytes": 33792,
      "sha256Hex": "d898a960fb59adabdd0775da228177c4ee7e75c3590095189f156a4dab71eb40",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-32.org/doc?utm_source=camp&fbclid=abc32&q=tor&si=32",
      "expectedCleanUrl": "https://example-32.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=32"
    }
  },
  {
    "vectorId": "V29-0033",
    "tier": "max",
    "pingId": "ping-490c111edb193238",
    "rttExpectedMs": 58,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-033.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 34816,
      "sha256Hex": "ea3c2ef6dff78f1ae8a2990f2be28c9247a34a6bc8d8f6c6be46194077865556",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-33.org/doc?utm_source=camp&fbclid=abc33&q=tor&si=33",
      "expectedCleanUrl": "https://example-33.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=33"
    }
  },
  {
    "vectorId": "V29-0034",
    "tier": "pro",
    "pingId": "ping-81e946fad32a1d0f",
    "rttExpectedMs": 59,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-034.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 35840,
      "sha256Hex": "222f948a27c3f9685f3f305bba53e00ddae374fd0cda959ab1a4a4b157ea828e",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-34.org/doc?utm_source=camp&fbclid=abc34&q=tor&si=34",
      "expectedCleanUrl": "https://example-34.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=34"
    }
  },
  {
    "vectorId": "V29-0035",
    "tier": "free",
    "pingId": "ping-336877f230dab9d3",
    "rttExpectedMs": 60,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-035.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 36864,
      "sha256Hex": "fa0b06ab73d120561fa346c764830d1f582434d368ff8fa30aef6ed662f18e2f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-35.org/doc?utm_source=camp&fbclid=abc35&q=tor&si=35",
      "expectedCleanUrl": "https://example-35.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=35"
    }
  },
  {
    "vectorId": "V29-0036",
    "tier": "max",
    "pingId": "ping-e038fd72609d8f36",
    "rttExpectedMs": 61,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-036.png",
      "mimeType": "image/png",
      "sizeBytes": 37888,
      "sha256Hex": "c72d0fd0ad91dc89d650accea65616bfca1760151fd4577ab39ee235cba14c00",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-36.org/doc?utm_source=camp&fbclid=abc36&q=tor&si=36",
      "expectedCleanUrl": "https://example-36.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=36"
    }
  },
  {
    "vectorId": "V29-0037",
    "tier": "free",
    "pingId": "ping-5c03d78f13ef4a95",
    "rttExpectedMs": 62,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-037.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 38912,
      "sha256Hex": "cc8057cd317a0cda005a91d33b1396354ec7ca7bd5d5a5a892283c6930240759",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-37.org/doc?utm_source=camp&fbclid=abc37&q=tor&si=37",
      "expectedCleanUrl": "https://example-37.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=37"
    }
  },
  {
    "vectorId": "V29-0038",
    "tier": "pro",
    "pingId": "ping-d1fd40eec56ea2c8",
    "rttExpectedMs": 63,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-038.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 39936,
      "sha256Hex": "fb4eaee0f65cc067534422c4c53dbf9947b297fcaa0c7051f45ad2f0f34437fb",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-38.org/doc?utm_source=camp&fbclid=abc38&q=tor&si=38",
      "expectedCleanUrl": "https://example-38.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=38"
    }
  },
  {
    "vectorId": "V29-0039",
    "tier": "max",
    "pingId": "ping-086f9046d7d9e5b8",
    "rttExpectedMs": 64,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-039.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 40960,
      "sha256Hex": "e62540387a2457fe2e3ff099d4a9391392e91c931fe90e0176a608c818f86cd5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-39.org/doc?utm_source=camp&fbclid=abc39&q=tor&si=39",
      "expectedCleanUrl": "https://example-39.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=39"
    }
  },
  {
    "vectorId": "V29-0040",
    "tier": "pro",
    "pingId": "ping-0d72657a3ead9cb3",
    "rttExpectedMs": 65,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-040.png",
      "mimeType": "image/png",
      "sizeBytes": 41984,
      "sha256Hex": "26f0b09e152208ab6a6703294f941ffd78a7fdf2adab204bf091136bb36cc5ba",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-40.org/doc?utm_source=camp&fbclid=abc40&q=tor&si=40",
      "expectedCleanUrl": "https://example-40.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=40"
    }
  },
  {
    "vectorId": "V29-0041",
    "tier": "free",
    "pingId": "ping-a90d2fefa00654e1",
    "rttExpectedMs": 66,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-041.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 43008,
      "sha256Hex": "7a7e6d8ef965dc0d7fc305793c717cd74ed2b5ce835b66f9d60159db04a08e0d",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-41.org/doc?utm_source=camp&fbclid=abc41&q=tor&si=41",
      "expectedCleanUrl": "https://example-41.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=41"
    }
  },
  {
    "vectorId": "V29-0042",
    "tier": "max",
    "pingId": "ping-2a37bb7c87d67815",
    "rttExpectedMs": 67,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-042.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 44032,
      "sha256Hex": "0f57bf81434eb878445c39bbea93669f3b383dadf9db95c916c2185d811604d7",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-42.org/doc?utm_source=camp&fbclid=abc42&q=tor&si=42",
      "expectedCleanUrl": "https://example-42.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=42"
    }
  },
  {
    "vectorId": "V29-0043",
    "tier": "free",
    "pingId": "ping-dc49005c09a29511",
    "rttExpectedMs": 68,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-043.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 45056,
      "sha256Hex": "55c7558fb81208209302bb437bda803bfea7f23e0936a859f9330df299ccaa83",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-43.org/doc?utm_source=camp&fbclid=abc43&q=tor&si=43",
      "expectedCleanUrl": "https://example-43.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=43"
    }
  },
  {
    "vectorId": "V29-0044",
    "tier": "pro",
    "pingId": "ping-67d5acec61f9273d",
    "rttExpectedMs": 69,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-044.png",
      "mimeType": "image/png",
      "sizeBytes": 46080,
      "sha256Hex": "2c774e9e90377954975f5d4de1f11128ae2bc0318aea0cc05be2a41dce7bcc92",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-44.org/doc?utm_source=camp&fbclid=abc44&q=tor&si=44",
      "expectedCleanUrl": "https://example-44.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=44"
    }
  },
  {
    "vectorId": "V29-0045",
    "tier": "max",
    "pingId": "ping-5c34f9bae6c88e19",
    "rttExpectedMs": 70,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-045.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 47104,
      "sha256Hex": "d01aaf476fa6a4c9b033e1cdc7eaefed7e335bb0501f6e283a594eea5be56277",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-45.org/doc?utm_source=camp&fbclid=abc45&q=tor&si=45",
      "expectedCleanUrl": "https://example-45.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=45"
    }
  },
  {
    "vectorId": "V29-0046",
    "tier": "pro",
    "pingId": "ping-f83b399d19aaaddd",
    "rttExpectedMs": 71,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-046.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 48128,
      "sha256Hex": "bfa99fcf5faef1bdfe4c3c7fb2c4012f592f6fdaaa38c224b9c6263aed0ef61b",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-46.org/doc?utm_source=camp&fbclid=abc46&q=tor&si=46",
      "expectedCleanUrl": "https://example-46.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=46"
    }
  },
  {
    "vectorId": "V29-0047",
    "tier": "free",
    "pingId": "ping-59c172e32fd9ecc6",
    "rttExpectedMs": 72,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-047.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 49152,
      "sha256Hex": "7dd9052a254e3469a1811497b3ca95b2a2bc222c023f688e99f55d797e3ec2e5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-47.org/doc?utm_source=camp&fbclid=abc47&q=tor&si=47",
      "expectedCleanUrl": "https://example-47.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=47"
    }
  },
  {
    "vectorId": "V29-0048",
    "tier": "max",
    "pingId": "ping-0edc8d0b63518087",
    "rttExpectedMs": 73,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-048.png",
      "mimeType": "image/png",
      "sizeBytes": 50176,
      "sha256Hex": "42c1c0af630e3c26280c748fafe05ca1e9b14b7f5f6868a41dcc9a1f0e74489c",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-48.org/doc?utm_source=camp&fbclid=abc48&q=tor&si=48",
      "expectedCleanUrl": "https://example-48.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=48"
    }
  },
  {
    "vectorId": "V29-0049",
    "tier": "free",
    "pingId": "ping-b6d4b0415e0e0f0d",
    "rttExpectedMs": 74,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-049.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 51200,
      "sha256Hex": "a43def7956c0464a69c6252032855a746e94dfbbd1d4e74dd5970c2c25daf63a",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-49.org/doc?utm_source=camp&fbclid=abc49&q=tor&si=49",
      "expectedCleanUrl": "https://example-49.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=49"
    }
  },
  {
    "vectorId": "V29-0050",
    "tier": "pro",
    "pingId": "ping-a28bb3ddccfa76ad",
    "rttExpectedMs": 75,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-050.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 52224,
      "sha256Hex": "14ebbd90f1fe5edeb16cbe4b557a81bac0808e22b8f7aa6204a8d423b8d63c33",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-50.org/doc?utm_source=camp&fbclid=abc50&q=tor&si=50",
      "expectedCleanUrl": "https://example-50.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=50"
    }
  },
  {
    "vectorId": "V29-0051",
    "tier": "max",
    "pingId": "ping-a5e6a3e3e4100f22",
    "rttExpectedMs": 76,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-051.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 53248,
      "sha256Hex": "84662a87dad9f17a505a2b9dd45025fe2663390f9a24e8d379f54955fa19429f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-51.org/doc?utm_source=camp&fbclid=abc51&q=tor&si=51",
      "expectedCleanUrl": "https://example-51.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=51"
    }
  },
  {
    "vectorId": "V29-0052",
    "tier": "pro",
    "pingId": "ping-d4a1ed5cf3cf6945",
    "rttExpectedMs": 77,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-052.png",
      "mimeType": "image/png",
      "sizeBytes": 54272,
      "sha256Hex": "262bdead43895db6810cd8f17ef91e611cb72b3fa8ea62d393c42ac871413a87",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-52.org/doc?utm_source=camp&fbclid=abc52&q=tor&si=52",
      "expectedCleanUrl": "https://example-52.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=52"
    }
  },
  {
    "vectorId": "V29-0053",
    "tier": "free",
    "pingId": "ping-5d5a5c137afff3a3",
    "rttExpectedMs": 78,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-053.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 55296,
      "sha256Hex": "9f4d232bf042fbd9bcc3e687d557af1d15a0440321f1861063f433fca8ade6b7",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-53.org/doc?utm_source=camp&fbclid=abc53&q=tor&si=53",
      "expectedCleanUrl": "https://example-53.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=53"
    }
  },
  {
    "vectorId": "V29-0054",
    "tier": "max",
    "pingId": "ping-0ebcc68b14b0f04a",
    "rttExpectedMs": 79,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-054.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 56320,
      "sha256Hex": "8e6930dfa0650e225a880e1f612647d94ae85f3da8cf535036c36dfb37bf9374",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-54.org/doc?utm_source=camp&fbclid=abc54&q=tor&si=54",
      "expectedCleanUrl": "https://example-54.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=54"
    }
  },
  {
    "vectorId": "V29-0055",
    "tier": "free",
    "pingId": "ping-8d8baf92c090ec3b",
    "rttExpectedMs": 80,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-055.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 57344,
      "sha256Hex": "9dd84eadb22ee88979185c2f66d2567ff7c19b97213aeb617e02ee00f4edf5b2",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-55.org/doc?utm_source=camp&fbclid=abc55&q=tor&si=55",
      "expectedCleanUrl": "https://example-55.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=55"
    }
  },
  {
    "vectorId": "V29-0056",
    "tier": "pro",
    "pingId": "ping-b71b7ba9ecc8956f",
    "rttExpectedMs": 81,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-056.png",
      "mimeType": "image/png",
      "sizeBytes": 58368,
      "sha256Hex": "785d012086ee5e3c09ddc79fdd8bf47d06b52b70408df1a5e63eca0ce49c7169",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-56.org/doc?utm_source=camp&fbclid=abc56&q=tor&si=56",
      "expectedCleanUrl": "https://example-56.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=56"
    }
  },
  {
    "vectorId": "V29-0057",
    "tier": "max",
    "pingId": "ping-8ee12ffd35a72949",
    "rttExpectedMs": 82,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-057.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 59392,
      "sha256Hex": "ad572b09a77216da4b64d03db1742069e6bff9ddedf7ca7e0c59c1c58a48e8ff",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-57.org/doc?utm_source=camp&fbclid=abc57&q=tor&si=57",
      "expectedCleanUrl": "https://example-57.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=57"
    }
  },
  {
    "vectorId": "V29-0058",
    "tier": "pro",
    "pingId": "ping-89734753a3507235",
    "rttExpectedMs": 83,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-058.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 60416,
      "sha256Hex": "4a971ced76ea3372ecb8760cd2f55a79bc9a2db4025b058a8ab2008c18d9d74f",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-58.org/doc?utm_source=camp&fbclid=abc58&q=tor&si=58",
      "expectedCleanUrl": "https://example-58.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=58"
    }
  },
  {
    "vectorId": "V29-0059",
    "tier": "free",
    "pingId": "ping-ad3e034a6999f3a6",
    "rttExpectedMs": 84,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-059.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 61440,
      "sha256Hex": "121ef1f194493e2b092d16ea1e57c6bcdfdf5034d95b8e19a34548a4293f4a1c",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-59.org/doc?utm_source=camp&fbclid=abc59&q=tor&si=59",
      "expectedCleanUrl": "https://example-59.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=59"
    }
  },
  {
    "vectorId": "V29-0060",
    "tier": "max",
    "pingId": "ping-c16c7da19cb3a18d",
    "rttExpectedMs": 85,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-060.png",
      "mimeType": "image/png",
      "sizeBytes": 62464,
      "sha256Hex": "a2e10d7dec66a2da851b27bdfa091f9f09210df893d3dbd3f3a88895948509ce",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-60.org/doc?utm_source=camp&fbclid=abc60&q=tor&si=60",
      "expectedCleanUrl": "https://example-60.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=60"
    }
  },
  {
    "vectorId": "V29-0061",
    "tier": "free",
    "pingId": "ping-c0ff3457bec4e298",
    "rttExpectedMs": 86,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-061.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 63488,
      "sha256Hex": "48e5284e9d59cc53f037546b8f8385956b36f4f413b1592e2b258b7280f8733c",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-61.org/doc?utm_source=camp&fbclid=abc61&q=tor&si=61",
      "expectedCleanUrl": "https://example-61.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=61"
    }
  },
  {
    "vectorId": "V29-0062",
    "tier": "pro",
    "pingId": "ping-d8b9f4070804b2b5",
    "rttExpectedMs": 87,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-062.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 64512,
      "sha256Hex": "e1cb585bcdb9a74379bd6a41a220f04bfb1812caec28612819683add8d890b5c",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-62.org/doc?utm_source=camp&fbclid=abc62&q=tor&si=62",
      "expectedCleanUrl": "https://example-62.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=62"
    }
  },
  {
    "vectorId": "V29-0063",
    "tier": "max",
    "pingId": "ping-c63f7cbdc834ab2e",
    "rttExpectedMs": 88,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-063.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 65536,
      "sha256Hex": "6d13275c4f1f2e402c701e42f44a1d5a8acb3d9d6e6d54be3a0485ea86dd4555",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-63.org/doc?utm_source=camp&fbclid=abc63&q=tor&si=63",
      "expectedCleanUrl": "https://example-63.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=63"
    }
  },
  {
    "vectorId": "V29-0064",
    "tier": "pro",
    "pingId": "ping-b8b31ade28244d6f",
    "rttExpectedMs": 89,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-064.png",
      "mimeType": "image/png",
      "sizeBytes": 66560,
      "sha256Hex": "a631987551cd3752902e167fefcdab2cb8b6f8b430e21bef9365f1764083bb2e",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-64.org/doc?utm_source=camp&fbclid=abc64&q=tor&si=64",
      "expectedCleanUrl": "https://example-64.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=64"
    }
  },
  {
    "vectorId": "V29-0065",
    "tier": "free",
    "pingId": "ping-e24987ca14fd602f",
    "rttExpectedMs": 90,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-065.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 67584,
      "sha256Hex": "a6f4638bc954693955c06ca04e19130c2e3954d397c71a272f0cde3ca56c2aa6",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-65.org/doc?utm_source=camp&fbclid=abc65&q=tor&si=65",
      "expectedCleanUrl": "https://example-65.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=65"
    }
  },
  {
    "vectorId": "V29-0066",
    "tier": "max",
    "pingId": "ping-deb4478aa3cf03ea",
    "rttExpectedMs": 91,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-066.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 68608,
      "sha256Hex": "9678db3b6ae25be8bac382dfd0d42752854257a7e8ce5d6feb95a16861d0e104",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-66.org/doc?utm_source=camp&fbclid=abc66&q=tor&si=66",
      "expectedCleanUrl": "https://example-66.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=66"
    }
  },
  {
    "vectorId": "V29-0067",
    "tier": "free",
    "pingId": "ping-9ac4eaac5c7d7dff",
    "rttExpectedMs": 92,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-067.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 69632,
      "sha256Hex": "9558a762b39eb64ace696d53c3ce289528e9720ebf3568d0bc1d39b66f207778",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-67.org/doc?utm_source=camp&fbclid=abc67&q=tor&si=67",
      "expectedCleanUrl": "https://example-67.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=67"
    }
  },
  {
    "vectorId": "V29-0068",
    "tier": "pro",
    "pingId": "ping-7da97de11d8c494c",
    "rttExpectedMs": 93,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-068.png",
      "mimeType": "image/png",
      "sizeBytes": 70656,
      "sha256Hex": "b8f684cb437a2704e7e4a0a6e08aede53215da4d0e183d0e20227bdacb7ec0df",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-68.org/doc?utm_source=camp&fbclid=abc68&q=tor&si=68",
      "expectedCleanUrl": "https://example-68.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=68"
    }
  },
  {
    "vectorId": "V29-0069",
    "tier": "max",
    "pingId": "ping-a2350dee24919f06",
    "rttExpectedMs": 94,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-069.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 71680,
      "sha256Hex": "2b07fec60177c6fb8aa39c85887fa67c97d9a3df5c9b3119ff1628b5ee18500b",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-69.org/doc?utm_source=camp&fbclid=abc69&q=tor&si=69",
      "expectedCleanUrl": "https://example-69.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=69"
    }
  },
  {
    "vectorId": "V29-0070",
    "tier": "pro",
    "pingId": "ping-87a305707a47be4c",
    "rttExpectedMs": 95,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-070.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 72704,
      "sha256Hex": "3e174c914fd02f5bcbd516a618d153a0c71e3fc16e28fe73c818388320ee661a",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-70.org/doc?utm_source=camp&fbclid=abc70&q=tor&si=70",
      "expectedCleanUrl": "https://example-70.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=70"
    }
  },
  {
    "vectorId": "V29-0071",
    "tier": "free",
    "pingId": "ping-6ca241963753a43b",
    "rttExpectedMs": 96,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-071.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 73728,
      "sha256Hex": "913c2d6427c88e0f8f609d29c3c15c4ec1909f0d28cb4886ea0ef66231814a45",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-71.org/doc?utm_source=camp&fbclid=abc71&q=tor&si=71",
      "expectedCleanUrl": "https://example-71.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=71"
    }
  },
  {
    "vectorId": "V29-0072",
    "tier": "max",
    "pingId": "ping-061eb0283a677211",
    "rttExpectedMs": 97,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-072.png",
      "mimeType": "image/png",
      "sizeBytes": 74752,
      "sha256Hex": "7e23fb94fb1aef32a8045a42e80575979fcf99f82c357120e1caf87cb17b5818",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-72.org/doc?utm_source=camp&fbclid=abc72&q=tor&si=72",
      "expectedCleanUrl": "https://example-72.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=72"
    }
  },
  {
    "vectorId": "V29-0073",
    "tier": "free",
    "pingId": "ping-877f4c3bddc3cfda",
    "rttExpectedMs": 98,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-073.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 75776,
      "sha256Hex": "0523588f673f7aec5042aa815319d27b21b89e0c423301731df8e7d13bd0149c",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-73.org/doc?utm_source=camp&fbclid=abc73&q=tor&si=73",
      "expectedCleanUrl": "https://example-73.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=73"
    }
  },
  {
    "vectorId": "V29-0074",
    "tier": "pro",
    "pingId": "ping-0bde1849bd05a2b2",
    "rttExpectedMs": 99,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-074.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 76800,
      "sha256Hex": "7ab78114400795e3793d333f92682cde1bd4b6d91a6510ebf0679845c477acc2",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-74.org/doc?utm_source=camp&fbclid=abc74&q=tor&si=74",
      "expectedCleanUrl": "https://example-74.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=74"
    }
  },
  {
    "vectorId": "V29-0075",
    "tier": "max",
    "pingId": "ping-4dc5416cf64609d4",
    "rttExpectedMs": 100,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-075.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 77824,
      "sha256Hex": "cb6ecc75b49d085545efac233350e4b69929f2768f38276b8bc0be52a90ffcd7",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-75.org/doc?utm_source=camp&fbclid=abc75&q=tor&si=75",
      "expectedCleanUrl": "https://example-75.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=75"
    }
  },
  {
    "vectorId": "V29-0076",
    "tier": "pro",
    "pingId": "ping-f20e7429e491645b",
    "rttExpectedMs": 101,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-076.png",
      "mimeType": "image/png",
      "sizeBytes": 78848,
      "sha256Hex": "a41ca954c98b308d07b445c9a6ec75d12b038c946be8456f716df5863f0e7c1f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-76.org/doc?utm_source=camp&fbclid=abc76&q=tor&si=76",
      "expectedCleanUrl": "https://example-76.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=76"
    }
  },
  {
    "vectorId": "V29-0077",
    "tier": "free",
    "pingId": "ping-644cd7e72c3282ba",
    "rttExpectedMs": 102,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-077.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 79872,
      "sha256Hex": "4a1bac8f1aa144e6ac373f6281a056965fa907fa707737ed90c98e7bb3c81f2a",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-77.org/doc?utm_source=camp&fbclid=abc77&q=tor&si=77",
      "expectedCleanUrl": "https://example-77.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=77"
    }
  },
  {
    "vectorId": "V29-0078",
    "tier": "max",
    "pingId": "ping-59feea16442e96ba",
    "rttExpectedMs": 103,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-078.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 80896,
      "sha256Hex": "ec40c1d3211a60d74d3013e9d2d074e2347cc3ab17a5fe8418547d158d8edc26",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-78.org/doc?utm_source=camp&fbclid=abc78&q=tor&si=78",
      "expectedCleanUrl": "https://example-78.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=78"
    }
  },
  {
    "vectorId": "V29-0079",
    "tier": "free",
    "pingId": "ping-8c7ed1ef33c64682",
    "rttExpectedMs": 104,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-079.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 81920,
      "sha256Hex": "f0363af9f4f27a64c1186097273a9ff44c9d4588b33a15aa905f861aa5a442e7",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-79.org/doc?utm_source=camp&fbclid=abc79&q=tor&si=79",
      "expectedCleanUrl": "https://example-79.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=79"
    }
  },
  {
    "vectorId": "V29-0080",
    "tier": "pro",
    "pingId": "ping-960b8afcdb1d26d6",
    "rttExpectedMs": 105,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-080.png",
      "mimeType": "image/png",
      "sizeBytes": 82944,
      "sha256Hex": "30b70b6767e824f13e0300ba74a197aaeabeae6b553de0379818f60b318c3403",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-80.org/doc?utm_source=camp&fbclid=abc80&q=tor&si=80",
      "expectedCleanUrl": "https://example-80.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=80"
    }
  },
  {
    "vectorId": "V29-0081",
    "tier": "max",
    "pingId": "ping-d059a7903f311ba3",
    "rttExpectedMs": 106,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-081.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 83968,
      "sha256Hex": "580b3036716610652f5302e1c10d6b04a7c341e61499c28c9edff095aa5eaee5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-81.org/doc?utm_source=camp&fbclid=abc81&q=tor&si=81",
      "expectedCleanUrl": "https://example-81.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=81"
    }
  },
  {
    "vectorId": "V29-0082",
    "tier": "pro",
    "pingId": "ping-77d52369ce4d6cbf",
    "rttExpectedMs": 107,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-082.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 84992,
      "sha256Hex": "63287d72f0c8530add07f91d0767b0e12dc205d8c185d8abb0e98850e60828d3",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-82.org/doc?utm_source=camp&fbclid=abc82&q=tor&si=82",
      "expectedCleanUrl": "https://example-82.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=82"
    }
  },
  {
    "vectorId": "V29-0083",
    "tier": "free",
    "pingId": "ping-d24d3d8c66416a23",
    "rttExpectedMs": 108,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-083.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 86016,
      "sha256Hex": "a3a0d909ce3159da8e6608f62092caf0038d0c5f29e59885f7f49c2191741102",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-83.org/doc?utm_source=camp&fbclid=abc83&q=tor&si=83",
      "expectedCleanUrl": "https://example-83.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=83"
    }
  },
  {
    "vectorId": "V29-0084",
    "tier": "max",
    "pingId": "ping-f1a1d5126faaf484",
    "rttExpectedMs": 109,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-084.png",
      "mimeType": "image/png",
      "sizeBytes": 87040,
      "sha256Hex": "d9c77b9bf59a352092f532c6be2371cac52f7ce4aac98eafb231abad24338865",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-84.org/doc?utm_source=camp&fbclid=abc84&q=tor&si=84",
      "expectedCleanUrl": "https://example-84.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=84"
    }
  },
  {
    "vectorId": "V29-0085",
    "tier": "free",
    "pingId": "ping-f88d0e245f2921a2",
    "rttExpectedMs": 110,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-085.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 88064,
      "sha256Hex": "2e4cfa3f8a4f280f559f0e955cb2b8e1a8d0cdc8f1ab7ae426de39dd21fd3afc",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-85.org/doc?utm_source=camp&fbclid=abc85&q=tor&si=85",
      "expectedCleanUrl": "https://example-85.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=85"
    }
  },
  {
    "vectorId": "V29-0086",
    "tier": "pro",
    "pingId": "ping-8c17f34907e18783",
    "rttExpectedMs": 111,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-086.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 89088,
      "sha256Hex": "fb40f0d669992f97086cb9a39ced40f7069393f04347a6bcf1f842b35bcc26fd",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-86.org/doc?utm_source=camp&fbclid=abc86&q=tor&si=86",
      "expectedCleanUrl": "https://example-86.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=86"
    }
  },
  {
    "vectorId": "V29-0087",
    "tier": "max",
    "pingId": "ping-cae2b834e4e449f7",
    "rttExpectedMs": 112,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-087.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 90112,
      "sha256Hex": "79cca9e2ccd94ebefd04f4cbee42fec66c1519041f17092bcdc507c973a5cda1",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-87.org/doc?utm_source=camp&fbclid=abc87&q=tor&si=87",
      "expectedCleanUrl": "https://example-87.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=87"
    }
  },
  {
    "vectorId": "V29-0088",
    "tier": "pro",
    "pingId": "ping-7ad30dccd16570f3",
    "rttExpectedMs": 113,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-088.png",
      "mimeType": "image/png",
      "sizeBytes": 91136,
      "sha256Hex": "0a90cb3bb414bff6ee3602646684dc90e972c634c3857330342c8f923085ed9e",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-88.org/doc?utm_source=camp&fbclid=abc88&q=tor&si=88",
      "expectedCleanUrl": "https://example-88.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=88"
    }
  },
  {
    "vectorId": "V29-0089",
    "tier": "free",
    "pingId": "ping-c7bcb7e9c830c01a",
    "rttExpectedMs": 114,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-089.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 92160,
      "sha256Hex": "ffaca863090443b7ae8c0d6740b1f750f11c9a94cfa9ce70d3fddb927b1e4f0b",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-89.org/doc?utm_source=camp&fbclid=abc89&q=tor&si=89",
      "expectedCleanUrl": "https://example-89.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=89"
    }
  },
  {
    "vectorId": "V29-0090",
    "tier": "max",
    "pingId": "ping-6136639a8b9452f7",
    "rttExpectedMs": 115,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-090.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 93184,
      "sha256Hex": "30226666b2225e06f5eee6c435c38c3c90d767d41b1919bb085190954208f156",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-90.org/doc?utm_source=camp&fbclid=abc90&q=tor&si=90",
      "expectedCleanUrl": "https://example-90.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=90"
    }
  },
  {
    "vectorId": "V29-0091",
    "tier": "free",
    "pingId": "ping-99682e905838b26f",
    "rttExpectedMs": 116,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-091.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 94208,
      "sha256Hex": "af9cd6633b6e31037ccb2e26a2b9abdff28e2a7fde73e2291d0ff9109ce2e16f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-91.org/doc?utm_source=camp&fbclid=abc91&q=tor&si=91",
      "expectedCleanUrl": "https://example-91.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=91"
    }
  },
  {
    "vectorId": "V29-0092",
    "tier": "pro",
    "pingId": "ping-6984af8e4a5d5094",
    "rttExpectedMs": 117,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-092.png",
      "mimeType": "image/png",
      "sizeBytes": 95232,
      "sha256Hex": "7bf1852a12d49f8da8bab43449b09fdaf0c7370767a1a57cfb311a83d90a82ad",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-92.org/doc?utm_source=camp&fbclid=abc92&q=tor&si=92",
      "expectedCleanUrl": "https://example-92.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=92"
    }
  },
  {
    "vectorId": "V29-0093",
    "tier": "max",
    "pingId": "ping-507bd5c924b27af6",
    "rttExpectedMs": 118,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-093.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 96256,
      "sha256Hex": "761f7b0a578052c8d3069061766c15c6aab27465d3a6cf905628fed4f5613c7f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-93.org/doc?utm_source=camp&fbclid=abc93&q=tor&si=93",
      "expectedCleanUrl": "https://example-93.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=93"
    }
  },
  {
    "vectorId": "V29-0094",
    "tier": "pro",
    "pingId": "ping-02249bfdeb061d18",
    "rttExpectedMs": 119,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-094.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 97280,
      "sha256Hex": "3adbfb8ee8e598cbe506d76da6b1c944b5dff3165eaa897bbe9dc5d5728c3902",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-94.org/doc?utm_source=camp&fbclid=abc94&q=tor&si=94",
      "expectedCleanUrl": "https://example-94.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=94"
    }
  },
  {
    "vectorId": "V29-0095",
    "tier": "free",
    "pingId": "ping-85b8d604745e7750",
    "rttExpectedMs": 120,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-095.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 98304,
      "sha256Hex": "1c22d72ef43b0567527bdcab3ab28c167abe763c3e3cdf9d02f3c27a03fb8573",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-95.org/doc?utm_source=camp&fbclid=abc95&q=tor&si=95",
      "expectedCleanUrl": "https://example-95.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=95"
    }
  },
  {
    "vectorId": "V29-0096",
    "tier": "max",
    "pingId": "ping-6d61aa2a2463fee2",
    "rttExpectedMs": 121,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-096.png",
      "mimeType": "image/png",
      "sizeBytes": 1024,
      "sha256Hex": "aded1a860a9d4ebb4f031f216c0df98526c059c2c056139d83fc1464f471b013",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-96.org/doc?utm_source=camp&fbclid=abc96&q=tor&si=96",
      "expectedCleanUrl": "https://example-96.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=96"
    }
  },
  {
    "vectorId": "V29-0097",
    "tier": "free",
    "pingId": "ping-9a633f87853a1a6b",
    "rttExpectedMs": 122,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-097.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 2048,
      "sha256Hex": "3c10b6237b292d3064d7dc29e1eb8fc1ed0b5ca2794683068d1f65f39c739401",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-97.org/doc?utm_source=camp&fbclid=abc97&q=tor&si=97",
      "expectedCleanUrl": "https://example-97.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=97"
    }
  },
  {
    "vectorId": "V29-0098",
    "tier": "pro",
    "pingId": "ping-f6f57b92b6755f7c",
    "rttExpectedMs": 123,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-098.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 3072,
      "sha256Hex": "c8f2659eaed867be7a6a5d62708858c3aa42e62e5f9a59235fda1817d0e3b1d7",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-98.org/doc?utm_source=camp&fbclid=abc98&q=tor&si=98",
      "expectedCleanUrl": "https://example-98.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=98"
    }
  },
  {
    "vectorId": "V29-0099",
    "tier": "max",
    "pingId": "ping-21e5811e7729ee2c",
    "rttExpectedMs": 124,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-099.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 4096,
      "sha256Hex": "e1c7c3b1092083db41e7c8802b8e804e0811cac40e61fa983dfeeb76b301914f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-99.org/doc?utm_source=camp&fbclid=abc99&q=tor&si=99",
      "expectedCleanUrl": "https://example-99.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=99"
    }
  },
  {
    "vectorId": "V29-0100",
    "tier": "pro",
    "pingId": "ping-981250bb525dcfbf",
    "rttExpectedMs": 125,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-100.png",
      "mimeType": "image/png",
      "sizeBytes": 5120,
      "sha256Hex": "b83d0c50ea7ff792ac20edc09817da320da86392ef135d36d657d0b5ff9cf10a",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-100.org/doc?utm_source=camp&fbclid=abc100&q=tor&si=100",
      "expectedCleanUrl": "https://example-100.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=100"
    }
  },
  {
    "vectorId": "V29-0101",
    "tier": "free",
    "pingId": "ping-2a631ea53616933a",
    "rttExpectedMs": 126,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-101.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 6144,
      "sha256Hex": "0f622a06c04dbf95638f49b3fb39a93c49840f02149b7e22096b2b7a3a344f2f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-101.org/doc?utm_source=camp&fbclid=abc101&q=tor&si=101",
      "expectedCleanUrl": "https://example-101.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=101"
    }
  },
  {
    "vectorId": "V29-0102",
    "tier": "max",
    "pingId": "ping-8c333f4bd5402c11",
    "rttExpectedMs": 127,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-102.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 7168,
      "sha256Hex": "8c68fc63832d474e5bf19ea21accfdba8ecb4bb261ce2ba306a8b66b8d1e3a69",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-102.org/doc?utm_source=camp&fbclid=abc102&q=tor&si=102",
      "expectedCleanUrl": "https://example-102.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=102"
    }
  },
  {
    "vectorId": "V29-0103",
    "tier": "free",
    "pingId": "ping-f8a80cec0f93880f",
    "rttExpectedMs": 128,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-103.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 8192,
      "sha256Hex": "24a5888f93fd60d22ca0a3bc8572da0e53448467d1f37249de89eb528b998dd2",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-103.org/doc?utm_source=camp&fbclid=abc103&q=tor&si=103",
      "expectedCleanUrl": "https://example-103.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=103"
    }
  },
  {
    "vectorId": "V29-0104",
    "tier": "pro",
    "pingId": "ping-96436584849b2695",
    "rttExpectedMs": 129,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-104.png",
      "mimeType": "image/png",
      "sizeBytes": 9216,
      "sha256Hex": "b7a57fe155b56b34c0f6f47fdfedd4a69899d03ddc82afc4eec7d4b7ec46cbff",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-104.org/doc?utm_source=camp&fbclid=abc104&q=tor&si=104",
      "expectedCleanUrl": "https://example-104.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=104"
    }
  },
  {
    "vectorId": "V29-0105",
    "tier": "max",
    "pingId": "ping-d2fa9c0dee372e01",
    "rttExpectedMs": 130,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-105.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 10240,
      "sha256Hex": "2e4d2fe6ddfc68193453d11768017def2e8ad0bbd8811f1bf33ddffbfebc8321",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-105.org/doc?utm_source=camp&fbclid=abc105&q=tor&si=105",
      "expectedCleanUrl": "https://example-105.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=105"
    }
  },
  {
    "vectorId": "V29-0106",
    "tier": "pro",
    "pingId": "ping-7e20ff7eb86c8477",
    "rttExpectedMs": 131,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-106.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 11264,
      "sha256Hex": "04b0a0c5a1be128a83ab2a9ca525875e39036d1262ede87141e500bc3c2eb35e",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-106.org/doc?utm_source=camp&fbclid=abc106&q=tor&si=106",
      "expectedCleanUrl": "https://example-106.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=106"
    }
  },
  {
    "vectorId": "V29-0107",
    "tier": "free",
    "pingId": "ping-de1632a6f275f2ac",
    "rttExpectedMs": 132,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-107.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 12288,
      "sha256Hex": "2061153acea38390d66e13bef8e988428c07d0d606b4ff1499d2fc904f604ad6",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-107.org/doc?utm_source=camp&fbclid=abc107&q=tor&si=107",
      "expectedCleanUrl": "https://example-107.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=107"
    }
  },
  {
    "vectorId": "V29-0108",
    "tier": "max",
    "pingId": "ping-791e990c9d4d2e16",
    "rttExpectedMs": 133,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-108.png",
      "mimeType": "image/png",
      "sizeBytes": 13312,
      "sha256Hex": "3307e32ae002c8306cf0e15026f2119b344d3d03dc24a753325ba12719bdcc42",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-108.org/doc?utm_source=camp&fbclid=abc108&q=tor&si=108",
      "expectedCleanUrl": "https://example-108.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=108"
    }
  },
  {
    "vectorId": "V29-0109",
    "tier": "free",
    "pingId": "ping-2262a3555c287ddf",
    "rttExpectedMs": 134,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-109.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 14336,
      "sha256Hex": "958f27331c27e585864076f2c4c2747e651ba546b54066b67dc3012ad4aaa7c6",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-109.org/doc?utm_source=camp&fbclid=abc109&q=tor&si=109",
      "expectedCleanUrl": "https://example-109.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=109"
    }
  },
  {
    "vectorId": "V29-0110",
    "tier": "pro",
    "pingId": "ping-f7d8a721ccb79e02",
    "rttExpectedMs": 135,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-110.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 15360,
      "sha256Hex": "f7acf76d764b2e110f1bd88c64f493a1672269f6ef3ec62a298a8f2830edaa23",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-110.org/doc?utm_source=camp&fbclid=abc110&q=tor&si=110",
      "expectedCleanUrl": "https://example-110.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=110"
    }
  },
  {
    "vectorId": "V29-0111",
    "tier": "max",
    "pingId": "ping-870153156793a6bb",
    "rttExpectedMs": 136,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-111.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 16384,
      "sha256Hex": "07f05e98ed137ea0c69caf4d7404928887c8f47147d401e80ed3d4eb96f09730",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-111.org/doc?utm_source=camp&fbclid=abc111&q=tor&si=111",
      "expectedCleanUrl": "https://example-111.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=111"
    }
  },
  {
    "vectorId": "V29-0112",
    "tier": "pro",
    "pingId": "ping-3149ec01536498d6",
    "rttExpectedMs": 137,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-112.png",
      "mimeType": "image/png",
      "sizeBytes": 17408,
      "sha256Hex": "c1f83aa375723a85f4ae0ff330553535a338b87b7746c08918b693666ff228c7",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-112.org/doc?utm_source=camp&fbclid=abc112&q=tor&si=112",
      "expectedCleanUrl": "https://example-112.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=112"
    }
  },
  {
    "vectorId": "V29-0113",
    "tier": "free",
    "pingId": "ping-59a7852e78a1fa7b",
    "rttExpectedMs": 138,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-113.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 18432,
      "sha256Hex": "ad27b68284f57d976d4ea4aab78941ce09bea8a19fbbee1991608b154e5a5336",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-113.org/doc?utm_source=camp&fbclid=abc113&q=tor&si=113",
      "expectedCleanUrl": "https://example-113.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=113"
    }
  },
  {
    "vectorId": "V29-0114",
    "tier": "max",
    "pingId": "ping-9e9a28f239c0681a",
    "rttExpectedMs": 139,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-114.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 19456,
      "sha256Hex": "8ec7bf4289d3f5e2d17f381a3aa5562dda49213c55739f6e72eef9e941a39751",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-114.org/doc?utm_source=camp&fbclid=abc114&q=tor&si=114",
      "expectedCleanUrl": "https://example-114.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=114"
    }
  },
  {
    "vectorId": "V29-0115",
    "tier": "free",
    "pingId": "ping-93ef80fa26f0b791",
    "rttExpectedMs": 140,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-115.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 20480,
      "sha256Hex": "b92c82969d2422abbaa51a7b4a77e60d0805edce779e61af8dc379cbde109e85",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-115.org/doc?utm_source=camp&fbclid=abc115&q=tor&si=115",
      "expectedCleanUrl": "https://example-115.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=115"
    }
  },
  {
    "vectorId": "V29-0116",
    "tier": "pro",
    "pingId": "ping-43b782718dac00a7",
    "rttExpectedMs": 141,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-116.png",
      "mimeType": "image/png",
      "sizeBytes": 21504,
      "sha256Hex": "b1e8e9bd0a11d908751bae96a61e21e99ce7a9be9b0075e8e3acfd08de1b7a2a",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-116.org/doc?utm_source=camp&fbclid=abc116&q=tor&si=116",
      "expectedCleanUrl": "https://example-116.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=116"
    }
  },
  {
    "vectorId": "V29-0117",
    "tier": "max",
    "pingId": "ping-2267f36052e6fd27",
    "rttExpectedMs": 142,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-117.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 22528,
      "sha256Hex": "ddf4d101b3c9b5be97be4f79a05b570b7247fca45501a373fc071f0e6b2b0cc4",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-117.org/doc?utm_source=camp&fbclid=abc117&q=tor&si=117",
      "expectedCleanUrl": "https://example-117.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=117"
    }
  },
  {
    "vectorId": "V29-0118",
    "tier": "pro",
    "pingId": "ping-424bdc48905370c5",
    "rttExpectedMs": 143,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-118.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 23552,
      "sha256Hex": "ad584bdb60931a1923a02f1e30a857a2711ff1d80c165877e0a52e245deae6e8",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-118.org/doc?utm_source=camp&fbclid=abc118&q=tor&si=118",
      "expectedCleanUrl": "https://example-118.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=118"
    }
  },
  {
    "vectorId": "V29-0119",
    "tier": "free",
    "pingId": "ping-4c019b10167aeae0",
    "rttExpectedMs": 144,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-119.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 24576,
      "sha256Hex": "b45616daf30c5cf80716ecec004ff296eae865cb75145e210b24e823d232b64a",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-119.org/doc?utm_source=camp&fbclid=abc119&q=tor&si=119",
      "expectedCleanUrl": "https://example-119.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=119"
    }
  },
  {
    "vectorId": "V29-0120",
    "tier": "max",
    "pingId": "ping-26a12ec186eb8af7",
    "rttExpectedMs": 145,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-120.png",
      "mimeType": "image/png",
      "sizeBytes": 25600,
      "sha256Hex": "f090934fb069b7a4ae53e29f2acb92daaa34cbe6b7ddceb23fd1e11940e76590",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-120.org/doc?utm_source=camp&fbclid=abc120&q=tor&si=120",
      "expectedCleanUrl": "https://example-120.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=120"
    }
  },
  {
    "vectorId": "V29-0121",
    "tier": "free",
    "pingId": "ping-d011bb81385c03cf",
    "rttExpectedMs": 146,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-121.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 26624,
      "sha256Hex": "edc0d63581ae6e33b6e805c92d9e91525acb494e5988c42369159a3c958e4464",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-121.org/doc?utm_source=camp&fbclid=abc121&q=tor&si=121",
      "expectedCleanUrl": "https://example-121.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=121"
    }
  },
  {
    "vectorId": "V29-0122",
    "tier": "pro",
    "pingId": "ping-5762c8a793865448",
    "rttExpectedMs": 147,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-122.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 27648,
      "sha256Hex": "3e3559cd1427db3496103822c52de28cde748393452686bc5ade4268f325636a",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-122.org/doc?utm_source=camp&fbclid=abc122&q=tor&si=122",
      "expectedCleanUrl": "https://example-122.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=122"
    }
  },
  {
    "vectorId": "V29-0123",
    "tier": "max",
    "pingId": "ping-88f7ab41b9cca57c",
    "rttExpectedMs": 148,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-123.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 28672,
      "sha256Hex": "0fa3876a48735432c4dacdd47774f98d4253ad373c01b8abb7632512b635978e",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-123.org/doc?utm_source=camp&fbclid=abc123&q=tor&si=123",
      "expectedCleanUrl": "https://example-123.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=123"
    }
  },
  {
    "vectorId": "V29-0124",
    "tier": "pro",
    "pingId": "ping-cc07a4de0f6a895e",
    "rttExpectedMs": 149,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-124.png",
      "mimeType": "image/png",
      "sizeBytes": 29696,
      "sha256Hex": "66b4e0dcb1c54664b61a9bf9c82271b78d76787c6821e1a7251bf342e3c74bfe",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-124.org/doc?utm_source=camp&fbclid=abc124&q=tor&si=124",
      "expectedCleanUrl": "https://example-124.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=124"
    }
  },
  {
    "vectorId": "V29-0125",
    "tier": "free",
    "pingId": "ping-aa7f2245bd9910c7",
    "rttExpectedMs": 150,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-125.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 30720,
      "sha256Hex": "b786cb3ba084e3b6e6b10748a955d64e1031887015d969cda197806cca700a8a",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-125.org/doc?utm_source=camp&fbclid=abc125&q=tor&si=125",
      "expectedCleanUrl": "https://example-125.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=125"
    }
  },
  {
    "vectorId": "V29-0126",
    "tier": "max",
    "pingId": "ping-e7c0d497470a2b72",
    "rttExpectedMs": 151,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-126.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 31744,
      "sha256Hex": "a5dd67bc9f0aa1156e4522309f8c4dc756d64b5f221b29bf9cfc93d572cd96c1",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-126.org/doc?utm_source=camp&fbclid=abc126&q=tor&si=126",
      "expectedCleanUrl": "https://example-126.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=126"
    }
  },
  {
    "vectorId": "V29-0127",
    "tier": "free",
    "pingId": "ping-40f92a3b020fed24",
    "rttExpectedMs": 152,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-127.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 32768,
      "sha256Hex": "74b44d28f5587386053950138e5d992a2495514d9c4734656e947351a59525f0",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-127.org/doc?utm_source=camp&fbclid=abc127&q=tor&si=127",
      "expectedCleanUrl": "https://example-127.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=127"
    }
  },
  {
    "vectorId": "V29-0128",
    "tier": "pro",
    "pingId": "ping-5e5a2d04d9d4e9b1",
    "rttExpectedMs": 153,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-128.png",
      "mimeType": "image/png",
      "sizeBytes": 33792,
      "sha256Hex": "e9a8ab7ba167ba0311a238e2aa36a145d47dc57a06f70d484a8bdaabf9fd0287",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-128.org/doc?utm_source=camp&fbclid=abc128&q=tor&si=128",
      "expectedCleanUrl": "https://example-128.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=128"
    }
  },
  {
    "vectorId": "V29-0129",
    "tier": "max",
    "pingId": "ping-5ce29537cb30191a",
    "rttExpectedMs": 154,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-129.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 34816,
      "sha256Hex": "c670ebc0b0a9b3a10438ac97bfcfd9476da4023648102e736fbc40fb2530cb55",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-129.org/doc?utm_source=camp&fbclid=abc129&q=tor&si=129",
      "expectedCleanUrl": "https://example-129.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=129"
    }
  },
  {
    "vectorId": "V29-0130",
    "tier": "pro",
    "pingId": "ping-21f8d45ad28fd190",
    "rttExpectedMs": 155,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-130.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 35840,
      "sha256Hex": "750875b4fd08b3ce8efbac84c9005d8e321009bae897db9b99d840d29d1d73a2",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-130.org/doc?utm_source=camp&fbclid=abc130&q=tor&si=130",
      "expectedCleanUrl": "https://example-130.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=130"
    }
  },
  {
    "vectorId": "V29-0131",
    "tier": "free",
    "pingId": "ping-58a885720e3b782e",
    "rttExpectedMs": 156,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-131.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 36864,
      "sha256Hex": "c5ebe52efa865854dbd385a6ec695c87c31ee0f98e5d8a996f8b65f88b7f8aa5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-131.org/doc?utm_source=camp&fbclid=abc131&q=tor&si=131",
      "expectedCleanUrl": "https://example-131.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=131"
    }
  },
  {
    "vectorId": "V29-0132",
    "tier": "max",
    "pingId": "ping-a71aac95827bf629",
    "rttExpectedMs": 157,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-132.png",
      "mimeType": "image/png",
      "sizeBytes": 37888,
      "sha256Hex": "1869fe6c5ab9a491da23d0735766b0b86ad5d45fc1a654de81628a73d345bf8e",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-132.org/doc?utm_source=camp&fbclid=abc132&q=tor&si=132",
      "expectedCleanUrl": "https://example-132.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=132"
    }
  },
  {
    "vectorId": "V29-0133",
    "tier": "free",
    "pingId": "ping-89c771d6b1a38da0",
    "rttExpectedMs": 158,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-133.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 38912,
      "sha256Hex": "19650ed71b8ba3052ac9cd1e292998abe0aa55b4687c77649d58774df71bbda2",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-133.org/doc?utm_source=camp&fbclid=abc133&q=tor&si=133",
      "expectedCleanUrl": "https://example-133.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=133"
    }
  },
  {
    "vectorId": "V29-0134",
    "tier": "pro",
    "pingId": "ping-576b406050229528",
    "rttExpectedMs": 159,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-134.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 39936,
      "sha256Hex": "e983b53549a2d53ca15cd6d07ce232da6c502d6881556f5575a751e669338fac",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-134.org/doc?utm_source=camp&fbclid=abc134&q=tor&si=134",
      "expectedCleanUrl": "https://example-134.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=134"
    }
  },
  {
    "vectorId": "V29-0135",
    "tier": "max",
    "pingId": "ping-156e8c162c532ceb",
    "rttExpectedMs": 160,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-135.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 40960,
      "sha256Hex": "6e33adccf87f90ad9280a78b52a5ed02f4b6c6dc29ee6d8f7464a3ab6e436f60",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-135.org/doc?utm_source=camp&fbclid=abc135&q=tor&si=135",
      "expectedCleanUrl": "https://example-135.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=135"
    }
  },
  {
    "vectorId": "V29-0136",
    "tier": "pro",
    "pingId": "ping-50b07c624bdc9dd2",
    "rttExpectedMs": 161,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-136.png",
      "mimeType": "image/png",
      "sizeBytes": 41984,
      "sha256Hex": "4277a2f3dc674faf1ce2adc01901c46fcb371302c96a62848f3fabca6a03a0e4",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-136.org/doc?utm_source=camp&fbclid=abc136&q=tor&si=136",
      "expectedCleanUrl": "https://example-136.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=136"
    }
  },
  {
    "vectorId": "V29-0137",
    "tier": "free",
    "pingId": "ping-ab356e66a7c065e3",
    "rttExpectedMs": 162,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-137.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 43008,
      "sha256Hex": "6f75270b46ce5dc5f0e2293e1fda22be125d7db4408a0c2288edceb6aa4c8726",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-137.org/doc?utm_source=camp&fbclid=abc137&q=tor&si=137",
      "expectedCleanUrl": "https://example-137.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=137"
    }
  },
  {
    "vectorId": "V29-0138",
    "tier": "max",
    "pingId": "ping-c5ca9be06f50a7fc",
    "rttExpectedMs": 163,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-138.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 44032,
      "sha256Hex": "47cb6f13c0b738733ff978435fd96c6f3a47a8e1c2627cb33ecacdfb26e973e4",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-138.org/doc?utm_source=camp&fbclid=abc138&q=tor&si=138",
      "expectedCleanUrl": "https://example-138.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=138"
    }
  },
  {
    "vectorId": "V29-0139",
    "tier": "free",
    "pingId": "ping-b602ab3393562f0e",
    "rttExpectedMs": 164,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-139.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 45056,
      "sha256Hex": "da8eb0e24d4618be0d688583b89e044206ef57b1963e1e8acaf59be16b7e7d82",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-139.org/doc?utm_source=camp&fbclid=abc139&q=tor&si=139",
      "expectedCleanUrl": "https://example-139.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=139"
    }
  },
  {
    "vectorId": "V29-0140",
    "tier": "pro",
    "pingId": "ping-4732e43dadfca322",
    "rttExpectedMs": 165,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-140.png",
      "mimeType": "image/png",
      "sizeBytes": 46080,
      "sha256Hex": "f6180df00667868a38e9e58cf5b1c05f5b360bc5616346d48fc321cc825a154f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-140.org/doc?utm_source=camp&fbclid=abc140&q=tor&si=140",
      "expectedCleanUrl": "https://example-140.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=140"
    }
  },
  {
    "vectorId": "V29-0141",
    "tier": "max",
    "pingId": "ping-f4fa56daf9e63c7d",
    "rttExpectedMs": 166,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-141.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 47104,
      "sha256Hex": "2a84e5eef36c6fb60797eb73653fd30f496b8928a6a909e7b7ee3d2f95d642b1",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-141.org/doc?utm_source=camp&fbclid=abc141&q=tor&si=141",
      "expectedCleanUrl": "https://example-141.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=141"
    }
  },
  {
    "vectorId": "V29-0142",
    "tier": "pro",
    "pingId": "ping-8e9b1e3cb6b23c84",
    "rttExpectedMs": 167,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-142.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 48128,
      "sha256Hex": "c87a41b1f7f72020a9b2dd897994c5839142544f0e117d30aa10684a945e81e8",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-142.org/doc?utm_source=camp&fbclid=abc142&q=tor&si=142",
      "expectedCleanUrl": "https://example-142.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=142"
    }
  },
  {
    "vectorId": "V29-0143",
    "tier": "free",
    "pingId": "ping-4862e75d8ba4e3e2",
    "rttExpectedMs": 168,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-143.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 49152,
      "sha256Hex": "507d84c36344716622b94396e6002450ae4e3f4304ca438279d16edd02949269",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-143.org/doc?utm_source=camp&fbclid=abc143&q=tor&si=143",
      "expectedCleanUrl": "https://example-143.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=143"
    }
  },
  {
    "vectorId": "V29-0144",
    "tier": "max",
    "pingId": "ping-36192bab20628d38",
    "rttExpectedMs": 169,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-144.png",
      "mimeType": "image/png",
      "sizeBytes": 50176,
      "sha256Hex": "bbed8b5f0474a127c49328381b8eb482beb2445cd6552bffd05008a65c093b9f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-144.org/doc?utm_source=camp&fbclid=abc144&q=tor&si=144",
      "expectedCleanUrl": "https://example-144.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=144"
    }
  },
  {
    "vectorId": "V29-0145",
    "tier": "free",
    "pingId": "ping-ace9366a4157c2b6",
    "rttExpectedMs": 170,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-145.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 51200,
      "sha256Hex": "c4724bd8cddb50d05ecf3e4c514ee9b6ea1fff474547ee285fc1ff30b504a9e0",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-145.org/doc?utm_source=camp&fbclid=abc145&q=tor&si=145",
      "expectedCleanUrl": "https://example-145.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=145"
    }
  },
  {
    "vectorId": "V29-0146",
    "tier": "pro",
    "pingId": "ping-7dab46c20178b878",
    "rttExpectedMs": 171,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-146.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 52224,
      "sha256Hex": "ea1333534a80c00c971533acdbb7ce46f159569c57b8db820a13f98886a32936",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-146.org/doc?utm_source=camp&fbclid=abc146&q=tor&si=146",
      "expectedCleanUrl": "https://example-146.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=146"
    }
  },
  {
    "vectorId": "V29-0147",
    "tier": "max",
    "pingId": "ping-1336aa3476c5f92c",
    "rttExpectedMs": 172,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-147.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 53248,
      "sha256Hex": "3c81a59316817bf0c8119376d99c870594316303a7d94c2e6e695a23d0587cf3",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-147.org/doc?utm_source=camp&fbclid=abc147&q=tor&si=147",
      "expectedCleanUrl": "https://example-147.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=147"
    }
  },
  {
    "vectorId": "V29-0148",
    "tier": "pro",
    "pingId": "ping-7a1420c02379f01d",
    "rttExpectedMs": 173,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-148.png",
      "mimeType": "image/png",
      "sizeBytes": 54272,
      "sha256Hex": "f6758c18b147a8bb62f2830266e29f47b3b9cd91c1b404f29b8e8131cced25b8",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-148.org/doc?utm_source=camp&fbclid=abc148&q=tor&si=148",
      "expectedCleanUrl": "https://example-148.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=148"
    }
  },
  {
    "vectorId": "V29-0149",
    "tier": "free",
    "pingId": "ping-a5eda3be0de6aec8",
    "rttExpectedMs": 174,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-149.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 55296,
      "sha256Hex": "ad6fd72263c1d62dcb66dac22dbbd09bdb9d5cbf56086867d41723adfa1d38a8",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-149.org/doc?utm_source=camp&fbclid=abc149&q=tor&si=149",
      "expectedCleanUrl": "https://example-149.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=149"
    }
  },
  {
    "vectorId": "V29-0150",
    "tier": "max",
    "pingId": "ping-171d7b6b03c79675",
    "rttExpectedMs": 175,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-150.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 56320,
      "sha256Hex": "5dbac047897a278d7fa5a6224a061de9aaa6d0b8ac4cb48b5d32b1d36ef6b7b8",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-150.org/doc?utm_source=camp&fbclid=abc150&q=tor&si=150",
      "expectedCleanUrl": "https://example-150.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=150"
    }
  },
  {
    "vectorId": "V29-0151",
    "tier": "free",
    "pingId": "ping-875f7c5cfe851226",
    "rttExpectedMs": 176,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-151.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 57344,
      "sha256Hex": "1793f9a3bcaff4dc69818158b75f347e99490ca0bff757b52fe246acddcb1043",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-151.org/doc?utm_source=camp&fbclid=abc151&q=tor&si=151",
      "expectedCleanUrl": "https://example-151.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=151"
    }
  },
  {
    "vectorId": "V29-0152",
    "tier": "pro",
    "pingId": "ping-0dcbb310c11d3387",
    "rttExpectedMs": 177,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-152.png",
      "mimeType": "image/png",
      "sizeBytes": 58368,
      "sha256Hex": "c3bf19f2876ce6e0c8300dd353a16dacea98617cffeb7904032eeb6a26a8c50d",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-152.org/doc?utm_source=camp&fbclid=abc152&q=tor&si=152",
      "expectedCleanUrl": "https://example-152.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=152"
    }
  },
  {
    "vectorId": "V29-0153",
    "tier": "max",
    "pingId": "ping-1f7da9062da7e660",
    "rttExpectedMs": 178,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-153.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 59392,
      "sha256Hex": "dae9db67025882571ecb5b49956708eb15a77a6322d71dd756e0a7bb11298b4a",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-153.org/doc?utm_source=camp&fbclid=abc153&q=tor&si=153",
      "expectedCleanUrl": "https://example-153.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=153"
    }
  },
  {
    "vectorId": "V29-0154",
    "tier": "pro",
    "pingId": "ping-8f81626cebbb3c54",
    "rttExpectedMs": 179,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-154.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 60416,
      "sha256Hex": "80010c05422a1134353730cdf4e33c75be36eb9c8264554d9b6200e6ac6f15a1",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-154.org/doc?utm_source=camp&fbclid=abc154&q=tor&si=154",
      "expectedCleanUrl": "https://example-154.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=154"
    }
  },
  {
    "vectorId": "V29-0155",
    "tier": "free",
    "pingId": "ping-9106ec530de5c43a",
    "rttExpectedMs": 180,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-155.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 61440,
      "sha256Hex": "4e1c4e9239e09b5e534b0930579e4e334b07ca73e999f2d1643f32f3d126971f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-155.org/doc?utm_source=camp&fbclid=abc155&q=tor&si=155",
      "expectedCleanUrl": "https://example-155.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=155"
    }
  },
  {
    "vectorId": "V29-0156",
    "tier": "max",
    "pingId": "ping-a90bd72ad1ab034f",
    "rttExpectedMs": 181,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-156.png",
      "mimeType": "image/png",
      "sizeBytes": 62464,
      "sha256Hex": "7618a86fcc48306e9208cef8ee129287f8c26431b9205bc1d07d6fa5136e7d6b",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-156.org/doc?utm_source=camp&fbclid=abc156&q=tor&si=156",
      "expectedCleanUrl": "https://example-156.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=156"
    }
  },
  {
    "vectorId": "V29-0157",
    "tier": "free",
    "pingId": "ping-ee6422bb065ec645",
    "rttExpectedMs": 182,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-157.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 63488,
      "sha256Hex": "ac79f4eed5e576b9f1d91443044e3c82770edee4593aae28213e89fa7ca5c15e",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-157.org/doc?utm_source=camp&fbclid=abc157&q=tor&si=157",
      "expectedCleanUrl": "https://example-157.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=157"
    }
  },
  {
    "vectorId": "V29-0158",
    "tier": "pro",
    "pingId": "ping-d0e50e5fe7991f9c",
    "rttExpectedMs": 183,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-158.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 64512,
      "sha256Hex": "c8272e1f5e69ea37d1d4a02f8c34f4d6bf6785dee796d4a220946e9637c6aa94",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-158.org/doc?utm_source=camp&fbclid=abc158&q=tor&si=158",
      "expectedCleanUrl": "https://example-158.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=158"
    }
  },
  {
    "vectorId": "V29-0159",
    "tier": "max",
    "pingId": "ping-7390e019c4cf3ba4",
    "rttExpectedMs": 184,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-159.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 65536,
      "sha256Hex": "37624ac8398299e144cdcf025bea2f19394d3d5557cc10a5a36109826c813374",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-159.org/doc?utm_source=camp&fbclid=abc159&q=tor&si=159",
      "expectedCleanUrl": "https://example-159.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=159"
    }
  },
  {
    "vectorId": "V29-0160",
    "tier": "pro",
    "pingId": "ping-fd32ed527f23ddbf",
    "rttExpectedMs": 185,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-160.png",
      "mimeType": "image/png",
      "sizeBytes": 66560,
      "sha256Hex": "96817bff0f6bb91952a9dcab02d898b457f546178ba3f20773c8c5ca3790eef0",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-160.org/doc?utm_source=camp&fbclid=abc160&q=tor&si=160",
      "expectedCleanUrl": "https://example-160.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=160"
    }
  },
  {
    "vectorId": "V29-0161",
    "tier": "free",
    "pingId": "ping-ef342f4b22ecccd2",
    "rttExpectedMs": 186,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-161.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 67584,
      "sha256Hex": "cb5ccd17e71739d9046324281a53144f4eb2dbdc74d4f8faa662090894417299",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-161.org/doc?utm_source=camp&fbclid=abc161&q=tor&si=161",
      "expectedCleanUrl": "https://example-161.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=161"
    }
  },
  {
    "vectorId": "V29-0162",
    "tier": "max",
    "pingId": "ping-63d3459d6ca2bd1c",
    "rttExpectedMs": 187,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-162.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 68608,
      "sha256Hex": "d2cfd848aeca9b0128910348ec160e3ca85e5ef5720d242b76774bd1863c7c46",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-162.org/doc?utm_source=camp&fbclid=abc162&q=tor&si=162",
      "expectedCleanUrl": "https://example-162.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=162"
    }
  },
  {
    "vectorId": "V29-0163",
    "tier": "free",
    "pingId": "ping-501004a8094b29e1",
    "rttExpectedMs": 188,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-163.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 69632,
      "sha256Hex": "6d22456d41b9681de95f7fed3cf2c8acd4e00dea97585797276ebb4a2cdbdeda",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-163.org/doc?utm_source=camp&fbclid=abc163&q=tor&si=163",
      "expectedCleanUrl": "https://example-163.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=163"
    }
  },
  {
    "vectorId": "V29-0164",
    "tier": "pro",
    "pingId": "ping-9bb273df2df26232",
    "rttExpectedMs": 189,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-164.png",
      "mimeType": "image/png",
      "sizeBytes": 70656,
      "sha256Hex": "4d9c7ada7183538885ebb83eec977af691dff28e2918a232dd78ec63fd4a781f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-164.org/doc?utm_source=camp&fbclid=abc164&q=tor&si=164",
      "expectedCleanUrl": "https://example-164.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=164"
    }
  },
  {
    "vectorId": "V29-0165",
    "tier": "max",
    "pingId": "ping-b84c7a133623af2c",
    "rttExpectedMs": 190,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-165.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 71680,
      "sha256Hex": "f97315bc6856079c5761df1d0f02d1a6c036e049b01a2d12e36cede8c51c74b8",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-165.org/doc?utm_source=camp&fbclid=abc165&q=tor&si=165",
      "expectedCleanUrl": "https://example-165.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=165"
    }
  },
  {
    "vectorId": "V29-0166",
    "tier": "pro",
    "pingId": "ping-ab82913ec273e28a",
    "rttExpectedMs": 191,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-166.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 72704,
      "sha256Hex": "07f10db8373d351b300c934d763e4d8d034e9e8ca9e46d70f616efcd70c3c8e0",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-166.org/doc?utm_source=camp&fbclid=abc166&q=tor&si=166",
      "expectedCleanUrl": "https://example-166.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=166"
    }
  },
  {
    "vectorId": "V29-0167",
    "tier": "free",
    "pingId": "ping-f2a151e84bc92e68",
    "rttExpectedMs": 192,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-167.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 73728,
      "sha256Hex": "ec54195759a1886177200e7c0e2d1506aedaf22808480172042e4553e8ae640e",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-167.org/doc?utm_source=camp&fbclid=abc167&q=tor&si=167",
      "expectedCleanUrl": "https://example-167.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=167"
    }
  },
  {
    "vectorId": "V29-0168",
    "tier": "max",
    "pingId": "ping-1596c8b37042cb28",
    "rttExpectedMs": 193,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-168.png",
      "mimeType": "image/png",
      "sizeBytes": 74752,
      "sha256Hex": "257c36471c20b6526a2ae6343544694c499dceeda2e181a9ccba9cd8b9e6c946",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-168.org/doc?utm_source=camp&fbclid=abc168&q=tor&si=168",
      "expectedCleanUrl": "https://example-168.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=168"
    }
  },
  {
    "vectorId": "V29-0169",
    "tier": "free",
    "pingId": "ping-2372ac045cd892ca",
    "rttExpectedMs": 194,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-169.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 75776,
      "sha256Hex": "07318d68d1f69fa3c68b8d102775314188a6572897e16f0f759f1f28b5f6dadd",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-169.org/doc?utm_source=camp&fbclid=abc169&q=tor&si=169",
      "expectedCleanUrl": "https://example-169.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=169"
    }
  },
  {
    "vectorId": "V29-0170",
    "tier": "pro",
    "pingId": "ping-b258293eab421daf",
    "rttExpectedMs": 195,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-170.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 76800,
      "sha256Hex": "0da40b28ca62e5acd32d5b6f9996d5a79b263585d8b4a722144aa4457aeea715",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-170.org/doc?utm_source=camp&fbclid=abc170&q=tor&si=170",
      "expectedCleanUrl": "https://example-170.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=170"
    }
  },
  {
    "vectorId": "V29-0171",
    "tier": "max",
    "pingId": "ping-b652e1849540fee8",
    "rttExpectedMs": 196,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-171.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 77824,
      "sha256Hex": "2e03afeba72ddcc994a41d43598f985f8df266f27b1bfb688c5602802163d576",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-171.org/doc?utm_source=camp&fbclid=abc171&q=tor&si=171",
      "expectedCleanUrl": "https://example-171.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=171"
    }
  },
  {
    "vectorId": "V29-0172",
    "tier": "pro",
    "pingId": "ping-6a3f201a8733a850",
    "rttExpectedMs": 197,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-172.png",
      "mimeType": "image/png",
      "sizeBytes": 78848,
      "sha256Hex": "9a93722fe201ce5c16fffe2661b2cf3c5ab0b2d61c1e0834eb082b5273f5f45c",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-172.org/doc?utm_source=camp&fbclid=abc172&q=tor&si=172",
      "expectedCleanUrl": "https://example-172.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=172"
    }
  },
  {
    "vectorId": "V29-0173",
    "tier": "free",
    "pingId": "ping-c62f55148ff6ec8e",
    "rttExpectedMs": 198,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-173.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 79872,
      "sha256Hex": "e917b9f3a03258a556f956586a463c1c4c4d8719e427e769e5323fd7bf84a438",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-173.org/doc?utm_source=camp&fbclid=abc173&q=tor&si=173",
      "expectedCleanUrl": "https://example-173.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=173"
    }
  },
  {
    "vectorId": "V29-0174",
    "tier": "max",
    "pingId": "ping-1b9f236c0c971bbb",
    "rttExpectedMs": 199,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-174.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 80896,
      "sha256Hex": "0026d40a1570bffa27e715faa010be3c81b50c5b1ad2fca8374e91c18d19d1c8",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-174.org/doc?utm_source=camp&fbclid=abc174&q=tor&si=174",
      "expectedCleanUrl": "https://example-174.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=174"
    }
  },
  {
    "vectorId": "V29-0175",
    "tier": "free",
    "pingId": "ping-c6741faa0460754c",
    "rttExpectedMs": 200,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-175.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 81920,
      "sha256Hex": "0a5c8ddeb2ebcf116cea837c608676d7826e80c75dac2ff95683b8fdb33bca42",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-175.org/doc?utm_source=camp&fbclid=abc175&q=tor&si=175",
      "expectedCleanUrl": "https://example-175.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=175"
    }
  },
  {
    "vectorId": "V29-0176",
    "tier": "pro",
    "pingId": "ping-1822468f23c3eb20",
    "rttExpectedMs": 201,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-176.png",
      "mimeType": "image/png",
      "sizeBytes": 82944,
      "sha256Hex": "c76f2adca1559dae52c921673b09815146341189af0c0a68ed804c5831f7157a",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-176.org/doc?utm_source=camp&fbclid=abc176&q=tor&si=176",
      "expectedCleanUrl": "https://example-176.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=176"
    }
  },
  {
    "vectorId": "V29-0177",
    "tier": "max",
    "pingId": "ping-2269ded7e82d0cc4",
    "rttExpectedMs": 202,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-177.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 83968,
      "sha256Hex": "99a5ffbc9736f6a51a7c9d7258f7e675d7c168954f3b77bbbe9fec59051c4df0",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-177.org/doc?utm_source=camp&fbclid=abc177&q=tor&si=177",
      "expectedCleanUrl": "https://example-177.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=177"
    }
  },
  {
    "vectorId": "V29-0178",
    "tier": "pro",
    "pingId": "ping-067e3b7d03975234",
    "rttExpectedMs": 203,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-178.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 84992,
      "sha256Hex": "24fa5efb07638ca430e2c256c78fd1cb9c4074aa999a12b3d2a49aa039ae0204",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-178.org/doc?utm_source=camp&fbclid=abc178&q=tor&si=178",
      "expectedCleanUrl": "https://example-178.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=178"
    }
  },
  {
    "vectorId": "V29-0179",
    "tier": "free",
    "pingId": "ping-a070f9d132ae158c",
    "rttExpectedMs": 204,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-179.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 86016,
      "sha256Hex": "ee8180df33ee4c1ef00a19dac91fb3a11216a25f13c24f5115e2ce2bb6a35fea",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-179.org/doc?utm_source=camp&fbclid=abc179&q=tor&si=179",
      "expectedCleanUrl": "https://example-179.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=179"
    }
  },
  {
    "vectorId": "V29-0180",
    "tier": "max",
    "pingId": "ping-e3a71ce14f71c780",
    "rttExpectedMs": 25,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-180.png",
      "mimeType": "image/png",
      "sizeBytes": 87040,
      "sha256Hex": "b0ed7aa01c46433521f497430eabfa2041d3865b2e32f8d3c6d89036feb99691",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-180.org/doc?utm_source=camp&fbclid=abc180&q=tor&si=180",
      "expectedCleanUrl": "https://example-180.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=180"
    }
  },
  {
    "vectorId": "V29-0181",
    "tier": "free",
    "pingId": "ping-09701bbaba5db0bc",
    "rttExpectedMs": 26,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-181.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 88064,
      "sha256Hex": "5ae6bf47dd2f35ceddff24bf074a61b2a0e1b93dd7d75de7b97df89985256d22",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-181.org/doc?utm_source=camp&fbclid=abc181&q=tor&si=181",
      "expectedCleanUrl": "https://example-181.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=181"
    }
  },
  {
    "vectorId": "V29-0182",
    "tier": "pro",
    "pingId": "ping-0c8d58cfd0355314",
    "rttExpectedMs": 27,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-182.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 89088,
      "sha256Hex": "46bba9cf6b5ff2bb268f89b556ccd1634d5cfa59c0f1bb640df88a51485a441a",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-182.org/doc?utm_source=camp&fbclid=abc182&q=tor&si=182",
      "expectedCleanUrl": "https://example-182.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=182"
    }
  },
  {
    "vectorId": "V29-0183",
    "tier": "max",
    "pingId": "ping-31a1c2f3f76333b2",
    "rttExpectedMs": 28,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-183.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 90112,
      "sha256Hex": "2ca4cf6d33ac56bbe52c6e4ef69b70893dd1388ce2f20e214e9d9a75a7df9a91",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-183.org/doc?utm_source=camp&fbclid=abc183&q=tor&si=183",
      "expectedCleanUrl": "https://example-183.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=183"
    }
  },
  {
    "vectorId": "V29-0184",
    "tier": "pro",
    "pingId": "ping-fea47ec67ea3a5a3",
    "rttExpectedMs": 29,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-184.png",
      "mimeType": "image/png",
      "sizeBytes": 91136,
      "sha256Hex": "cef71f36a7b5dedbd0afccd83d70ee507aac0607acf26e786259c9a86f44486f",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-184.org/doc?utm_source=camp&fbclid=abc184&q=tor&si=184",
      "expectedCleanUrl": "https://example-184.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=184"
    }
  },
  {
    "vectorId": "V29-0185",
    "tier": "free",
    "pingId": "ping-5396feae41c37388",
    "rttExpectedMs": 30,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-185.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 92160,
      "sha256Hex": "c9ca8818c21adc24bb462492edaff3f2631df18661502542afd94d198264b5ed",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-185.org/doc?utm_source=camp&fbclid=abc185&q=tor&si=185",
      "expectedCleanUrl": "https://example-185.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=185"
    }
  },
  {
    "vectorId": "V29-0186",
    "tier": "max",
    "pingId": "ping-12517a54015dd1f6",
    "rttExpectedMs": 31,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-186.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 93184,
      "sha256Hex": "ff706f88dbd98f72714d43e217033c834b1b813d8e992fab452cba6fb177d000",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-186.org/doc?utm_source=camp&fbclid=abc186&q=tor&si=186",
      "expectedCleanUrl": "https://example-186.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=186"
    }
  },
  {
    "vectorId": "V29-0187",
    "tier": "free",
    "pingId": "ping-d7e6217a2264442e",
    "rttExpectedMs": 32,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-187.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 94208,
      "sha256Hex": "11e8d07326cb592da1f041afff6ff675d51b35e4fcb6bd4d32b49c7535476dde",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-187.org/doc?utm_source=camp&fbclid=abc187&q=tor&si=187",
      "expectedCleanUrl": "https://example-187.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=187"
    }
  },
  {
    "vectorId": "V29-0188",
    "tier": "pro",
    "pingId": "ping-864e007d4827cfb9",
    "rttExpectedMs": 33,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-188.png",
      "mimeType": "image/png",
      "sizeBytes": 95232,
      "sha256Hex": "46cf13f32f1e0ab6234748e733aee529bb1ee2f669007b27c45d5988b4b7f13b",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-188.org/doc?utm_source=camp&fbclid=abc188&q=tor&si=188",
      "expectedCleanUrl": "https://example-188.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=188"
    }
  },
  {
    "vectorId": "V29-0189",
    "tier": "max",
    "pingId": "ping-0f4096d1ad5865a3",
    "rttExpectedMs": 34,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-189.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 96256,
      "sha256Hex": "7bcee0ab376bed7d62266fce84b2e2e0bc4454a99e2f7ca7385ba5b41478d4ca",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-189.org/doc?utm_source=camp&fbclid=abc189&q=tor&si=189",
      "expectedCleanUrl": "https://example-189.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=189"
    }
  },
  {
    "vectorId": "V29-0190",
    "tier": "pro",
    "pingId": "ping-5ce7ddefb4ab8302",
    "rttExpectedMs": 35,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-190.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 97280,
      "sha256Hex": "fbdb6f771cb2075f20ff37a77d7cd178f2cbab58c798d87fb3126e71e87b3d56",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-190.org/doc?utm_source=camp&fbclid=abc190&q=tor&si=190",
      "expectedCleanUrl": "https://example-190.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=190"
    }
  },
  {
    "vectorId": "V29-0191",
    "tier": "free",
    "pingId": "ping-50359e1a950ee55d",
    "rttExpectedMs": 36,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-191.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 98304,
      "sha256Hex": "04848d5c1183bfa0520aa01a6a69352fa90ff0af35100dd58fa328caab9cbd7c",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-191.org/doc?utm_source=camp&fbclid=abc191&q=tor&si=191",
      "expectedCleanUrl": "https://example-191.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=191"
    }
  },
  {
    "vectorId": "V29-0192",
    "tier": "max",
    "pingId": "ping-6e514fe35af4a347",
    "rttExpectedMs": 37,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-192.png",
      "mimeType": "image/png",
      "sizeBytes": 1024,
      "sha256Hex": "8927aea53140e7324f538ec761eb9d77d69ed1735b470ec079a70e059fc497da",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-192.org/doc?utm_source=camp&fbclid=abc192&q=tor&si=192",
      "expectedCleanUrl": "https://example-192.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=192"
    }
  },
  {
    "vectorId": "V29-0193",
    "tier": "free",
    "pingId": "ping-11fe19a8e8398e7c",
    "rttExpectedMs": 38,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-193.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 2048,
      "sha256Hex": "6980d3d444a34afcd7014eb49427fe7118bcd9f2c98de4fe3818a02e395c2f1c",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-193.org/doc?utm_source=camp&fbclid=abc193&q=tor&si=193",
      "expectedCleanUrl": "https://example-193.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=193"
    }
  },
  {
    "vectorId": "V29-0194",
    "tier": "pro",
    "pingId": "ping-401c041aac3f7d49",
    "rttExpectedMs": 39,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-194.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 3072,
      "sha256Hex": "6b841b8a96b2aff4a2042ddd074b71f647ec0c85c00608889a51e248f293811d",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-194.org/doc?utm_source=camp&fbclid=abc194&q=tor&si=194",
      "expectedCleanUrl": "https://example-194.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=194"
    }
  },
  {
    "vectorId": "V29-0195",
    "tier": "max",
    "pingId": "ping-84d04da447f4d21c",
    "rttExpectedMs": 40,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-195.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 4096,
      "sha256Hex": "7b8e8d35d2091ca947f5e358118085906364c98b06e7629b5c786dea8e3af319",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-195.org/doc?utm_source=camp&fbclid=abc195&q=tor&si=195",
      "expectedCleanUrl": "https://example-195.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=195"
    }
  },
  {
    "vectorId": "V29-0196",
    "tier": "pro",
    "pingId": "ping-921558c67787caa9",
    "rttExpectedMs": 41,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-196.png",
      "mimeType": "image/png",
      "sizeBytes": 5120,
      "sha256Hex": "981cd21c7edb3d2ac88bc2b6af9c361d194b312bb923e72aab45edf4c5e78264",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-196.org/doc?utm_source=camp&fbclid=abc196&q=tor&si=196",
      "expectedCleanUrl": "https://example-196.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=196"
    }
  },
  {
    "vectorId": "V29-0197",
    "tier": "free",
    "pingId": "ping-060d6ce9ab9ded46",
    "rttExpectedMs": 42,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-197.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 6144,
      "sha256Hex": "0da130ea8c49fb8efbcbdcea92645c2eb9725dac7ec93eeb60f4981ef7bbef22",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-197.org/doc?utm_source=camp&fbclid=abc197&q=tor&si=197",
      "expectedCleanUrl": "https://example-197.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=197"
    }
  },
  {
    "vectorId": "V29-0198",
    "tier": "max",
    "pingId": "ping-69bd33362e7b483c",
    "rttExpectedMs": 43,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-198.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 7168,
      "sha256Hex": "8090fdf95b92c38a426ea839e7f4e877bc8ae8abb3674efa3e65529ff0a81689",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-198.org/doc?utm_source=camp&fbclid=abc198&q=tor&si=198",
      "expectedCleanUrl": "https://example-198.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=198"
    }
  },
  {
    "vectorId": "V29-0199",
    "tier": "free",
    "pingId": "ping-1d50463b6590e26a",
    "rttExpectedMs": 44,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-199.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 8192,
      "sha256Hex": "2aff5546cfbec3dc904db884b3c8cd50da1905d2c36fd51a4c6856cc68448564",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-199.org/doc?utm_source=camp&fbclid=abc199&q=tor&si=199",
      "expectedCleanUrl": "https://example-199.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=199"
    }
  },
  {
    "vectorId": "V29-0200",
    "tier": "pro",
    "pingId": "ping-e7620d6dc451d754",
    "rttExpectedMs": 45,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-200.png",
      "mimeType": "image/png",
      "sizeBytes": 9216,
      "sha256Hex": "605e2ad72d589d2d2039c3f90b4e2625a87bbf4549001d48d5ef6a8060f0d6de",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-200.org/doc?utm_source=camp&fbclid=abc200&q=tor&si=200",
      "expectedCleanUrl": "https://example-200.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=200"
    }
  },
  {
    "vectorId": "V29-0201",
    "tier": "max",
    "pingId": "ping-8084e6774794c64c",
    "rttExpectedMs": 46,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-201.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 10240,
      "sha256Hex": "b41dcae95b02be34889e98874d49f3da217539c74baa5fc72397c0939c198ec2",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-201.org/doc?utm_source=camp&fbclid=abc201&q=tor&si=201",
      "expectedCleanUrl": "https://example-201.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=201"
    }
  },
  {
    "vectorId": "V29-0202",
    "tier": "pro",
    "pingId": "ping-222a5c4ee4ab9b04",
    "rttExpectedMs": 47,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-202.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 11264,
      "sha256Hex": "d50ae964c0110cadc7b12148e10e9002fcce5d628c6f3bb9bb4ae0fb050d18dd",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-202.org/doc?utm_source=camp&fbclid=abc202&q=tor&si=202",
      "expectedCleanUrl": "https://example-202.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=202"
    }
  },
  {
    "vectorId": "V29-0203",
    "tier": "free",
    "pingId": "ping-dbafbefb9fefd3f5",
    "rttExpectedMs": 48,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-203.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 12288,
      "sha256Hex": "365d2a5624b21f0a65bb2d5907a9d797e8c26be6b4f601f0a44fb6235113be60",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-203.org/doc?utm_source=camp&fbclid=abc203&q=tor&si=203",
      "expectedCleanUrl": "https://example-203.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=203"
    }
  },
  {
    "vectorId": "V29-0204",
    "tier": "max",
    "pingId": "ping-93e8ba7da74f745a",
    "rttExpectedMs": 49,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-204.png",
      "mimeType": "image/png",
      "sizeBytes": 13312,
      "sha256Hex": "55483a22df7a867cc7f194d1a5a5a3b9874a348956c2f8cc2712a5e9280b3a74",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-204.org/doc?utm_source=camp&fbclid=abc204&q=tor&si=204",
      "expectedCleanUrl": "https://example-204.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=204"
    }
  },
  {
    "vectorId": "V29-0205",
    "tier": "free",
    "pingId": "ping-c4396f3a76508d3b",
    "rttExpectedMs": 50,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-205.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 14336,
      "sha256Hex": "437ec8d53d5818e353ea11a75731db9bbfd4809d9cc83052d59ff970f7a6ddfe",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-205.org/doc?utm_source=camp&fbclid=abc205&q=tor&si=205",
      "expectedCleanUrl": "https://example-205.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=205"
    }
  },
  {
    "vectorId": "V29-0206",
    "tier": "pro",
    "pingId": "ping-8d7f35c6fb1a08ef",
    "rttExpectedMs": 51,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-206.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 15360,
      "sha256Hex": "b893c25affe46be6c6011b078421b6684b84f2ff25fd49c85824c6ebb688520e",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-206.org/doc?utm_source=camp&fbclid=abc206&q=tor&si=206",
      "expectedCleanUrl": "https://example-206.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=206"
    }
  },
  {
    "vectorId": "V29-0207",
    "tier": "max",
    "pingId": "ping-783c34431e9e1b8f",
    "rttExpectedMs": 52,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-207.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 16384,
      "sha256Hex": "e96f5dd8c68c8d1d6520091abb508fb50145ab98a6ca8f0bb016e21ff5cd3bdb",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-207.org/doc?utm_source=camp&fbclid=abc207&q=tor&si=207",
      "expectedCleanUrl": "https://example-207.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=207"
    }
  },
  {
    "vectorId": "V29-0208",
    "tier": "pro",
    "pingId": "ping-9e355e898b938909",
    "rttExpectedMs": 53,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-208.png",
      "mimeType": "image/png",
      "sizeBytes": 17408,
      "sha256Hex": "956b04a12035da1df85e37d122fb736795a1ad9979563656c31434174bacb3bb",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-208.org/doc?utm_source=camp&fbclid=abc208&q=tor&si=208",
      "expectedCleanUrl": "https://example-208.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=208"
    }
  },
  {
    "vectorId": "V29-0209",
    "tier": "free",
    "pingId": "ping-42f24736dbe800e7",
    "rttExpectedMs": 54,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-209.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 18432,
      "sha256Hex": "3089b4976187986976e5508abd5b381554e23a92bf0f9e7c8f01eb119375a3f4",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-209.org/doc?utm_source=camp&fbclid=abc209&q=tor&si=209",
      "expectedCleanUrl": "https://example-209.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=209"
    }
  },
  {
    "vectorId": "V29-0210",
    "tier": "max",
    "pingId": "ping-91877e8f147d201e",
    "rttExpectedMs": 55,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-210.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 19456,
      "sha256Hex": "c7e046fd509870704f9d70554004b358f1548cd1244abc4dd54b861a89b76964",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-210.org/doc?utm_source=camp&fbclid=abc210&q=tor&si=210",
      "expectedCleanUrl": "https://example-210.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=210"
    }
  },
  {
    "vectorId": "V29-0211",
    "tier": "free",
    "pingId": "ping-ba14319da414ba27",
    "rttExpectedMs": 56,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-211.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 20480,
      "sha256Hex": "4206b112f2e52207f2963bb48a3be1f5cdd841128745e29cf61e67cdaa28a1b5",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-211.org/doc?utm_source=camp&fbclid=abc211&q=tor&si=211",
      "expectedCleanUrl": "https://example-211.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=211"
    }
  },
  {
    "vectorId": "V29-0212",
    "tier": "pro",
    "pingId": "ping-c630ae56cdcd9435",
    "rttExpectedMs": 57,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-212.png",
      "mimeType": "image/png",
      "sizeBytes": 21504,
      "sha256Hex": "bcb00e9ea9cafb6dc586045aa7efb3c8385f941398706c68edb7b3dca8deb4ad",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-212.org/doc?utm_source=camp&fbclid=abc212&q=tor&si=212",
      "expectedCleanUrl": "https://example-212.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=212"
    }
  },
  {
    "vectorId": "V29-0213",
    "tier": "max",
    "pingId": "ping-de99a4205789a22a",
    "rttExpectedMs": 58,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-213.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 22528,
      "sha256Hex": "429ceb7f184c63dd3faadf0b038791a5393eb851c547b36e689248d8a121fc7e",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-213.org/doc?utm_source=camp&fbclid=abc213&q=tor&si=213",
      "expectedCleanUrl": "https://example-213.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=213"
    }
  },
  {
    "vectorId": "V29-0214",
    "tier": "pro",
    "pingId": "ping-39c5bc62d2929d75",
    "rttExpectedMs": 59,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-214.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 23552,
      "sha256Hex": "3b5cc2d8e1b23fe0efb00f80a924eb5a5b9ba239eb12089a9878b3fe85471475",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-214.org/doc?utm_source=camp&fbclid=abc214&q=tor&si=214",
      "expectedCleanUrl": "https://example-214.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=214"
    }
  },
  {
    "vectorId": "V29-0215",
    "tier": "free",
    "pingId": "ping-4a75e19a31d79856",
    "rttExpectedMs": 60,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-215.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 24576,
      "sha256Hex": "67bf600dc3e684cc6ff1b201614685a8807818ec74f9c47d82370c8488e18f5b",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-215.org/doc?utm_source=camp&fbclid=abc215&q=tor&si=215",
      "expectedCleanUrl": "https://example-215.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=215"
    }
  },
  {
    "vectorId": "V29-0216",
    "tier": "max",
    "pingId": "ping-de3a25bb28656519",
    "rttExpectedMs": 61,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-216.png",
      "mimeType": "image/png",
      "sizeBytes": 25600,
      "sha256Hex": "9d4151265e11dd1e0c46c1f81bc08193331ade84cdeedcd83883895af44e7ec2",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-216.org/doc?utm_source=camp&fbclid=abc216&q=tor&si=216",
      "expectedCleanUrl": "https://example-216.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=216"
    }
  },
  {
    "vectorId": "V29-0217",
    "tier": "free",
    "pingId": "ping-c272c8f2b98d4847",
    "rttExpectedMs": 62,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-217.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 26624,
      "sha256Hex": "85875465afcf5e5a60f3e0ef4942d53c775d610df794c507de18b66ec1b67994",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-217.org/doc?utm_source=camp&fbclid=abc217&q=tor&si=217",
      "expectedCleanUrl": "https://example-217.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=217"
    }
  },
  {
    "vectorId": "V29-0218",
    "tier": "pro",
    "pingId": "ping-fdbad156077c963b",
    "rttExpectedMs": 63,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-218.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 27648,
      "sha256Hex": "1c6007ccd2f297d5ddd11f00515cae051b984c2e13f70d299db63de86e79183d",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-218.org/doc?utm_source=camp&fbclid=abc218&q=tor&si=218",
      "expectedCleanUrl": "https://example-218.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=218"
    }
  },
  {
    "vectorId": "V29-0219",
    "tier": "max",
    "pingId": "ping-358c4d1257ba2b17",
    "rttExpectedMs": 64,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-219.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 28672,
      "sha256Hex": "87edfd5a84d5b16a534ae523d5689c3571da86bd147f13db9a4db3133992a393",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-219.org/doc?utm_source=camp&fbclid=abc219&q=tor&si=219",
      "expectedCleanUrl": "https://example-219.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=219"
    }
  },
  {
    "vectorId": "V29-0220",
    "tier": "pro",
    "pingId": "ping-0f29c8f1d9886cdd",
    "rttExpectedMs": 65,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-220.png",
      "mimeType": "image/png",
      "sizeBytes": 29696,
      "sha256Hex": "6728d6bbaf8a8f61d2229e1ca71817e8884935de353eb6baa2cb490d7ff1e8c1",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-220.org/doc?utm_source=camp&fbclid=abc220&q=tor&si=220",
      "expectedCleanUrl": "https://example-220.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=220"
    }
  },
  {
    "vectorId": "V29-0221",
    "tier": "free",
    "pingId": "ping-a6c38b171cad7563",
    "rttExpectedMs": 66,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-221.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 30720,
      "sha256Hex": "a8ea20852f64a283dd9b6261bf9749a46485ff8b7507430c5197a29f8f7b0a5e",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-221.org/doc?utm_source=camp&fbclid=abc221&q=tor&si=221",
      "expectedCleanUrl": "https://example-221.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=221"
    }
  },
  {
    "vectorId": "V29-0222",
    "tier": "max",
    "pingId": "ping-cfa6221f9e2d28d8",
    "rttExpectedMs": 67,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-222.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 31744,
      "sha256Hex": "cc70587b9840ce238188f2e4be7c6bb9ed89b2a844446ff334bea0a50a1f2611",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-222.org/doc?utm_source=camp&fbclid=abc222&q=tor&si=222",
      "expectedCleanUrl": "https://example-222.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=222"
    }
  },
  {
    "vectorId": "V29-0223",
    "tier": "free",
    "pingId": "ping-5f9e1af2fc2d0b7a",
    "rttExpectedMs": 68,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-223.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 32768,
      "sha256Hex": "45f789755a72670dbd9ae599267e81ace78b32a72ffca300b7d9e9a8e450c401",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-223.org/doc?utm_source=camp&fbclid=abc223&q=tor&si=223",
      "expectedCleanUrl": "https://example-223.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=223"
    }
  },
  {
    "vectorId": "V29-0224",
    "tier": "pro",
    "pingId": "ping-d7fde98921d2c7f6",
    "rttExpectedMs": 69,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-224.png",
      "mimeType": "image/png",
      "sizeBytes": 33792,
      "sha256Hex": "cfacd3fcf6d79aa0ff3abf60928b5f52024cd37c3194106edd369212f798787e",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-224.org/doc?utm_source=camp&fbclid=abc224&q=tor&si=224",
      "expectedCleanUrl": "https://example-224.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=224"
    }
  },
  {
    "vectorId": "V29-0225",
    "tier": "max",
    "pingId": "ping-288665d248dccdd8",
    "rttExpectedMs": 70,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-225.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 34816,
      "sha256Hex": "c1d239b240406fef711312bd104f0366c82acf464920ad0f60e57abc7ef4b12d",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-225.org/doc?utm_source=camp&fbclid=abc225&q=tor&si=225",
      "expectedCleanUrl": "https://example-225.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=225"
    }
  },
  {
    "vectorId": "V29-0226",
    "tier": "pro",
    "pingId": "ping-7db03fcc64c98d73",
    "rttExpectedMs": 71,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-226.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 35840,
      "sha256Hex": "9b89184ae18e7f54853b4757c66913224f6beab37fc7be2c771c7a45ce16c2eb",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-226.org/doc?utm_source=camp&fbclid=abc226&q=tor&si=226",
      "expectedCleanUrl": "https://example-226.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=226"
    }
  },
  {
    "vectorId": "V29-0227",
    "tier": "free",
    "pingId": "ping-71f5d7b03559258a",
    "rttExpectedMs": 72,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-227.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 36864,
      "sha256Hex": "902f4e0ec21111526d7f76003bb7aa32d3158daf775727f3f5d0bd4f7ed7ae04",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-227.org/doc?utm_source=camp&fbclid=abc227&q=tor&si=227",
      "expectedCleanUrl": "https://example-227.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=227"
    }
  },
  {
    "vectorId": "V29-0228",
    "tier": "max",
    "pingId": "ping-f11610ddd8a60267",
    "rttExpectedMs": 73,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-228.png",
      "mimeType": "image/png",
      "sizeBytes": 37888,
      "sha256Hex": "ef65ac6e25909a0efbfd6455389d6ba04c3147a99630e51e91585571dd107eec",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-228.org/doc?utm_source=camp&fbclid=abc228&q=tor&si=228",
      "expectedCleanUrl": "https://example-228.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=228"
    }
  },
  {
    "vectorId": "V29-0229",
    "tier": "free",
    "pingId": "ping-eb75568b2db725ab",
    "rttExpectedMs": 74,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-229.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 38912,
      "sha256Hex": "e8f79a433a78a309d3cdfecef586cbc3bb839b1682620a51ca7b3a6d1667f0ea",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-229.org/doc?utm_source=camp&fbclid=abc229&q=tor&si=229",
      "expectedCleanUrl": "https://example-229.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=229"
    }
  },
  {
    "vectorId": "V29-0230",
    "tier": "pro",
    "pingId": "ping-ebb8f0fbcc297366",
    "rttExpectedMs": 75,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-230.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 39936,
      "sha256Hex": "ee51ebf61e36fcab690cd8fe0f2555b0863abe15f35ce7e5f650f6d4810fd754",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-230.org/doc?utm_source=camp&fbclid=abc230&q=tor&si=230",
      "expectedCleanUrl": "https://example-230.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=230"
    }
  },
  {
    "vectorId": "V29-0231",
    "tier": "max",
    "pingId": "ping-f4867b91d9ac31a3",
    "rttExpectedMs": 76,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-231.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 40960,
      "sha256Hex": "ffbd133a4ed6696356c6adc0493f173cf8abc954fd4f3a821f2f4ec76619c5ec",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-231.org/doc?utm_source=camp&fbclid=abc231&q=tor&si=231",
      "expectedCleanUrl": "https://example-231.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=231"
    }
  },
  {
    "vectorId": "V29-0232",
    "tier": "pro",
    "pingId": "ping-a55a04d3a2ba9482",
    "rttExpectedMs": 77,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-232.png",
      "mimeType": "image/png",
      "sizeBytes": 41984,
      "sha256Hex": "69d707032da6293392e7baad3b198b6226efdbf87fef48984ddaabe5199923e7",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-232.org/doc?utm_source=camp&fbclid=abc232&q=tor&si=232",
      "expectedCleanUrl": "https://example-232.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=232"
    }
  },
  {
    "vectorId": "V29-0233",
    "tier": "free",
    "pingId": "ping-dd84473251216832",
    "rttExpectedMs": 78,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-233.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 43008,
      "sha256Hex": "a8eb9c016317a9369a39a25a19c75bc6d4f6a10b6e052742be58eea51315225d",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-233.org/doc?utm_source=camp&fbclid=abc233&q=tor&si=233",
      "expectedCleanUrl": "https://example-233.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=233"
    }
  },
  {
    "vectorId": "V29-0234",
    "tier": "max",
    "pingId": "ping-4e07db787fb8dc93",
    "rttExpectedMs": 79,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-234.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 44032,
      "sha256Hex": "46824ea5587b446a4f7c21f54bf390e6905e3ce68672b46576de9c2ac03776d5",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-234.org/doc?utm_source=camp&fbclid=abc234&q=tor&si=234",
      "expectedCleanUrl": "https://example-234.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.criteo.com/collect?v=234"
    }
  },
  {
    "vectorId": "V29-0235",
    "tier": "free",
    "pingId": "ping-ccb431d70daa14c6",
    "rttExpectedMs": 80,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-235.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 45056,
      "sha256Hex": "d31534c50064dea3eec8864cbfe75651681837e06a7ac80a1f42c9256d0aef52",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-235.org/doc?utm_source=camp&fbclid=abc235&q=tor&si=235",
      "expectedCleanUrl": "https://example-235.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.taboola.com/collect?v=235"
    }
  },
  {
    "vectorId": "V29-0236",
    "tier": "pro",
    "pingId": "ping-fcda61e1b55404aa",
    "rttExpectedMs": 81,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-236.png",
      "mimeType": "image/png",
      "sizeBytes": 46080,
      "sha256Hex": "bb3c6c2533d5d627af61a03ada3b2a671c4571af538d5adbcea19717c0fc4c4d",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-236.org/doc?utm_source=camp&fbclid=abc236&q=tor&si=236",
      "expectedCleanUrl": "https://example-236.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.outbrain.com/collect?v=236"
    }
  },
  {
    "vectorId": "V29-0237",
    "tier": "max",
    "pingId": "ping-88ad504fc1424948",
    "rttExpectedMs": 82,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-237.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 47104,
      "sha256Hex": "b85043457055d88cb8c7e757ed9259454c36d4b0c884b2255df361a80df9e700",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-237.org/doc?utm_source=camp&fbclid=abc237&q=tor&si=237",
      "expectedCleanUrl": "https://example-237.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.amplitude.com/collect?v=237"
    }
  },
  {
    "vectorId": "V29-0238",
    "tier": "pro",
    "pingId": "ping-92ee147f3f45e822",
    "rttExpectedMs": 83,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-238.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 48128,
      "sha256Hex": "c0028407ab15f1d50b95de97c554ee0b4890932a37678ea1508874ff5fc80651",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-238.org/doc?utm_source=camp&fbclid=abc238&q=tor&si=238",
      "expectedCleanUrl": "https://example-238.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.sentry.io/collect?v=238"
    }
  },
  {
    "vectorId": "V29-0239",
    "tier": "free",
    "pingId": "ping-426cfe76b4859719",
    "rttExpectedMs": 84,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-239.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 49152,
      "sha256Hex": "7f8de07dbf8a0b1d561508e95ce4a1dc10cbe943c9b1a1437bd9ab167fd6e76d",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-239.org/doc?utm_source=camp&fbclid=abc239&q=tor&si=239",
      "expectedCleanUrl": "https://example-239.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.branch.io/collect?v=239"
    }
  },
  {
    "vectorId": "V29-0240",
    "tier": "max",
    "pingId": "ping-a08cb0d9278cce3c",
    "rttExpectedMs": 85,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-240.png",
      "mimeType": "image/png",
      "sizeBytes": 50176,
      "sha256Hex": "41febcdeb0bff0d6e037b7abecdde139e10f29e6e888c425be125efa356a79e7",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-240.org/doc?utm_source=camp&fbclid=abc240&q=tor&si=240",
      "expectedCleanUrl": "https://example-240.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.appsflyer.com/collect?v=240"
    }
  },
  {
    "vectorId": "V29-0241",
    "tier": "free",
    "pingId": "ping-bcfe1bc21878d32d",
    "rttExpectedMs": 86,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-241.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 51200,
      "sha256Hex": "b9b4ecdfc21c69161f0d467692f6c622c91e4719059abb012df3550954dd52ec",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-241.org/doc?utm_source=camp&fbclid=abc241&q=tor&si=241",
      "expectedCleanUrl": "https://example-241.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adjust.com/collect?v=241"
    }
  },
  {
    "vectorId": "V29-0242",
    "tier": "pro",
    "pingId": "ping-2b2283f7ead46f89",
    "rttExpectedMs": 87,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-242.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 52224,
      "sha256Hex": "dfd017d26227c1736d09e150ce547fab3d3e4d30256b9b9faf97e0d1651701fa",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-242.org/doc?utm_source=camp&fbclid=abc242&q=tor&si=242",
      "expectedCleanUrl": "https://example-242.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.omtrdc.net/collect?v=242"
    }
  },
  {
    "vectorId": "V29-0243",
    "tier": "max",
    "pingId": "ping-5ed05a7355d2f77d",
    "rttExpectedMs": 88,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-243.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 53248,
      "sha256Hex": "307ed0490580eefad9cb0fd6f46bbcd429d7b365b7ca7f098844b2fa80a79a69",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-243.org/doc?utm_source=camp&fbclid=abc243&q=tor&si=243",
      "expectedCleanUrl": "https://example-243.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.doubleclick.net/collect?v=243"
    }
  },
  {
    "vectorId": "V29-0244",
    "tier": "pro",
    "pingId": "ping-654d04571162a6ea",
    "rttExpectedMs": 89,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-244.png",
      "mimeType": "image/png",
      "sizeBytes": 54272,
      "sha256Hex": "5321a852445900356d1c2a1de5b15475bb27902746a5376eea21625e33ba8616",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-244.org/doc?utm_source=camp&fbclid=abc244&q=tor&si=244",
      "expectedCleanUrl": "https://example-244.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googlesyndication.com/collect?v=244"
    }
  },
  {
    "vectorId": "V29-0245",
    "tier": "free",
    "pingId": "ping-ba7811cca6702250",
    "rttExpectedMs": 90,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-245.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 55296,
      "sha256Hex": "fc07318230ad9e288df26ebdd76294e4d020b8a95d2761c5ff139837d78f08ad",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-245.org/doc?utm_source=camp&fbclid=abc245&q=tor&si=245",
      "expectedCleanUrl": "https://example-245.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googleadservices.com/collect?v=245"
    }
  },
  {
    "vectorId": "V29-0246",
    "tier": "max",
    "pingId": "ping-ae8621b4bc83fe2f",
    "rttExpectedMs": 91,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-246.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 56320,
      "sha256Hex": "ab6382a804c6899735846576e5b65d9afe3cf5708af98cf38bf792564057ba14",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-246.org/doc?utm_source=camp&fbclid=abc246&q=tor&si=246",
      "expectedCleanUrl": "https://example-246.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.google-analytics.com/collect?v=246"
    }
  },
  {
    "vectorId": "V29-0247",
    "tier": "free",
    "pingId": "ping-3d7a7bd335872270",
    "rttExpectedMs": 92,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-247.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 57344,
      "sha256Hex": "4c01eb20cdc216d474950462bc63ae2d82b247d3b1423d4d375c024652ed7aad",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-247.org/doc?utm_source=camp&fbclid=abc247&q=tor&si=247",
      "expectedCleanUrl": "https://example-247.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.googletagmanager.com/collect?v=247"
    }
  },
  {
    "vectorId": "V29-0248",
    "tier": "pro",
    "pingId": "ping-a4d1a5253cf3740d",
    "rttExpectedMs": 93,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-248.png",
      "mimeType": "image/png",
      "sizeBytes": 58368,
      "sha256Hex": "5e2d7492837f540610113ecb2655484cdfaea7a31024f3f78379522a7a00341a",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-248.org/doc?utm_source=camp&fbclid=abc248&q=tor&si=248",
      "expectedCleanUrl": "https://example-248.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.adservice.google.com/collect?v=248"
    }
  },
  {
    "vectorId": "V29-0249",
    "tier": "max",
    "pingId": "ping-64e663f946a0619e",
    "rttExpectedMs": 94,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-249.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 59392,
      "sha256Hex": "d7fe350bc697dbf936958fd517c4ccafe90d2389d5149a465a43864653b732e9",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-249.org/doc?utm_source=camp&fbclid=abc249&q=tor&si=249",
      "expectedCleanUrl": "https://example-249.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.google.com/collect?v=249"
    }
  },
  {
    "vectorId": "V29-0250",
    "tier": "pro",
    "pingId": "ping-bb62073e04d4ab21",
    "rttExpectedMs": 95,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-250.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 60416,
      "sha256Hex": "11e0584a652710b9ae063ba43b40d16b90d8f1c8c78e05ecad430e8796f15131",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-250.org/doc?utm_source=camp&fbclid=abc250&q=tor&si=250",
      "expectedCleanUrl": "https://example-250.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.connect.facebook.net/collect?v=250"
    }
  },
  {
    "vectorId": "V29-0251",
    "tier": "free",
    "pingId": "ping-419b4a5eb40ba52a",
    "rttExpectedMs": 96,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-251.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 61440,
      "sha256Hex": "51ebd6ced24c8cb22f0b44ca845d1f4d7d0ddef1a2a676ed86c54f54a5c32880",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-251.org/doc?utm_source=camp&fbclid=abc251&q=tor&si=251",
      "expectedCleanUrl": "https://example-251.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.pixel.facebook.com/collect?v=251"
    }
  },
  {
    "vectorId": "V29-0252",
    "tier": "max",
    "pingId": "ping-3655e565cbacc536",
    "rttExpectedMs": 97,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-252.png",
      "mimeType": "image/png",
      "sizeBytes": 62464,
      "sha256Hex": "a1571b05210ed14153e7a6f48dc91e6e1a272c14bce71a3555d50dacbd85ef10",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-252.org/doc?utm_source=camp&fbclid=abc252&q=tor&si=252",
      "expectedCleanUrl": "https://example-252.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.tiktok.com/collect?v=252"
    }
  },
  {
    "vectorId": "V29-0253",
    "tier": "free",
    "pingId": "ping-1c928060262989bb",
    "rttExpectedMs": 98,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-253.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 63488,
      "sha256Hex": "65d18e61ed76ba60fb4551db1640deb7c98aee72ab26b907bb2d438b1d179577",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-253.org/doc?utm_source=camp&fbclid=abc253&q=tor&si=253",
      "expectedCleanUrl": "https://example-253.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.scorecardresearch.com/collect?v=253"
    }
  },
  {
    "vectorId": "V29-0254",
    "tier": "pro",
    "pingId": "ping-a2e24444dbba07c2",
    "rttExpectedMs": 99,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-254.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 64512,
      "sha256Hex": "c259858ab55c02e169a3851d44da5752ed6679cce168b21bf4570dab17d3a54c",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-254.org/doc?utm_source=camp&fbclid=abc254&q=tor&si=254",
      "expectedCleanUrl": "https://example-254.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.quantserve.com/collect?v=254"
    }
  },
  {
    "vectorId": "V29-0255",
    "tier": "max",
    "pingId": "ping-4320db710006792b",
    "rttExpectedMs": 100,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-255.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 65536,
      "sha256Hex": "e6dd64c1e5502f70092999ed6b9f7da273d9c3a1cdb7e31c5893c400dab87187",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-255.org/doc?utm_source=camp&fbclid=abc255&q=tor&si=255",
      "expectedCleanUrl": "https://example-255.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.mixpanel.com/collect?v=255"
    }
  },
  {
    "vectorId": "V29-0256",
    "tier": "pro",
    "pingId": "ping-19ac19eb0e630b2d",
    "rttExpectedMs": 101,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-256.png",
      "mimeType": "image/png",
      "sizeBytes": 66560,
      "sha256Hex": "4b3c3d27b60f47fc5def301606bd4476470ea2a67aabdb4e4572fca5bcba8e29",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-256.org/doc?utm_source=camp&fbclid=abc256&q=tor&si=256",
      "expectedCleanUrl": "https://example-256.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.segment.io/collect?v=256"
    }
  },
  {
    "vectorId": "V29-0257",
    "tier": "free",
    "pingId": "ping-084c88d57cb5792c",
    "rttExpectedMs": 102,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-257.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 67584,
      "sha256Hex": "33a47de8e94bc24a8e1002755373ed60c52b4bf5ac72edf83ae834b3500c65a0",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-257.org/doc?utm_source=camp&fbclid=abc257&q=tor&si=257",
      "expectedCleanUrl": "https://example-257.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.api.segment.io/collect?v=257"
    }
  },
  {
    "vectorId": "V29-0258",
    "tier": "max",
    "pingId": "ping-405acae36b2cd103",
    "rttExpectedMs": 103,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-258.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 68608,
      "sha256Hex": "a904a8ff400900d989505040f577aba5b3b8d036cdce6d724ca9ca5162ad317f",
      "viewOnce": true,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-258.org/doc?utm_source=camp&fbclid=abc258&q=tor&si=258",
      "expectedCleanUrl": "https://example-258.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.hotjar.com/collect?v=258"
    }
  },
  {
    "vectorId": "V29-0259",
    "tier": "free",
    "pingId": "ping-1a3b55087dfb991c",
    "rttExpectedMs": 104,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-259.bin",
      "mimeType": "application/octet-stream",
      "sizeBytes": 69632,
      "sha256Hex": "4c539af993a25250b10afb23518d17d9a873304b01b3a9b43ea65947e9780e8f",
      "viewOnce": false,
      "exifScrubbed": false,
      "burnTtlMs": 60000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-259.org/doc?utm_source=camp&fbclid=abc259&q=tor&si=259",
      "expectedCleanUrl": "https://example-259.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.ads-twitter.com/collect?v=259"
    }
  },
  {
    "vectorId": "V29-0260",
    "tier": "pro",
    "pingId": "ping-50b8b9589f0fd5ff",
    "rttExpectedMs": 105,
    "fileEnvelope": {
      "prefix": "::file1::",
      "fileName": "payload-260.png",
      "mimeType": "image/png",
      "sizeBytes": 70656,
      "sha256Hex": "ad1c74b831cf5fc1b11bebfea30273d1183483cd2974bac7eb47a69b066f43f2",
      "viewOnce": true,
      "exifScrubbed": true,
      "burnTtlMs": 5000
    },
    "browserSanitizeCase": {
      "inputUrl": "http://example-260.org/doc?utm_source=camp&fbclid=abc260&q=tor&si=260",
      "expectedCleanUrl": "https://example-260.org/doc?q=tor",
      "blockedTrackerSample": "https://sub.analytics.twitter.com/collect?v=260"
    }
  }
];

export function resolveMaxFileBytesForTier(tier: EntitlementTier): number {
  if (tier === 'max') return 655360;
  if (tier === 'pro') return 393216;
  return 131072;
}

export function isRouteUnlocked(tier: EntitlementTier, mode: ProxyRouteMode): boolean {
  if (mode === 'DIRECT') return true;
  return tier === 'pro' || tier === 'max';
}
