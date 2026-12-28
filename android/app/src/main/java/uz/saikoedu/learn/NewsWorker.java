package uz.saikoedu.learn;

import android.app.*;
import android.content.*;
import android.os.Build;
import androidx.work.*;
import org.json.JSONObject;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;

public class NewsWorker extends Worker {
    public NewsWorker(Context context,WorkerParameters params){super(context,params);}
    @Override public Result doWork(){
        Context context=getApplicationContext();
        NotificationManager manager=context.getSystemService(NotificationManager.class);
        SharedPreferences prefs=context.getSharedPreferences("settings",Context.MODE_PRIVATE);
        if(!prefs.getBoolean("enabled",false) ||
           (Build.VERSION.SDK_INT>=24 && !manager.areNotificationsEnabled()))return Result.success();
        long now=System.currentTimeMillis();
        if(now-prefs.getLong("last",0)<259200000L)return Result.success();
        try{
            HttpsURLConnection conn=(HttpsURLConnection)new URL("https://saikoedu.vercel.app/api/mobile-news").openConnection();
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setInstanceFollowRedirects(false);
            StringBuilder data=new StringBuilder();
            try(Reader input=new InputStreamReader(conn.getInputStream(),"UTF-8")){
                int ch;
                while((ch=input.read())!=-1 && data.length()<4096)data.append((char)ch);
            }finally{conn.disconnect();}
            JSONObject article=new JSONObject(data.toString());
            if(!article.optBoolean("enabled",false))return Result.success();
            String text=article.getString("message");
            String id="saiko-news";
            Notification.Builder b;
            if(Build.VERSION.SDK_INT>=26){
                manager.createNotificationChannel(new NotificationChannel(id,"Yangiliklar",NotificationManager.IMPORTANCE_DEFAULT));
                b=new Notification.Builder(context,id);
            }else b=new Notification.Builder(context);
            PendingIntent open=PendingIntent.getActivity(context,1,new Intent(context,StartActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            manager.notify(31,b.setSmallIcon(R.drawable.ic_notice).setContentTitle("SAIKO EDU")
                .setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true).setContentIntent(open).build());
            prefs.edit().putLong("last",now).apply();
            return Result.success();
        }catch(SecurityException e){return Result.success();}
        catch(Exception e){return getRunAttemptCount()<3?Result.retry():Result.success();}
    }
}
