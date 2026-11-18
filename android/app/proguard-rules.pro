# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Capacitor reads its plugin annotations through reflection at runtime.
# R8 full mode otherwise removes the annotation interfaces, which can make
# permission-enabled plugins (such as push notifications) crash in release
# builds immediately after the user has signed in.
-keep @interface com.getcapacitor.annotation.**
-keep @interface com.getcapacitor.PluginMethod
-keep @interface com.getcapacitor.NativePlugin
-keepattributes RuntimeVisibleAnnotations,RuntimeInvisibleAnnotations
