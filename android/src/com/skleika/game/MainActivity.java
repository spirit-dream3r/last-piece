package com.skleika.game;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.*;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Окно игры: страница лежит в assets и отдаётся с внутреннего https-адреса (иначе камера в WebView недоступна). */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String LADDER = "gamehub.krmvgroup.uz";   // единственный внешний адрес: ладдер
    private static final int CAM = 1, FILE = 2;
    private WebView web;
    private PermissionRequest pending;
    private ValueCallback<Uri[]> files;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(44, 26, 24));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
        boolean debug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(debug);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (LADDER.equals(u.getHost()) && "https".equals(u.getScheme()) && u.getPath() != null && u.getPath().startsWith("/ladder/")) return null;
                if (!HOST.equals(u.getHost())) return empty(403);
                String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
                if (p.contains("..")) return empty(404);
                try {
                    InputStream in = getAssets().open("www" + p);
                    String m = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
                    return new WebResourceResponse(m, m.startsWith("text") ? "utf-8" : null, in);
                } catch (Exception e) { return empty(404); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
            private WebResourceResponse empty(int code) { Map<String, String> h = new HashMap<>(); return new WebResourceResponse("text/plain", "utf-8", code, "No", h, new java.io.ByteArrayInputStream(new byte[0])); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                runOnUiThread(() -> {
                    boolean video = false; for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) video = true;
                    if (!video || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    else { pending = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, CAM); }
                });
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (files != null) files.onReceiveValue(null); files = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("image/*");
                try { startActivityForResult(i, FILE); return true; } catch (Exception e) { files = null; return false; }
            }
        });
        // вырезы, системные полосы и клавиатура: страница получает точные отступы и поднимает панель с полем
        web.setOnApplyWindowInsetsListener((v, in) -> { float d = getResources().getDisplayMetrics().density; top = Math.round(in.getSystemWindowInsetTop() / d); bottom = Math.round(in.getSystemWindowInsetBottom() / d); keys = bottom > 150; insets(); return in; });
        web.loadUrl("https://" + HOST + "/index.html");
        web.postDelayed(this::insets, 600); web.postDelayed(this::insets, 2500);
        if (android.os.Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
    }
    private int top, bottom;
    private boolean keys;
    private void insets() { web.evaluateJavascript("if(document.documentElement){document.documentElement.style.setProperty('--st','" + top + "px');document.documentElement.style.setProperty('--sb','" + bottom + "px');document.documentElement.classList.toggle('kb'," + keys + ")}", null); }
    private void back() { web.evaluateJavascript("window.skBack?skBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
    @Override public void onBackPressed() { back(); }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) {
        if (c == CAM && pending != null) { if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else pending.deny(); pending = null; }
    }
    @Override protected void onActivityResult(int c, int r, Intent d) {
        if (c == FILE && files != null) { files.onReceiveValue(r == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); files = null; }
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
