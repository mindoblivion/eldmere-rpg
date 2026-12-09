# Dungeon Quest release (R8) rules.
# The game itself is bundled web assets; native code is MainActivity + AndroidX
# WebViewAssetLoader only. No JS bridge / reflection into app classes, so the
# default optimize rules suffice. Keep the launcher activity name stable.
-keep class com.phatass.eldmere.MainActivity { *; }
