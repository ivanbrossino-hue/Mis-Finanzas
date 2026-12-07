plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
    id("com.google.gms.google-services") version "4.4.2" apply false
}

// La carpeta del proyecto vive dentro de OneDrive: si se compilara ahí, miles de
// archivos temporales se sincronizarían a la nube. compilar.ps1 define MF_BUILD_DIR
// para mandar toda la salida de compilación a otra carpeta (fuera de OneDrive).
val buildFuera: String? = System.getenv("MF_BUILD_DIR")
if (buildFuera != null) {
    allprojects {
        layout.buildDirectory.set(file("$buildFuera/${project.name}"))
    }
}
