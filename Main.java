package store.laza.app;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;

public class Main extends Activity {
    WebView view;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff130e12);
        view = new WebView(this);
        view.setBackgroundColor(0xff421326);
        setContentView(view);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        view.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                android.net.Uri u = req.getUrl();
                try {
                    if ("share".equals(u.getScheme())) {
                        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain");
                        send.putExtra(Intent.EXTRA_TEXT, u.getQueryParameter("text"));
                        startActivity(Intent.createChooser(send,"Lazastore"));
                    } else if ("https".equals(u.getScheme()) && "wa.me".equals(u.getHost())) {
                        startActivity(new Intent(Intent.ACTION_VIEW,u));
                    }
                } catch(ActivityNotFoundException e) {
                    Toast.makeText(Main.this,"تعذر فتح التطبيق",Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        view.loadUrl("file:///android_asset/index.html");
    }
    public void onBackPressed(){
        view.evaluateJavascript("window.backPage && backPage()", result -> {
            if (!"true".equals(result)) finish();
        });
    }
}
