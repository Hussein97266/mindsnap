import type { UILanguage } from "@/types/mindsnap";

export const SAMPLE_DEMO_TEXT: Record<UILanguage, string> = {
  ar: `تقرير مراجعة الأداء السنوي وخطة التحول نحو العمل الهجين الذكي

شهدت بيئة العمل الحديثة تحولاً جذرياً خلال السنوات الأخيرة مع اعتماد نماذج العمل الهجين (Hybrid Work) وأدوات الذكاء الاصطناعي التوليدي في إدارة المشاريع والبحث المؤسسي. وتشير الدراسات الحديثة إلى أن الفرق التي تجمع بين العمل المتزامن في المكتب ليومين أو ثلاثة أسبوعياً والعمل العميق عن بُعد تحقق زيادة بنسبة 22% في جودة المخرجات البحثية وتقليصاً في إرهاق الاجتماعات غير الضرورية.

ولتحقيق أقصى استفادة من هذا النموذج، توصي الأبحاث بتطبيق ثلاثة مبادئ تشغيلية رئيسية:
1. التوثيق غير المتزامن (Async-First Documentation): تحويل تحديثات الحالة اليومية إلى ملخصات مكتوبة واضحة بدلاً من الاجتماعات المطوّلة، مما يوفّر ما يقارب 5 ساعات أسبوعياً لكل موظف.
2. كتل التركيز العميق (Deep Work Blocks): تخصيص فترات صباحية محمية من الإشعارات لإنجاز التحليلات المعقدة، وكتابة الأبحاث، وتطوير الحلول الهندسية.
3. التغذية الراجعة القائمة على المخرجات (Outcome-Based Evaluation): قياس الأداء بناءً على الأثر الفعلي وجودة التسليمات بدلاً من ساعات التواجد أمام الشاشة، مع استخدام مؤشرات واضحة لكل مرحلة.

كما تبرز أهمية بناء مكتبة معرفة مؤسسية مشتركة مدعومة بملخصات تنفيذية وبطاقات استرجاع سريعة تساعد الموظفين الجدد والباحثين على استيعاب السياسات والمشاريع السابقة في وقت قياسي، وتحويل المعرفة الفردية إلى أصل رقمي مستدام داخل المؤسسة.`,
  en: `Annual Productivity Review & Smart Hybrid Research Operations

Modern knowledge organizations have undergone a structural shift by combining hybrid collaboration models with AI-assisted knowledge workflows. Empirical workplace studies indicate that teams balancing two to three in-person collaboration days with protected deep-work blocks achieve up to 22% higher analytical output while significantly reducing meeting fatigue.

To make this operating model sustainable for employees, researchers, and academic teams, three core principles stand out:
1. Async-First Documentation: Replacing repetitive status meetings with concise written briefs frees roughly 5 hours per week per team member and creates a searchable decision trail.
2. Protected Deep-Work Blocks: Scheduling interruption-free morning blocks enables higher quality literature synthesis, engineering problem solving, and strategic writing.
3. Outcome-Based Evaluation: Measuring progress by verified deliverables and decision clarity rather than online presence builds trust and prevents burnout.

Finally, converting long reports, recorded lectures, and meeting notes into structured executive summaries, active-recall flashcards, and hierarchical mind maps turns fragmented information into reusable organizational memory.`,
};

