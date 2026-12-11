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
        // CI passes -PVERSION_CODE / -PVERSION_NAME (android.yml, floor 104:
        // 103 already shipped, Play rejects non-increasing codes). The local
        // default stays 103 so a hand-built bundle can never masquerade as a
        // fresh Play upload — bump it deliberately if you upload by hand.
        versionCode = (project.findProperty("VERSION_CODE") as String?)?.toIntOrNull()
            ?: 103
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
    // Declared inputs/outputs: without them Gradle reruns the full web
    // build on every preBuild (even for lint/test) and can never skip it.
    // Plain "web/..." paths resolve against this module (app/), so they
    // pointed at app/web/..., which does not exist: Gradle then failed the
    // task with "Make sure the directory exists before the task is called"
    // and the job never built an APK. Ask the root project instead.
    val root = rootProject.layout.projectDirectory
    inputs.dir(root.dir("web/src"))
    inputs.dir(root.dir("web/public"))
    inputs.files(
        root.file("web/index.html"),
        root.file("web/package.json"),
        root.file("web/package-lock.json"),
        root.file("web/vite.config.ts"),
    )
    outputs.dir(root.dir("web/dist"))
    // npm ci, not npm install: the lockfile is the contract; install can
    // silently resolve different versions than CI tested.
    commandLine("sh", "-c", "if [ ! -d web/node_modules ]; then if [ -f web/package-lock.json ]; then npm ci --prefix web; else npm install --prefix web; fi; fi && npm run build --prefix web")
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
