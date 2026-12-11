# Eldmere release (R8) rules.
# The game itself is bundled web assets; native code is MainActivity + AndroidX
# WebViewAssetLoader. Keep the launcher activity name stable, and keep the
# save-export JS bridge: the web layer calls it by name (EldmereAndroid).
-keep class com.phatass.eldmere.MainActivity { *; }
-keep class com.phatass.eldmere.MainActivity$SaveBridge { *; }
-keepclassmembers class com.phatass.eldmere.MainActivity$SaveBridge {
    @android.webkit.JavascriptInterface <methods>;
}
