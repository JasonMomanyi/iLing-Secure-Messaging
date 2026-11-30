package com.iling.transport;

import java.net.InetSocketAddress;
import java.net.Proxy;
import java.util.Objects;

/**
 * Immutable transport proxy configuration shared by HTTP relays and the privacy browser.
 */
public final class ProxyConfigSpec {
    public enum Mode {
        DIRECT,
        EMBEDDED_TOR,
        ORBOT_LOCAL,
        CUSTOM_SOCKS5,
        CUSTOM_HTTP
    }

    private final Mode mode;
    private final String host;
    private final int port;

    public ProxyConfigSpec(Mode mode, String host, int port) {
        this.mode = mode == null ? Mode.DIRECT : mode;
        this.host = host == null ? "127.0.0.1" : host.trim();
        this.port = port;
    }

    public static ProxyConfigSpec direct() {
        return new ProxyConfigSpec(Mode.DIRECT, "", 0);
    }

    public static ProxyConfigSpec orbotDefault() {
        return new ProxyConfigSpec(Mode.ORBOT_LOCAL, "127.0.0.1", 9050);
    }

    public Mode getMode() {
        return mode;
    }

    public String getHost() {
        return host;
    }

    public int getPort() {
        return port;
    }

    public boolean isProxied() {
        return mode != Mode.DIRECT && !host.isEmpty() && port > 0 && port <= 65535;
    }

    public Proxy toJavaProxy() {
        if (!isProxied()) return Proxy.NO_PROXY;
        Proxy.Type type = (mode == Mode.CUSTOM_HTTP) ? Proxy.Type.HTTP : Proxy.Type.SOCKS;
        return new Proxy(type, new InetSocketAddress(host, port));
    }

    public String toWebViewRule() {
        if (!isProxied()) return "";
        String scheme = (mode == Mode.CUSTOM_HTTP) ? "http" : "socks5";
        return scheme + "://" + host + ":" + port;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ProxyConfigSpec)) return false;
        ProxyConfigSpec that = (ProxyConfigSpec) o;
        return port == that.port && mode == that.mode && host.equals(that.host);
    }

    @Override
    public int hashCode() {
        return Objects.hash(mode, host, port);
    }
}
