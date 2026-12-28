package id.hidrologi.analisa;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.os.Build;
import java.security.MessageDigest;

/**
 * Anti-mod: mencocokkan sertifikat tanda tangan APK yang terpasang dengan sidik kunci yang dicatat saat build.
 * APK yang isinya diubah harus ditandatangani ulang, dan kuncinya pasti berbeda. Seluruhnya di HP, tanpa internet.
 * Ini menahan bungkus ulang sederhana, bukan pengganti pemeriksaan akun di server.
 */
final class PemeriksaKunci {

    private PemeriksaKunci() {}

    /** true hanya bila tanda tangan terbaca dan tidak satu pun cocok. Gagal baca = false, agar pengguna sah tidak terkunci. */
    static boolean diubah(Context konteks, String sidikResmi) {
        if (sidikResmi.isEmpty()) return false;
        try {
            Signature[] tanda = tandaTangan(konteks);
            if (tanda == null || tanda.length == 0) return false;
            for (Signature t : tanda) if (sidikResmi.equals(sidik(t))) return false;
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @SuppressWarnings("deprecation") // GET_SIGNATURES satu-satunya cara di Android 7 sampai 8.1
    private static Signature[] tandaTangan(Context konteks) throws PackageManager.NameNotFoundException {
        PackageManager pm = konteks.getPackageManager();
        String nama = konteks.getPackageName();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return pm.getPackageInfo(nama, PackageManager.GET_SIGNATURES).signatures;
        PackageInfo info = pm.getPackageInfo(nama, PackageManager.GET_SIGNING_CERTIFICATES);
        SigningInfo s = info.signingInfo;
        if (s == null) return null;
        return s.hasMultipleSigners() ? s.getApkContentsSigners() : s.getSigningCertificateHistory();
    }

    private static String sidik(Signature t) throws Exception {
        StringBuilder teks = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(t.toByteArray())) teks.append(String.format("%02x", b & 0xff));
        return teks.toString();
    }
}
