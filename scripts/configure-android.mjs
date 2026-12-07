import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const appDir = path.join(androidDir, 'app');
const resDir = path.join(appDir, 'src', 'main', 'res');
const publicDir = path.join(rootDir, 'public');

if (!fs.existsSync(androidDir)) {
  console.error('android/ folder not found. Run `npx cap add android` first.');
  process.exit(1);
}

// 1. AndroidManifest.xml with Play Store permissions, HTTPS-only, hardware acceleration, optional camera
const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="false"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"
            android:name=".MainActivity"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths"></meta-data>
        </provider>
    </application>

    <!-- Hardware features (non-required so tablets & all Android devices are eligible on Google Play) -->
    <uses-feature android:name="android.hardware.camera" android:required="false" />

    <!-- Permissions -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
</manifest>
`;
fs.writeFileSync(path.join(appDir, 'src', 'main', 'AndroidManifest.xml'), manifestXml, 'utf8');

// 2. Root android/build.gradle — ensure Firebase Crashlytics classpath is present
const rootBuildGradlePath = path.join(androidDir, 'build.gradle');
let rootBuildGradle = fs.readFileSync(rootBuildGradlePath, 'utf8');
if (!rootBuildGradle.includes('firebase-crashlytics-gradle')) {
  rootBuildGradle = rootBuildGradle.replace(
    "classpath 'com.google.gms:google-services:4.4.2'",
    "classpath 'com.google.gms:google-services:4.4.2'\n        classpath 'com.google.firebase:firebase-crashlytics-gradle:3.0.2'"
  );
  fs.writeFileSync(rootBuildGradlePath, rootBuildGradle, 'utf8');
}

// 3. android/app/build.gradle — Play Store release signing + conditional native Firebase SDKs
const appBuildGradle = `apply plugin: 'com.android.application'

def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    namespace "com.questionpapermaker.app"
    compileSdk rootProject.ext.compileSdkVersion
    defaultConfig {
        applicationId "com.questionpapermaker.app"
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode 1
        versionName "2.0.0"
        testInstrumentationRunner "androidx.test.runner.AndroidJUnitRunner"
        aaptOptions {
            ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~'
        }
    }
    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            minifyEnabled false
            shrinkResources false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            if (keystorePropertiesFile.exists()) {
                signingConfig signingConfigs.release
            }
        }
    }
}

repositories {
    flatDir{
        dirs '../capacitor-cordova-android-plugins/src/main/libs', 'libs'
    }
}

dependencies {
    implementation fileTree(include: ['*.jar'], dir: 'libs')
    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
    implementation "androidx.coordinatorlayout:coordinatorlayout:$androidxCoordinatorLayoutVersion"
    implementation "androidx.core:core-splashscreen:$coreSplashScreenVersion"
    implementation project(':capacitor-android')
    testImplementation "junit:junit:$junitVersion"
    androidTestImplementation "androidx.test.ext:junit:$androidxJunitVersion"
    androidTestImplementation "androidx.test.espresso:espresso-core:$androidxEspressoCoreVersion"
    implementation project(':capacitor-cordova-android-plugins')
}

apply from: 'capacitor.build.gradle'

try {
    def servicesJSON = file('google-services.json')
    if (servicesJSON.exists() && servicesJSON.text) {
        dependencies {
            implementation platform('com.google.firebase:firebase-bom:33.7.0')
            implementation 'com.google.firebase:firebase-analytics'
            implementation 'com.google.firebase:firebase-crashlytics'
            implementation 'com.google.firebase:firebase-messaging'
        }
        apply plugin: 'com.google.gms.google-services'
        apply plugin: 'com.google.firebase.crashlytics'
    }
} catch(Exception e) {
    logger.info("google-services.json not found, native google-services & crashlytics plugins skipped for this build.")
}
`;
fs.writeFileSync(path.join(appDir, 'build.gradle'), appBuildGradle, 'utf8');

// 4. Oxford Navy & Gold Android resources (crash-safe across Android 6 to Android 15)
const valuesDir = path.join(resDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });

fs.writeFileSync(
  path.join(valuesDir, 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#0F2942</color>
    <color name="colorPrimaryDark">#0A1D30</color>
    <color name="colorAccent">#C5A059</color>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0F2942</color>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(valuesDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>

    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:statusBarColor">@color/colorPrimary</item>
        <item name="android:navigationBarColor">@color/colorPrimary</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/colorPrimary</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`,
  'utf8'
);

// 5. Copy brand launcher icons & wire Android 8+ adaptive icon XML to our Question Paper Maker logo
const icon192 = path.join(publicDir, 'pwa-192x192.png');
const mask192 = path.join(publicDir, 'pwa-maskable-192x192.png');
const icon512 = path.join(publicDir, 'pwa-512x512.png');
const mask512 = path.join(publicDir, 'pwa-maskable-512x512.png');

for (const dirName of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi']) {
  const target = path.join(resDir, dirName);
  if (fs.existsSync(target) && fs.existsSync(icon192)) {
    fs.copyFileSync(icon192, path.join(target, 'ic_launcher.png'));
    fs.copyFileSync(icon192, path.join(target, 'ic_launcher_round.png'));
    if (fs.existsSync(mask192)) fs.copyFileSync(mask192, path.join(target, 'ic_launcher_foreground.png'));
  }
}

for (const dirName of ['mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
  const target = path.join(resDir, dirName);
  if (fs.existsSync(target) && fs.existsSync(icon512)) {
    fs.copyFileSync(icon512, path.join(target, 'ic_launcher.png'));
    fs.copyFileSync(icon512, path.join(target, 'ic_launcher_round.png'));
    if (fs.existsSync(mask512)) fs.copyFileSync(mask512, path.join(target, 'ic_launcher_foreground.png'));
  }
}

// Point Android 8+ adaptive launcher icons explicitly to @mipmap/ic_launcher_foreground
const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpiDir, { recursive: true });
const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

// 6. Clean non-stretched centered Oxford Navy splash screen across all screen orientations
for (const entry of fs.readdirSync(resDir)) {
  if (entry.startsWith('drawable-port-') || entry.startsWith('drawable-land-')) {
    const splashPng = path.join(resDir, entry, 'splash.png');
    if (fs.existsSync(splashPng)) fs.unlinkSync(splashPng);
  }
}
const drawableDir = path.join(resDir, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
const oldSplashPng = path.join(drawableDir, 'splash.png');
if (fs.existsSync(oldSplashPng)) fs.unlinkSync(oldSplashPng);

if (fs.existsSync(icon512)) {
  fs.copyFileSync(icon512, path.join(drawableDir, 'splash_logo.png'));
}

const splashXml = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/colorPrimary" />
    <item
        android:width="148dp"
        android:height="148dp"
        android:gravity="center">
        <bitmap
            android:gravity="fill"
            android:src="@drawable/splash_logo" />
    </item>
</layer-list>
`;
fs.writeFileSync(path.join(drawableDir, 'splash.xml'), splashXml, 'utf8');

console.log('Android project configured cleanly with Question Paper Maker icon, centered splash, and Play Store config.');
