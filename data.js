/* =============================================
   HOT ANIME — نظام إدارة البيانات
   عدّل هذا الملف فقط لإضافة أنميات وحلقات جديدة.
   =============================================

   بنية الأنمي:
   {
     id: string (معرف فريد),
     title: string,
     cover: string (رابط صورة) | null,
     description: string,
     categories: string[],
     year: number | null,
     seasons: number,
     episodes: [
       {
         id: string,
         number: number,
         title: string,
         date: string (YYYY-MM-DD) | null,
         // مصادر الفيديو: روابط m3u8 أو mp4 قانونية مصرّح بها فقط
         sources: [
           { url: string, quality: '360p'|'480p'|'720p'|'1080p', type: 'hls'|'mp4' }
         ],
         subtitle: string (رابط ملف .vtt) | null
       }
     ]
   }

   ملاحظة مهمة:
   الروابط أدناه للعرض التجريبي فقط — استبدلها بمصادر التشغيل
   الحقيقية القانونية التي تملك حق استخدامها قبل النشر.
   عند غياب مصدر صالح سيعرض المشغل رسالة خطأ واضحة بدلاً
   من ادعاء التشغيل.
============================================= */

const HOT_ANIME_DATA = {

  categories: [
    'أكشن', 'مغامرات', 'كوميديا', 'دراما', 'خيال',
    'رومانسي', 'رعب', 'غموض', 'رياضة', 'شونين', 'إيسيكاي', 'فانتازيا'
  ],

  animes: [
    {
      id: 'ninja-blade',
      title: 'نصل النينجا',
      cover: null,
      description: 'فتى يحلم بأن يصبح أعظم نينجا في قريته، يخوض مغامرات مليئة بالتحديات والمواجهات ليحمي من يحبهم ويحقق وعده القديم.',
      categories: ['أكشن', 'مغامرات', 'شونين'],
      year: 2023,
      seasons: 1,
      episodes: [
        {
          id: 'nb-01', number: 1, title: 'البداية', date: '2026-12-20',
          sources: [], // أضف مصادر التشغيل هنا
          subtitle: null
        },
        {
          id: 'nb-02', number: 2, title: 'الاختبار الأول', date: '2026-12-21',
          sources: [],
          subtitle: null
        },
        {
          id: 'nb-03', number: 3, title: 'المواجهة', date: '2026-12-22',
          sources: [],
          subtitle: null
        }
      ]
    },
    {
      id: 'crimson-soul',
      title: 'الروح القرمزية',
      cover: null,
      description: 'محارب شاب يكتشف قوة خارقة مخفية في داخله، وعليه أن يتعلم التحكم بها قبل أن تتحكم به وتدمّر كل من حوله.',
      categories: ['أكشن', 'فانتازيا', 'خيال', 'شونين'],
      year: 2024,
      seasons: 1,
      episodes: [
        {
          id: 'cs-01', number: 1, title: 'الاستيقاظ', date: '2026-12-18',
          sources: [],
          subtitle: null
        },
        {
          id: 'cs-02', number: 2, title: 'القوة المحرّمة', date: '2026-12-19',
          sources: [],
          subtitle: null
        }
      ]
    },
    {
      id: 'another-world-chef',
      title: 'طاهي العالم الآخر',
      cover: null,
      description: 'شاب عادي يجد نفسه في عالم فانتازي، لكن موهبته الوحيدة هي الطبخ! يبدأ رحلة لإبهار سكان العالم الجديد بأطباقه الغريبة.',
      categories: ['إيسيكاي', 'كوميديا', 'فانتازيا'],
      year: 2024,
      seasons: 1,
      episodes: [
        {
          id: 'aw-01', number: 1, title: 'الاستدعاء', date: '2026-12-15',
          sources: [],
          subtitle: null
        },
        {
          id: 'aw-02', number: 2, title: 'أول طبق', date: '2026-12-16',
          sources: [],
          subtitle: null
        }
      ]
    },
    {
      id: 'midnight-detective',
      title: 'المحقق الليلي',
      cover: null,
      description: 'محقق عبقري يتخصص في قضايا غامضة لا يقوى عليها أحد، تتشابك خيوط كل قضية مع ماضيه المظلم.',
      categories: ['غموض', 'دراما', 'رعب'],
      year: 2023,
      seasons: 2,
      episodes: [
        {
          id: 'md-01', number: 1, title: 'القضية الأولى', date: '2026-12-10',
          sources: [],
          subtitle: null
        },
        {
          id: 'md-02', number: 2, title: 'الشاهد الصامت', date: '2026-12-11',
          sources: [],
          subtitle: null
        }
      ]
    },
    {
      id: 'sky-ace',
      title: 'آس السماء',
      cover: null,
      description: 'فريق كرة سلة من الثانوية يحلم بالوصول إلى البطولة الوطنية، يواجهون خصوماً أقوياء ويكتشفون معنى الصداقة الحقيقية.',
      categories: ['رياضة', 'شونين', 'دراما'],
      year: 2022,
      seasons: 3,
      episodes: [
        {
          id: 'sa-01', number: 1, title: 'الفريق الجديد', date: '2026-12-08',
          sources: [],
          subtitle: null
        }
      ]
    },
    {
      id: 'star-lit-love',
      title: 'حب تحت النجوم',
      cover: null,
      description: 'قصة رومانسية هادئة بين طالبتين في الثانوية تتطور علاقتهما ببطء عبر مواسم الدراسة واللقاءات المصادفة.',
      categories: ['رومانسي', 'دراما'],
      year: 2024,
      seasons: 1,
      episodes: [
        {
          id: 'sl-01', number: 1, title: 'اللقاء الأول', date: '2026-12-05',
          sources: [],
          subtitle: null
        }
      ]
    }
  ]
};
