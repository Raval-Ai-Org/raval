package ai.mellox.app;

import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;

/** Mellox is the live web app; this only gives it what a browser tab would. */
public class MainActivity extends BridgeActivity {

    private static final String OFFLINE_PAGE = "file:///android_asset/public/offline.html";

    private volatile boolean shown = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The launch picture stays until the first page is drawn: no blank screen.
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(() -> !shown);
        new Handler(Looper.getMainLooper()).postDelayed(() -> shown = true, 8000);
        registerPlugin(MelloxPlugin.class);
        super.onCreate(savedInstanceState);
        if (bridge == null) return;

        WebView web = bridge.getWebView();
        web.getSettings().setSupportMultipleWindows(true);
        bridge.setWebViewClient(new PageClient());
        web.setWebChromeClient(new WindowClient());
        web.setDownloadListener((url, agent, disposition, mime, length) -> {
            // blob: files are handed over by the page itself (MelloxPlugin.save*).
            if (URLUtil.isHttpsUrl(url)) download(Uri.parse(url), disposition, mime);
        });
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    goBack();
                }
            }
        );
        if (savedInstanceState == null) openReturn(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openReturn(intent);
    }

    @Override
    public void onPause() {
        super.onPause();
        // The session lives in cookies; keep it if Android ends the app.
        CookieManager.getInstance().flush();
    }

    /** A provider's sign-in (or a Mellox email) came back to the app. */
    private void openReturn(Intent intent) {
        if (bridge == null || intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
        Uri url = intent.getData();
        if (Links.isReturn(url)) bridge.getWebView().loadUrl(url.toString());
    }

    /** Back closes what is open first (the page decides), then goes one page back. */
    private void goBack() {
        WebView web = bridge.getWebView();
        web.evaluateJavascript(
            "Boolean(window.__melloxBack && window.__melloxBack())",
            (handled) -> {
                if ("true".equals(handled)) return;
                if (web.canGoBack()) web.goBack();
                else moveTaskToBack(true);
            }
        );
    }

    void setBars(boolean dark) {
        // The same colours as --ds-frame-bg in the web app's styles.css.
        getWindow().getDecorView().setBackgroundColor(dark ? 0xFF0C0D0F : 0xFFFFFFFF);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(!dark);
        bars.setAppearanceLightNavigationBars(!dark);
    }

    void openInBrowser(Uri url) {
        try {
            new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, url);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
        }
    }

    /** True when the address was dealt with here and must not load in the page. */
    boolean openElsewhere(Uri url) {
        switch (Links.placeOf(url)) {
            case APP:
                return false;
            case DOWNLOAD:
                download(url, url.getQueryParameter("response-content-disposition"), null);
                return true;
            case BROWSER:
                openInBrowser(url);
                return true;
            case SYSTEM:
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (ActivityNotFoundException ignored) {
                    // No mail or phone app: nothing to open.
                }
                return true;
            default:
                return true;
        }
    }

    private void download(Uri url, String disposition, String mime) {
        String name = Links.safeName(URLUtil.guessFileName(url.toString(), disposition, mime));
        DownloadManager.Request request = new DownloadManager.Request(url)
            .setTitle(name)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
        if (Links.placeOf(url) == Links.Place.APP) {
            String cookies = CookieManager.getInstance().getCookie(url.toString());
            if (cookies != null) request.addRequestHeader("Cookie", cookies);
        }
        ((DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(request);
        Toast.makeText(this, R.string.saving_file, Toast.LENGTH_SHORT).show();
    }

    private class PageClient extends BridgeWebViewClient {

        PageClient() {
            super(bridge);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            // Frames (the sign-in check, YouTube) load where they are.
            return request.isForMainFrame() && openElsewhere(request.getUrl());
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            super.onPageCommitVisible(view, url);
            shown = true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) view.loadUrl(OFFLINE_PAGE);
            else super.onReceivedError(view, request, error);
        }
    }

    /** window.open and target=_blank: the app has no tabs, so hand the address on. */
    private class WindowClient extends BridgeWebChromeClient {

        WindowClient() {
            super(bridge);
        }

        @Override
        @SuppressLint("SetJavaScriptEnabled")
        public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message result) {
            if (!isUserGesture) return false;
            // Never shown: it only learns the address the page wants to open.
            WebView courier = new WebView(MainActivity.this);
            courier.getSettings().setJavaScriptEnabled(true);
            courier.setWebViewClient(
                new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView popup, WebResourceRequest request) {
                        if (!request.isForMainFrame()) return false;
                        Uri url = request.getUrl();
                        if (!openElsewhere(url)) view.loadUrl(url.toString());
                        popup.post(popup::destroy);
                        return true;
                    }
                }
            );
            courier.setWebChromeClient(
                new android.webkit.WebChromeClient() {
                    @Override
                    public void onCloseWindow(WebView popup) {
                        popup.post(popup::destroy);
                    }
                }
            );
            ((WebView.WebViewTransport) result.obj).setWebView(courier);
            result.sendToTarget();
            return true;
        }
    }
}
