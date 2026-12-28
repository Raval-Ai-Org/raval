# Google sign-in is found by name at run time (Credential Manager's own advice).
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }

# Readable crash reports in Google Play.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
