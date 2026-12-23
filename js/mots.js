/* mots.js — du mot écrit au bon pictogramme.

   C'est la tête du clavier : on lui donne des lettres, il rend le dessin.
   Aucune requête réseau ici. Tout se cherche dans l'appareil, dans cet ordre :
     1. « mes images »      ce que la personne a ajouté, photos comprises ;
     2. les planches        le même mot garde donc le même dessin partout ;
     3. js/mots-fr.js       les 15 000 mots français d'ARASAAC.

   Trois choses rendent la recherche utilisable par quelqu'un qui écrit
   comme il parle :
     - les accents ne comptent pas (« ecole » trouve « école ») ;
     - un mot accordé ou conjugué retrouve son dessin (« mange », « pommes ») ;
     - une faute d'une lettre n'empêche pas de proposer (« maizon »).

   Le mot dit reste celui qu'on a écrit : « je mange », pas « je manger ». */
(function (global) {
  'use strict';

  /* ---------- Comparer sans accents ni majuscules ---------- */

  function norme(s) {
    return String(s || '').toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’‘`]/g, "'").replace(/-/g, ' ')
      .replace(/[?!.,;:…]/g, '')
      .replace(/\s+/g, ' ').trim();
  }

  function liste(s) { return s.split(' '); }
  function ensemble(s) { return new Set(liste(s)); }

  /* ---------- Les petits mots ----------
     ARASAAC a un dessin pour presque tout, et c'est là qu'il trompe : « ne »
     y est une boussole (nord-est), « pas » une empreinte de pied, « la » une
     femme. Ceux-ci sont donc fixés à la main, après avoir regardé chaque
     dessin. Zéro veut dire : on écrit le mot, sans dessin. */
  var PETITS = {};
  function petits(type, s) {
    s.split(',').forEach(function (x) {
      var p = x.trim().split(':');
      liste(p[0]).forEach(function (m) {
        PETITS[norme(m)] = { mot: m, type: type, picto: Number(p[1]) || null };
      });
    });
  }
  petits('outil', "le la les l' un une des du de d' au aux en y ce cet cette ces c' ne n' se s' me m' te t' que qu' dont:0,"
    + 'chez alors donc déjà aussi ça:0,'
    + 'à:7041,et:11399,ou:11317,mais:11377,si:28359,avec:7064,sans:7813,dans:7034,'
    + 'sur:7814,sous:7047,pour:7194,par:7212,pas:5526,plus:5508,'
    + 'mon ma:12264,mes:12266,ton ta:12281,tes:12283,son sa:12272,ses:12276,'
    + 'notre nos:12268,votre vos:12285,leur leurs:12274');
  petits('personne', "je j' moi:2617,tu toi:2608,il lui:6480,elle:7028,on nous:7185,vous:7306,ils eux:7032,elles:7030");
  delete PETITS['ca'];                       // « ça » a son dessin dans les planches

  /* Les articles n'ont pas d'équivalent utile dans une traduction mot à mot :
     « je mange une pomme » se dit mieux « I eat apple » que « I eat une apple ». */
  var MUETS = ensemble("le la les l' un une des du de d' au aux en y ce cet cette ces c' ne n' se s' me m' te t' que qu'");

  var SUJETS = ensemble("je j' tu il elle on nous vous ils elles ne n' me m' te t' se s' y qui ca ce c'");
  var ARTICLES = ensemble("le la les l' un une des du de d' au aux");
  var DEVANT_NOM = ensemble("le la les l' un une des du au aux mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces");
  var REFLECHIS = ensemble("me m' te t' se s'");

  // « se laver » n'existe pas chez ARASAAC, et « laver » y passe la serpillière.
  var SOI = { laver: 26803 };

  /* ---------- Les mots de tous les jours qu'ARASAAC ne connaît pas ----------
     À gauche ce qu'on écrit, à droite le mot dont on prend le dessin. Le mot
     écrit reste celui qui est dit. */
  var AUTREMENT = {};
  ('copain pote:ami;copine:amie;ordi:ordinateur;tel:téléphone;frigo:réfrigérateur;ciné:cinéma;resto:restaurant'
    + ';kiné:kinésithérapeute;éduc éducateur:éducatrice;prof maître:enseignant;maîtresse:enseignante'
    + ';récré:récréation;wc:toilettes;stp svp:s\'il te plaît;ouais ok:oui;nan:non;bisous:bisou;câlins:câlin'
    + ';papy:papi;mamy:mamie;aprem:après-midi;croire crois croit:penser;tonton:oncle;tata:tante;tram:tramway'
    + ';bobo:blessure;doudou:nounours;dangereux:danger;vidéo vidéos:film;ensemble:tous ensemble;melon:melon jaune'
    + ';promener:se promener;bonsoir:bon soir;soir:nuit;orage orages:avoir un orage;dodo:dormir;télé:télévision'
    + ';pleut:pleuvoir;neige:neiger;odeur odeurs:sentir;envie:avoir envie'
  ).split(';').forEach(function (l) {
    var p = l.split(':');
    liste(p[0]).forEach(function (m) { AUTREMENT[norme(m)] = { mot: m, vers: norme(p[1]) }; });
  });

  /* ---------- Les verbes qui changent de tête ---------- */

  var VERBES = 'être:suis es est sommes êtes sont étais était étions étiez étaient sera serai seras serez seront serais serait été'
    + ';avoir:ai as a avons avez ont avais avait avaient aura aurai auras aurez auront aurais aurait eu'
    + ';aller:vais vas va allons allez vont irai iras ira irons irez iront'
    + ';vouloir:veux veut voulons voulez veulent voulais voulait voudrais voudrait voulu'
    + ';pouvoir:peux peut pouvons pouvez peuvent pouvais pouvait pourrai pourra pourrais pourrait pu'
    + ';faire:fais fait faisons faites font faisais faisait ferai fera feras ferons ferez feront ferais ferait'
    + ';devoir:dois doit devons devez doivent devais devait devrai devra devrais devrait faut fallait faudra faudrait'
    + ';savoir:sais sait savons savez savent savais savait saura saurai su'
    + ';voir:vois voit voyons voyez voient voyais voyait verrai verra verras vu vue vus'
    + ';venir:viens vient venons venez viennent venais venait viendrai viendra venu venue venus'
    + ';prendre:prends prend prenons prenez prennent prenais prenait prendrai prendra pris prise'
    + ';apprendre:apprends apprend apprennent appris'
    + ';comprendre:comprends comprend comprenez comprennent compris'
    + ';mettre:mets met mettons mettez mettent mettais mettait mettrai mettra mis mise'
    + ';dire:dis dit disons dites disent disais disait dirai dira'
    + ';lire:lis lit lisons lisez lisent lisais lisait lirai lu'
    + ';écrire:écris écrit écrivons écrivez écrivent écrivais écrivait'
    + ';boire:bois boit buvons buvez boivent buvais buvait boirai bu'
    + ';dormir:dors dort dormons dormez dorment dormais dormait dormirai dormi'
    + ';partir:pars part partons partez partent partais partait partirai parti partie partis'
    + ';sortir:sors sort sortons sortez sortent sortais sortait sortirai sorti sortie sortis'
    + ';sentir:sens sent sentons sentez sentent sentais sentait senti'
    + ';tenir:tiens tient tenons tenez tiennent tenu'
    + ';courir:cours court courons courez courent courais courait couru'
    + ';ouvrir:ouvre ouvres ouvrons ouvrez ouvrent ouvert ouverte'
    + ';perdre:perds perd perdu perdue'
    + ';attendre:attends attend attendu'
    + ';entendre:entends entend entendu'
    + ';descendre:descends descend descendu'
    + ';connaître:connais connaît connaissons connaissez connaissent connu'
    + ';recevoir:reçois reçoit reçu'
    + ';rire:ris rit rions rient ri'
    + ';vivre:vis vit vivons vivez vivent vécu'
    + ';mourir:meurs meurt meurent mort morte'
    + ';conduire:conduis conduit conduisent'
    + ";s'asseoir:assieds assied assis assise asseyez";

  /* Ceux-là sont aussi des noms (le bois, le lit, une part…). On ne les prend
     comme verbes que derrière « je », « tu », « il »… */
  var AUSSI_NOMS = ensemble('bois lit lis cours court part sort sens ete mort morte vis vit prise mise as sortie sorties fait ris su bu lu');

  var CONJUGUES = {};
  VERBES.split(';').forEach(function (l) {
    var p = l.split(':');
    liste(p[1]).forEach(function (f) {
      CONJUGUES[norme(f)] = { forme: f, verbe: norme(p[0]) };
    });
  });

  function estAuxiliaire(n) {
    var c = CONJUGUES[n];
    return !!c && (c.verbe === 'etre' || c.verbe === 'avoir');
  }

  /* ---------- L'index ---------- */

  var COULEUR = { 1: 'nom', 2: 'nom', 3: 'verbe', 4: 'nom', 5: 'outil', 6: 'outil' };

  var index = new Map();       // mot sans accents → [entrées]
  var ordre = [];              // les mêmes, du plus courant au moins courant
  var persos = [];
  var charge = false;

  function ranger(e, enTete) {
    e.n = norme(e.mot);
    if (!e.n) return;
    var l = index.get(e.n);
    if (!l) index.set(e.n, [e]); else l.push(e);
    if (enTete !== false) ordre.push(e);
  }

  /* « la tête » doit aussi répondre à « tête », « à l'école » à « école ». */
  var DEBUT = /^(?:(?:à|dans|en|au|aux|le|la|les|un|une|des|du|de|mon|ma|mes) )*(?:l')?/i;

  function lirePlanches() {
    var faites = [], vus = {};
    (function lire(cases) {
      if (!cases || faites.indexOf(cases) >= 0) return;
      faites.push(cases);
      cases.forEach(function (d) {
        if (!d.categorie && d.picto && !vus[d.mot + d.picto]) {
          vus[d.mot + d.picto] = 1;
          ranger({ mot: d.mot, type: d.type, pictos: [d.picto], planche: true });
          var court = d.mot.replace(DEBUT, '');
          if (court && court !== d.mot && (d.type === 'nom' || d.type === 'personne')) {
            ranger({ mot: court, type: d.type, pictos: [d.picto], planche: true });
          }
        }
        lire(d.suite);
      });
    })(Tableaux.noyau.concat(Tableaux.accueil.cases));
  }

  function lireDictionnaire(texte) {
    texte.split('\n').forEach(function (l) {
      var p = l.split('|');
      if (p.length < 3) return;
      var nature = Number(p[1][0]);
      var e = {
        mot: p[0], nature: nature, type: COULEUR[nature] || 'nom',
        pictos: p[2].split(',').map(Number), exact: p[1].length > 1
      };
      ranger(e);
      if (p[3]) {                                    // pluriel irrégulier : chevaux, yeux
        ranger({ mot: p[3], nature: nature, type: e.type, pictos: e.pictos, exact: e.exact }, false);
      }
    });
  }

  lirePlanches();

  /* « mes images » change en cours d'usage : on la relit à chaque recherche. */
  function lirePersos() {
    persos = Perso.liste().map(function (it) {
      return {
        mot: it.mot, n: norme(it.mot), court: norme(it.mot.replace(DEBUT, '')),
        type: it.photo ? 'personne' : 'nom', pictos: [it.picto], src: it.src
      };
    });
  }

  function exacts(n) {
    var l = persos.filter(function (e) { return e.n === n || e.court === n; });
    return l.concat(index.get(n) || []);
  }

  /* ---------- Retrouver le mot de départ ---------- */

  function commun(a, b) {
    var i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return i;
  }

  /* Rend ses accents au mot écrit, d'après le mot trouvé : « fatiguee » →
     « fatiguée », « ecoute » → « écoute ». La voix en a besoin. */
  function accentuer(n, e, participe) {
    if (e.n.length !== e.mot.length) return n;       // œ : on ne s'y risque pas
    var k = commun(n, e.n);
    var debut = e.mot.slice(0, k), fin = n.slice(k);
    if (e.type === 'verbe' && /er$/.test(e.n)) {
      debut = e.mot.slice(0, e.n.length - 2);
      fin = n.slice(debut.length);
      if (participe && /^e(e?s?)$/.test(fin)) return debut + 'é' + fin.slice(1);
      // préférer → préfère, acheter → achète
      if (/^(e|es|ent)$/.test(fin)) debut = debut.replace(/[eé]([^aeiouyéè])$/, 'è$1');
    }
    return debut + fin;
  }

  var FINS_ER = ensemble('e es ons ez ent ais ait ions iez aient ai as a ee ees ant erai eras era erons erez eront erais erait');

  /* Tous les mots de base possibles pour une forme écrite. */
  function bases(n) {
    var out = [], vus = {};
    function essai(b, filtre) {
      if (!b || b === n || vus[b + filtre]) return;
      vus[b + filtre] = 1;
      var l = exacts(b);
      if (filtre === 'verbe' && !l.length) {         // « se promener » n'existe qu'avec « se »
        l = exacts('se ' + b).concat(exacts("s'" + b)).map(function (e) {
          return { mot: e.mot.replace(/^(se |s')/, ''), n: b, type: e.type, pictos: e.pictos, planche: e.planche };
        });
      }
      l.forEach(function (e) {
        var bon = filtre === 'verbe' ? e.type === 'verbe'
          : e.type !== 'verbe' && !(e.planche && e.type === 'outil');
        if (bon) out.push(e);
      });
    }

    // pluriels et féminins
    if (n.length > 3) {
      if (/aux$/.test(n)) essai(n.slice(0, -2) + 'l', 'nom');
      if (/[sx]$/.test(n)) essai(n.slice(0, -1), 'nom');
      var s = n.replace(/s$/, '');
      if (/e$/.test(s)) {
        essai(s.slice(0, -1), 'nom');
        if (/(.)\1e$/.test(s)) essai(s.slice(0, -2), 'nom');            // bonne → bon
        if (/euse$/.test(s)) { essai(s.slice(0, -2) + 'x', 'nom'); essai(s.slice(0, -2) + 'r', 'nom'); }
        if (/ive$/.test(s)) essai(s.slice(0, -2) + 'f', 'nom');
        if (/che$/.test(s)) essai(s.slice(0, -2), 'nom');               // blanche → blanc
        if (/trice$/.test(s)) essai(s.slice(0, -4) + 'eur', 'nom');
      }
      if (/teur$/.test(s)) essai(s.slice(0, -3) + 'rice', 'nom');
      if (/(eu|ie)[rn]$/.test(s)) { essai(s.slice(0, -1) + 'se', 'nom'); essai(s + 'ne', 'nom'); }
      if (!/s$/.test(n)) essai(n + 's', 'nom');                         // pâte → pâtes
    }

    // verbes réguliers
    for (var k = 1; k <= 5 && k < n.length - 1; k++) {
      if (!FINS_ER.has(n.slice(-k))) continue;
      var racine = n.slice(0, -k);
      essai(racine + 'er', 'verbe');
      essai(racine.replace(/e$/, '') + 'er', 'verbe');                  // mangeons → manger
      essai(racine.replace(/i$/, 'y') + 'er', 'verbe');                 // essuie → essuyer
      essai(racine.replace(/(.)\1$/, '$1') + 'er', 'verbe');            // appelle → appeler
    }
    if (n.length > 3) {
      essai(n.replace(/(is|it|i|ie|issons|issez|issent|issais|issait|irai|ira)$/, '') + 'ir', 'verbe');
      essai(n.replace(/(ds|d|dons|dez|dent|du|due)$/, 'd') + 're', 'verbe');
    }
    return out;
  }

  /* ---------- Fautes de frappe ---------- */

  function ecart(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], mini = i;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
        if (prev2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
        if (cur[j] < mini) mini = cur[j];
      }
      if (mini > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }

  /* Écrire comme on entend : « kado », « bato », « musike ». On réduit les deux
     mots à leur son, à peu près, et on compare. */
  function son(n) {
    return n.replace(/[ ']/g, '')
      .replace(/ph/g, 'f').replace(/eau|au/g, 'o').replace(/qu|q/g, 'k')
      .replace(/ch/g, '#').replace(/sc(?=[ei])/g, 's').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
      .replace(/ge(?=[ao])/g, 'j').replace(/g(?=[eiy])/g, 'j')
      .replace(/h/g, '').replace(/y/g, 'i').replace(/z/g, 's').replace(/x$/, '')
      .replace(/(ai|ei)(?!n)/g, 'e').replace(/(ain|ein|im|ym|in)(?![aeiou])/g, 'in')
      .replace(/(am|an|em|en)(?![aeioumn])/g, 'an').replace(/om(?=[pb])/g, 'on')
      .replace(/(.)\1+/g, '$1').replace(/(.{3})er$/, '$1').replace(/[esdtpx]+$/, '');
  }

  function memeSon(n) {
    var s = son(n), out = [];
    if (s.length < 2) return out;
    for (var i = 0; i < ordre.length && out.length < 3; i++) {
      var e = ordre[i];
      if (e.exact || e.n === n) continue;
      if (e.s === undefined) e.s = e.n.split(' ').length > 2 ? '' : son(e.n);
      if (e.s === s) out.push(e);
    }
    return out;
  }

  function proches(n) {
    if (n.length < 4) return [];
    var max = n.length > 6 ? 2 : 1, out = [];
    for (var i = 0; i < ordre.length && out.length < 40; i++) {
      var e = ordre[i];
      if (e.exact || e.n.length < 3 || e.n.indexOf(' ') >= 0) continue;
      var d = ecart(n, e.n, max);
      if (d <= max) out.push({ e: e, d: d, i: i });
    }
    return out.sort(function (a, b) { return a.d - b.d || a.i - b.i; }).map(function (x) { return x.e; });
  }

  /* ---------- La recherche ---------- */

  var ELISION = /^(l|d|j|m|t|s|n|c|qu|jusqu)'(.+)$/;

  function resultat(e, rang, affiche, extra) {
    var r = {
      mot: affiche || e.mot, type: e.type,
      picto: e.pictos[rang || 0] || null, src: e.src || null
    };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    return r;
  }

  /* Faut-il réunir des mots déjà posés en un seul dessin ? Oui pour « pomme de
     terre » ou « au revoir », qui ne veulent rien dire mot à mot. Non pour
     « je veux » ou « la porte » : un mot, un dessin, comme sur les planches.
     Non plus pour les actions d'ARASAAC (« manger une pomme ») : on verrait
     trois mots posés disparaître d'un coup. */
  function reunir(debut, e) {
    if (SUJETS.has(debut)) return false;
    if (SUJETS.has(debut.split(' ')[0]) && !e.planche) return false;
    if (ARTICLES.has(debut)) return e.type === 'outil';
    return !!(e.src || e.planche || e.nature !== 3);
  }

  /* `brut`  : ce qui est écrit en ce moment.
     `avant` : les mots déjà posés, du plus ancien au plus récent :
               [{mot, type, tape}]. Ils départagent « la porte » de
               « elle porte », et servent à reconnaître « pomme de terre ».

     Rend { principal, autres }. `principal` est exactement ce que la barre
     d'espace va poser ; `autres` est à toucher du doigt. */
  function chercher(brut, avant) {
    var texte = String(brut || '').trim();
    var n = norme(texte);
    if (!n) return null;
    avant = avant || [];
    lirePersos();

    var accents = /[^\x00-\x7f’]/.test(texte);
    var dernier = avant[avant.length - 1];
    var prec = dernier ? norme(dernier.mot) : '';
    var prefixe = '';
    var entier = n;

    // « l'école », « j'écoute » : on cherche d'abord tel quel, puis sans l'élision
    var el = n.match(ELISION);
    if (el && !exacts(n).length && el[2]) {
      prefixe = el[1] + "'";
      n = el[2];
      prec = prefixe;
      texte = texte.replace(/^[^'’]*['’]/, '');
    }

    var mots = prec.split(' ');
    var tete = mots[mots.length - 1];
    var apresNom = DEVANT_NOM.has(tete);
    var apresAux = estAuxiliaire(tete) || /^j'ai$|^c'est$/.test(tete);
    var apresSujet = SUJETS.has(tete) || apresAux
      || (!!dernier && !prefixe && !apresNom &&
        (dernier.type === 'personne' || (!dernier.picto && !dernier.src && !dernier.muet)));   // un prénom

    var trouves = [];
    function noter(e, affiche, poids) { trouves.push({ e: e, affiche: affiche, p: poids, i: trouves.length }); }

    // 1. le mot tel quel
    exacts(n).forEach(function (e) {
      var p = 10;
      if (e.src) p = 0;
      else if (e.planche) p = 5;
      if (apresNom && e.nature === 4) p += 1;                          // « une orange » : le fruit
      if (apresSujet && e.type !== 'verbe' && e.type !== 'outil') p += 20;
      if (apresAux && (e.nature === 4 || (e.planche && e.type === 'nom'))) p = 4;
      if (apresNom && e.type === 'verbe') p += 12;
      // « sale » avant « salé » : à accents différents, mots différents
      p += e.mot.toLowerCase() === texte.toLowerCase() ? -2 : accents ? 4 : 3;
      noter(e, null, p);
    });

    // 2. un verbe irrégulier conjugué
    var c = CONJUGUES[n];
    if (c && !apresNom) {
      exacts(c.verbe).filter(function (e) { return e.type === 'verbe'; }).forEach(function (e) {
        noter(e, c.forme, AUSSI_NOMS.has(n) && !apresSujet ? 26 : 1);
      });
    }

    // 3. un mot accordé ou un verbe régulier conjugué
    var a = AUTREMENT[n];
    if (a) exacts(a.vers).forEach(function (e) { noter(e, a.mot, 6); });

    bases(n).forEach(function (e) {
      var verbe = e.type === 'verbe';
      if (verbe && REFLECHIS.has(tete)) {
        // « je me lave » : se laver n'est pas laver le sol
        if (SOI[e.n]) noter({ mot: e.mot, n: e.n, type: 'verbe', pictos: [SOI[e.n]] }, accentuer(n, e, false), 1);
        exacts('se ' + e.n).concat(exacts("s'" + e.n)).forEach(function (r) {
          noter(r, accentuer(n, e, false), r.planche ? 2 : 3);
        });
      }
      if (!verbe && e.planche && !apresSujet) { noter(e, accents ? texte.toLowerCase() : accentuer(n, e, false), 8); return; }
      var affiche = accents ? texte.toLowerCase() : accentuer(n, e, apresAux);
      noter(e, affiche,
        (verbe ? (apresSujet ? 7 : apresNom ? 40 : 22)
          : apresAux && e.nature === 4 ? 9 : apresSujet && !apresAux ? 30 : 15)
        - (affiche === texte ? 4 : 0));
    });

    trouves.sort(function (a, b) { return a.p - b.p || a.i - b.i; });

    var ecrit = prefixe + texte;             // un prénom garde sa majuscule
    var principal = null, autres = [], vus = {};

    function pousser(r) {
      var cle = (r.picto || r.src) + (r.remplace ? 'r' : '');
      if (!(r.picto || r.src) || vus[cle]) return;
      vus[cle] = 1;
      autres.push(r);
    }

    // 4. une expression commencée avec les mots d'avant : « pomme de » + « terre »
    var compose = null, debuts = [];
    for (var k = Math.min(3, avant.length); k > 0; k--) {
      var suite = avant.slice(-k);
      if (suite.every(function (m) { return m.tape; })) {
        debuts.push({ k: k, texte: suite.map(function (m) { return norme(m.mot); }).join(' ') });
      }
    }
    debuts.forEach(function (d) {
      if (compose) return;
      var tout = d.texte + ' ' + entier;
      var bon = function (e) { return reunir(d.texte, e); };
      var expr = exacts(tout).filter(bon)[0];
      if (expr) { compose = resultat(expr, 0, null, { remplace: d.k }); return; }
      // « pommes de terre », « petits pains »
      var seul = tout.replace(/([^ ]{3,})[sx](?= |$)/g, '$1');
      expr = seul !== tout && exacts(seul).filter(bon)[0];
      if (expr) {
        compose = resultat(expr, 0, avant.slice(-d.k).map(function (m) { return m.mot; }).join(' ') + ' ' + ecrit, { remplace: d.k });
      }
    });

    var petit = PETITS[n];
    if (petit && accents && norme(petit.mot) === n && petit.mot !== texte.toLowerCase()) petit = null;   // là, où
    if (n === 'ou' && !avant.length) petit = null;                                  // « où est maman »
    var muet = !!petit && (MUETS.has(n) || MUETS.has(n + "'"));
    if (petit && !(trouves[0] && (trouves[0].e.src || (c && trouves[0].p <= 1 && apresSujet)))) {
      principal = { mot: prefixe + petit.mot, type: petit.type, picto: petit.picto, src: null };
      if (muet) principal.muet = true;
    } else if (trouves.length) {
      var t = trouves[0];
      principal = resultat(t.e, 0, prefixe + (t.affiche || t.e.mot));
      // ce qui est écrit prime sur l'étiquette quand ce n'est qu'une question d'article
      if (norme(principal.mot) !== entier) principal.mot = ecrit;
      principal.mot = principal.mot.replace(/ \?$/, '');         // « où ? » au milieu d'une phrase
    } else {
      principal = { mot: ecrit, type: 'nom', picto: null, src: null };
    }

    if (compose) {
      if (principal.picto || principal.src) pousser(principal);
      principal = compose;
      vus = {};
      vus[(compose.picto || compose.src) + 'r'] = 1;
      autres.forEach(function (r) { vus[(r.picto || r.src) + ''] = 1; });
    } else if (principal.picto || principal.src) {
      vus[(principal.picto || principal.src) + ''] = 1;
    }

    // « il est la » s'écrit souvent sans accent : là est proposé en premier
    if (muet && n === 'la' && exacts('la').length) {
      exacts('la').filter(function (e) { return e.mot === 'là'; }).forEach(function (e) { pousser(resultat(e, 0)); });
    }

    // les autres dessins du même mot : avocat le fruit, avocat le métier
    if (!muet) {
      trouves.slice(0, 6).forEach(function (t) {
        t.e.pictos.slice(0, 3).forEach(function (_, i) {
          if (autres.length < 4) pousser(resultat(t.e, i, prefixe + (t.affiche || t.e.mot)));
        });
      });
    }

    // la fin de l'expression : « pomme » → « pomme de terre »
    debuts.forEach(function (d) {
      completer(d.texte + ' ' + entier, 2, { remplace: d.k }, '', d.texte);
    });

    // le mot en cours d'écriture : « man » → manger, manteau, maman
    completer(n, 9 - autres.length, null, prefixe);

    // rien de sûr : peut-être une faute de frappe
    if (!principal.picto && !principal.src && !petit && n.length > 2) {
      var fautes = memeSon(n);
      if (autres.length < 4) fautes = fautes.concat(proches(n).slice(0, 4));
      // ce qui sonne pareil passe devant les mots qui commencent pareil, sauf
      // au tout début du mot : « man », c'est d'abord manger
      var debutsPareils = autres;
      autres = n.length < 4 ? debutsPareils.splice(0, 3) : [];
      vus = {};
      autres.forEach(function (r) { vus[(r.picto || r.src) + (r.remplace ? 'r' : '')] = 1; });
      fautes.forEach(function (e) { pousser(resultat(e, 0, prefixe + e.mot)); });
      debutsPareils.forEach(pousser);
    }

    function completer(debutMot, combien, extra, pre, debut) {
      if (debutMot.length < 2 || combien <= 0) return;
      var l = [];
      [persos, ordre].forEach(function (source) {
        for (var i = 0; i < source.length && l.length < 30; i++) {
          var e = source[i];
          if (e.exact || e.n.length <= debutMot.length || e.n.lastIndexOf(debutMot, 0) !== 0) continue;
          if (debut && !reunir(debut, e)) continue;
          l.push(e);
        }
      });
      // après « je », les actions d'abord ; après « la », les choses d'abord
      if (apresSujet || apresNom) {
        var voulu = function (e) { return (e.type === 'verbe') === (apresSujet && !apresNom) ? 0 : 1; };
        l = l.map(function (e, i) { return { e: e, r: voulu(e) * 100 + i }; })
          .sort(function (a, b) { return a.r - b.r; }).map(function (x) { return x.e; });
      }
      var fin = autres.length + combien;
      for (var j = 0; j < l.length && autres.length < fin; j++) {
        pousser(resultat(l[j], 0, (pre || '') + l[j].mot, extra));
      }
    }

    return { principal: principal, autres: autres.slice(0, 9) };
  }

  global.Mots = {
    norme: norme,
    chercher: chercher,
    pret: function () { return charge; },
    /* Appelé quand js/mots-fr.js est arrivé. */
    dictionnaire: function (texte) {
      if (charge) return;
      charge = true;
      lireDictionnaire(texte);
    }
  };
})(window);
