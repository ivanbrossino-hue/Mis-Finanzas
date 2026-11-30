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
        versionCode = 2
        versionName = "2.0"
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

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.browser:browser:1.8.0")   // Chrome Custom Tabs: login con Google en el navegador
}
