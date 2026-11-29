package com.sportsaielite.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Comprueba en segundo plano (con la app cerrada) los partidos con alerta y avisa de inicio, goles y final. */
public class AlertJob extends JobService {
    static final int JOB_ID = 4242;
    static final String CH = "sai_alerts";

    static void schedule(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == JOB_ID) return;
        JobInfo.Builder b = new JobInfo.Builder(JOB_ID, new ComponentName(c, AlertJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .setPeriodic(15 * 60 * 1000L);
        try { js.schedule(b.build()); } catch (Exception ignored) {}
    }

    @Override public boolean onStartJob(JobParameters p) {
        new Thread(() -> { try { run(); } catch (Exception ignored) {} jobFinished(p, false); }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return true; }

    void run() throws Exception {
        SharedPreferences sp = getSharedPreferences("sai", MODE_PRIVATE);
        if (sp.getBoolean("fg", false) && System.currentTimeMillis() - sp.getLong("fgT", 0) < 120000) return; // la app abierta ya avisa
        JSONArray list = new JSONArray(sp.getString("alerts", "[]"));
        JSONObject state = new JSONObject(sp.getString("astate", "{}"));
        JSONArray keep = new JSONArray();
        for (int i = 0; i < list.length() && i < 40; i++) {
            JSONObject a = list.getJSONObject(i);
            String k = a.optString("k");
            try {
                String body = get("https://site.api.espn.com/apis/site/v2/sports/" + a.optString("sp") + "/" + a.optString("lg") + "/summary?event=" + a.optString("id"));
                JSONObject comp = new JSONObject(body).getJSONObject("header").getJSONArray("competitions").getJSONObject(0);
                String st = comp.getJSONObject("status").getJSONObject("type").optString("state");
                JSONArray cs = comp.getJSONArray("competitors");
                String hs = "", as = "", hn = "", an = "";
                for (int j = 0; j < cs.length(); j++) {
                    JSONObject t = cs.getJSONObject(j);
                    String nm = t.optJSONObject("team") != null ? t.getJSONObject("team").optString("shortDisplayName", t.getJSONObject("team").optString("displayName")) : "";
                    if ("home".equals(t.optString("homeAway"))) { hs = t.optString("score"); hn = nm; } else { as = t.optString("score"); an = nm; }
                }
                JSONObject prev = state.optJSONObject(k);
                String name = hn + " vs " + an;
                if (prev != null) {
                    String ps = prev.optString("s");
                    if ("pre".equals(ps) && "in".equals(st)) notify(k.hashCode(), "Empieza " + name, a.optString("n"));
                    if ("in".equals(st) && (!hs.equals(prev.optString("h")) || !as.equals(prev.optString("a"))))
                        notify(k.hashCode() + 1, hn + " " + hs + " - " + as + " " + an, "Marcador actualizado");
                    if (!"post".equals(ps) && "post".equals(st)) notify(k.hashCode() + 2, "Final: " + hn + " " + hs + " - " + as + " " + an, "Pronóstico corregido en Acierto y pérdida");
                }
                JSONObject cur = new JSONObject(); cur.put("s", st); cur.put("h", hs); cur.put("a", as);
                state.put(k, cur);
                if (!"post".equals(st)) keep.put(a);
            } catch (Exception e) { keep.put(a); }
        }
        sp.edit().putString("astate", state.toString()).putString("alerts", keep.toString()).apply();
    }

    String get(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(15000);
        c.setRequestProperty("User-Agent", "SportsAIEliteApp/1.5");
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
            StringBuilder sb = new StringBuilder(); String l; while ((l = r.readLine()) != null) sb.append(l); return sb.toString();
        } finally { c.disconnect(); }
    }

    void notify(int id, String title, String body) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null)
            nm.createNotificationChannel(new NotificationChannel(CH, "Alertas deportivas", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent pi = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        nb.setSmallIcon(android.R.drawable.stat_notify_more).setContentTitle(title).setContentText(body).setAutoCancel(true).setContentIntent(pi);
        nm.notify(id, nb.build());
    }
}
