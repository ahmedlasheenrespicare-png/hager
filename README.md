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

- **الصفحة:** `scene/coffee.html` — تشغيل/إيقاف، شريط زمني، الصوت الأصلي، تسجيل
  الفيديو من المتصفح (WebM/MP4)، وتحرير جُمل القراءة (يُحفظ محليًا).
- **الكود:** `scene/coffee-scene.js` — دالة `drawFrame(ctx, t, assets)` نقية
  ترسم إطارًا واحدًا في فضاء 720×1280، ويستخدمها المتصفح والمُصدّر معًا، لذا
  الفيديو المصدَّر مطابق تمامًا لما تراه في الصفحة.
- **الخط:** الجُمل مكتوبة بخط فرشاة (`Rakkas`، رخصة OFL) في
  `scene/assets/fonts/brush-arabic-400.woff2`، مع نفضة/تآكل بسيط (dry brush)
  وميل خفيف لكل سطر عشان تبان مرسومة بالإيد زي الفيديو المرجعي.
- **الصوت:** `scene/assets/coffee-audio.m4a` — المسار الصوتي للفيديو الأصلي كما هو
  (AAC ستيريو ٤٤٫١ك، ٣٥٫٥ ثانية)، وهو الافتراضي في الصفحة وفي التصدير.
  لو اتحذف، المُصدّر يرجع تلقائيًا لصوت محيط مُولَّد (`coffee-ambience.m4a`).
- **المخرجات:** `scene/assets/coffee-fortune.mp4` (٣٥ ثانية، ٣٠ إطار/ث،
  بالصوت الأصلي)، `coffee-audio.m4a`، `coffee-poster.jpg`، والخلفية `coffee-plate.jpg`.

### مشهد الحيطة (كلام على الحيطة)

`scene/wall.html` — صورة الشاب على الحيطة الحمراء + صوت أغنية + كلمات من
`scene/assets/wall.srt` في مكان الكتابة اللي كانت على الحيطة، بنفس لونها
(`#EFBA98`) وخط كوفي هندسي (`wall-kufi-700.woff2`).

```bash
npm run render:wall                          # MP4 كامل (62 ثانية)
node tools/render-wall.mjs --stills 47,55    # لقطات في /tmp/wall-stills
node tools/render-wall.mjs --start 43 --end 58   # مقطع
```

الملفات: `wall-clean.jpg` (الصورة بعد إزالة الكتابة القديمة)، `wall-audio.m4a`
(الصوت من الفيديو)، `wall.srt` (الكلمات)، `wall-person-mask.png` (قناع الراجل
والأرضية)، والمخرج `wall-quote.mp4`.

الكلام كله بيتكتب بمقاس واحد (SIZE = 172px — نفس مقاس كتابة الحيطة الأصلية)
على ميل الرسمة الكوفي (‎−16°)، في عمود على شمال الراجل مع ظل خفيف، والراجل
بيتقص من فوق الحروف فالكلام بيمشي ورا جسمه زي الدهان الأصلي.

```bash
node tools/render-wall.mjs                              # الفيديو (25.6 ث)
node tools/render-wall.mjs --end 62                     # الأغنية كاملة
node tools/render-wall.mjs --stills 7.4,12.5            # لقطات
```

على الفيديو كمان: كاميرا (زوم 5.5% + ميلان ±0.5° + هزة 8px على 34 ضربة)،
ومضات إضاءة على الكلمات الثقيلة، جليتش/انزياح على نفس الضربات، وحبيبات فيلم،
وملمس دهان على الحروف نفسها، ودرجة لون دافية + vignette، وقطع نهائي على آخر ضربة
(فريم كريمي ثم أسود). الفيديو 24 إطار/ثانية بإحساس سينمائي.

```bash
# نسخة 9:16 للريلز (قص 15.3 ث تبدأ من «scream welcome»)
ffmpeg -ss 10.30 -t 15.30 -i scene/assets/wall-quote.mp4 \
  -vf "split=2[a][b];[b]crop=180:180:930:90,scale=1080:1920,gblur=sigma=60,eq=brightness=-0.05:saturation=1.1[bg];\
       [a]scale=1000:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p" \
  -c:v libx264 -preset slow -crf 22 -c:a aac -b:a 192k -movflags +faststart \
  scene/assets/wall-quote-vertical.mp4
```

جو المكان: **إضاءة دائرية ورا الراجل بتنُبض مع كل ضربة بيس** (`SPOT_BASE`,
`SPOT_PULSE`, `SPOT_DECAY`)، **ظل شباك وورق شجر بيتحرك ببطء على الحيطة**
(`GOBO_ALPHA`)، و**غبار بيسبح في الضوء** (`DUST_COUNT`, `DUST_ALPHA`) — كله خافت
عن قصد. صورة المعاينة المقارنة: `wall-fx-preview.jpg`.

### النسخة التانية (الكلام العربي على الحيطة)

`wall2-quote.mp4` — 43.4 ث، الصوت اللي في الفيديو، والكلام من `wall2.srt`
على نفس الحيطة **من غير إسقاط** (الحيطة نضيفة):

