plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "ar.misfinanzas.detector"
    compileSdk = 34

    defaultConfig {
        applicationId = "ar.misfinanzas.detector"
        minSdk = 26
        targetSdk = 34
        versionCode = 5
        versionName = "2.3"
    }

    // Solo se instala "a mano" en tu celular (no va a la Play Store): se firma con la
    // clave de debug que Android genera una vez por PC (%USERPROFILE%\.android).
    // Mientras compiles siempre en esta PC, las versiones nuevas se instalan encima
    // de la anterior sin perder la configuración.
    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

// Avisos instantáneos (Firebase): se activan solo si pusiste app/google-services.json (ver README). Sin ese archivo el APK compila igual y usa la consulta cada 15 min.
val usaFirebase = file("google-services.json").exists()
if (usaFirebase) apply(plugin = "com.google.gms.google-services")

dependencies {
    implementation(platform("com.google.firebase:firebase-bom:33.5.1"))
    implementation("com.google.firebase:firebase-messaging")   // sin google-services.json no se inicia y el código lo detecta (ver Fcm.kt)
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.browser:browser:1.8.0")   // Chrome Custom Tabs: login con Google en el navegador
    implementation("androidx.webkit:webkit:1.11.0")    // inyectar el dictado por voz de Android antes que la web (Voz.kt)
}
