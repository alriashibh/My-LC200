plugins { id("com.android.application"); id("org.jetbrains.kotlin.android"); id("org.jetbrains.kotlin.plugin.compose") }
android {
 namespace = "local.landcruiser.automotive"
 compileSdk = 35
 defaultConfig { applicationId = "local.landcruiser.automotive"; minSdk = 29; targetSdk = 35; versionCode = 1; versionName = "0.1.0" }
 buildFeatures { compose = true }
 compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
 kotlinOptions { jvmTarget = "17" }
}
dependencies {
 implementation(project(":core:telemetry"))
 debugImplementation(project(":debug:simulation"))
 implementation(platform("androidx.compose:compose-bom:2026.11.01"))
 implementation("androidx.activity:activity-compose:1.9.3")
 implementation("androidx.compose.material3:material3")
}
