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
import android.webkit.*;
import androidx.work.*;

import java.util.concurrent.TimeUnit;

public class StartActivity extends Activity {
    private static final Uri HOME=Uri.parse("https://saikoedu.vercel.app/");
    private static final String PERMISSION="android.permission.POST_NOTIFICATIONS";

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
        
        actions.addView(retry);root.addView(actions);
        container=new FrameLayout(this);
        splash=scroll;
        container.addView(scroll,new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=35)container.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(a.left,a.top,a.right,a.bottom);return WindowInsets.CONSUMED;
        });
        setContentView(container);
        prefs=getSharedPreferences("settings",MODE_PRIVATE);
        if(state!=null && state.getBoolean("started")){
            started=true;
            String restored=state.getString("page","");
            if(internal(Uri.parse(restored)))lastPage=restored;
            openSite();return;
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
        state.putString("page",lastPage);state.putBoolean("started",started);state.putBoolean("permission",waiting);
        super.onSaveInstanceState(state);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==43&&media!=null){
            boolean allowed=results.length>0;
            for(int result:results)if(result!=PackageManager.PERMISSION_GRANTED)allowed=false;
            if(allowed)media.grant(media.getResources());else media.deny();
            media=null;return;
        }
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
    private WebView web;
    private FrameLayout container;
    private ScrollView splash;
    private boolean failed;
    private String lastPage=HOME.toString();
    private ValueCallback<Uri[]> upload;
    private PermissionRequest media;
    private View video;
    private WebChromeClient.CustomViewCallback videoCallback;
    private FileExport export;
    private boolean internal(Uri u){
        return u!=null && "https".equalsIgnoreCase(u.getScheme()) &&
            HOME.getHost().equalsIgnoreCase(u.getHost()) && (u.getPort()==-1||u.getPort()==443)
            && u.getUserInfo()==null;
    }
    private void failed(String message){
        failed=true;
        splash.setVisibility(View.VISIBLE);
        options(message);
    }
    private void openSite(){
        failed=false;
        splash.setVisibility(View.VISIBLE);
        status.setText("Yuklanmoqda…");actions.setVisibility(View.GONE);
        status.removeCallbacks(timeout);status.postDelayed(timeout,25000);
        try{
            if(web==null)setup();
            web.loadUrl(lastPage);
        }catch(RuntimeException e){
            failed("Android System WebView’ni yangilang va qayta urinib ko‘ring.");
        }
    }
    private void setup(){
        web=new WebView(this);
        web.setBackgroundColor(0xff081429);
        container.addView(web,0,new FrameLayout.LayoutParams(-1,-1));
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        export=new FileExport(this,web);
        web.setWebViewClient(new WebViewClient(){
            private boolean route(Uri uri){
                if(internal(uri))return false;
                if("https".equalsIgnoreCase(uri.getScheme())&&uri.getHost()!=null){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));}
                    catch(ActivityNotFoundException e){toast("Havolani ochish uchun ilova topilmadi.");}
                }
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
                return r.isForMainFrame()&&route(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,String url){return route(Uri.parse(url));}
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){
                if(internal(Uri.parse(url)))lastPage=url;
            }
            @Override public void onPageFinished(WebView view,String url){
                if(view!=web||failed||!internal(Uri.parse(url)))return;
                view.evaluateJavascript("!!document.getElementById('root')",value->{
                    if(view==web&&!failed&&"true".equals(value)){
                        splash.setVisibility(View.GONE);
                        status.removeCallbacks(timeout);
                    }
                });
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest r,WebResourceError e){
                if(view==web&&r.isForMainFrame())failed("Ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.");
            }
            @Override public void onReceivedHttpError(WebView view,WebResourceRequest r,WebResourceResponse e){
                if(view==web&&r.isForMainFrame())failed("Sahifa ochilmadi ("+e.getStatusCode()+"). Qayta urinib ko‘ring.");
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                if(view==web){
                    hideVideo();container.removeView(view);web=null;view.destroy();
                    failed("Sahifa to‘xtadi. Uni qayta oching.");
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(upload!=null)upload.onReceiveValue(null);
                upload=cb;
                try{
                    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                    if(params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE)pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                    startActivityForResult(pick,42);
                }catch(ActivityNotFoundException e){upload=null;cb.onReceiveValue(null);toast("Fayl tanlash oynasi topilmadi.");}
                return true;
            }
            @Override public void onShowCustomView(View v,CustomViewCallback cb){
                hideVideo();video=v;videoCallback=cb;
                container.addView(v,new FrameLayout.LayoutParams(-1,-1));
            }
            @Override public void onHideCustomView(){hideVideo();}
            @Override public void onPermissionRequest(PermissionRequest r){
                if(!internal(r.getOrigin())||media!=null){r.deny();return;}
                java.util.ArrayList<String> perms=new java.util.ArrayList<>();
                for(String resource:r.getResources()){
                    if(resource.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE))perms.add(android.Manifest.permission.CAMERA);
                    else if(resource.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE))perms.add(android.Manifest.permission.RECORD_AUDIO);
                    else{r.deny();return;}
                }
                if(perms.isEmpty()){r.deny();return;}
                media=r;requestPermissions(perms.toArray(new String[0]),43);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(media==r)media=null;}
        });
    }
    private void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private void hideVideo(){
        if(video==null)return;
        container.removeView(video);video=null;videoCallback.onCustomViewHidden();videoCallback=null;
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==44&&export!=null)export.save(result==RESULT_OK&&data!=null?data.getData():null);
        if(code!=42||upload==null)return;
        java.util.ArrayList<Uri> files=new java.util.ArrayList<>();
        if(result==RESULT_OK&&data!=null){
            ClipData clip=data.getClipData();
            if(clip!=null){
                for(int i=0;i<clip.getItemCount();i++)files.add(clip.getItemAt(i).getUri());
            }else files.add(data.getData());
        }
        for(Uri uri:files)if(uri==null||!"content".equals(uri.getScheme())){files.clear();break;}
        upload.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0]));upload=null;
    }
    @Override public void onBackPressed(){
        if(video!=null){hideVideo();return;}
        if(web!=null&&!failed&&web.canGoBack()){web.goBack();return;}
        super.onBackPressed();
    }
    @Override protected void onPause(){
        if(web!=null)web.onPause();
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if(web!=null)web.onResume();
    }
    @Override protected void onStop(){
        super.onStop();
        if(web!=null)new Thread(()->CookieManager.getInstance().flush()).start();
    }
    @Override protected void onDestroy(){
        status.removeCallbacks(timeout);
        if(upload!=null)upload.onReceiveValue(null);
        hideVideo();
        if(web!=null){container.removeView(web);web.destroy();web=null;}
        super.onDestroy();
    }
}
