/* corrections.js — traductions vérifiées à la main.

   ARASAAC nomme chaque dessin dans chaque langue, mais ses listes
   comportent des erreurs : un mot au mauvais temps, un sens voisin, un
   terme trop précis, parfois un contresens. Relecture faite le
   6 décembre 2026 sur les 208 pictogrammes de l'application, dans les
   six langues utilisées par les familles de l'IME.

   Ce qui est écrit ici l'emporte sur ce que renvoie ARASAAC, et vaut
   pour tout le monde. Une correction faite dans l'application par le
   bouton ✎ reste, elle, sur l'appareil, et l'emporte sur les deux.

   À savoir : l'anglais, l'espagnol et l'allemand ont été relus avec
   assurance. Le chinois, le croate et l'arabe demandent encore l'œil
   d'une personne qui parle la langue — les corrections ci-dessous
   lèvent les contresens visibles, pas les nuances.

   Complété le 23 décembre 2026 avec les petits mots du clavier : avoir,
   avec, pour, mon, ton… */
(function (global) {
  'use strict';

  global.Corrections = {

    en: {
      2381: 'listen',        2436: 'sweater',       2474: 'look',
      2505: 'chips',         2720: 'cut',           2781: 'get dressed',
      2872: 'tidy up',       3428: 'poo',           4563: 'well done',
      4694: 'snack',         5441: 'I want',        5506: 'draw',
      6549: 'get up',        6611: 'sit down',      27407: 'hug',
      27869: 'wipe bottom',  29468: 'midday',       30012: 'my pictures',
      2418: 'I like',        37825: "I don't like",
      6875: 'open',  11750: 'I can',
      7185: 'we',  32761: 'have'
    },

    es: {
      2300: 'caliente',      2381: 'escucha',       2458: 'mamá',
      2474: 'mira',          2497: 'papá',          2520: 'pescado',
      2652: 'bailar',        2720: 'cortar',        2781: 'vestirse',
      3308: 'enfermo',       4563: 'bravo',         5441: 'quiero',
      5506: 'dibujar',       5525: 'no',            5583: 'sí',
      5965: 'cocina',        6549: 'levantarse',    6611: 'sentarse',
      8681: 'patio',         11708: 'ven',          27407: 'abrazo',
      27869: 'limpiarse',    29468: 'mediodía',     30012: 'mis imágenes',
      2418: 'me gusta',      37825: 'no me gusta',
      6190: 'hacer',  6875: 'abrir',  11750: 'puedo',
      12264: 'mi'
    },

    de: {
      2269: 'Ball',          2298: 'Socken',        2381: 'hör zu',
      2458: 'Mama',          2474: 'schau',         2497: 'Papa',
      2652: 'tanzen',        2872: 'aufräumen',     2928: 'Hand',
      4563: 'bravo',         4609: 'Mittagessen',   4694: 'Zwischenmahlzeit',
      5441: 'ich will',      5504: 'schlecht',      5506: 'zeichnen',
      6549: 'aufstehen',     6611: 'hinsetzen',     6886: 'Erwachsener',
      8289: 'Stopp',         11708: 'komm',         27407: 'Umarmung',
      29468: 'Mittag',       30012: 'meine Bilder',
      36601: 'spülen',
      2418: 'ich mag',       37825: 'ich mag nicht',
      6190: 'machen',  11750: 'ich kann',
      7194: 'für',  12264: 'mein'
    },

    zh: {
      2439: '玩',            2497: '爸爸',          2652: '跳舞',
      2720: '切',            3308: '生病',          4563: '真棒',
      4609: '午餐',          4694: '点心',          5504: '不舒服',
      6549: '站起来',        6886: '成年人',        8619: '灯光',
      8681: '操场',          11708: '来',           27407: '拥抱',
      28099: '平板电脑',     29468: '中午',         30012: '我的图片',
      31310: '平静',
      2418: '喜欢',          37825: '不喜欢',
      6190: '做',  11750: '我可以',
      5526: '不',  7064: '和',  7194: '为了',  7813: '没有',  12281: '你的',  32761: '有',  39801: '和我一起'
    },

    hr: {
      2381: 'slušaj',        2436: 'pulover',       2474: 'gledaj',
      2484: 'djevojčica',    2608: 'ti',            2652: 'plesati',
      2713: 'graditi',       2720: 'rezati',        2781: 'obući se',
      2872: 'pospremiti',    2928: 'ruka',          3308: 'bolestan',
      3428: 'kakati',        3429: 'piškiti',       4563: 'bravo',
      4609: 'ručak',         4694: 'užina',         5441: 'želim',
      5896: 'doviđenja',     5965: 'kuhinja',       6549: 'ustati',
      8681: 'školsko dvorište', 11708: 'dođi',      27407: 'zagrljaj',
      27869: 'obrisati se',  29468: 'podne',        30012: 'moje slike', 36601: 'pustiti vodu',
      2418: 'volim',         37825: 'ne volim',
      6190: 'raditi',  7091: 'to',  5596: 'sve',  11750: 'mogu',
      12264: 'moj',  12272: 'njegov',  12281: 'tvoj',  39801: 'sa mnom'
    },

    ar: {
      2349: 'يأكل',          2369: 'ينام',          2374: 'غاضب',
      2381: 'استمع',         2415: 'قفازات',        2432: 'اذهب',
      2458: 'ماما',          2474: 'انظر',          2497: 'بابا',
      2540: 'بازل',          2574: 'متفاجئ',        2622: 'أحذية',
      2713: 'يبني',          2720: 'يقطع',          2781: 'يلبس',
      2806: 'يخرج',          2872: 'يرتب',          3239: 'يبكي',
      3308: 'مريض',          4563: 'أحسنت',         4609: 'غداء',
      5441: 'أريد',          5504: 'سيء',           6549: 'ينهض',
      7152: 'غداً',           7818: 'بعد',           8619: 'الضوء',
      8681: 'ساحة المدرسة',  28099: 'جهاز لوحي',    9824: 'غرفة الطعام',
      9918: 'العيادة',       11527: 'قبلة',         11708: 'تعال',
      13028: 'قبل',          27407: 'عناق',         29468: 'الظهر',
      30012: 'صوري',    31310: 'هادئ',
      36601: 'اسحب السيفون', 38090: 'حافلة',        38445: 'زحام',
      38907: 'من فضلك',
      2418: 'أحب',           37825: 'لا أحب',
      6190: 'يفعل',  6875: 'يفتح',  7091: 'ذلك',  11750: 'أستطيع',  17038: 'يعطي',
      7064: 'مع',  12272: 'له',  12281: 'لك',  32761: 'يملك',  36480: 'يكون'
    }

  };
})(window);
