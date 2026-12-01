package fi.suoraankalastajalta.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(GooglePlayBillingPlugin.class);
        registerPlugin(ProductLabelTextPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