export interface CopyBundle {
  tagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  audienceBadges: string[];
  savedPacksBtn: string;
  installBtn: string;
  installIosBtn: string;
  installModalTitle: string;
  installModalDesc: string;
  installIosStep1: string;
  installIosStep2: string;
  installIosStep3: string;
  close: string;
  signInBtn: string;
  signOutBtn: string;
  remainingTodayLabel: string;
  dailyQuotaBadge: string;
  authModalSignInTitle: string;
  authModalSignUpTitle: string;
  authModalSubtitle: string;
  authModeSignIn: string;
  authModeSignUp: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authSubmitSignIn: string;
  authSubmitSignUp: string;
  authSubmitting: string;
  authSignUpConfirmEmail: string;
  authSupabaseNotConfigured: string;
  authGenericError: string;
  signInToUnlockLimit: string;
  tabs: {
    youtube: string;
    pdf: string;
    text: string;
  };
  youtubeLabel: string;
  youtubePlaceholder: string;
  youtubeHint: string;
  youtubeTranscriptBadge: string;
  youtubeTranscriptLabel: string;
  youtubeTranscriptPlaceholder: string;
  youtubeShowTranscriptTip: string;
  pasteFromClipboard: string;
  clipboardEmptyOrBlocked: string;
  youtubeChannelPrefix: string;
  pdfLabel: string;
  pdfDropTitle: string;
  pdfDropSub: string;
  pdfMaxNote: string;
  pdfRemove: string;
  subtitleCleanedBadge: string;
  textLabel: string;
  textPlaceholder: string;
  loadSample: string;
  clearText: string;
  wordsLabel: string;
  charsLabel: string;
  outputLangLabel: string;
  outputLangs: {
    auto: string;
    ar: string;
    en: string;
  };
  subjectFieldLabel: string;
  subjectFieldPlaceholder: string;
  subjectOptionalBadge: string;
  subjectEditBtn: string;
  subjectAddBtn: string;
  subjectSaveBtn: string;
  subjectCancelBtn: string;
  subjectUncategorized: string;
  historySearchPlaceholder: string;
  historyNoMatches: string;
  historyClearFilters: string;
  exportPdfBtn: string;
  printFooterNote: string;
  printDateLabel: string;
  printSubjectLabel: string;
  printMindMapOutlineTitle: string;
  printCardsTitle: string;
  printQuizKeyTitle: string;
  generateBtn: string;
  extractingYoutube: string;
  extractingPdf: string;
  cleaningFile: string;
  generatingAi: string;
  switchToTextTab: string;
  newPackBtn: string;
  truncatedNotice: string;
  sourceLabels: {
    youtube: string;
    pdf: string;
    text: string;
  };
  resultTabs: {
    summary: string;
    flashcards: string;
    mindMap: string;
    quiz: string;
  };
  summaryTitle: string;
  summarySubtitle: string;
  copySummary: string;
  copied: string;
  copyMarkdown: string;
  flashcardsTitle: string;
  tapToFlip: string;
  questionSide: string;
  answerSide: string;
  masteredBtn: string;
  reviewBtn: string;
  prevCard: string;
  nextCard: string;
  shuffleCards: string;
  filterAll: string;
  filterReview: string;
  masteredCountLabel: string;
  reviewCountLabel: string;
  noReviewCardsLeft: string;
  resetCardProgress: string;
  mindMapTitle: string;
  mindMapSubtitle: string;
  expandAll: string;
  collapseAll: string;
  quizTitle: string;
  quizSubtitle: string;
  quizAnsweredOf: string;
  quizScoreTitle: string;
  quizRetake: string;
  quizRetakeFull: string;
  quizRetryMistakesBtn: string;
  quizMistakesRoundBadge: string;
  quizAutoFromCardsNotice: string;
  quizAllMasteredBanner: string;
  quizEmptyNotice: string;
  quizCorrectBadge: string;
  quizIncorrectBadge: string;
  quizExplanation: string;
  historyTitle: string;
  historyEmpty: string;
  historyClearAll: string;
  historyDelete: string;
  historyCardsLabel: string;
  historyQuizLabel: string;
  historyCloudActive: string;
  historyLocalOnly: string;
  historyAutoSyncLabel: string;
  historySyncNowBtn: string;
  historySyncing: string;
  historyCloudBadge: string;
  historyLocalBadge: string;
  dailyLimitGuestError: string;
  dailyLimitUserError: string;
  errors: Record<string, string>;
}

