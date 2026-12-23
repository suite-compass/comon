/* clavier.js — écrire, et voir le pictogramme du mot qu'on écrit.

   Pourquoi un clavier à nous plutôt que celui du téléphone : celui du
   téléphone recouvre la moitié de l'écran, fait sauter la page et cacherait
   le message. Celui-ci prend la place des planches, et rien d'autre ne bouge.
   Sur ordinateur, le vrai clavier marche aussi.

   Une seule règle à connaître : **Espace pose exactement ce que montre la
   grande case**. Les autres images se touchent du doigt.

   Ce fichier s'occupe des touches et de l'affichage. Trouver le bon dessin,
   c'est le travail de mots.js. Rien de ce qu'on écrit ne quitte l'appareil :
   seule l'image du pictogramme est demandée à ARASAAC. */
(function (global) {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* Chaque rangée : une lettre par touche. « < » efface, « _ » pose le mot,
     « # » passe aux chiffres et aux accents. Un nombre après la touche dit
     combien de colonnes elle occupe. */
  var DISPOSITIONS = {
    azerty: {
      colonnes: 10,
      lettres: ["a z e r t y u i o p", "q s d f g h j k l m", "’:2 w x c v b n <:2", "#:2 _:8"],
      signes: ["1 2 3 4 5 6 7 8 9 0", "é è ê ë à â ç î ï ô", "ù û œ ñ - ? ’:2 <:2", "#:2 _:8"]
    },
    abc: {
      colonnes: 7,
      lettres: ["a b c d e f g", "h i j k l m n", "o p q r s t u", "v w x y z ’ <", "#:2 _:5"],
      signes: ["1 2 3 4 5 6 7", "8 9 0 é è ê ë", "à â ç î ï ô ù", "û œ ñ - ? ’ <", "#:2 _:5"]
    }
  };

  var hote = null;             // ce que app.js nous prête
  var ordre = 'azerty';
  var signes = false;
  var ouvert = false;
  var texte = '';
  var choix = null;            // dernier résultat de Mots.chercher
  var attente = null;
  var pause = null;
  var demande = null;          // chargement de js/mots-fr.js

  /* ---------- Les 15 000 mots, seulement quand on en a besoin ---------- */

  function chargerMots() {
    if (demande || Mots.pret()) return;
    demande = document.createElement('script');
    demande.src = $('clavier').dataset.mots;
    demande.onload = function () {
      Mots.dictionnaire(global.MotsFr || '');
      global.MotsFr = null;                    // rangé dans l'index : on libère
      $('note-clavier').hidden = true;
      if (ouvert) montrer();
    };
    demande.onerror = function () {
      demande.remove();
      demande = null;                          // on retentera à la prochaine ouverture
      $('note-clavier').textContent = 'La liste des mots n’a pas pu être chargée. Les mots des planches marchent quand même.';
      $('note-clavier').hidden = false;
    };
    document.head.appendChild(demande);
  }

  /* ---------- Affichage ---------- */

  function image(r, plusTard) {
    if (!r.src && !r.picto) return null;
    var img = document.createElement('img');
    var adresse = r.src || Arasaac.imageUrl(r.picto);
    if (plusTard) img.dataset.src = adresse; else img.src = adresse;
    img.alt = '';
    img.decoding = 'async';
    img.addEventListener('error', function () { img.style.display = 'none'; });
    return img;
  }

  /* La grande image part tout de suite, les autres seulement quand on marque
     une pause. Sinon, en écrivant « tracteur », on demanderait à ARASAAC une
     cinquantaine d'images inutiles, et la bonne arriverait la dernière. */
  function chargerAutres() {
    clearTimeout(pause);
    pause = setTimeout(function () {
      $('autres').querySelectorAll('img[data-src]').forEach(function (i) {
        i.src = i.dataset.src;
        i.removeAttribute('data-src');
      });
    }, 260);
  }

  function remplir(b, r, plusTard) {
    b.dataset.type = r.type;
    if (r.picto) b.dataset.picto = r.picto; else delete b.dataset.picto;
    b.replaceChildren();
    var img = image(r, plusTard);
    if (img) b.appendChild(img);
    var mot = document.createElement('span');
    mot.className = 'mot';
    mot.textContent = r.mot;
    var trad = document.createElement('span');
    trad.className = 'mot-trad';
    trad.hidden = true;
    b.append(mot, trad);
  }

  function calculer() {
    choix = Mots.chercher(texte, hote.phrase());
  }

  function montrer() {
    clearTimeout(attente);
    calculer();
    var grande = $('ecrit');
    var zone = $('autres');
    $('aide-clavier').hidden = !!texte;
    grande.hidden = !texte;
    zone.replaceChildren();
    zone.scrollLeft = 0;
    if (choix) {
      remplir(grande, choix.principal);
      grande.classList.toggle('sans-image', !choix.principal.picto && !choix.principal.src);
      grande.setAttribute('aria-label', 'Ajouter ' + choix.principal.mot);
      choix.autres.forEach(function (r) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'case';
        b.setAttribute('aria-label', 'Ajouter ' + r.mot);
        remplir(b, r, true);
        b.addEventListener('click', function () { poser(r); });
        zone.appendChild(b);
      });
      chargerAutres();
    }
    hote.etiquettes();
  }

  /* Le mot suit le doigt tout de suite ; les images attendent une fraction de
     seconde, pour ne pas en charger dix quand on écrit vite. */
  function changer(nouveau) {
    var avant = !!texte;
    texte = nouveau;
    if (!texte || !avant) montrer();
    else {
      var m = $('ecrit').querySelector('.mot');
      if (m) m.textContent = texte;
      clearTimeout(attente);
      attente = setTimeout(montrer, 160);
    }
    hote.changement();
  }

  /* ---------- Actions ---------- */

  function poser(r, muette) {
    texte = '';
    hote.poser(r, muette);
    montrer();
    hote.changement();
  }

  function valider(muette) {
    if (!texte) return false;
    clearTimeout(attente);
    calculer();                                // jamais un résultat en retard d'une lettre
    if (choix) poser(choix.principal, muette);
    else changer('');
    return true;
  }

  function effacer() {
    if (texte) changer(Array.from(texte).slice(0, -1).join(''));
  }

  function frappe(t) {
    if (t === '<') effacer();
    else if (t === '_') valider();
    else if (t === '#') { signes = !signes; dessiner(); }
    else if (texte.length < 40) changer(texte + t);
  }

  /* ---------- Les touches ----------
     Les lettres partent dès que le doigt se pose : deux pouces rapides se
     chevauchent, et le téléphone oublierait la moitié des « clics ». Espace
     attend que le doigt se lève, sinon l'iPhone refuse de parler. */
  function surTouche(b, t) {
    var fait = false;
    var evenement = t === '_' ? 'pointerup' : 'pointerdown';
    b.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      b.classList.add('appuyee');
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
      b.addEventListener(n, function () {
        b.classList.remove('appuyee');
        setTimeout(function () { fait = false; }, 400);
      });
    });
    b.addEventListener(evenement, function (e) {
      if (e.button) return;
      fait = true;
      frappe(t);
    });
    // le « clic » qui suit un appui est déjà traité ; un clic seul vient du
    // clavier ou d'un lecteur d'écran
    b.addEventListener('click', function () {
      if (fait) { fait = false; return; }
      frappe(t);
    });
    // garder le focus où il est, pour que le vrai clavier continue de marcher
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
  }

  function dessiner() {
    var d = DISPOSITIONS[ordre];
    var zone = $('touches');
    zone.style.setProperty('--colonnes', d.colonnes);
    zone.dataset.ordre = ordre;
    zone.replaceChildren();
    d[signes ? 'signes' : 'lettres'].forEach(function (rangee) {
      rangee.split(' ').forEach(function (x) {
        var p = x.split(':'), t = p[0];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'touche';
        if (p[1]) b.style.gridColumn = 'span ' + p[1];
        if (t === '_') {
          b.classList.add('touche-espace');
          b.innerHTML = '<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-valider"></use></svg><span>Espace</span>';
          b.setAttribute('aria-label', 'Espace, ajouter le mot');
        } else if (t === '<') {
          b.classList.add('touche-outil');
          b.innerHTML = '<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-retirer"></use></svg>';
          b.setAttribute('aria-label', 'Effacer la dernière lettre');
        } else if (t === '#') {
          b.classList.add('touche-outil');
          b.textContent = signes ? 'ABC' : '123 é';
          b.setAttribute('aria-label', signes ? 'Lettres' : 'Chiffres et accents');
        } else {
          b.textContent = t === 'œ' ? 'Œ' : t.toLocaleUpperCase('fr');
          b.setAttribute('aria-label', t === '’' ? 'apostrophe' : t === '-' ? 'tiret' : t);
          if (t === '’') t = "'";
        }
        surTouche(b, t);
        zone.appendChild(b);
      });
    });
  }

  /* ---------- Le vrai clavier ---------- */

  var aAvaler = false;         // le relâchement d'Espace ne doit pas cliquer un bouton

  function touche(e) {
    if (!ouvert || e.ctrlKey && !e.altKey || e.metaKey || e.isComposing) return false;
    var bouton = e.target.closest && e.target.closest('button, a, summary');
    if (e.key === ' ' || e.key === 'Enter') {
      if (!texte || (bouton && e.key === 'Enter')) return false;
      valider();
      aAvaler = e.key === ' ';
    } else if (e.key === 'Backspace') {
      // en gardant la touche enfoncée, on s'arrête au début du mot :
      // le message ne doit pas y passer avec
      if (!texte) { if (e.repeat) e.preventDefault(); return e.repeat; }
      effacer();
    } else if (Array.from(e.key).length === 1 && /[\p{L}\p{N}'’?-]/u.test(e.key)) {
      frappe(e.key === '’' ? "'" : e.key);
    } else return false;
    e.preventDefault();
    return true;
  }

  document.addEventListener('keyup', function (e) {
    if (e.key === ' ' && aAvaler) { aAvaler = false; e.preventDefault(); }
  });

  global.Clavier = {
    installer: function (h) {
      hote = h;
      $('ecrit').addEventListener('click', function () { valider(); });
      dessiner();
    },
    ordre: function (o) {
      ordre = DISPOSITIONS[o] ? o : 'azerty';
      if (hote) dessiner();
    },
    ouvrir: function () {
      ouvert = true;
      texte = '';
      signes = false;
      chargerMots();
      dessiner();
      $('clavier').hidden = false;
      montrer();
      $('clavier').focus({ preventScroll: true });
    },
    fermer: function () {
      ouvert = false;
      texte = '';
      clearTimeout(attente);
      $('clavier').hidden = true;
      $('ecrit').replaceChildren();
      $('autres').replaceChildren();
    },
    enCours: function () { return ouvert && !!texte; },
    valider: valider,
    effacer: effacer,
    vider: function () { if (texte) changer(''); },
    touche: touche
  };
})(window);
