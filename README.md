# hager

مجموعة مشاهد وتجارب ويب عربية — لوحة تحكم تحليل المبيدات، ومجسم ثلاثي الأبعاد،
ومشاهد فيديو عمودية بأسلوب تيك توك.

## التشغيل

```bash
npm install
npm run dev      # اللوحة على /  ومشاهد scene/ على /scene/*.html
npm run build    # بناء اللوحة (ملف واحد) إلى dist/
```

## المحتويات

| المسار | الوصف |
| --- | --- |
| `src/` | لوحة تحكم تحليل المبيدات (React + Vite + Tailwind + Recharts) |
| `scene/index.html` | المجسم ثلاثي الأبعاد التفاعلي (three.js) |
| `scene/video.html` | فلوج عمودي بأسلوب تيك توك |
| `scene/live.html` | «الصورة الحية» |
| `scene/dance.html` | مشهد رقصة |
| `scene/coffee.html` | **قراءة فنجان** — مشهد فنجان على البحر وقت الغروب مع جُمل تتوالى |
| `scene/ldec-*.html` | معرض مجسمات LDEC ثلاثية الأبعاد |
| `scene/roka-gallery.html` | معرض صور روكا |
| `tools/render-coffee.mjs` | محرك التصدير لـ `scene/coffee.html` (إطارات ← MP4) |

## قراءة فنجان

مشهد عمودي ٩:١٦ (720×1280) مستوحى من فيديوهات «قراءة الفنجان»: فنجان شاي على
حافة خشبية، بحر وسماء غروب، وجُمل قصيرة تظهر وتختفي بنعومة مع اسم القناة.
توقيتات الجُمل مأخوذة من المونتاج الأصلي (`DEFAULT_TIMES`) لكل سطر على حدة.

- **الصفحة:** `scene/coffee.html` — تشغيل/إيقاف، شريط زمني، صوت البحر، تسجيل
  الفيديو من المتصفح (WebM/MP4)، وتحرير جُمل القراءة والاسم (يُحفظ محليًا).
- **الكود:** `scene/coffee-scene.js` — دالة `drawFrame(ctx, t, assets)` نقية
  ترسم إطارًا واحدًا في فضاء 720×1280، ويستخدمها المتصفح والمُصدّر معًا، لذا
  الفيديو المصدَّر مطابق تمامًا لما تراه في الصفحة.
- **المخرجات:** `scene/assets/coffee-fortune.mp4` (٣٥ ثانية، ٣٠ إطار/ث، مع
  صوت محيط)، `coffee-ambience.m4a`، `coffee-poster.jpg`، والخلفية `coffee-plate.jpg`.

### إعادة التصدير

```bash
npm run render:coffee                  # MP4 كامل + البوستر + الصوت
node tools/render-coffee.mjs --stills 3,9.4,20   # لقطات للمعاينة في /tmp/coffee-stills
node tools/render-coffee.mjs --audio-only        # تحديث الصوت فقط
```

يحتاج المُصدّر إلى `ffmpeg` في المسار (أو `FFMPEG=/path/to/ffmpeg`)، وإلى حزمة
`@napi-rs/canvas` (مثبتة كاعتماد تطوير) لرسم الإطارات على الخادم.

### تخصيص المشهد

- الجُمل والاسم: من واجهة الصفحة (زر «الجُمل»).
- الإيقاع: ثوابت `SLOT` و`FIRST_AT` و`FADE` في أعلى `scene/coffee-scene.js`.
- الألوان والتدرّج: قسم `grade` داخل `drawFrame`.
