/* tableaux.js — le vocabulaire et son arborescence.

   C'est le seul fichier à modifier pour changer ce que dit l'application.
   Chaque case s'écrit :  c('mot', idArasaac, 'type', suite)

   Les types donnent la couleur, reprise de la clé de Fitzgerald utilisée
   sur les TLA papier de l'IME, pour que les repères soient les mêmes :
     personne  jaune    je, tu, maman…
     verbe     vert     actions principales
     action    vert pâle  actions secondaires
     nom       blanc    objets, descripteurs, ressentis
     question  bleu     qui, quoi, où…
     outil     orange   mots-outils (encore, autre, aide-moi…)
     oui / non  blanc bordé de vert ou de rouge

   Une case qui a une `suite` ouvre d'autres idées quand on appuie dessus :
   elle est dite ET elle ouvre. C'est ça, l'enchaînement.
   Une case marquée `categorie` ne fait qu'ouvrir, sans rien dire
   (c'est un rangement, pas un mot).

   ORDRE DES CASES : du plus souvent utilisé au moins souvent. On lit une
   grille en commençant en haut à gauche ; les mots du quotidien doivent
   donc s'y trouver, et les mots rares descendre. Garder cette règle en
   tête à chaque ajout : allonger une planche ne coûte rien si le haut
   reste juste, mais mettre un mot rare en premier coûte à chaque usage. */
