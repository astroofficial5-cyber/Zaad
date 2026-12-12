# تطبيق زاد لأندرويد

غلاف أندرويد أصلي (Kotlin + WebView) بيحمّل الموقع المبني، ويضيف:
- جدولة أوقات الصلاة في AlarmManager (`setAlarmClock`)، والأذان بيشتغل والتطبيق مقفول.
- تذكير أسبوعي بإشعار فيه رابط آخر نسخة من التطبيق.

الأسماء في `AdhanBridge.kt` لازم تفضل مطابقة لـ `lib/nativeBridge.js`. ده بيتفحص في `tests/androidApp.test.mjs`.

## البناء

التطبيق بيتبنى تلقائياً من GitHub Actions (`.github/workflows/android.yml`) عند كل push على `main`، وبيتنشر كـ release اسمه `android-<رقم>`، وآخر واحد بيكون الرابط الثابت:
`https://github.com/astroofficial5-cyber/Zaad/releases/latest/download/zaad.apk`

البناء المحلي بيحتاج Android SDK و JDK 17 و Gradle 8.9:
```
npm run build
cp -r out android/app/src/main/assets/web
gradle -p android :app:assembleDebug
```

## مفتاح التوقيع (مهم جداً)

كل نسخة لازم تتوقع بنفس المفتاح، وإلا الموبايل مش هيحدّث التطبيق. **احفظ الملف ده في مكان آمن، وضياعه معناه إن التحديثات تقف.**

1. اعمل المفتاح مرة واحدة:
   ```
   keytool -genkeypair -v -keystore zaad-release.jks -alias zaad -keyalg RSA -keysize 2048 -validity 10000
   ```
2. ضيفه كـ secrets في GitHub (Settings → Secrets and variables → Actions):
   - `ANDROID_KEYSTORE_BASE64`: ناتج `base64 -w0 zaad-release.jks`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (زي `zaad`)
   - `ANDROID_KEY_PASSWORD`

لو الـ secrets مش موجودة، الـ workflow بيبني بمفتاح مؤقت وبينشر النسخة برضه، بس كل build بيكون بتوقيع مختلف، فالموبايل مش هيقبل التحديث فوق النسخة القديمة (لازم تمسح التطبيق وتنزّل الجديد). أول ما تضيف الـ secrets، النسخ الجاية بتتوقع بنفس المفتاح.

## الحدود المعروفة

- الجدولة بتغطي 10 أوقات قادمة (حوالي يومين). لو التطبيق ما اتفتحش لفترة أطول، لازم يتفتح مرة عشان يتجدد الجدول.
- ملفات الأذان المحلية (من جهازك) بتتخزن وتتشغل من التطبيق. أي تعديل على قائمة الملفات بيتطبق من الواجهة.
- إيقونة المنبه بتظهر في شريط الحالة أثناء الجدولة، ده طبيعي لـ `setAlarmClock`.
- ما اتبناش ولا اتجرّب على جهاز حقيقي في البيئة اللي اتكتب فيها. أول build في CI هو اللي هيكشف أي خطأ تجميع.
