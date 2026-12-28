package uz.saikoedu.learn;

import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.widget.*;
import android.view.Gravity;
import androidx.work.*;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import java.util.concurrent.TimeUnit;

public class StartActivity extends Activity {
    private static final String PERMISSION="android.permission.POST_NOTIFICATIONS";
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff081429);
        ImageView logo=new ImageView(this);
        logo.setImageResource(R.drawable.saiko);
        int size=(int)(104*getResources().getDisplayMetrics().density);
        root.addView(logo,new FrameLayout.LayoutParams(size,size,Gravity.CENTER));
        setContentView(root);
        SharedPreferences prefs=getSharedPreferences("settings",MODE_PRIVATE);
        if(!prefs.getBoolean("asked",false)){
            new AlertDialog.Builder(this).setTitle("SAIKO EDU yangiliklari")
                .setMessage("Har 3 kunda yangilik yoki dars eslatmasini olishni xohlaysizmi? Telefon sozlamalarida istalgan payt o‘chirishingiz mumkin.")
                .setPositiveButton("Ruxsat berish",(dialog,which)->{
                    prefs.edit().putBoolean("asked",true).putBoolean("enabled",true).apply();
                    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(PERMISSION)!=PackageManager.PERMISSION_GRANTED)
                        requestPermissions(new String[]{PERMISSION},31);
                    else launch();
                }).setNegativeButton("Hozir emas",(dialog,which)->launch())
                .setOnCancelListener(dialog->launch()).show();
        } else launch();
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==31) launch();
    }
    private void launch(){
        if(isFinishing())return;
        if(getSharedPreferences("settings",MODE_PRIVATE).getBoolean("enabled",false)){
            PeriodicWorkRequest job=new PeriodicWorkRequest.Builder(NewsWorker.class,3,TimeUnit.DAYS)
                .setInitialDelay(3,TimeUnit.DAYS)
                .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();
            WorkManager.getInstance(this).enqueueUniquePeriodicWork("saiko-news",ExistingPeriodicWorkPolicy.KEEP,job);
        }
        startActivity(new Intent(this,LauncherActivity.class));
        finish();
    }
}
