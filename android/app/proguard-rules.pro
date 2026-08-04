# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# ──────────────────────────────────────────────────
# React Native core
# ──────────────────────────────────────────────────
-keep,allowobfuscation @interface com.facebook.proguard.annotations.DoNotStrip
-keep,allowobfuscation @interface com.facebook.proguard.annotations.KeepGettersAndSetters
-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keepclassmembers class * {
    @com.facebook.proguard.annotations.DoNotStrip *;
    @com.facebook.proguard.annotations.KeepGettersAndSetters *;
}
-keepclassmembers @com.facebook.proguard.annotations.KeepGettersAndSetters class * {
  void set*(***);
  *** get*();
}
-keep class * implements com.facebook.react.bridge.JavaScriptModule { *; }
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-keepclassmembers,includedescriptorclasses class * { native <methods>; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactProp <methods>; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>; }
-dontwarn com.facebook.react.**

# Hermes — keep the entire hermes package (executor, intl, unicode)
# In RN 0.76, libhermes_executor.so is merged into libreactnative.so.
# SoLoader uses internal merge-map classes to resolve this; if they
# get obfuscated the lookup breaks → UnsatisfiedLinkError.
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# SoLoader — must not be obfuscated; handles native lib merge-maps
-keep class com.facebook.soloader.** { *; }

# ──────────────────────────────────────────────────
# OkHttp / Okio (networking)
# ──────────────────────────────────────────────────
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }
-keep class okio.** { *; }

# ──────────────────────────────────────────────────
# Firebase SDK + React Native Firebase bridge
# ──────────────────────────────────────────────────
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
-keep class io.invertase.firebase.** { *; }
-dontwarn com.google.firebase.**
-dontwarn com.google.android.gms.**
-dontwarn io.invertase.firebase.**

# ──────────────────────────────────────────────────
# react-native-reanimated
# ──────────────────────────────────────────────────
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# ──────────────────────────────────────────────────
# react-native-gesture-handler
# ──────────────────────────────────────────────────
-keep class com.swmansion.gesturehandler.** { *; }

# ──────────────────────────────────────────────────
# react-native-mmkv (native MMKV + RN bridge)
# ──────────────────────────────────────────────────
-keep class com.tencent.mmkv.** { *; }
-keep class com.reactnativemmkv.** { *; }

# ──────────────────────────────────────────────────
# react-native-keychain
# ──────────────────────────────────────────────────
-keep class com.oblador.keychain.** { *; }

# ──────────────────────────────────────────────────
# react-native-config (BuildConfig env vars)
# ──────────────────────────────────────────────────
-keep class com.bestoclinic.app.BuildConfig { *; }
-keep class com.lugg.RNCConfig.** { *; }

# ──────────────────────────────────────────────────
# react-native-svg
# ──────────────────────────────────────────────────
-keep public class com.horcrux.svg.** { *; }

# ──────────────────────────────────────────────────
# react-native-screens
# ──────────────────────────────────────────────────
-keep class com.swmansion.rnscreens.** { *; }

# ──────────────────────────────────────────────────
# react-native-safe-area-context
# ──────────────────────────────────────────────────
-keep class com.th3rdwave.safeareacontext.** { *; }

# ──────────────────────────────────────────────────
# react-native-vision-camera
# ──────────────────────────────────────────────────
-keep class com.mrousavy.camera.** { *; }

# ──────────────────────────────────────────────────
# react-native-linear-gradient
# ──────────────────────────────────────────────────
-keep class com.BV.LinearGradient.** { *; }

# ──────────────────────────────────────────────────
# react-native-vector-icons
# ──────────────────────────────────────────────────
-keep class com.oblador.vectoricons.** { *; }

# ──────────────────────────────────────────────────
# react-native-date-picker
# ──────────────────────────────────────────────────
-keep class com.henninghall.date_picker.** { *; }

# ──────────────────────────────────────────────────
# notifee (core + RN bridge)
# ──────────────────────────────────────────────────
-keep class app.notifee.** { *; }
-keep class io.invertase.notifee.** { *; }

# ──────────────────────────────────────────────────
# react-native-tts
# ──────────────────────────────────────────────────
-keep class net.no_mad.tts.** { *; }

# ──────────────────────────────────────────────────
# Socket.IO / Engine.IO
# ──────────────────────────────────────────────────
-keep class io.socket.** { *; }
-keep class io.engineio.** { *; }

# ──────────────────────────────────────────────────
# react-native-fast-image (Glide)
# ──────────────────────────────────────────────────
-keep public class * implements com.bumptech.glide.module.GlideModule
-keep class * extends com.bumptech.glide.module.AppGlideModule { <init>(...); }
-keep public enum com.bumptech.glide.load.ImageHeaderParser$** { **[] $VALUES; public *; }
-keep class com.bumptech.glide.load.data.ParcelFileDescriptorRewinder$InternalRewinder { *** rewind(); }
-keep class com.dylanvann.fastimage.** { *; }

# ──────────────────────────────────────────────────
# @react-native-community/blur
# ──────────────────────────────────────────────────
-keep class com.cmcewen.blurview.** { *; }

# ──────────────────────────────────────────────────
# @react-native-community/netinfo
# ──────────────────────────────────────────────────
-keep class com.reactnativecommunity.netinfo.** { *; }

# ──────────────────────────────────────────────────
# @react-native-community/geolocation
# ──────────────────────────────────────────────────
-keep class com.reactnativecommunity.geolocation.** { *; }

# ──────────────────────────────────────────────────
# @react-native-clipboard/clipboard
# ──────────────────────────────────────────────────
-keep class com.reactnativecommunity.clipboard.** { *; }

# ──────────────────────────────────────────────────
# react-native-biometrics
# ──────────────────────────────────────────────────
-keep class com.rnbiometrics.** { *; }

# ──────────────────────────────────────────────────
# react-native-fs
# ──────────────────────────────────────────────────
-keep class com.rnfs.** { *; }

# ──────────────────────────────────────────────────
# react-native-razorpay
# ──────────────────────────────────────────────────
-keep class com.razorpay.** { *; }

# ──────────────────────────────────────────────────
# @react-native-community/datetimepicker
# ──────────────────────────────────────────────────
-keep class com.reactcommunity.rndatetimepicker.** { *; }

# ──────────────────────────────────────────────────
# react-native-webrtc
# ──────────────────────────────────────────────────
-keep class com.oney.WebRTCModule.** { *; }
-keep class org.webrtc.** { *; }

# ──────────────────────────────────────────────────
# react-native-image-picker
# ──────────────────────────────────────────────────
-keep class com.imagepicker.** { *; }

# ──────────────────────────────────────────────────
# Suppress common warnings
# ──────────────────────────────────────────────────
-dontwarn java.lang.invoke.StringConcatFactory
