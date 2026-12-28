package ai.mellox.app;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** What the page can ask the phone for. The page's side is src/lib/mobile/native.ts. */
@CapacitorPlugin(name = "Mellox")
public class MelloxPlugin extends Plugin {

    private static final class Saving {

        final Uri uri;
        final OutputStream out;
        /** Set when the file is for the share sheet, not for the gallery. */
        final String shareAs;

        Saving(Uri uri, OutputStream out, String shareAs) {
            this.uri = uri;
            this.out = out;
            this.shareAs = shareAs;
        }
    }

    private final Map<String, Saving> files = new HashMap<>();
    /** Android prints from this page after the call has ended, so it has to stay alive. */
    private WebView printing;

    /** Open an address in a browser tab over the app (providers refuse sign-in inside apps). */
    @PluginMethod
    public void openBrowser(PluginCall call) {
        Uri url = Uri.parse(call.getString("url", ""));
        if (!"https".equals(url.getScheme())) {
            call.reject("Only https addresses can be opened.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).openInBrowser(url);
            call.resolve();
        });
    }

    /** The phone's own bars match the page: people can pick light or dark inside Mellox. */
    @PluginMethod
    public void setBars(PluginCall call) {
        boolean dark = call.getBoolean("dark", false);
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).setBars(dark);
            call.resolve();
        });
    }

    /** The phone's own Google account picker. Answers with an ID token for Supabase to check. */
    @PluginMethod
    public void googleSignIn(PluginCall call) {
        String clientId = call.getString("clientId");
        String nonce = call.getString("nonce");
        if (clientId == null || nonce == null) {
            call.reject("Missing Google sign-in details.");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential credential = response.getCredential();
                    if (
                        credential instanceof CustomCredential &&
                        GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())
                    ) {
                        JSObject result = new JSObject();
                        result.put("idToken", GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
                        call.resolve(result);
                    } else {
                        call.reject("Google sign-in returned nothing usable.");
                    }
                }

                @Override
                public void onError(GetCredentialException error) {
                    if (error instanceof GetCredentialCancellationException) {
                        call.reject("Sign-in was cancelled.", "CANCELLED");
                    } else {
                        call.reject("Google sign-in isn't available on this phone. Use your email instead.", error.getType());
                    }
                }
            }
        );
    }

    /** Files the page made arrive in pieces, so a long video never sits in memory twice. */
    @PluginMethod
    public synchronized void saveStart(PluginCall call) {
        String mime = call.getString("mime", "application/octet-stream");
        String name = Links.safeName(call.getString("name"));
        boolean share = Boolean.TRUE.equals(call.getBoolean("share", false));
        Uri collection;
        String folder;
        if (mime.startsWith("image/")) {
            collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
            folder = Environment.DIRECTORY_PICTURES + "/Mellox";
        } else if (mime.startsWith("video/")) {
            collection = MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
            folder = Environment.DIRECTORY_MOVIES + "/Mellox";
        } else {
            collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            folder = Environment.DIRECTORY_DOWNLOADS + "/Mellox";
        }
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        ContentResolver resolver = getContext().getContentResolver();
        Uri uri = null;
        try {
            uri = share ? sharedFile(name) : resolver.insert(collection, values);
            OutputStream out = uri == null ? null : resolver.openOutputStream(uri);
            if (out == null) throw new IOException("no file");
            String id = UUID.randomUUID().toString();
            files.put(id, new Saving(uri, out, share ? mime : null));
            JSObject result = new JSObject();
            result.put("id", id);
            call.resolve(result);
        } catch (IOException | RuntimeException e) {
            if (uri != null) resolver.delete(uri, null, null);
            call.reject("The file couldn't be saved.");
        }
    }

    @PluginMethod
    public synchronized void saveChunk(PluginCall call) {
        String id = call.getString("id");
        Saving file = files.get(id);
        if (file == null) {
            call.reject("The file couldn't be saved.");
            return;
        }
        try {
            file.out.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            call.resolve();
        } catch (IOException | IllegalArgumentException e) {
            discard(id);
            call.reject("The file couldn't be saved. Check the space left on your phone.");
        }
    }

    @PluginMethod
    public synchronized void saveEnd(PluginCall call) {
        String id = call.getString("id");
        Saving file = files.get(id);
        if (file == null) {
            call.reject("The file couldn't be saved.");
            return;
        }
        if (Boolean.TRUE.equals(call.getBoolean("cancel", false))) {
            discard(id);
            call.resolve();
            return;
        }
        try {
            file.out.close();
            if (file.shareAs != null) {
                files.remove(id);
                openShareSheet(file);
                call.resolve();
                return;
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContext().getContentResolver().update(file.uri, done, null, null);
            files.remove(id);
            call.resolve();
        } catch (IOException | RuntimeException e) {
            discard(id);
            call.reject("The file couldn't be saved. Check the space left on your phone.");
        }
    }

    /** A private copy other apps may read only through the share sheet. */
    private Uri sharedFile(String name) throws IOException {
        File root = new File(getContext().getCacheDir(), "shared");
        File[] old = root.listFiles();
        long yesterday = System.currentTimeMillis() - 24L * 60 * 60 * 1000;
        if (old != null) for (File folder : old) {
            File[] inside = folder.listFiles();
            if (folder.lastModified() > yesterday || inside == null) continue;
            for (File file : inside) file.delete();
            folder.delete();
        }
        File folder = new File(root, UUID.randomUUID().toString());
        if (!folder.mkdirs()) throw new IOException("no folder");
        return FileProvider.getUriForFile(
            getContext(),
            getContext().getPackageName() + ".fileprovider",
            new File(folder, name)
        );
    }

    private void openShareSheet(Saving file) {
        Intent send = new Intent(Intent.ACTION_SEND)
            .setType(file.shareAs)
            .putExtra(Intent.EXTRA_STREAM, file.uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        // Gives the sheet itself the right to show a preview.
        send.setClipData(ClipData.newRawUri(null, file.uri));
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(Intent.createChooser(send, null));
            } catch (ActivityNotFoundException ignored) {
                // Android always has a share sheet; nothing to open without one.
            }
        });
    }

    /** Android's print screen, which also saves as PDF. Web views have no print of their own. */
    @PluginMethod
    public void print(PluginCall call) {
        String html = call.getString("html");
        if (html == null) {
            call.reject("Nothing to print.");
            return;
        }
        String name = Links.safeName(call.getString("name"));
        getActivity().runOnUiThread(() -> {
            // Scripts stay off and no address is given: it is only a page of text.
            printing = new WebView(getActivity());
            printing.setWebViewClient(
                new WebViewClient() {
                    private boolean asked = false;

                    @Override
                    public void onPageFinished(WebView view, String url) {
                        if (asked) return;
                        asked = true;
                        ((PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE)).print(
                            name,
                            view.createPrintDocumentAdapter(name),
                            new PrintAttributes.Builder().build()
                        );
                        call.resolve();
                    }
                }
            );
            printing.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        });
    }

    private void discard(String id) {
        Saving file = files.remove(id);
        if (file == null) return;
        try {
            file.out.close();
        } catch (IOException ignored) {
            // Being thrown away anyway.
        }
        getContext().getContentResolver().delete(file.uri, null, null);
    }
}
