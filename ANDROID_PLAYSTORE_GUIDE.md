# Question Paper Maker — Android & Google Play Store Release Guide

এই প্রজেক্টটি **Capacitor 7 + Firebase + Vercel** দিয়ে প্রস্তুত করা হয়েছে যাতে ওয়েবসাইট এবং Android মোবাইল অ্যাপ একই Firebase ব্যাকএন্ড ব্যবহার করে।

---

## পদ্ধতি ১: কম্পিউটার ছাড়াই মোবাইল থেকে GitHub Actions দিয়ে APK ও AAB তৈরি

এই প্রজেক্টের রুটে `build-android.yml` ফাইলটি আগে থেকেই প্রস্তুত করা আছে।

1. Google AI Studio থেকে প্রজেক্টটি আপনার GitHub Repository-তে Push করুন।
2. GitHub-এ আপনার Repository খুলে `build-android.yml` ফাইলে ট্যাপ করুন → উপরের **Edit (পেন্সিল আইকন)** চাপুন → ফাইলের নামের ঘরে `build-android.yml` বদলে হুবহু লিখুন `.github/workflows/build-android.yml` → **Commit changes** চাপুন।
3. সাথে সাথে উপরের **Actions** ট্যাবে **Build Android APK & Play Store AAB** অটোমেটিক চলতে শুরু করবে!
4. ৩–৫ মিনিট পর বিল্ড সবুজ টিক (✓) হলে নিচে **Artifacts** সেকশন থেকে সরাসরি ডাউনলোড করুন:
   - **`QuestionPaperMaker-Phone-APK`** → ফোনে সাথে সাথে ইনস্টল করার জন্য।
   - **`QuestionPaperMaker-PlayStore-AAB`** → Google Play Store-এর জন্য।

### Play Store-এর জন্য সাইনড AAB বানাতে (GitHub Secrets):
GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**-এ গিয়ে যুক্ত করুন:
- `GOOGLE_SERVICES_JSON_BASE64`: Firebase `google-services.json`-এর Base64 টেক্সট (ঐচ্ছিক, Push/Crashlytics-এর জন্য)
- `ANDROID_KEYSTORE_BASE64`: আপনার `.keystore` ফাইলের Base64 টেক্সট
- `KEYSTORE_PASSWORD`: Keystore পাসওয়ার্ড
- `KEY_ALIAS`: Key Alias (যেমন `question-paper-maker`)
- `KEY_PASSWORD`: Key পাসওয়ার্ড

---

## পদ্ধতি ২: কম্পিউটারে Android Studio দিয়ে বিল্ড

1. প্রজেক্ট ফোল্ডারে টার্মিনালে চালান:
   ```bash
   npm install
   npm run cap:sync
   ```
2. Firebase Console (`dappled-blend-7pqwl`) → Android App (`com.questionpapermaker.app`) → `google-services.json` ডাউনলোড করে `android/app/google-services.json`-এ রাখুন।
3. **Android Studio** খুলে **Open** → `android` ফোল্ডারটি সিলেক্ট করুন।
4. **Build → Generate Signed App Bundle / APK** → **Android App Bundle (AAB)** তৈরি করুন।

---

## Vercel ওয়েবসাইট ও Firebase ডোমেইন সেটআপ

1. একই GitHub Repository [Vercel](https://vercel.com)-এ Import করে Deploy করুন (`Build Command: npm run build`, `Output Directory: dist`)।
2. আপনার Vercel ডোমেইনটি **Firebase Console → Authentication → Settings → Authorized domains**-এ যোগ করুন।
3. Google Play Console-এ Privacy Policy URL হিসেবে দিন: `https://আপনার-ডোমেইন/privacy-policy`
