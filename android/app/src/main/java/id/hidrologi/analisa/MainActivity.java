package id.hidrologi.analisa;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.widget.TextView;
import android.widget.Toast;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String SITUS_RESMI = "https://aplikasi-hidrologi.web.app";

    // Dipanggil BridgeActivity.onCreate sebelum aplikasi web dimuat. Bila APK sudah diubah, aplikasi web tidak pernah dimuat.
    @Override
    protected void load() {
        if (PemeriksaKunci.diubah(this, BuildConfig.SIDIK_KUNCI)) {
            tampilkanBukanResmi();
            return;
        }
        super.load();
        if (BuildConfig.PERCOBAAN) Toast.makeText(this, R.string.tanda_percobaan, Toast.LENGTH_LONG).show();
    }

    private void tampilkanBukanResmi() {
        setContentView(R.layout.bukan_resmi);
        ((TextView) findViewById(R.id.alamat_resmi)).setText(SITUS_RESMI);
        findViewById(R.id.unduh_resmi).setOnClickListener(v -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(SITUS_RESMI)));
            } catch (ActivityNotFoundException e) {
                // Tidak ada browser: alamatnya tetap tertulis di layar dan bisa disalin.
                findViewById(R.id.alamat_resmi).requestFocus();
            }
        });
    }
}
