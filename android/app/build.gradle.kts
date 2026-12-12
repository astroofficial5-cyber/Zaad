plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// التوقيع: لو ZAAD_KEYSTORE_PATH موجود بنستخدم مفتاح الإصدار (عشان التحديث يشتغل على نفس التوقيع).
// غير كده بنبني بمفتاح الاختبار، وده مش مناسب للتوزيع.
val releaseKeystore: String? = System.getenv("ZAAD_KEYSTORE_PATH")

android {
    namespace = "com.zaad.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.zaad.app"
        minSdk = 26
        targetSdk = 34
        versionCode = System.getenv("ZAAD_VERSION_CODE")?.toIntOrNull() ?: 1
        versionName = System.getenv("ZAAD_VERSION_NAME") ?: "1.0"
    }

    // الإعداد الافتراضي لـ aapt بيتجاهل أي مجلد بيبدأ بـ "_" جوه assets، وده كان بيشيل _next (الـ CSS والـ JS).
    // هنا نفس القائمة الافتراضية من غير القاعدة بتاعت المجلدات اللي بتبدأ بـ "_".
    androidResources {
        ignoreAssetsPattern = "!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~"
    }

    signingConfigs {
        create("release") {
            if (releaseKeystore != null) {
                storeFile = file(releaseKeystore)
                storePassword = System.getenv("ZAAD_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("ZAAD_KEY_ALIAS")
                keyPassword = System.getenv("ZAAD_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (releaseKeystore != null) "release" else "debug")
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
    implementation("androidx.activity:activity-ktx:1.9.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
}
