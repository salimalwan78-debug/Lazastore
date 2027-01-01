package store.laza.app;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.os.Build;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;

public class Main extends Activity {
    WebView view;
    private ValueCallback<android.net.Uri[]> imageChooser;
    // The bridge is available only inside the bundled app; all navigation is blocked or external.
    public class SessionVault {
        private javax.crypto.SecretKey key() throws Exception {
            java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            String alias="lazastore_admin_session";
            if(!ks.containsAlias(alias)){
                javax.crypto.KeyGenerator g=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
                g.init(new android.security.keystore.KeyGenParameterSpec.Builder(alias,
                    android.security.keystore.KeyProperties.PURPOSE_ENCRYPT|android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
                g.generateKey();
            }
            return (javax.crypto.SecretKey)ks.getKey(alias,null);
        }
        private android.content.SharedPreferences prefs(){return getSharedPreferences("admin_vault",MODE_PRIVATE);}
        @JavascriptInterface public synchronized String load(){
            try{
                String raw=prefs().getString("session","");
                if(raw.isEmpty())return "";
                String[] p=raw.split(":",2);
                javax.crypto.Cipher c=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
                c.init(javax.crypto.Cipher.DECRYPT_MODE,key(),new javax.crypto.spec.GCMParameterSpec(128,android.util.Base64.decode(p[0],2)));
                return new String(c.doFinal(android.util.Base64.decode(p[1],2)),java.nio.charset.StandardCharsets.UTF_8);
            }catch(Exception e){clear();return "";}
        }
        @JavascriptInterface public synchronized boolean save(String token){
            if(token==null||!token.matches("s1\\.[a-f0-9]{64}"))return false;
            try{
                javax.crypto.Cipher c=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
                c.init(javax.crypto.Cipher.ENCRYPT_MODE,key());
                String raw=android.util.Base64.encodeToString(c.getIV(),2)+":"+android.util.Base64.encodeToString(c.doFinal(token.getBytes(java.nio.charset.StandardCharsets.UTF_8)),2);
                return prefs().edit().putString("session",raw).commit();
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public synchronized void clear(){prefs().edit().remove("session").commit();}
    }
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }

    private String safeArea = "";
    private void updateSafeArea() {
        if (!safeArea.isEmpty()) view.evaluateJavascript(safeArea, null);
    }

    public void onCreate(Bundle state) {
        super.onCreate(state);
        Window window = getWindow();
        window.setStatusBarColor(0);
        window.setNavigationBarColor(0);
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }
        view = new WebView(this);
        view.setBackgroundColor(0xff421326);
        setContentView(view);
        immersive();
        view.setOnApplyWindowInsetsListener((v, insets) -> {
            int top=0, bottom=0, left=0, right=0;
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout cut = insets.getDisplayCutout();
                if (cut != null) {
                    top=cut.getSafeInsetTop();
                    bottom=cut.getSafeInsetBottom();
                    left=cut.getSafeInsetLeft();
                    right=cut.getSafeInsetRight();
                }
            }
            float density = getResources().getDisplayMetrics().density;
            if (Build.VERSION.SDK_INT >= 30) {
                int keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
                v.setPadding(0,0,0,keyboard);
            }
            safeArea = "document.documentElement.style.cssText='--top:"+top/density+
                "px;--bottom:"+bottom/density+"px;--left:"+left/density+
                "px;--right:"+right/density+"px'";
            updateSafeArea();
            return insets;
        });
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // Required for user-selected image URIs returned by the system picker.
        settings.setAllowContentAccess(true);
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<android.net.Uri[]> cb, FileChooserParams params){
                if(imageChooser!=null)imageChooser.onReceiveValue(null);
                imageChooser=cb;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                try {startActivityForResult(intent,41);return true;}
                catch(ActivityNotFoundException e){imageChooser=null;cb.onReceiveValue(null);return true;}
            }
        });
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req){
                android.net.Uri u=req.getUrl();
                if(!"https".equals(u.getScheme())||!"appassets.androidplatform.net".equals(u.getHost()))return null;
                String path=u.getPath();
                if(path==null||!path.startsWith("/assets/")||path.contains(".."))return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new java.io.ByteArrayInputStream(new byte[0]));
                String name=path.substring(8);
                String mime=name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":name.endsWith(".html")?"text/html":name.endsWith(".jpg")?"image/jpeg":name.endsWith(".png")?"image/png":name.endsWith(".ttf")?"font/ttf":name.endsWith(".m4a")?"audio/mp4":"application/octet-stream";
                try{return new WebResourceResponse(mime,(mime.startsWith("text/")||mime.equals("application/javascript"))?"UTF-8":null,getAssets().open(name));}
                catch(java.io.IOException e){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new java.io.ByteArrayInputStream(new byte[0]));}
            }
            @Override public void onPageFinished(WebView v, String url) {
                updateSafeArea();
            }
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !req.isForMainFrame() || openExternal(req.getUrl());
            }
            // API 23 dispatches navigation through the String overload.
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return openExternal(android.net.Uri.parse(url));
            }
            private boolean openExternal(android.net.Uri u) {
                try {
                    if ("share".equals(u.getScheme())) {
                        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain");
                        send.putExtra(Intent.EXTRA_TEXT, u.getQueryParameter("text"));
                        startActivity(Intent.createChooser(send,"Lazastore"));
                    } else if ("https".equals(u.getScheme()) && ("wa.me".equals(u.getHost()) || "https://github.com/salimalwan78-debug/Lazastore/issues".equals(u.toString()))) {
                        startActivity(new Intent(Intent.ACTION_VIEW,u));
                    }
                } catch(ActivityNotFoundException e) {
                    Toast.makeText(Main.this,"تعذر فتح التطبيق",Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        view.addJavascriptInterface(new SessionVault(),"LazaSession");
        view.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=41||imageChooser==null)return;
        android.net.Uri[] selected=null;
        if(result==RESULT_OK&&data!=null){
            if(data.getClipData()!=null){
                android.content.ClipData clip=data.getClipData();
                selected=new android.net.Uri[clip.getItemCount()];
                for(int i=0;i<selected.length;i++)selected[i]=clip.getItemAt(i).getUri();
            }else if(data.getData()!=null)selected=new android.net.Uri[]{data.getData()};
        }
        ValueCallback<android.net.Uri[]> cb=imageChooser;imageChooser=null;cb.onReceiveValue(selected);
    }
    @Override public void onBackPressed(){ handleBack(); }
    private void handleBack(){
        view.evaluateJavascript("window.backPage && backPage()", result -> {
            if (!"true".equals(result)) finish();
        });
    }
}
