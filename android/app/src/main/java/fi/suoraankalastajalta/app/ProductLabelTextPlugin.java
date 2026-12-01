package fi.suoraankalastajalta.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

@CapacitorPlugin(name = "ProductLabelText")
public class ProductLabelTextPlugin extends Plugin {
    @PluginMethod
    public void recognize(PluginCall call) {
        String input = call.getString("imageBase64", "");
        if (input.length() == 0 || input.length() > 14000000) {
            call.reject("Etiketin kuva puuttuu tai on liian suuri.");
            return;
        }
        final Bitmap bitmap;
        try {
            byte[] bytes = Base64.decode(input, Base64.DEFAULT);
            bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Exception e) {
            call.reject("Etiketin kuvaa ei voitu lukea.");
            return;
        }
        if (bitmap == null) { call.reject("Etiketin kuvaa ei voitu lukea."); return; }
        TextRecognizer recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        recognizer.process(InputImage.fromBitmap(bitmap, 0))
            .addOnSuccessListener(result -> {
                JSObject output = new JSObject();
                output.put("text", result.getText());
                call.resolve(output);
            })
            .addOnFailureListener(error -> call.reject("Etiketin tekstintunnistus epäonnistui.", error))
            .addOnCompleteListener(task -> { recognizer.close(); bitmap.recycle(); });
    }
}
