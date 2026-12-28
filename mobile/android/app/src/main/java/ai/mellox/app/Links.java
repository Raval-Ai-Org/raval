package ai.mellox.app;

import android.net.Uri;
import java.util.Locale;

/** Where an address opens. Pure, so it can be tested without a phone. */
final class Links {

    static final String HOST = "mellox.ai";

    enum Place {
        /** A Mellox page: stays in the app. */
        APP,
        /** A stored file: saved to Downloads. */
        DOWNLOAD,
        /** Any other website, sign-in pages included: a browser tab. */
        BROWSER,
        /** mailto: and tel: */
        SYSTEM,
        /** Everything else (intent:, file:, javascript:…) is refused. */
        BLOCKED
    }

    /**
     * Pages other apps may open inside Mellox: where a provider's sign-in and
     * Mellox's own emails return. Keep in step with AndroidManifest.xml.
     */
    private static final String[] RETURN_PATHS = {
        "/api/integrations/",
        "/integrations/",
        "/app/social/connected",
        "/auth/callback",
        "/reset-password"
    };

    private Links() {}

    static Place placeOf(String scheme, String host) {
        String s = scheme == null ? "" : scheme.toLowerCase(Locale.ROOT);
        String h = host == null ? "" : host.toLowerCase(Locale.ROOT);
        if (s.equals("mailto") || s.equals("tel")) return Place.SYSTEM;
        if (!s.equals("https") && !s.equals("http")) return Place.BLOCKED;
        if (s.equals("https") && h.equals(HOST)) return Place.APP;
        if (s.equals("https") && h.endsWith(".r2.cloudflarestorage.com")) return Place.DOWNLOAD;
        return Place.BROWSER;
    }

    static Place placeOf(Uri url) {
        return placeOf(url.getScheme(), url.getHost());
    }

    static boolean isReturn(String scheme, String host, String path) {
        if (placeOf(scheme, host) != Place.APP || path == null) return false;
        for (String allowed : RETURN_PATHS) if (path.startsWith(allowed)) return true;
        return false;
    }

    static boolean isReturn(Uri url) {
        return url != null && isReturn(url.getScheme(), url.getHost(), url.getPath());
    }

    /** A file name with nothing that could leave the folder it is saved in. */
    static String safeName(String raw) {
        String name = raw == null ? "" : raw.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", "-").trim();
        while (name.startsWith(".")) name = name.substring(1);
        if (name.length() > 140) name = name.substring(name.length() - 140);
        return name.isEmpty() ? "mellox-file" : name;
    }
}