export const COPY: Record<UILanguage, CopyBundle> = {
  ar: {
    tagline: "ذكاء اصطناعي للاستيعاب السريع",
    heroBadge: "للموظفين • الباحثين • الطلاب",
    heroTitle: "حوّل أي محتوى طويل إلى حزمة استيعاب متكاملة في ثوانٍ",
    heroSubtitle:
      "أدخل رابط YouTube أو ارفع ملف PDF أو ترجمة (SRT/VTT) أو الصق نصاً، لتحصل فوراً على ملخص تنفيذي وبطاقات مراجعة وخريطة ذهنية واختبار سريع.",
    audienceBadges: ["ملخص تنفيذي", "بطاقات مراجعة", "خريطة ذهنية", "اختبار تفاعلي"],
    savedPacksBtn: "الحزم المحفوظة",
    installBtn: "تثبيت التطبيق",
    installIosBtn: "تثبيت على iPhone",
    installModalTitle: "تثبيت MindSnap على iPhone / iPad",
    installModalDesc:
      "أضف التطبيق إلى شاشتك الرئيسية للوصول السريع وتجربة تطبيق أصلية كاملة:",
    installIosStep1: "1. اضغط على زر المشاركة (Share) في أسفل متصفح Safari.",
    installIosStep2: "2. مرّر للأسفل واختر \"إضافة إلى الصفحة الرئيسية\" (Add to Home Screen).",
    installIosStep3: "3. اضغط \"إضافة\" (Add) في الزاوية العلوية ليظهر MindSnap كتطبيق مستقل.",
    close: "إغلاق",
    signInBtn: "تسجيل الدخول",
    signOutBtn: "خروج",
    remainingTodayLabel: "متبقي اليوم",
    dailyQuotaBadge: "الحصة اليومية",
    authModalSignInTitle: "تسجيل الدخول إلى MindSnap",
    authModalSignUpTitle: "إنشاء حساب MindSnap جديد",
    authModalSubtitle:
      "زامن حزم المراجعة سحابياً عبر أجهزتك واحصل على حصة يومية أكبر للتوليد.",
    authModeSignIn: "تسجيل الدخول",
    authModeSignUp: "حساب جديد",
    authEmailLabel: "البريد الإلكتروني",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "كلمة المرور",
    authPasswordPlaceholder: "6 أحرف على الأقل",
    authSubmitSignIn: "تسجيل الدخول",
    authSubmitSignUp: "إنشاء الحساب",
    authSubmitting: "جارٍ المتابعة...",
    authSignUpConfirmEmail:
      "تم إنشاء الحساب بنجاح! تحقق من بريدك الإلكتروني لتأكيد الحساب إذا كان مطلوباً ثم سجّل الدخول.",
    authSupabaseNotConfigured:
      "متغيرات Supabase غير مضافة في البيئة حالياً؛ يواصل التطبيق العمل محلياً عبر localStorage بشكل كامل دون أي قيود.",
    authGenericError: "تعذّر إتمام المصادقة. تأكد من البيانات وحاول مجدداً.",
    signInToUnlockLimit: "تسجيل الدخول لزيادة الحد اليومي",
    tabs: {
      youtube: "رابط YouTube",
      pdf: "رفع ملف",
      text: "لصق نص",
    },
    youtubeLabel: "رابط فيديو YouTube",
    youtubePlaceholder: "https://www.youtube.com/watch?v=...",
    youtubeHint:
      "يجلب التطبيق بيانات الفيديو وتفريغه تلقائياً عبر السيرفر؛ وعند تقييد الجلب التلقائي يفتح لك حقل التفريغ هنا مباشرة.",
    youtubeTranscriptBadge: "معاينة الفيديو",
    youtubeTranscriptLabel: "لصق تفريغ الفيديو (Transcript) مباشرة هنا",
    youtubeTranscriptPlaceholder:
      "الصق هنا نص الفيديو المنسوخ من YouTube ثم اضغط زر توليد حزمة الاستيعاب...",
    youtubeShowTranscriptTip:
      "تلميح سريع: افتح الفيديو على YouTube ← افتح الوصف واضغط \"إظهار النص (Show transcript)\" ← انسخ النص ثم اضغط زر اللصق أدناه.",
    pasteFromClipboard: "لصق من الحافظة",
    clipboardEmptyOrBlocked:
      "الحافظة فارغة أو لم يمنح المتصفح الإذن — يمكنك اللصق يدوياً داخل المربع (Ctrl+V / لصق).",
    youtubeChannelPrefix: "القناة:",
    pdfLabel: "رفع ملف (PDF أو ترجمة SRT/VTT أو نص TXT/MD)",
    pdfDropTitle: "اسحب الملف وأفلته هنا، أو اضغط للاختيار",
    pdfDropSub:
      "يدعم ملفات PDF النصية، وملفات الترجمة (.srt, .vtt)، والملفات النصية (.txt, .md) حتى 10MB",
    pdfMaxNote: "PDF • SRT • VTT • TXT • MD (حتى 10MB)",
    pdfRemove: "إزالة الملف",
    subtitleCleanedBadge: "سيتم تنظيف الطوابع الزمنية تلقائياً",
    textLabel: "النص، المقال، أو ملاحظات الاجتماع",
    textPlaceholder:
      "الصق هنا مقالاً، ورقة بحثية، نص محاضرة، أو ملاحظات اجتماع طويلة...",
    loadSample: "تجربة مثال جاهز",
    clearText: "مسح النص",
    wordsLabel: "كلمة",
    charsLabel: "حرف",
    outputLangLabel: "لغة المخرجات",
    outputLangs: {
      auto: "تلقائي حسب المصدر",
      ar: "العربية",
      en: "English",
    },
    subjectFieldLabel: "المادة / المجلد",
    subjectFieldPlaceholder: "اختر مادة أو اكتب اسماً جديداً (مثل: فيزياء، تسويق، أبحاث)...",
    subjectOptionalBadge: "اختياري",
    subjectEditBtn: "تعديل المادة",
    subjectAddBtn: "إضافة مادة",
    subjectSaveBtn: "حفظ",
    subjectCancelBtn: "إلغاء",
    subjectUncategorized: "بدون تصنيف",
    historySearchPlaceholder: "ابحث في العنوان، المادة، أو نص الملخص...",
    historyNoMatches: "لا توجد حزم مطابقة لبحثك أو التصفية الحالية.",
    historyClearFilters: "إعادة تعيين البحث",
    exportPdfBtn: "تصدير PDF / طباعة",
    printFooterNote: "تم إنشاء وتنسيق هذه الورقة عبر MindSnap",
    printDateLabel: "التاريخ:",
    printSubjectLabel: "المادة / المجلد:",
    printMindMapOutlineTitle: "المخطط الهيكلي للأفكار",
    printCardsTitle: "بطاقات الأسئلة والأجوبة للمراجعة",
    printQuizKeyTitle: "أسئلة الاختبار والإجابات النموذجية",
    generateBtn: "توليد حزمة الاستيعاب",
    extractingYoutube: "جارٍ جلب بيانات الفيديو والترجمة من YouTube...",
    extractingPdf: "جارٍ قراءة وتحليل صفحات ملف PDF...",
    cleaningFile: "جارٍ قراءة الملف وتنظيف النصوص والطوابع الزمنية...",
    generatingAi: "جارٍ بناء الملخص والبطاقات والخريطة الذهنية عبر Groq AI...",
    switchToTextTab: "انتقل إلى تبويب لصق النص",
    newPackBtn: "إنشاء حزمة جديدة",
    truncatedNotice:
      "المصدر طويل جداً؛ تم اقتصاصه بأمان للحفاظ على حدود المعالجة مع إبقاء المقدمة والخاتمة.",
    sourceLabels: {
      youtube: "فيديو YouTube",
      pdf: "ملف PDF",
      text: "نص / مستند",
    },
    resultTabs: {
      summary: "الملخص",
      flashcards: "البطاقات",
      mindMap: "الخريطة الذهنية",
      quiz: "اختبار تفاعلي",
    },
    summaryTitle: "الملخص التنفيذي السريع",
    summarySubtitle: "أهم 5 نقاط جوهرية مركّزة لاستيعاب الصورة الكاملة فوراً",
    copySummary: "نسخ الملخص",
    copied: "تم النسخ!",
    copyMarkdown: "نسخ الحزمة Markdown",
    flashcardsTitle: "بطاقات المراجعة التفاعلية",
    tapToFlip: "اضغط على البطاقة لقلبها ورؤية الإجابة",
    questionSide: "السؤال / المفهوم",
    answerSide: "الإجابة المركّزة",
    masteredBtn: "متقن",
    reviewBtn: "للمراجعة",
    prevCard: "السابق",
    nextCard: "التالي",
    shuffleCards: "خلط البطاقات",
    filterAll: "الكل",
    filterReview: "للمراجعة فقط",
    masteredCountLabel: "متقن",
    reviewCountLabel: "للمراجعة",
    noReviewCardsLeft: "ممتاز! لا توجد بطاقات معلّمة للمراجعة حالياً.",
    resetCardProgress: "إعادة تعيين التقدم",
    mindMapTitle: "الخريطة الذهنية الهرمية",
    mindMapSubtitle: "اضغط على أي فرع لطيّ نقاطه أو توسيعها واستكشاف البنية المعرفية",
    expandAll: "توسيع الكل",
    collapseAll: "طي الكل",
    quizTitle: "وضع الاختبار التفاعلي (Quiz Mode)",
    quizSubtitle:
      "اختبر فهمك محلياً فوراً مع تقييم لحظي ومراجعة مركّزة للأسئلة التي أخطأت فيها",
    quizAnsweredOf: "تمت الإجابة على",
    quizScoreTitle: "نتيجتك النهائية",
    quizRetake: "إعادة الاختبار بالكامل",
    quizRetakeFull: "إعادة الاختبار بالكامل",
    quizRetryMistakesBtn: "إعادة الأسئلة التي أخطأت فيها فقط",
    quizMistakesRoundBadge: "جولة مراجعة الأخطاء فقط",
    quizAutoFromCardsNotice:
      "تم توليد أسئلة الاختبار محلياً من بطاقات المراجعة تلقائياً دون استهلاك رصيد إضافي.",
    quizAllMasteredBanner: "أحسنت! أتقنت جميع أسئلة هذه الجولة بنسبة 100%.",
    quizEmptyNotice:
      "لا توجد أسئلة أو بطاقات كافية لتشغيل الاختبار التفاعلي في هذه الحزمة.",
    quizCorrectBadge: "إجابة صحيحة",
    quizIncorrectBadge: "إجابة غير صحيحة",
    quizExplanation: "التوضيح:",
    historyTitle: "سجل حزم المراجعة",
    historyEmpty:
      "لا توجد حزم محفوظة بعد. أنشئ أول حزمة وسُتحفظ تلقائياً هنا للعودة إليها فوراً.",
    historyClearAll: "مسح السجل",
    historyDelete: "حذف",
    historyCardsLabel: "بطاقة",
    historyQuizLabel: "أسئلة",
    historyCloudActive: "متزامن مع حسابك السحابي",
    historyLocalOnly: "محفوظة محلياً على هذا الجهاز",
    historyAutoSyncLabel: "مزامنة الحزم المحلية القديمة تلقائياً مع الحساب",
    historySyncNowBtn: "مزامنة الحزم المحلية",
    historySyncing: "جارٍ المزامنة...",
    historyCloudBadge: "سحابي",
    historyLocalBadge: "محلي",
    dailyLimitGuestError:
      "وصلت إلى الحد اليومي المجاني للزوار. سجّل الدخول لزيادة حصتك اليومية أو عُد غداً.",
    dailyLimitUserError:
      "استهلكت كامل حصتك اليومية المجانية اليوم. تتجدد الحصة تلقائياً غداً.",
    errors: {
      INVALID_YOUTUBE_URL:
        "رابط YouTube غير صالح. يرجى التأكد من الرابط والمحاولة مجدداً.",
      NO_TRANSCRIPT:
        "لم تتوفر ترجمة تلقائية لهذا الفيديو؛ الصق تفريغ الفيديو أدناه لإكمال التوليد فوراً.",
      YOUTUBE_BLOCKED:
        "قيّد YouTube الجلب التلقائي من هذا السيرفر (LOGIN_REQUIRED)؛ الصق تفريغ الفيديو أدناه لإكمال التوليد فوراً.",
      INVALID_FILE:
        "صيغة الملف غير مدعومة. يرجى اختيار ملف PDF أو SRT أو VTT أو TXT أو MD.",
      INVALID_PDF: "يرجى اختيار ملف PDF صالح.",
      FILE_TOO_LARGE: "حجم الملف يتجاوز الحد الأقصى المسموح به (10MB).",
      EMPTY_FILE_TEXT:
        "الملف لا يحتوي على نص كافٍ (الحد الأدنى 40 حرفاً بعد تنظيف الطوابع الزمنية).",
      SCANNED_PDF:
        "ملف PDF هذا عبارة عن صور ممسوحة ضوئياً بدون طبقة نص قابلة للاستخراج. يرجى استخدام PDF نصي أو لصق النص في التبويب الثالث.",
      PASSWORD_PROTECTED_PDF:
        "ملف PDF محمي بكلمة مرور. يرجى إزالة كلمة المرور أو لصق النص في التبويب الثالث.",
      TEXT_TOO_SHORT:
        "النص المدخل قصير جداً (الحد الأدنى 40 حرفاً). أضف تفاصيل أكثر لتوليد حزمة دقيقة.",
      MISSING_API_KEY:
        "مفتاح GROQ_API_KEY غير مضبوط في متغيرات البيئة على السيرفر.",
      INVALID_API_KEY:
        "مفتاح GROQ_API_KEY غير صحيح أو منتهي الصلاحية.",
      MODEL_UNAVAILABLE:
        "تعذّر الوصول إلى نماذج Groq المتاحة حالياً. تأكد من صلاحيات النموذج أو حدّد GROQ_MODEL في إعدادات البيئة.",
      RATE_LIMIT:
        "تم تجاوز حد الطلبات المؤقت في Groq API. انتظر بضع ثوانٍ ثم أعد المحاولة.",
      DAILY_LIMIT_REACHED:
        "لقد استهلكت الحصة اليومية المجانية المتاحة اليوم. يمكنك تسجيل الدخول لرفع الحد أو العودة غداً.",
    },
  },
  en: {
    tagline: "AI Rapid Comprehension Studio",
    heroBadge: "For Teams • Researchers • Students",
    heroTitle: "Turn long videos, PDFs, and notes into instant study packs",
    heroSubtitle:
      "Paste a YouTube URL, upload a PDF or subtitle file (SRT/VTT), or drop in notes to get an executive summary, flashcards, mind map, and quiz.",
    audienceBadges: ["Executive Summary", "Flashcards", "Mind Map", "Quick Quiz"],
    savedPacksBtn: "Saved Packs",
    installBtn: "Install App",
    installIosBtn: "Install on iPhone",
    installModalTitle: "Install MindSnap on iPhone / iPad",
    installModalDesc:
      "Add MindSnap to your Home Screen for one-tap access and a native standalone app experience:",
    installIosStep1: "1. Tap the Share button in Safari's bottom toolbar.",
    installIosStep2: "2. Scroll down and tap \"Add to Home Screen\".",
    installIosStep3: "3. Tap \"Add\" in the top corner to launch MindSnap like a native app.",
    close: "Close",
    signInBtn: "Sign In",
    signOutBtn: "Sign Out",
    remainingTodayLabel: "left today",
    dailyQuotaBadge: "Daily quota",
    authModalSignInTitle: "Sign In to MindSnap",
    authModalSignUpTitle: "Create MindSnap Account",
    authModalSubtitle:
      "Sync your study packs across devices and unlock higher daily generation limits.",
    authModeSignIn: "Sign In",
    authModeSignUp: "Sign Up",
    authEmailLabel: "Email Address",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "Password",
    authPasswordPlaceholder: "At least 6 characters",
    authSubmitSignIn: "Sign In",
    authSubmitSignUp: "Create Account",
    authSubmitting: "Submitting...",
    authSignUpConfirmEmail:
      "Account created! Check your inbox if email confirmation is enabled, then sign in.",
    authSupabaseNotConfigured:
      "Supabase environment variables are not configured yet. MindSnap continues working smoothly with localStorage.",
    authGenericError: "Authentication failed. Check your credentials and retry.",
    signInToUnlockLimit: "Sign In for Higher Daily Limit",
    tabs: {
      youtube: "YouTube Link",
      pdf: "Upload File",
      text: "Paste Text",
    },
    youtubeLabel: "YouTube Video URL",
    youtubePlaceholder: "https://www.youtube.com/watch?v=...",
    youtubeHint:
      "Fetches video info & transcript automatically when available; if restricted, an inline transcript box opens right here.",
    youtubeTranscriptBadge: "Video Preview",
    youtubeTranscriptLabel: "Paste Video Transcript Directly Here",
    youtubeTranscriptPlaceholder:
      "Paste the copied YouTube transcript here, then click Generate MindSnap Pack...",
    youtubeShowTranscriptTip:
      "Quick tip: On YouTube, expand the description, click \"Show transcript\", copy the text, and tap Paste from Clipboard below.",
    pasteFromClipboard: "Paste from Clipboard",
    clipboardEmptyOrBlocked:
      "Clipboard is empty or permission was blocked — paste manually in the box (Ctrl+V / Paste).",
    youtubeChannelPrefix: "Channel:",
    pdfLabel: "Upload Document or Subtitle File (PDF, SRT, VTT, TXT, MD)",
    pdfDropTitle: "Drag & drop your file here, or tap to browse",
    pdfDropSub:
      "Supports selectable-text PDFs, subtitle files (.srt, .vtt), and text/markdown (.txt, .md) up to 10 MB",
    pdfMaxNote: "PDF • SRT • VTT • TXT • MD (max 10MB)",
    pdfRemove: "Remove file",
    subtitleCleanedBadge: "Timestamps will be cleaned automatically",
    textLabel: "Article, Lecture Notes, or Meeting Transcript",
    textPlaceholder:
      "Paste an article, research excerpt, meeting notes, or video transcript here...",
    loadSample: "Load sample text",
    clearText: "Clear",
    wordsLabel: "words",
    charsLabel: "chars",
    outputLangLabel: "Output Language",
    outputLangs: {
      auto: "Auto from source",
      ar: "العربية (Arabic)",
      en: "English",
    },
    subjectFieldLabel: "Subject / Folder",
    subjectFieldPlaceholder: "Pick or type a subject (e.g. Physics, Marketing, Q4 Notes)...",
    subjectOptionalBadge: "Optional",
    subjectEditBtn: "Edit subject",
    subjectAddBtn: "Add subject",
    subjectSaveBtn: "Save",
    subjectCancelBtn: "Cancel",
    subjectUncategorized: "Uncategorized",
    historySearchPlaceholder: "Search title, subject, or summary...",
    historyNoMatches: "No study packs match your search or selected folder.",
    historyClearFilters: "Reset filters",
    exportPdfBtn: "Export PDF / Print",
    printFooterNote: "Formatted & exported with MindSnap",
    printDateLabel: "Date:",
    printSubjectLabel: "Subject / Folder:",
    printMindMapOutlineTitle: "Structured Concept Outline",
    printCardsTitle: "Review Flashcards (Q&A)",
    printQuizKeyTitle: "Quiz Questions & Answer Key",
    generateBtn: "Generate MindSnap Pack",
    extractingYoutube: "Fetching video details & transcript from YouTube...",
    extractingPdf: "Extracting text from PDF pages...",
    cleaningFile: "Reading file and cleaning timestamps...",
    generatingAi: "Building summary, flashcards, mind map & quiz via Groq AI...",
    switchToTextTab: "Switch to Paste Text tab",
    newPackBtn: "New Pack",
    truncatedNotice:
      "Source was very long; safely trimmed to fit AI token limits while preserving key opening and closing sections.",
    sourceLabels: {
      youtube: "YouTube Video",
      pdf: "PDF Document",
      text: "Text / Document",
    },
    resultTabs: {
      summary: "Summary",
      flashcards: "Flashcards",
      mindMap: "Mind Map",
      quiz: "Quiz Mode",
    },
    summaryTitle: "Executive Summary",
    summarySubtitle: "5 high-signal takeaways capturing the core argument and insights",
    copySummary: "Copy Summary",
    copied: "Copied!",
    copyMarkdown: "Copy Full Markdown",
    flashcardsTitle: "Interactive Flashcards",
    tapToFlip: "Tap or click card to flip and reveal answer",
    questionSide: "Question / Concept",
    answerSide: "Focused Answer",
    masteredBtn: "Mastered",
    reviewBtn: "Review Again",
    prevCard: "Prev",
    nextCard: "Next",
    shuffleCards: "Shuffle",
    filterAll: "All",
    filterReview: "To Review Only",
    masteredCountLabel: "Mastered",
    reviewCountLabel: "To Review",
    noReviewCardsLeft: "Great work! No cards are currently flagged for review.",
    resetCardProgress: "Reset progress",
    mindMapTitle: "Hierarchical Mind Map",
    mindMapSubtitle: "Click any branch to collapse or expand its sub-nodes",
    expandAll: "Expand All",
    collapseAll: "Collapse All",
    quizTitle: "Interactive Quiz Mode",
    quizSubtitle:
      "Practice locally with instant grading and focused review rounds for missed questions",
    quizAnsweredOf: "Answered",
    quizScoreTitle: "Final Score",
    quizRetake: "Retake Full Quiz",
    quizRetakeFull: "Retake Full Quiz",
    quizRetryMistakesBtn: "Retry Missed Questions Only",
    quizMistakesRoundBadge: "Focused Mistakes Review Round",
    quizAutoFromCardsNotice:
      "Questions were auto-generated locally from your flashcards with zero extra API calls.",
    quizAllMasteredBanner: "Outstanding! You mastered every question in this round (100%).",
    quizEmptyNotice:
      "Not enough quiz questions or flashcards to start an interactive quiz for this pack.",
    quizCorrectBadge: "Correct",
    quizIncorrectBadge: "Incorrect",
    quizExplanation: "Why:",
    historyTitle: "Saved Study Packs",
    historyEmpty:
      "No saved packs yet. Generate your first pack and it will appear here for instant review.",
    historyClearAll: "Clear All",
    historyDelete: "Delete",
    historyCardsLabel: "cards",
    historyQuizLabel: "questions",
    historyCloudActive: "Synced with your cloud account",
    historyLocalOnly: "Stored locally on this device",
    historyAutoSyncLabel: "Auto-sync older local packs when signing in",
    historySyncNowBtn: "Sync Local Packs",
    historySyncing: "Syncing...",
    historyCloudBadge: "Cloud",
    historyLocalBadge: "Local",
    dailyLimitGuestError:
      "You've reached today's free guest limit. Sign in to unlock higher daily usage or come back tomorrow.",
    dailyLimitUserError:
      "You've reached today's free generation limit for your account. Your quota resets tomorrow.",
    errors: {
      INVALID_YOUTUBE_URL:
        "Invalid YouTube URL. Please check the link and try again.",
      NO_TRANSCRIPT:
        "Automatic captions weren't found for this video. Paste the transcript below to generate your pack right here.",
      YOUTUBE_BLOCKED:
        "YouTube restricted automatic transcript fetching from this server (LOGIN_REQUIRED). Paste the transcript below to generate immediately.",
      INVALID_FILE:
        "Unsupported file format. Please select a PDF, SRT, VTT, TXT, or MD file.",
      INVALID_PDF: "Please select a valid PDF file.",
      FILE_TOO_LARGE: "File exceeds the maximum 10MB limit.",
      EMPTY_FILE_TEXT:
        "The uploaded file does not contain enough text (minimum 40 characters after cleaning timestamps).",
      SCANNED_PDF:
        "This PDF appears to be scanned images with no extractable text. Please use a text-based PDF or paste the text in the third tab.",
      PASSWORD_PROTECTED_PDF:
        "This PDF is password-protected. Please remove protection or paste text in the third tab.",
      TEXT_TOO_SHORT:
        "Input text is too short (minimum 40 characters). Please provide a bit more content.",
      MISSING_API_KEY:
        "GROQ_API_KEY is not configured in the server environment.",
      INVALID_API_KEY:
        "GROQ_API_KEY is invalid or expired.",
      MODEL_UNAVAILABLE:
        "None of the configured Groq models are currently accessible. Check model permissions or set GROQ_MODEL.",
      RATE_LIMIT:
        "Groq API rate limit reached momentarily. Wait a few seconds and retry.",
      DAILY_LIMIT_REACHED:
        "You have reached today's free generation quota. Sign in to unlock more daily packs or try again tomorrow.",
    },
  },
};
