# تفعيل الإشعارات وصندوق البريد (مجاني)

## 0) أول شي: غيّر مفتاح الحساب الخدمي
المفتاح اللي انبعت بالمحادثة انكشف. احذفه وولّد غيره:
Firebase Console ← Project settings ← Service accounts ← Manage service account permissions ← Keys ← احذف المفتاح القديم ← Add key ← Create new key (JSON).
الملف الجديد ما تبعته لأي حدا.

## 1) Firebase
1. **Authentication ← Sign-in method ← Anonymous ← Enable.**
2. **Authentication ← Settings ← Authorized domains ← Add domain:** `amer-app.github.io`
3. **Firestore Database ← Rules**: امسح الموجود والصق محتوى `firestore.rules` ← **Publish**.

## 2) Cloudflare Worker
1. cloudflare.com ← Workers & Pages ← Create ← **Create Worker** ← اسمه `sahra-push` ← Deploy.
2. Edit code ← امسح الموجود والصق محتوى `worker.js` ← Deploy.
3. Settings ← **Variables and Secrets** ← Add ← Type: **Secret** ← الاسم `FIREBASE_SA` ← القيمة: افتح ملف JSON الجديد بأي محرر نصوص وانسخ **كل** محتواه والصقه ← Deploy.
4. انسخ رابط الـ Worker (مثل `https://sahra-push.xxxx.workers.dev`) وابعته لي. بحطه بالتطبيق (`PUSH_URL`) وبسلّمك نسخة جديدة.

## 3) على الجوال
- أندرويد: افتح التطبيق ← حسابي ← «الإشعارات» ← تفعيل.
- آيفون: لازم iOS 16.4 أو أحدث، وتثبّت التطبيق على الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية)، وتفتحه من الأيقونة، وبعدها حسابي ← الإشعارات ← تفعيل.

## ملاحظات
- صندوق البريد بيشتغل حتى بدون الـ Worker: الرسائل بتوصل أول ما يفتح الطرف التاني التطبيق. الـ Worker بيضيف الإشعار بس.
- الرسالة بتنمسح من Firebase أول ما تتسلّم. المستندات فوق 700KB ما بتنخزن، وبتنبعت مباشرة بس.
- نص الرسالة ما بيظهر بالإشعار: «رسالة جديدة» + اسم المرسل.
- لو مسحت بيانات الموقع من المتصفح، التطبيق بيستعيد صندوقك تلقائياً بنفس الرمز السري المحفوظ.
