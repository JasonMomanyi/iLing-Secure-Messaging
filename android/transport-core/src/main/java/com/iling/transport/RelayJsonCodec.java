package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import java.util.ArrayList;
import java.util.List;

/**
 * Dependency-free RFC-8259 JSON serializer/parser matching relay/functions/api/messages.ts.
 */
public final class RelayJsonCodec {
    private RelayJsonCodec() {}

    public static String encodeEnvelope(SealedEnvelope env) {
        StringBuilder sb = new StringBuilder(256);
        sb.append('{');
        appendField(sb, "id", env.getId(), true);
        appendField(sb, "recipient_hash", env.getRecipientHash(), true);
        appendField(sb, "encrypted_blob", env.getEncryptedBlobBase64(), true);
        appendField(sb, "iv", env.getIvBase64(), true);
        appendField(sb, "session_key", env.getEphemeralKeyHeader(), true);
        appendField(sb, "sender_fp", env.getSenderHint(), true);
        sb.append("\"ttl\":").append(env.getTtlSeconds());
        sb.append('}');
        return sb.toString();
    }

    public static String encodeEnvelopeList(List<SealedEnvelope> envelopes) {
        StringBuilder sb = new StringBuilder();
        sb.append('[');
        for (int i = 0; i < envelopes.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(encodeEnvelope(envelopes.get(i)));
        }
        sb.append(']');
        return sb.toString();
    }

    public static SealedEnvelope decodeEnvelope(String jsonObject) {
        Parser p = new Parser(jsonObject);
        return p.readObjectAsEnvelope();
    }

    public static List<SealedEnvelope> decodeEnvelopeList(String jsonArray) {
        Parser p = new Parser(jsonArray);
        return p.readEnvelopeArray();
    }

    private static void appendField(StringBuilder sb, String key, String value, boolean comma) {
        sb.append('"').append(escape(key)).append("\":");
        if (value == null) {
            sb.append("null");
        } else {
            sb.append('"').append(escape(value)).append('"');
        }
        if (comma) sb.append(',');
    }

