package uz.saikoedu.learn;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.OutputStream;
import org.json.JSONObject;

// Bridge only user-selected blob downloads to Android's document picker.
// No Java methods are exposed to JavaScript or embedded frames.
final class FileExport {
    private final Activity activity;
    private final WebView web;
    private String pending;
    private boolean reading;
    FileExport(Activity a, WebView v){
        activity=a;web=v;
        web.setDownloadListener((url,ua,disposition,mime,size)->{
            if(!url.startsWith("blob:https://saikoedu.vercel.app/")||reading||pending!=null){
                message("Faylni bu usulda saqlab bo‘lmadi.");return;
            }
            String type,ext;
            if("application/pdf".equals(mime)){type="application/pdf";ext=".pdf";}
            else if("image/png".equals(mime)){type="image/png";ext=".png";}
            else if(mime!=null&&mime.startsWith("text/plain")){type="text/plain";ext=".txt";}
            else if("application/json".equals(mime)){type=mime;ext=".json";}
            else if("application/zip".equals(mime)){type=mime;ext=".zip";}
            else{message("Bu fayl turini saqlab bo‘lmadi.");return;}
            reading=true;
            web.evaluateJavascript("window.__saikoExport='';fetch("+JSONObject.quote(url)+").then(r=>r.blob()).then(b=>{if(b.size>8388608)throw Error();const f=new FileReader();f.onload=()=>window.__saikoExport=f.result.split(',')[1];f.onerror=()=>window.__saikoExport='!';f.readAsDataURL(b)}).catch(()=>window.__saikoExport='!');true",
                ignored->poll(type,ext,0));
        });
    }
    private void poll(String type,String ext,int index){
        if(activity.isDestroyed()||!web.isAttachedToWindow()){reading=false;return;}
        web.evaluateJavascript("(()=>{const d=window.__saikoExport;delete window.__saikoExport;return typeof d==='string'&&d.length<11200000?d:'!'})()",s->{
            if((s==null||s.equals("\"\"")||s.equals("null"))&&index<60){
                web.postDelayed(()->poll(type,ext,index+1),120);return;
            }
            reading=false;
            if(s==null||s.length()<6||!s.startsWith("\"")){message("Faylni tayyorlab bo‘lmadi. 8 MB gacha qayta urinib ko‘ring.");return;}
            pending=s.substring(1,s.length()-1);
            try{
                activity.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(type)
                    .putExtra(Intent.EXTRA_TITLE,"SAIKO-"+System.currentTimeMillis()+ext),44);
            }catch(RuntimeException e){pending=null;message("Saqlash oynasi ochilmadi.");}
        });
    }
    void save(Uri uri){
        String data=pending;pending=null;
        if(data==null||uri==null||!"content".equals(uri.getScheme()))return;
        new Thread(()->{
            try(OutputStream out=activity.getContentResolver().openOutputStream(uri)){
                out.write(Base64.decode(data,Base64.DEFAULT));message("Fayl saqlandi.");
            }catch(Exception e){message("Fayl saqlanmadi.");}
        }).start();
    }
    private void message(String s){
        activity.runOnUiThread(()->Toast.makeText(activity,s,Toast.LENGTH_LONG).show());
    }
}
