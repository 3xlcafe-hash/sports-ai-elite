package com.sportsaielite.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Notification;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.view.Gravity;
import android.view.View;
import android.net.Network;
import android.net.NetworkRequest;
import android.content.SharedPreferences;

public class MainActivity extends Activity {
    static final String REMOTE = "https://3xlcafe-hash.github.io/sports-ai-elite/";
    static final String LOCAL = "file:///android_asset/web/index.html";
    static final String CH = "sai_alerts";
    WebView web;
    boolean fellBack = false;
    int nid = 100;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#050B18"));
        setContentView(root);
        buildWeb();
        buildSplash();
        createChannel();
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        AlertJob.schedule(this);
        watchNetwork();
        if (b != null) web.restoreState(b);
        else if (online()) web.loadUrl(REMOTE + "?app=1");
        else { fellBack = true; web.loadUrl(LOCAL); }
        root.postDelayed(this::hideSplash, 6000);
    }

    FrameLayout root; View splash;

    void buildSplash() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER);
        l.setBackgroundColor(Color.parseColor("#050B18"));
        ImageView iv = new ImageView(this); iv.setImageResource(R.mipmap.ic_launcher);
        int d = (int) (112 * getResources().getDisplayMetrics().density);
        l.addView(iv, new LinearLayout.LayoutParams(d, d));
        TextView t = new TextView(this); t.setText("SPORTS AI ELITE"); t.setTextColor(Color.parseColor("#F5C542")); t.setTextSize(22); t.setPadding(0, 30, 0, 6);
        t.setGravity(Gravity.CENTER); t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD); l.addView(t);
        TextView t2 = new TextView(this); t2.setText("Cargando datos en tiempo real…"); t2.setTextColor(Color.parseColor("#8EA0C4")); t2.setGravity(Gravity.CENTER); l.addView(t2);
        ProgressBar pb = new ProgressBar(this); pb.setPadding(0, 40, 0, 0); l.addView(pb);
        splash = l; root.addView(l, new FrameLayout.LayoutParams(-1, -1));
    }
    void hideSplash() { if (splash != null) { View s = splash; splash = null; s.animate().alpha(0).setDuration(250).withEndAction(() -> root.removeView(s)); } }

    void watchNetwork() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            cm.registerNetworkCallback(new NetworkRequest.Builder().build(), new ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(Network n) {
                    runOnUiThread(() -> { if (fellBack && web != null) { fellBack = false; web.loadUrl(REMOTE + "?app=1"); }
                        else if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('online'))", null); });
                }
            });
        } catch (Exception ignored) {}
    }

    void buildWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#050B18"));
        root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " SportsAIEliteApp/1.5");
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith(REMOTE) || u.startsWith("file:///android_asset/")) return false;
                openExternal(u); return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !fellBack) { fellBack = true; v.loadUrl(LOCAL); }
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, android.webkit.WebResourceResponse resp) {
                if (r.isForMainFrame() && resp.getStatusCode() >= 500 && !fellBack) { fellBack = true; v.loadUrl(LOCAL); }
            }
            @Override public void onPageFinished(WebView v, String u) { hideSplash(); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // el motor del navegador interno se cerró: se recrea sin cerrar la app
                root.removeView(web); web.destroy(); buildWeb(); web.loadUrl(online() ? REMOTE + "?app=1" : LOCAL); return true;
            }
        });
    }

    boolean online() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkInfo ni = cm == null ? null : cm.getActiveNetworkInfo();
        return ni != null && ni.isConnected();
    }

    void openExternal(String u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) {}
    }

    void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CH, "Alertas deportivas", NotificationManager.IMPORTANCE_DEFAULT);
            c.setDescription("Goles, cambios de cuota y nuevos pronósticos");
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);
        }
    }

    class Bridge {
        @JavascriptInterface public void notify(String title, String body) {
            Intent i = new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, i, PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(MainActivity.this, CH) : new Notification.Builder(MainActivity.this);
            nb.setSmallIcon(android.R.drawable.stat_notify_more).setContentTitle(title).setContentText(body)
              .setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true).setContentIntent(pi);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(nid++, nb.build());
        }
        @JavascriptInterface public void openUrl(String u) { runOnUiThread(() -> openExternal(u)); }
        @JavascriptInterface public String appVersion() { return "1.5.0"; }
        @JavascriptInterface public boolean isOnline() { return online(); }
        @JavascriptInterface public void syncAlerts(String json) { getSharedPreferences("sai", MODE_PRIVATE).edit().putString("alerts", json).apply(); AlertJob.schedule(MainActivity.this); }
    }

    void fg(boolean on) { getSharedPreferences("sai", MODE_PRIVATE).edit().putBoolean("fg", on).putLong("fgT", System.currentTimeMillis()).apply(); }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onResume() { super.onResume(); fg(true); web.onResume(); web.evaluateJavascript("window.dispatchEvent(new Event('appresume'))", null); }
    @Override protected void onPause() { fg(false); web.onPause(); super.onPause(); }
}
