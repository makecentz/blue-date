package app.bluedate.beta;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Process;
import android.provider.DocumentsContract;
import android.view.View;
import android.view.WindowInsets;
import android.view.ViewGroup;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import java.util.HashSet;
import java.util.Set;

/** Android Studio preview of the local Next.js app. Only bundled in debug builds. */
public final class LivePreviewActivity extends ComponentActivity {
    private static final String LOCAL = "127.0.0.1:3100";
    private static final String START = "http://" + LOCAL + "/home";
    private static final String[] UPLOAD_TYPES = {
            "image/jpeg", "image/png", "image/webp", "image/gif",
            "audio/mpeg", "audio/mp4", "audio/webm", "audio/wav", "video/mp4", "video/webm",
            "application/pdf" // Optional proof of trade.
    };
    private WebView page;
    private View reconnect;
    private ValueCallback<Uri[]> pendingUpload;
    private final Set<String> requestedTypes = new HashSet<>();
    private int selectionLimit;
    private final ActivityResultLauncher<Intent> documents = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), result -> {
                if (pendingUpload == null) return;
                Uri[] selected = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null && isLocalPage(page.getUrl())) {
                    try {
                        selected = readSelection(result.getData());
                    } catch (RuntimeException ignored) {
                        // A provider may go away or revoke its grant before we receive the result.
                    }
                }
                finishUpload(selected);
            });

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.live_preview);
        page = findViewById(R.id.preview);
        reconnect = findViewById(R.id.reconnect);
        findViewById(R.id.retry).setOnClickListener(button -> {
            reconnect.setVisibility(View.GONE);
            page.loadUrl(START);
        });
        WebSettings settings = page.getSettings();
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        page.setWebViewClient(new PreviewClient());
        page.setWebChromeClient(new PreviewChromeClient());
        page.setBackgroundColor(getColor(R.color.mist));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            findViewById(android.R.id.content).setOnApplyWindowInsetsListener((view, windowInsets) -> {
                Insets edges = windowInsets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (page.canGoBack()) page.goBack();
                else finish();
            }
        });
        page.loadUrl(START);
    }

    private static boolean isLocal(Uri url) {
        return "http".equals(url.getScheme()) && LOCAL.equals(url.getEncodedAuthority());
    }

    private static boolean isLocalPage(String url) {
        return url != null && isLocal(Uri.parse(url));
    }

    private final class PreviewChromeClient extends WebChromeClient {
        @Override
        public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
            if (isLocalPage(url) && isLocalPage(view.getUrl())) {
                // Let WebView show its native confirm/cancel prompt for local actions.
                return false;
            }
            result.cancel();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            int mode = params.getMode();
            if (pendingUpload != null || !isLocalPage(view.getUrl())
                    || (mode != FileChooserParams.MODE_OPEN && mode != FileChooserParams.MODE_OPEN_MULTIPLE)) {
                callback.onReceiveValue(null);
                return true;
            }
            pendingUpload = callback;
            selectionLimit = mode == FileChooserParams.MODE_OPEN_MULTIPLE ? 9 : 1;
            for (String accept : params.getAcceptTypes()) {
                for (String type : accept.split(",")) {
                    for (String allowed : UPLOAD_TYPES) {
                        if (allowed.equals(type.trim())) requestedTypes.add(allowed);
                    }
                }
            }
            if (requestedTypes.isEmpty()) {
                finishUpload(null);
                return true;
            }
            Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES, requestedTypes.toArray(new String[0]))
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, selectionLimit > 1);
            try {
                documents.launch(choose);
            } catch (ActivityNotFoundException | SecurityException ignored) {
                finishUpload(null);
            }
            return true;
        }
    }

    private Uri[] readSelection(Intent data) {
        ClipData items = data.getClipData();
        int count = items == null ? 1 : items.getItemCount();
        if (count < 1 || count > selectionLimit) return null;
        Uri[] selected = new Uri[count];
        for (int i = 0; i < count; i++) {
            Uri uri = items == null ? data.getData() : items.getItemAt(i).getUri();
            // Never hand WebView file paths, network URLs or content outside this read grant.
            if (uri == null || !"content".equals(uri.getScheme()) || !DocumentsContract.isDocumentUri(this, uri)
                    || checkUriPermission(uri, Process.myPid(), Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    != PackageManager.PERMISSION_GRANTED || !requestedTypes.contains(getContentResolver().getType(uri))) {
                return null;
            }
            selected[i] = uri;
        }
        return selected;
    }

    private void finishUpload(Uri[] result) {
        ValueCallback<Uri[]> callback = pendingUpload;
        pendingUpload = null;
        requestedTypes.clear();
        if (callback != null) callback.onReceiveValue(result);
    }

    private final class PreviewClient extends WebViewClient {
        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            finishUpload(null);
        }

        // WebView skips shouldOverrideUrlLoading for form POSTs.
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (request.isForMainFrame() && !isLocal(request.getUrl())) {
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", null, null);
            }
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (isLocal(url)) return false;
            if (request.isForMainFrame() && "https".equals(url.getScheme())
                    && isExternalSite(url.getEncodedAuthority())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException ignored) {
                    // Never fall back to loading an external page in the local session.
                }
            }
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            view.setVisibility(View.INVISIBLE);
            reconnect.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            if (isLocalPage(url) && reconnect.getVisibility() == View.GONE) {
                view.setVisibility(View.VISIBLE);
            }
        }
    }

    private boolean isExternalSite(String authority) {
        return Uri.parse(getString(R.string.site)).getEncodedAuthority().equals(authority)
                || "checkout.stripe.com".equals(authority)
                || "billing.stripe.com".equals(authority)
                || "verify.stripe.com".equals(authority);
    }

    @Override
    protected void onDestroy() {
        finishUpload(null);
        if (page.getParent() instanceof ViewGroup) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
        super.onDestroy();
    }
}