```bash
npm run render:wall2        # == bash tools/wall2.sh
```

الجُمل الطويلة دي اتقسمت على الوقفات الطبيعية (بعد «قلتي» وبعد «غصب عني») —
الأصل محفوظ في `wall2-source.srt` والتقسيم في `wall2.srt` (11 جملة).

فيها كمان: **الكلمات بتنزل واحدة واحدة مع الصوت** والكلمة اللي بتتقال بتفتح لونها
لأبيض دافي (`HOT_INK`, أو `WALL_HOT`) وبعدها بترجع للحبر الكريمي في `HOT_FADE`
(0.28 ث). الحبر **بيتسحب على الحيطة** من اليمين للشمال بدل الـpop
(`WALL_SWEEP=1`, `WIPE=0.24` ث) مع حافة مبلولة بتلمع عند مكان الفرشاة، و**الجملة بتفضل على الحيطة خلال السكوت القصير**
(`WALL_HOLD=1.4` ث) بدل ما المشهد يقرّمش. ونسخة رأسية 9:16:
`wall2-quote-vertical.mp4`.

الفرق عن نسخة الأغنية: العربي بيتكتب **من اليمين للشمال** (كل السطور على حافة
يمين واحدة)، والجُمل طويلة فالمقاس بيتظبط لكل جملة لوحده
(`WALL_AUTOFIT=1`, `FIT_W`, `FIT_LINES`, `FIT_MIN`, `ANCHOR_Y`) وبيتثبت في
أعلى الحيطة من غير ما أي حرف يتقص من الكادر. الضربات (`WALL_BEATS`) والومضات
(`WALL_FX`, أو `none`) بتتبدّل لكل تراك.

### الفيديو الأصلي على الحيطة

الأغنية الأصلية (`scene/assets/song-source.mp4`، 62 ث / 576×1024) بتتعرض على
الحيطة كلها كأنها **إسقاط ضوء على الجبس**: لونها بيتحوّل لتدرّج الحيطة، وحيود
الحواف بتختفي بـ `wall-projection-mask.png`، وعلامة تيك توك بتتقص بره الكادر.

الطبقة بتُخبز مرة واحدة في `wall-projection.mp4` (1120×944، 24fps، 25.6 ث):

```bash
ffmpeg -i scene/assets/song-source.mp4 \
  -loop 1 -i scene/assets/wall-clean.jpg \
  -loop 1 -i scene/assets/wall-projection-mask.png \
  -filter_complex "[0:v]crop=435:367:65:340,scale=1120:944,hue=s=0,eq=contrast=1.15,\
    lutrgb=r='min(255,val*0.88+116)':g='min(255,val*0.88+116)':b='min(255,val*0.88+116)'[g];\
    [1:v]scale=1120:944[wall];[wall][g]blend=all_mode=multiply:shortest=1[proj];\
    [proj][2:v]alphamerge[projm];[1:v]scale=1120:944[wall2];\
    [wall2][projm]overlay=format=auto" \
  -t 25.6 -r 24 -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  scene/assets/wall-projection.mp4
```

المُصدّر بيقرا الفريمات من الملف ده ويحطّها مكان الصورة (الكلام والراجل فوقها)،
والصفحة بتشغّلها كـ`<video>` متزامن مع الصوت. تقدر ترجع للحيطة النضيفة بالفلاج
`--no-projection`.

مخرجات إضافية: `wall-quote-vertical.mp4` (1080×1920، 15.3 ث)، `wall-cover-01..03.jpg`
(1080×1350 للبوستات)، و`reel-caption.txt` (كابشن + هاشتاجات جاهزة).
الصوت المستخدم `wall-audio-mix.m4a` — نفس الصوت الأصلي + ضربة sub خفيفة على
الكلمات الثقيلة (مولّدة، مش من الأغنية).

### الإيقاع (الضربات)

الفيديو بيهتز ويعمل فلاش خفيف على ضربات الأغنية نفسها. الضربات مستخرجة من التراك
بأداة `tools/detect-beats.mjs` (تحليل spectral flux) ومحفوظة في `scene/coffee-beats.js`:

```bash
npm run beats                                  # يعيد توليد scene/coffee-beats.js
node tools/detect-beats.mjs --gain 1.4         # حساسية أعلى = ضربات أكتر
```

الصورة بتظهر بألوانها الطبيعية (من غير فلتر/تدرّج لوني)، والمؤثرات مع كل ضربة:
**توهج أضواء المباني في الخلفية** (قائمة `LIGHTS` مستخرجة من الصورة: نوافذ
ولمعان الميه)، هزة رأسية، زووم خفيف، فلاش قصير، ظل/سمير متحرك (ghost trail)،
شرائح جليتش أفقية، وفصل ألوان RGB. القوة في `scene/coffee-scene.js`:
`BEAT_JOLT` (بكسل الهزة)، `BEAT_ZOOM`، `BEAT_FLASH`، وحدود كل مؤثر داخل `drawPlate`. لو غيّرت الصوت، شغّل `npm run beats` قبل الرندر.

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
