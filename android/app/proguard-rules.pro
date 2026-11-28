# Preserve BouncyCastle & SQLCipher JNI classes
-keep class org.bouncycastle.** { *; }
-dontwarn org.bouncycastle.**
-keep class net.zetetic.** { *; }
-dontwarn net.zetetic.**
-keep class com.iling.crypto.** { *; }
-keep class com.iling.protocol.** { *; }
-keep class com.iling.transport.** { *; }
-keepclassmembers class * extends androidx.room.RoomDatabase { <init>(); }
