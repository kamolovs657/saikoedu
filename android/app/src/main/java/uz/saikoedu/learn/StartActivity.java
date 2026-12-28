package uz.saikoedu.learn;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.util.Log;
import android.view.*;
import android.widget.*;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import androidx.work.*;
import com.google.androidbrowserhelper.trusted.TwaLauncher;
import java.util.concurrent.TimeUnit;

public class StartActivity extends Activity {
    private static final Uri HOME=Uri.parse("https://saikoedu.vercel.app/");
    private static final String PERMISSION="android.permission.POST_NOTIFICATIONS";
    private TwaLauncher launcher;
    private TextView status;
    private LinearLayout actions;
    private SharedPreferences prefs;
    private boolean started;
    private final Runnable timeout=()->options("Sayt ochilmadimi? Internetni tekshirib, qayta urinib ko‘ring.");

    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private TextView label(String text,int sp){
        TextView v=new TextView(this);
        v.setText(text);v.setTextSize(sp);v.setTextColor(Color.WHITE);
        v.setGravity(Gravity.CENTER);v.setPadding(dp(12),dp(8),dp(12),dp(8));
        return v;
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff081429);
        getWindow().setNavigationBarColor(0xff081429);
        ScrollView scroll=new ScrollView(this);
        scroll.setFillViewport(true);scroll.setBackgroundColor(0xff081429);
        LinearLayout root=new LinearLayout(this);
        root.setGravity(Gravity.CENTER);root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(16),dp(38),dp(16),dp(38));
        scroll.addView(root);
        ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.saiko);
        root.addView(logo,dp(96),dp(96));
        root.addView(label("SAIKO EDU",24));
        status=label("Yuklanmoqda…",15);root.addView(status);
        actions=new LinearLayout(this);actions.setOrientation(LinearLayout.VERTICAL);
        actions.setVisibility(View.GONE);
        Button retry=new Button(this);retry.setText("Qayta urinish");retry.setOnClickListener(v->openSite());
        Button browser=new Button(this);browser.setText("Brauzerda ochish");browser.setOnClickListener(v->openBrowser());
        actions.addView(retry);actions.addView(browser);root.addView(actions);
        setContentView(scroll);
        prefs=getSharedPreferences("settings",MODE_PRIVATE);
        if(state!=null && state.getBoolean("started")){
            started=true;options("O‘qishni davom ettiring.");return;
        }
        if(state!=null && state.getBoolean("permission")){waiting=true;return;}
        if(!prefs.getBoolean("asked",false)){
            new AlertDialog.Builder(this).setTitle("SAIKO EDU yangiliklari")
                .setMessage("Har 3 kunda yangilik yoki dars eslatmasini olishni xohlaysizmi?")
                .setPositiveButton("Ruxsat berish",(dialog,which)->{
                    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(PERMISSION)!=PackageManager.PERMISSION_GRANTED){
                        waiting=true;
                        requestPermissions(new String[]{PERMISSION},31);
                    }else proceed(true);
                }).setNegativeButton("Hozir emas",(dialog,which)->proceed(false))
                .setOnCancelListener(dialog->proceed(false)).show();
        } else proceed(prefs.getBoolean("enabled",false));
    }
    private boolean waiting;
    @Override protected void onSaveInstanceState(Bundle state){
        state.putBoolean("started",started);state.putBoolean("permission",waiting);
        super.onSaveInstanceState(state);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        waiting=false;
        if(code==31)proceed(results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED);
    }
    private void proceed(boolean enabled){
        if(started || isFinishing())return;
        started=true;
        prefs.edit().putBoolean("asked",true).putBoolean("enabled",enabled).apply();
        if(enabled){
            try{
                PeriodicWorkRequest job=new PeriodicWorkRequest.Builder(NewsWorker.class,3,TimeUnit.DAYS)
                    .setInitialDelay(3,TimeUnit.DAYS)
                    .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();
                WorkManager.getInstance(this).enqueueUniquePeriodicWork("saiko-news",ExistingPeriodicWorkPolicy.KEEP,job);
            }catch(RuntimeException e){Log.w("Saiko","Reminder unavailable",e);}
        }
        openSite();
    }
    private void options(String text){
        status.removeCallbacks(timeout);
        status.setText(text);
        actions.setVisibility(View.VISIBLE);
    }
    private void openBrowser(){
        try{
            startActivity(new Intent(Intent.ACTION_VIEW,HOME).addCategory(Intent.CATEGORY_BROWSABLE));
            options("O‘qishni davom ettiring.");
        }catch(RuntimeException e){
            options("Brauzer topilmadi. Internet brauzeringizni yoqing yoki yangilang.");
        }
    }
    private void openSite(){
        status.setText("Yuklanmoqda…");actions.setVisibility(View.GONE);
        status.removeCallbacks(timeout);status.postDelayed(timeout,6500);
        try{
            if(launcher!=null)launcher.destroy();
            launcher=new TwaLauncher(this);
            launcher.launch(new TrustedWebActivityIntentBuilder(HOME),null,null,
                ()->options("O‘qishni davom ettiring."),(context,builder,provider,callback)->openBrowser());
        }catch(RuntimeException e){
            Log.w("Saiko","Opening via default browser",e);
            openBrowser();
        }
    }
    @Override protected void onDestroy(){
        status.removeCallbacks(timeout);
        if(launcher!=null)launcher.destroy();
        super.onDestroy();
    }
}
