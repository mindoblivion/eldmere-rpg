plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.phatass.eldmere"
    compileSdk = 36
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "com.phatass.eldmere"
        minSdk = 24
        targetSdk = 36
        // CI passes -PVERSION_CODE / -PVERSION_NAME; defaults for local builds.
        versionCode = (project.findProperty("VERSION_CODE") as String?)?.toInt() ?: 103
        versionName = (project.findProperty("VERSION_NAME") as String?) ?: "1.1.0"
    }

    // Release signing from environment only (CI secrets KEYSTORE_BASE64 ->
    // KEYSTORE_PATH, STORE_PASSWORD, KEY_PASSWORD; key alias "upload").
    // Keystore/passwords never in git. Without env, release builds unsigned
    // (local proof only — Play requires the signed AAB).
    signingConfigs {
        create("release") {
            val keystorePath = System.getenv("KEYSTORE_PATH")
            if (!keystorePath.isNullOrBlank()) {
                storeFile = file(keystorePath)
                storePassword = System.getenv("STORE_PASSWORD")
                keyAlias = "upload"
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            if (!System.getenv("KEYSTORE_PATH").isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("release")
            }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    // No AppCompat: MainActivity is a plain Activity + platform theme, so
    // the release dex carries only Kotlin stdlib + AndroidX WebKit.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets {
        getByName("main") {
            assets.srcDirs("../web/dist")
        }
    }
}

val buildWeb = tasks.register<Exec>("buildWeb") {
    workingDir = rootProject.projectDir
    commandLine("sh", "-c", "if [ ! -d web/node_modules ]; then npm install --prefix web; fi && npm run build --prefix web")
}
tasks.named("preBuild") {
    dependsOn(buildWeb)
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    // Explicit: webkit's transitive core:1.1.0 was previously masked by
    // AppCompat's newer core; pin the cached/current core directly.
    implementation("androidx.core:core:1.15.0")
}