(function (global) {
  'use strict';

  function c(mot, picto, type, suite) {
    return { mot: mot, picto: picto, type: type || 'nom', suite: suite || null };
  }

  function cat(mot, picto, type, suite) {
    var o = c(mot, picto, type, suite);
    o.categorie = true;
    return o;
  }

  /* Une planche marquée `dense` s'affiche en cases plus petites : on en
     voit davantage d'un coup d'œil, ce qui est tout l'intérêt d'une page
     qui doit se passer de navigation. */
  function dense(mot, picto, type, suite) {
    var o = cat(mot, picto, type, suite);
    o.dense = true;
    return o;
  }

  /* Le tableau « mes images » n'est pas écrit ici : l'application le
     remplit avec ce que l'utilisateur a cherché ou photographié. */
  function perso(mot, picto) {
    var o = cat(mot, picto, 'personne', []);
    o.perso = true;
    return o;
  }

  /* ---------- Sous-tableaux ---------- */

  var BOISSONS = [
    c('eau', 2248, 'nom'),
    c('jus', 11461, 'nom'),
    c('lait', 2445, 'nom'),
    c('chocolat chaud', 6448, 'nom'),
    c('limonade', 6510, 'nom'),
    c('chaud', 2300, 'nom'),
    c('froid', 4652, 'nom'),
    c('encore', 37163, 'outil'),
    c('fini', 5358, 'outil')
  ];

  var REPAS = [
    c("j'ai faim", 7272, 'nom'),
    c("j'ai soif", 7273, 'nom'),
    c('boire', 2276, 'verbe', BOISSONS),
    c('encore', 37163, 'outil'),
    c('fini', 5358, 'outil'),
    c('bon', 32340, 'nom'),
    c("j'aime pas", 37825, 'verbe'),
    c('pain', 2494, 'nom'),
    c('pâtes', 8652, 'nom'),
    c('frites', 2505, 'nom'),
    c('riz', 6911, 'nom'),
    c('viande', 2316, 'nom'),
    c('poisson', 2520, 'nom'),
    c('légumes', 7130, 'nom'),
    c('salade', 2377, 'nom'),
    c('fromage', 2541, 'nom'),
    c('yaourt', 2618, 'nom'),
    c('fruit', 28339, 'nom'),
    c('pomme', 2462, 'nom'),
    c('banane', 2530, 'nom'),
    c('dessert', 7216, 'nom'),
    c('gâteau', 2502, 'nom'),
    c('chaud', 2300, 'nom'),
    c('froid', 4652, 'nom'),
    c('couper', 2720, 'action'),
    c('aide-moi', 4570, 'outil')
  ];

  var TOILETTES = [
    c('faire pipi', 3429, 'verbe'),
    c('faire caca', 3428, 'verbe'),
    c('aide-moi', 4570, 'outil'),
    c('fini', 5358, 'outil'),
    c('papier', 37261, 'nom'),
    c('se laver les mains', 8975, 'action'),
    c("s'asseoir", 6611, 'action'),
    c('baisser le pantalon', 10143, 'action'),
    c("s'essuyer", 27869, 'action'),
    c('tirer la chasse', 36601, 'action'),
    c('se lever', 6549, 'action'),
    c('tout seul', 7253, 'nom'),
    c('se brosser les dents', 2326, 'action'),
    c('se coiffer', 2512, 'action')
  ];

  var MAL = [
    c('la tête', 2673, 'nom'),
    c('le ventre', 2786, 'nom'),
    c('la gorge', 3332, 'nom'),
    c('les dents', 10267, 'nom'),
    c("l'oreille", 2871, 'nom'),
    c('la jambe', 8666, 'nom'),
    c('le bras', 2669, 'nom'),
    c('la main', 2928, 'nom'),
    c('le pied', 2841, 'nom'),
    c('le dos', 2748, 'nom'),
    c('le genou', 2810, 'nom'),
    c('le nez', 2887, 'nom'),
    c('la bouche', 2663, 'nom'),
    c('le doigt', 3298, 'nom'),
    c('le cou', 2727, 'nom'),
    c("l'épaule", 2977, 'nom'),
    c("l'œil", 6573, 'nom'),
    c('le cœur', 2715, 'nom'),
    c('malade', 3308, 'nom'),
    c('le docteur', 2467, 'personne'),
    c("l'infirmière", 2375, 'personne'),
    c('aide-moi', 4570, 'outil')
  ];

  var SENTIMENTS = [
    c('content', 3245, 'nom'),
    c('triste', 2606, 'nom'),
    c('en colère', 35567, 'nom'),
    c('fatigué', 2314, 'nom'),
    c('énervé', 2374, 'nom'),
    c('peur', 10261, 'nom'),
    c('bien', 5397, 'nom'),
    c('mal', 5504, 'nom'),
    c('calme', 31310, 'nom'),
    c('tout seul', 7253, 'nom'),
    c('malade', 3308, 'nom'),
    c('pleurer', 3239, 'verbe'),
    c('inquiet', 11312, 'nom'),
    c("j'en ai marre", 35553, 'nom'),
    c('surpris', 2574, 'nom'),
    c('fier', 31408, 'nom'),
    c('timide', 8707, 'nom'),
    c('trop', 25708, 'outil')
  ];

  var AUTOUR = [
    c('trop de bruit', 36165, 'nom'),
    c('trop', 25708, 'outil'),
    c('la lumière', 8619, 'nom'),
    c('chaud', 2300, 'nom'),
    c('froid', 4652, 'nom'),
    c('calme', 31310, 'nom'),
    c('tout seul', 7253, 'nom'),
    c('trop de monde', 38445, 'nom'),
    c('la porte', 3244, 'nom'),
    c('la fenêtre', 2611, 'nom'),
    c('une chaise', 3155, 'nom'),
    c('la table', 3129, 'nom'),
    c('mon manteau', 2242, 'nom'),
    c('stop', 8289, 'outil')
  ];

  var ACTIVITES = [
    c('la musique', 24795, 'nom'),
    c('la télé', 25498, 'nom'),
    c('dehors', 5475, 'nom'),
    c('une pause', 27339, 'nom'),
    c('un jeu vidéo', 21945, 'nom'),
    c('la tablette', 28099, 'nom'),   /* 9165 dessine un ordinateur portable */
    c("l'ordinateur", 2487, 'nom'),
    c('un livre', 2450, 'nom'),
    c('dessiner', 5506, 'verbe'),
    c('peindre', 2348, 'verbe'),
    c('des jeux', 9810, 'nom'),
    c('un puzzle', 2540, 'nom'),
    c('le ballon', 2269, 'nom'),
    c('le vélo', 2277, 'nom'),
    c('le trampoline', 23891, 'nom'),
    c('construire', 2713, 'verbe'),
    c('danser', 2652, 'verbe'),
    c('chanter', 2315, 'verbe'),
    c('du sport', 7010, 'nom'),
    c('une promenade', 35111, 'nom'),
    c('cuisiner', 2342, 'verbe'),
    c('un film', 9183, 'nom'),
    c('le travail', 16087, 'nom')
  ];

  var LIEUX = [
    c('dehors', 5475, 'nom'),
    c('à la maison', 2317, 'nom'),
    c('aux toilettes', 2430, 'nom'),
    c('en classe', 5913, 'nom'),
    c('dans la cour', 8681, 'nom'),
    c('à la cantine', 9824, 'nom'),
    c("à l'atelier", 6225, 'nom'),
    c("à l'école", 3082, 'nom'),
    c('dans ma chambre', 5988, 'nom'),
    c('à la salle de bain', 6930, 'nom'),
    c('à la cuisine', 5965, 'nom'),
    c("à l'infirmerie", 9918, 'nom'),
    c('au jardin', 2434, 'nom'),
    c('à la piscine', 3142, 'nom'),
    c('au magasin', 9116, 'nom'),
    c('en voiture', 2339, 'nom'),
    c('en bus', 38090, 'nom'),
    c("en ascenseur", 2260, 'nom')
  ];

  var SOCIAL = [
    c('bonjour', 6009, 'outil'),
    c('au revoir', 5896, 'outil'),
    c('merci', 8128, 'outil'),
    c("s'il te plaît", 38907, 'outil'),
    c('ça va ?', 13630, 'outil'),
    c('pardon', 11625, 'outil'),
    c("d'accord", 5397, 'outil'),
    c('je ne sais pas', 7180, 'outil'),
    c("c'est mon tour", 7158, 'outil'),
    c('attends', 8109, 'outil'),
    c('viens', 11708, 'verbe'),
    c('regarde', 2474, 'verbe'),
    c('écoute', 2381, 'verbe'),
    c('parler', 3345, 'verbe'),
    c('bravo', 4563, 'outil'),
    c('un bisou', 11527, 'nom'),
    c('un câlin', 27407, 'nom'),
    c('aide-moi', 4570, 'outil')
  ];

  var HABILLER = [
    c("s'habiller", 2781, 'verbe'),
    c('se déshabiller', 11232, 'verbe'),
    c('aide-moi', 4570, 'outil'),
    c('mon manteau', 2242, 'nom'),
    c('mes chaussures', 2622, 'nom'),
    c('mon pantalon', 2565, 'nom'),
    c('mon pull', 2436, 'nom'),
    c('mon tee-shirt', 2309, 'nom'),
    c('mes chaussettes', 2298, 'nom'),
    c('ma culotte', 2289, 'nom'),
    c('mon bonnet', 2412, 'nom'),
    c('mon écharpe', 2290, 'nom'),
    c('mes gants', 2415, 'nom'),
    c('une robe', 2613, 'nom'),
    c('mon pyjama', 2522, 'nom')
  ];

  var QUAND = [
    c('maintenant', 13026, 'nom'),
    c('attends', 8109, 'outil'),
    c('après', 7818, 'nom'),
    c('avant', 13028, 'nom'),
    c("aujourd'hui", 7131, 'nom'),
    c('demain', 7152, 'nom'),
    c('hier', 6926, 'nom'),
    c('le matin', 25704, 'nom'),
    c('le midi', 29468, 'nom'),
    c('la nuit', 7181, 'nom'),
    c('plus tard', 13080, 'nom'),
    c('le week-end', 27329, 'nom'),
    c('le petit déjeuner', 4626, 'nom'),
    c('le déjeuner', 4609, 'nom'),
    c('le goûter', 4694, 'nom'),
    c('le dîner', 4592, 'nom'),
    c('fini', 5358, 'outil')
  ];

  var PERSONNES = [
    c('je', 2617, 'personne'),
    c('tu', 2608, 'personne'),
    c('maman', 2458, 'personne'),
    c('papa', 2497, 'personne'),
    c('un adulte', 6886, 'personne'),
    c('des copains', 2255, 'personne'),
    c('mon frère', 2423, 'personne'),
    c('ma sœur', 2422, 'personne'),
    c("l'enseignant", 2457, 'personne'),
    c('le docteur', 2467, 'personne'),
    c("l'infirmière", 2375, 'personne'),
    c('une fille', 2484, 'personne'),
    c('un garçon', 2485, 'personne'),
    c('un monsieur', 4744, 'personne'),
    c('une dame', 4745, 'personne')
  ];

  var QUESTIONS = [
    c('quoi ?', 22620, 'question'),
    c('qui ?', 9853, 'question'),
    c('où ?', 7764, 'question'),
    c('quand ?', 22621, 'question'),
    c('pourquoi ?', 24763, 'question'),
    c('comment ?', 22619, 'question'),
    c('combien ?', 7073, 'question')
  ];

  /* Partagé par « j'aime » et « j'aime pas » : ce sont les mêmes choses
     qu'on apprécie ou qu'on refuse. Dire ce qu'on n'aime pas compte
     autant que dire ce qu'on aime. */
  var AIMER = [
    c('manger', 2349, 'verbe', REPAS),
    c('jouer', 2439, 'verbe', ACTIVITES),
    c('la musique', 24795, 'nom'),
    c('la télé', 25498, 'nom'),
    c('dehors', 5475, 'nom'),
    c('des copains', 2255, 'personne'),
    c('un câlin', 27407, 'nom'),
    c('du sport', 7010, 'nom'),
    c('une promenade', 35111, 'nom'),
    c('un livre', 2450, 'nom'),
    c("l'école", 3082, 'nom'),
    c('le travail', 16087, 'nom'),
    c('le bruit', 36165, 'nom'),
    c('autre chose', 17054, 'outil')
  ];

  var JE_VEUX = [
    c('manger', 2349, 'verbe', REPAS),
    c('boire', 2276, 'verbe', BOISSONS),
    c('aller aux toilettes', 2430, 'nom', TOILETTES),
    c('jouer', 2439, 'verbe', ACTIVITES),
    c('aller', 2432, 'verbe', LIEUX),
    c('une pause', 27339, 'nom'),
    c('la musique', 24795, 'nom'),
    c('la télé', 25498, 'nom'),
    c('dormir', 2369, 'verbe'),
    c('sortir', 2806, 'verbe'),
    c("c'est mon tour", 7158, 'outil'),
    c('arrêter', 7195, 'outil'),
    c('ranger', 2872, 'action'),
    c('autre chose', 17054, 'outil')
  ];

  /* ---------- Les mots de base ----------

     Une page unique, sans aucune navigation : tout est à un appui.
     C'est le palier qui manquait entre la barre du bas (6 mots) et
     l'arborescence (216 mots) — celui des personnes qui ne parcourent
     pas encore une arborescence, ou qui n'en ont pas la disponibilité
     à cet instant.

     36 mots, adaptés de l'Universal Core (Center for Literacy and
     Disability Studies, UNC Chapel Hill). Ce n'est PAS une traduction
     mot à mot : « in », « on », « up », « some », « it » n'ont pas
     d'équivalent utile en CAA française. On garde le principe —
     des mots qui se combinent et qui servent dans tous les contextes.

     Ne pas gonfler cette planche. Sa valeur tient à ce qu'elle tient
     sur un écran. Chaque ajout se paie sur tous les autres mots. */
  var BASE = [
    c('je', 2617, 'personne'),
    c('veux', 5441, 'verbe'),
    c('aime', 2418, 'verbe'),
    c("aime pas", 37825, 'verbe'),
    c('oui', 5583, 'oui'),
    c('non', 5525, 'non'),
    c('encore', 37163, 'outil'),
    c('fini', 5358, 'outil'),
    c('aide-moi', 4570, 'outil'),
    c('attends', 8109, 'outil'),
    c('stop', 8289, 'outil'),
    c('tu', 2608, 'personne'),
    c('ça', 7091, 'outil'),
    c('ici', 5382, 'nom'),
    c('tout', 5596, 'outil'),
    c('autre chose', 17054, 'outil'),
    c('aller', 2432, 'verbe'),
    c('faire', 6190, 'verbe'),
    c('manger', 2349, 'verbe'),
    c('boire', 2276, 'verbe'),
    c('jouer', 2439, 'verbe'),
    c('donner', 17038, 'verbe'),
    c('ouvrir', 6875, 'verbe'),
    c('regarde', 2474, 'verbe'),
    c('écoute', 2381, 'verbe'),
    c('parler', 3345, 'verbe'),
    c('je peux', 11750, 'verbe'),
    c('mon tour', 7158, 'outil'),
    c('je sais pas', 7180, 'outil'),
    c('bon', 32340, 'nom'),
    c('mal', 5504, 'nom'),
    c('content', 3245, 'nom'),
    c('quoi ?', 22620, 'question'),
    c('où ?', 7764, 'question'),
    c('qui ?', 9853, 'question'),
    c('pourquoi ?', 24763, 'question')
  ];

  /* ---------- Écran d'accueil ---------- */

  var ACCUEIL = [
    dense('les mots de base', 6222, 'nom', BASE),
    c('je veux', 5441, 'verbe', JE_VEUX),
    c("j'aime", 2418, 'verbe', AIMER),
    c("j'aime pas", 37825, 'verbe', AIMER),
    c('je me sens', 12359, 'verbe', SENTIMENTS),
    c('manger', 2349, 'verbe', REPAS),
    c('aux toilettes', 2430, 'nom', TOILETTES),
    perso('mes images', 30012),
    c('jouer', 2439, 'verbe', ACTIVITES),
    c("j'ai mal", 30620, 'nom', MAL),
    c('aller', 2432, 'verbe', LIEUX),
    c('bonjour', 6009, 'outil', SOCIAL),
    c("s'habiller", 2781, 'verbe', HABILLER),
    cat('quand', 22621, 'question', QUAND),
    cat('autour de moi', 36165, 'nom', AUTOUR),
    cat('les gens', 7116, 'personne', PERSONNES),
    cat('les questions', 22620, 'question', QUESTIONS)
  ];

  /* ---------- Noyau : toujours sous le pouce ---------- */

  /* Ces six mots sont exactement ceux de la planche réduite de l'IME
     (encore / attends / fini / oui / aide-moi / non). Ce sont des mots
     de régulation : ils servent à tout moment, quelle que soit la
     planche ouverte. C'est pour ça qu'ils ne bougent jamais.
     Pas de bouton Retour ici : on revient par la maison ou par le fil
     d'Ariane, en haut. La barre du bas reste du vocabulaire. */
  var NOYAU = [
    c('oui', 5583, 'oui'),
    c('non', 5525, 'non'),
    c('encore', 37163, 'outil'),
    c('attends', 8109, 'outil'),
    c('fini', 5358, 'outil'),
    c('aide-moi', 4570, 'outil')
  ];

  global.Tableaux = {
    accueil: { titre: 'Accueil', cases: ACCUEIL },
    noyau: NOYAU
  };
})(window);