    private static String escape(String s) {
        StringBuilder out = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': out.append("\\\""); break;
                case '\\': out.append("\\\\"); break;
                case '\b': out.append("\\b"); break;
                case '\f': out.append("\\f"); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                default:
                    if (c < 0x20) {
                        out.append(String.format("\\u%04x", (int) c));
                    } else {
                        out.append(c);
                    }
            }
        }
        return out.toString();
    }

    private static final class Parser {
        private final String src;
        private int pos;

        Parser(String src) {
            this.src = src == null ? "" : src;
        }

        List<SealedEnvelope> readEnvelopeArray() {
            skipWs();
            expect('[');
            List<SealedEnvelope> list = new ArrayList<>();
            skipWs();
            if (peek(']')) {
                pos++;
                return list;
            }
            while (pos < src.length()) {
                list.add(readObjectAsEnvelope());
                skipWs();
                if (peek(',')) {
                    pos++;
                } else {
                    break;
                }
            }
            skipWs();
            expect(']');
            return list;
        }

        SealedEnvelope readObjectAsEnvelope() {
            skipWs();
            expect('{');
            String id = "";
            String recipientHash = "";
            String encryptedBlob = "";
            String iv = "";
            String sessionKey = "";
            String senderFp = "";
            long ttl = 86400L;

            skipWs();
            while (pos < src.length() && !peek('}')) {
                String key = readString();
                skipWs();
                expect(':');
                skipWs();
                Object val = readValue();
                if ("id".equals(key) && val != null) id = val.toString();
                else if ("recipient_hash".equals(key) && val != null) recipientHash = val.toString();
                else if ("encrypted_blob".equals(key) && val != null) encryptedBlob = val.toString();
                else if ("iv".equals(key) && val != null) iv = val.toString();
                else if ("session_key".equals(key) && val != null) sessionKey = val.toString();
                else if ("sender_fp".equals(key) && val != null) senderFp = val.toString();
                else if ("ttl".equals(key) && val instanceof Number) ttl = ((Number) val).longValue();

                skipWs();
                if (peek(',')) {
                    pos++;
                    skipWs();
                } else {
                    break;
                }
            }
            skipWs();
            expect('}');
            return new SealedEnvelope(id, recipientHash, encryptedBlob, iv, sessionKey, senderFp, ttl);
        }

        private Object readValue() {
            skipWs();
            if (pos >= src.length()) throw new IllegalArgumentException("Unexpected end of JSON");
            char c = src.charAt(pos);
            if (c == '"') return readString();
            if (c == 'n') {
                expectLiteral("null");
                return null;
            }
            if (c == 't') {
                expectLiteral("true");
                return Boolean.TRUE;
            }
            if (c == 'f') {
                expectLiteral("false");
                return Boolean.FALSE;
            }
            if (c == '{') return skipComposite('{', '}');
            if (c == '[') return skipComposite('[', ']');
            int start = pos;
            while (pos < src.length()) {
                char nc = src.charAt(pos);
                if ((nc >= '0' && nc <= '9') || nc == '-' || nc == '+' || nc == '.' || nc == 'e' || nc == 'E') {
                    pos++;
                } else {
                    break;
                }
            }
            if (start == pos) throw new IllegalArgumentException("Unexpected JSON token at " + pos);
            String num = src.substring(start, pos);
            return num.contains(".") ? Double.parseDouble(num) : Long.parseLong(num);
        }

        private String skipComposite(char open, char close) {
            int depth = 0;
            int start = pos;
            boolean inStr = false;
            while (pos < src.length()) {
                char c = src.charAt(pos++);
                if (c == '"' && (pos < 2 || src.charAt(pos - 2) != '\\')) {
                    inStr = !inStr;
                } else if (!inStr) {
                    if (c == open) depth++;
                    else if (c == close) {
                        depth--;
                        if (depth == 0) return src.substring(start, pos);
                    }
                }
            }
            throw new IllegalArgumentException("Unclosed JSON composite");
        }

        private String readString() {
            skipWs();
            expect('"');
            StringBuilder sb = new StringBuilder();
            while (pos < src.length()) {
                char c = src.charAt(pos++);
                if (c == '"') return sb.toString();
                if (c == '\\') {
                    if (pos >= src.length()) throw new IllegalArgumentException("Truncated JSON escape");
                    char esc = src.charAt(pos++);
                    switch (esc) {
                        case '"': sb.append('"'); break;
                        case '\\': sb.append('\\'); break;
                        case '/': sb.append('/'); break;
                        case 'b': sb.append('\b'); break;
                        case 'f': sb.append('\f'); break;
                        case 'n': sb.append('\n'); break;
                        case 'r': sb.append('\r'); break;
                        case 't': sb.append('\t'); break;
                        case 'u':
                            String hex = src.substring(pos, pos + 4);
                            pos += 4;
                            sb.append((char) Integer.parseInt(hex, 16));
                            break;
                        default:
                            sb.append(esc);
                    }
                } else {
                    sb.append(c);
                }
            }
            throw new IllegalArgumentException("Unterminated JSON string");
        }

        private void expectLiteral(String lit) {
            if (!src.startsWith(lit, pos)) {
                throw new IllegalArgumentException("Expected " + lit + " at " + pos);
            }
            pos += lit.length();
        }

        private void expect(char expected) {
            if (pos >= src.length() || src.charAt(pos) != expected) {
                throw new IllegalArgumentException("Expected '" + expected + "' at pos " + pos);
            }
            pos++;
        }

        private boolean peek(char c) {
            return pos < src.length() && src.charAt(pos) == c;
        }

        private void skipWs() {
            while (pos < src.length() && Character.isWhitespace(src.charAt(pos))) {
                pos++;
            }
        }
    }
}
