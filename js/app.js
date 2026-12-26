/* app.js — l'interface de Com'On.

   Trois idées seulement :
   1. une phrase en cours, en haut ;
   2. un tableau de pictogrammes, au milieu, qui change quand on appuie ;
   3. un noyau de mots, en bas, qui ne change jamais.

   S'y ajoutent la deuxième langue (dire la même chose à quelqu'un qui ne
   parle pas français), le tableau « mes images » (pictogrammes cherchés et photos)
   et le clavier (clavier.js), qui prend la place du tableau quand on écrit. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var elPhrase = $('phrase');
  var elVide   = $('phrase-vide');
  var elGrille = $('grille');
  var elFil    = $('fil');
  var elNoyau  = $('noyau');

  var phrase = [];                 // [{mot, picto, src, type}] + tape, muet : voir clavier.js
  var pile = [];                   // chemin : [{titre, cases, perso}]
  var direAuToucher = true;

  /* ============ Réglages enregistrés ============ */

  function lire(cle, defaut) {
    try {
      var v = localStorage.getItem('comon.' + cle);
      return v === null ? defaut : v;
    } catch (e) { return defaut; }
  }

  function ecrire(cle, valeur) {
    try { localStorage.setItem('comon.' + cle, String(valeur)); } catch (e) {}
  }

  /* ============ Construction d'une case ============ */

  function imageDe(donnee) {
    return donnee.src || (donnee.picto ? Arasaac.imageUrl(donnee.picto) : null);
  }

  function faireCase(donnee, dansNoyau) {
    var b = document.createElement('button');
    b.type = 'button';

    /* --- bouton de navigation (Retour) --- */
    if (donnee.nav) {
      b.className = 'case nav-case';
      b.dataset.nav = donnee.nav;
      b.setAttribute('aria-label', donnee.mot);
      var ic = document.createElement('span');
      ic.className = 'ic';
      ic.setAttribute('aria-hidden', 'true');
      ic.textContent = donnee.icone;
      var lb = document.createElement('span');
      lb.className = 'mot';
      lb.textContent = donnee.mot;
      b.append(ic, lb);
      b.addEventListener('click', function () {
        Voix.debloquer();
        remonter();
      });
      return b;
    }

    /* --- case « Chercher une image » du tableau mes images --- */
    if (donnee.ajout) {
      b.className = 'case case-ajout';
      b.setAttribute('aria-label', 'Chercher une image ou ajouter une photo');
      b.innerHTML = '<svg class="loupe" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/>'
        + '<path d="M15.4 15.4 L21 21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
        + '</svg>';
      var txt = document.createElement('span');
      txt.className = 'mot';
      txt.textContent = 'Ajouter';
      b.appendChild(txt);
      b.addEventListener('click', function () { ouvrirAjouter('picto'); });
      return b;
    }

    /* --- case de vocabulaire --- */
    b.className = 'case';
    b.dataset.type = donnee.type;
    if (donnee.picto) b.dataset.picto = donnee.picto;
    if (donnee.suite) b.dataset.suite = 'oui';
    b.setAttribute('aria-label',
      donnee.mot + (donnee.suite ? ', ouvre d\u2019autres choix' : ''));

    var src = imageDe(donnee);
    if (src) {
      var img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.decoding = 'async';
      if (!dansNoyau) img.loading = 'lazy';
      img.addEventListener('error', function () { img.style.display = 'none'; });
      b.appendChild(img);
    }

    var mot = document.createElement('span');
    mot.className = 'mot';
    mot.textContent = donnee.mot;
    b.appendChild(mot);

    // deuxième ligne : le même mot dans l'autre langue
    var trad = document.createElement('span');
    trad.className = 'mot-trad';
    trad.hidden = true;
    b.appendChild(trad);

    b.addEventListener('click', function () { appuyer(donnee); });
    return b;
  }

  /* Remplit (ou vide) la deuxième ligne de chaque case. */
  function majEtiquettes(racine) {
    var actif = Traduction.traduireEtiquettes();
    var inf = Traduction.infos();
    (racine || document).querySelectorAll('.case[data-picto]').forEach(function (c) {
      var el = c.querySelector('.mot-trad');
      if (!el) return;
      var m = actif ? Traduction.mot(Number(c.dataset.picto)) : null;
      el.textContent = m || '';
      el.hidden = !m;
      if (m && inf && inf.rtl) el.dir = 'rtl'; else el.removeAttribute('dir');
    });
  }

  /* Va chercher les mots manquants pour ce qui est à l'écran, puis
     rafraîchit les étiquettes. On ne charge que la planche affichée. */
  function chargerEtiquettesVisibles() {
    if (!Traduction.traduireEtiquettes()) { majEtiquettes(); return; }
    var ids = Array.from(document.querySelectorAll('.case[data-picto]'))
      .map(function (c) { return Number(c.dataset.picto); });
    majEtiquettes();
    Traduction.charger(ids).then(majEtiquettes).catch(function () {});
  }

  /* ============ Ce qui se passe quand on appuie ============ */

  function appuyer(donnee) {
    Voix.debloquer();

    // Une case « rangement » ne dit rien : elle ouvre seulement.
    if (!donnee.categorie) {
      ajouterAuMessage(donnee);
      if (direAuToucher) Voix.dire(donnee.mot);
    }

    // Une case qui a une suite ouvre l'enchaînement d'idées.
    if (donnee.suite) {
      pile.push({
        titre: donnee.mot,
        cases: donnee.suite,
        perso: !!donnee.perso,
        dense: !!donnee.dense
      });
      afficher();
    }
  }

  function ajouterAuMessage(donnee) {
    phrase.push({
      mot: donnee.mot, picto: donnee.picto || null, src: imageDe(donnee),
      type: donnee.type,
      tape: !!donnee.tape,             // écrit au clavier
      muet: !!donnee.muet              // article : à ne pas traduire
    });
    dessinerPhrase();
  }

  /* Un mot écrit au clavier. `remplace` dit combien de mots déjà posés il
     réunit : « pomme » « de » + « terre » devient une seule image. */
  function poserEcrit(r, muette) {
    if (r.remplace) phrase.splice(-r.remplace);
    r.tape = true;
    ajouterAuMessage(r);
    if (direAuToucher && !muette) Voix.dire(r.mot);
  }

  /* ============ La phrase en cours ============ */

  function dessinerPhrase(garderVue) {
    elPhrase.querySelectorAll('.mot-phrase').forEach(function (n) { n.remove(); });
    elVide.hidden = phrase.length > 0;

    phrase.forEach(function (m, rang) {
      /* Deux boutons côte à côte : le mot, qu'on peut redire, et une croix
         qui l'enlève. Un bouton ne peut pas en contenir un autre, d'où le
         bloc qui les entoure. */
      var bloc = document.createElement('div');
      bloc.className = 'mot-phrase' + (m.src ? '' : ' sans-image');
      bloc.setAttribute('role', 'listitem');

      var dire = document.createElement('button');
      dire.type = 'button';
      dire.className = 'mot-phrase-dire';
      dire.setAttribute('aria-label', 'Redire ' + m.mot);

      if (m.src) {
        var img = document.createElement('img');
        img.src = m.src;
        img.alt = '';
        img.addEventListener('error', function () { img.style.display = 'none'; });
        dire.appendChild(img);
      }

      var s = document.createElement('span');
      s.textContent = m.mot;
      dire.appendChild(s);
      dire.addEventListener('click', function () {
        Voix.debloquer();
        Voix.dire(m.mot);
      });

      var croix = document.createElement('button');
      croix.type = 'button';
      croix.className = 'mot-phrase-x';
      croix.textContent = '✕';
      croix.setAttribute('aria-label', 'Enlever ' + m.mot);
      croix.addEventListener('click', function () {
        phrase.splice(rang, 1);
        dessinerPhrase(true);          // on ne saute pas à la fin
      });

      bloc.append(dire, croix);
      elPhrase.appendChild(bloc);
    });

    /* En ajoutant un mot on suit la fin ; en en retirant un, on reste sur
       place. La largeur réelle n'est connue qu'une fois les pictogrammes
       chargés : on recolle donc à la fin tout de suite, à l'image
       suivante, puis quand la dernière image arrive. Sans ça, une phrase
       longue s'arrêtait de défiler avant le mot qu'on venait d'ajouter. */
    if (!garderVue) {
      var collerALaFin = function () { elPhrase.scrollLeft = elPhrase.scrollWidth; };
      collerALaFin();
      requestAnimationFrame(collerALaFin);
      var derniere = elPhrase.querySelector('.mot-phrase:last-child img');
      if (derniere && !derniere.complete) {
        derniere.addEventListener('load', collerALaFin, { once: true });
      }
    }


    majActions();
    cacherBandeau();   // la traduction précédente ne correspond plus à la phrase
  }

  // Un mot en train de s'écrire compte déjà : on peut le dire sans faire Espace.
  function rienADire() { return phrase.length === 0 && !Clavier.enCours(); }

  function majActions() {
    var vide = rienADire();
    $('btn-dire').disabled = vide;
    $('btn-montrer').disabled = vide;
    $('btn-retirer').disabled = vide;
    $('btn-vider').disabled = vide;
    majBoutonTraduire();
  }

  // Montrer est toujours disponible, même sans moteur de synthèse.
  function montrerMessage() {
    Clavier.valider(true);
    if (!phrase.length || $('montrer').open) return;
    Voix.taire();
    $('message-grand').textContent = texteDuMessage();
    $('montrer').showModal();
    $('montrer').scrollTop = 0;
  }

  function texteDuMessage() {
    return phrase.map(function (m) { return m.mot; }).join(' ');
  }

  /* ============ Deuxième langue ============ */

  function majBoutonTraduire() {
    var b = $('btn-traduire');
    var code = Traduction.courante();
    if (!code) { b.hidden = true; return; }
    var inf = Traduction.infos();
    b.hidden = false;
    b.disabled = rienADire();
    $('lbl-traduire').textContent = code.toUpperCase();
    b.setAttribute('aria-label', 'Dire le message en ' + (inf ? inf.fr : code));
  }

  /* Le bouton de la barre du haut montre la langue choisie, pour qu'on
     voie d'un coup d'œil qu'une deuxième langue est active. */
  function majBoutonLangue() {
    etatVoix();
    var code = Traduction.courante();
    var b = $('btn-ouvrir-langue');
    var inf = Traduction.infos();
    $('code-langue').textContent = code ? code.toUpperCase() : '';
    $('code-langue').hidden = !code;
    $('icone-globe').toggleAttribute('hidden', !!code);
    b.classList.toggle('actif', !!code);
    b.setAttribute('aria-label', code
      ? 'Deuxième langue : ' + (inf ? inf.fr : code)
      : 'Choisir une deuxième langue');
  }

  function cacherBandeau() { $('bandeau-trad').hidden = true; }

  /* « je veux » est une seule image sur l'accueil, et sa traduction porte
     donc déjà le sujet : « I want ». Mais dans les mots de base et au clavier,
     « je » et « veux » sont deux images, et l'on obtenait « I I want ». On
     retire le sujet du second quand le mot français ne le contient pas et
     qu'une personne est nommée juste avant. */
  var SUJET = { en: /^I (?=\S)/i, de: /^ich (?=\S)/i, zh: /^我(?=.)/ };

  // le mot d'avant, sans compter les articles et les « ne »
  function motAvant(i) {
    while (i > 0) if (!phrase[--i].muet) return phrase[i];
    return null;
  }

  function sansSujetDouble(traduit, m, avant, code) {
    if (!SUJET[code] || !avant || avant.type !== 'personne' || /^j(e |')/i.test(m.mot)) return traduit;
    return traduit.replace(SUJET[code], '');
  }

  /* Traduit le message mot à mot — c'est-à-dire pictogramme par
     pictogramme — puis l'affiche en grand et le dit, si une voix de
     cette langue existe sur l'appareil. */
  async function direTraduit() {
    var code = Traduction.courante();
    if (code) Clavier.valider(true);
    if (!code || !phrase.length) return;
    var inf = Traduction.infos();

    // iOS n'autorise la parole que depuis un geste : on amorce ici,
    // avant l'attente réseau, sinon le message traduit reste muet.
    var demande = Voix.reserver(majBoutonTraduire);
    Voix.amorcer();

    var b = $('btn-traduire');
    b.disabled = true;

    var message = phrase.slice();
    var ids = message.map(function (m) { return m.picto; }).filter(Boolean);
    try { await Traduction.charger(ids, code); } catch (e) {}
    if (!Voix.estEnCours(demande)) return;

    // La personne a pu continuer sa phrase pendant le chargement.
    if (code !== Traduction.courante() || message.length !== phrase.length ||
        message.some(function (m, i) { return m !== phrase[i]; })) {
      majBoutonTraduire();
      return;
    }

    // un mot sans traduction reste en français plutôt que de disparaître
    var mots = phrase.map(function (m, i) {
      if (m.muet) return '';
      var t = m.picto && Traduction.mot(m.picto);
      return t ? sansSujetDouble(t, m, motAvant(i), code) : m.mot;
    });
    var texte = mots.filter(Boolean).join(' ') || texteDuMessage();

    $('bandeau-langue').textContent = inf ? inf.nom : code;
    var t = $('bandeau-texte');
    t.textContent = texte;
    t.dir = (inf && inf.rtl) ? 'rtl' : 'ltr';
    $('bandeau-trad').hidden = false;
    $('bandeau-trad').scrollTop = 0;

    var voix = Traduction.voixPour(code);
    if (voix) {
      Voix.direAvec(texte, voix, null, code);
    } else {
      $('bandeau-langue').textContent =
        (inf ? inf.nom : code) + ' — aucune voix disponible ou autorisée';
    }
    b.disabled = false;
  }

  /* ---- Corriger une traduction ----
     ARASAAC se trompe parfois de sens, et seul quelqu'un qui parle la
     langue peut s'en apercevoir. On liste les mots du message en cours
     et on les rend modifiables. */

  function ouvrirCorrection() {
    var code = Traduction.courante();
    if (!code || !phrase.length) return;
    var inf = Traduction.infos();

    $('corriger-intro').textContent = 'Message en ' + (inf ? inf.fr : code)
      + '. Corrige les mots qui ne vont pas, laisse les autres tels quels.';

    var zone = $('liste-corrections');
    zone.replaceChildren();
    var vus = {};
    phrase.forEach(function (m) {
      if (!m.picto || vus[m.picto]) return;      // un mot répété, une seule ligne
      vus[m.picto] = 1;

      var ligne = document.createElement('label');
      ligne.className = 'correction';

      var fr = document.createElement('span');
      fr.className = 'correction-fr';
      fr.textContent = m.mot;

      var inp = document.createElement('input');
      inp.type = 'text';
      inp.autocomplete = 'off';
      inp.value = Traduction.mot(m.picto) || '';
      inp.dataset.picto = m.picto;
      if (inf && inf.rtl) inp.dir = 'rtl';

      ligne.append(fr, inp);
      zone.appendChild(ligne);
    });

    $('corriger').showModal();
  }

  function enregistrerCorrections() {
    var code = Traduction.courante();
    $('liste-corrections').querySelectorAll('input').forEach(function (inp) {
      Traduction.definirMot(Number(inp.dataset.picto), inp.value, code);
    });
    $('corriger').close();
    majEtiquettes();
    direTraduit();                                // on redit le message corrigé
  }

  /* ============ Navigation ============ */

  function courant() { return pile[pile.length - 1]; }

  function remonter() {
    if (pile.length > 1) { pile.pop(); afficher(); }
  }

  /* Le clavier se pose par-dessus la planche en cours : le même bouton
     l'ouvre et le referme, et l'on retrouve sa planche. */
  function basculerClavier() {
    if (courant().clavier) { remonter(); return; }
    pile.push({ titre: 'Clavier', cases: [], clavier: true });
    afficher();
  }

  function rentrer() {
    pile = [Tableaux.accueil];
    afficher();
  }

  /* Le tableau « mes images » est reconstruit à chaque affichage. */
  function casesPerso() {
    var out = [{ ajout: true }];
    Perso.liste().forEach(function (it) {
      out.push({
        mot: it.mot,
        picto: it.picto,
        src: it.src,
        type: it.photo ? 'personne' : 'nom',
        uid: it.uid
      });
    });
    return out;
  }

  function afficher() {
    var tab = courant();
    if (tab.perso) tab.cases = casesPerso();

    var auClavier = !!tab.clavier;
    document.body.classList.toggle('ecriture', auClavier);
    $('btn-clavier').classList.toggle('actif', auClavier);
    $('btn-clavier').setAttribute('aria-pressed', auClavier ? 'true' : 'false');
    elGrille.hidden = auClavier;
    if (auClavier) Clavier.ouvrir(); else Clavier.fermer();
    majActions();

    // une planche dense montre plus de mots à la fois (voir tableaux.js)
    if (tab.dense) elGrille.dataset.dense = 'oui';
    else delete elGrille.dataset.dense;

    elGrille.replaceChildren();
    tab.cases.forEach(function (d) { elGrille.appendChild(faireCase(d)); });

    // La maison ramène toujours à l'accueil. On garde le niveau précédent
    // et on réserve la largeur restante au nom de la planche en cours.
    elFil.replaceChildren();
    if (pile.length > 2) {
      var parent = pile[pile.length - 2];
      var retour = document.createElement('button');
      retour.type = 'button';
      retour.className = 'fil-etape';
      retour.setAttribute('aria-label', 'Revenir à ' + parent.titre);
      retour.innerHTML = '<span aria-hidden="true">‹</span> <span></span>';
      retour.lastChild.textContent = parent.titre;
      retour.addEventListener('click', function () { Voix.debloquer(); remonter(); });
      elFil.appendChild(retour);
    }
    var ici = document.createElement('span');
    ici.className = 'ici';
    ici.setAttribute('aria-current', 'page');
    ici.textContent = tab.titre;
    elFil.appendChild(ici);
    elGrille.setAttribute('aria-label', tab.titre);
    document.querySelector('.plateau').scrollTop = 0;
    chargerEtiquettesVisibles();
  }

  /* ============ Ajouter un mot à soi ============ */

  var recherche = 0;

  function ouvrirAjouter(vue) {
    recherche++;
    $('erreur-ajout').textContent = '';
    Voix.debloquer();
    changerVue(vue || 'picto');

    /* On repart propre : ni le mot ni les résultats de la fois d'avant.
       Retrouver l'ancienne recherche en rouvrant le panneau trompait. */
    $('mot-cherche').value = '';
    $('vider-cherche').hidden = true;
    $('resultats').replaceChildren();
    $('note-cherche').textContent = '';
    $('mot-photo').value = '';
    $('note-photo').textContent = '';
    $('mot-photo').disabled = !Perso.photosPossibles();

    majListeAjouts();
    if (!Perso.photosPossibles()) {
      /* Ouvert par double-clic (file://), le navigateur refuse le stockage
         des photos. Autant le dire franchement, et dire quoi faire. */
      $('note-photo').textContent = location.protocol === 'file:'
        ? 'Pour ajouter une photo, ouvre Com’On en ligne ou via le serveur local.'
        : 'Ce navigateur ne peut pas enregistrer de photo (navigation privée ?).';
      $('btn-choisir-photo').disabled = true;
    }
    $('ajouter').showModal();
    $('ajouter').scrollTop = 0;
  }

  function changerVue(vue) {
    $('vue-picto').hidden = vue !== 'picto';
    $('vue-photo').hidden = vue !== 'photo';
    [['onglet-picto', 'picto'], ['onglet-photo', 'photo']].forEach(function (p) {
      var el = $(p[0]);
      el.classList.toggle('actif', p[1] === vue);
      el.setAttribute('aria-pressed', p[1] === vue ? 'true' : 'false');
    });
  }

  async function chercherPictos(e) {
    e.preventDefault();
    var mot = $('mot-cherche').value.trim();
    if (!mot) return;
    var numero = ++recherche;
    var zone = $('resultats');
    var note = $('note-cherche');
    zone.replaceChildren();
    note.textContent = 'Recherche…';

    var res;
    try {
      res = await Arasaac.chercher(mot, 'fr');
    } catch (err) {
      if (numero !== recherche) return;
      note.textContent = 'ARASAAC est injoignable. Vérifie la connexion Internet.';
      return;
    }
    if (numero !== recherche) return;
    if (!res.length) {
      note.textContent = 'Aucun pictogramme pour « ' + mot +' ». Essaie un autre mot.';
      return;
    }
    note.textContent = 'Appuie sur un dessin pour l\u2019ajouter.';

    res.slice(0, 24).forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'resultat';
      b.dataset.picto = r.id;
      b.dataset.mot = r.mot;
      b.setAttribute('aria-label', 'Ajouter ' + r.mot);
      var img = document.createElement('img');
      img.src = Arasaac.imageUrl(r.id);
      img.alt = '';
      img.loading = 'lazy';
      var s = document.createElement('span');
      s.textContent = r.mot;
      b.append(img, s);
      b.addEventListener('click', function () {
        var ok = Perso.ajouterPicto(r.id, r.mot);
        note.textContent = !ok ? 'Disponible pour cette séance seulement. Réessaie dans la liste.' : '« ' + r.mot + ' » ajouté dans « mes images ».';
        majListeAjouts();
      });
      zone.appendChild(b);
    });
    marquerResultats(Perso.liste());
  }

  // La coche reste sur le dessin choisi, même si la consigne est hors écran.
  function marquerResultats(items) {
    $('resultats').querySelectorAll('.resultat').forEach(function (b) {
      var ajout = items.find(function (it) { return String(it.picto) === b.dataset.picto; });
      b.disabled = !!ajout;
      var etat = ajout ? (ajout.temporaire ? 'Cette séance' : 'Ajouté') : '';
      b.querySelector('span').textContent = (ajout ? '✓ ' : '') + b.dataset.mot;
      b.setAttribute('aria-label', ajout ? b.dataset.mot + ', ' + etat : 'Ajouter ' + b.dataset.mot);
    });
  }

  async function prendrePhoto(e) {
    var fichier = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!fichier) return;
    var mot = $('mot-photo').value.trim();
    if (!mot) {
      $('note-photo').textContent = 'Écris d\u2019abord le mot à dire.';
      return;
    }
    $('btn-choisir-photo').disabled = true;
    $('note-photo').textContent = 'Enregistrement…';
    try {
      var ok = await Perso.ajouterPhoto(fichier, mot);
      $('note-photo').textContent = !ok ? 'Photo disponible pour cette séance seulement.' : '« ' + mot + ' » ajouté dans « mes images ».';
      $('mot-photo').value = '';
      majListeAjouts();
    } catch (err) {
      majListeAjouts();
      $('note-photo').textContent = 'Photo non enregistrée : ' + err.message;
    } finally {
      $('btn-choisir-photo').disabled = false;
    }
  }

  function majListeAjouts() {
    var items = Perso.liste();
    marquerResultats(items);
    $('mes-ajouts').hidden = items.length === 0;
    var zone = $('liste-ajouts');
    zone.replaceChildren();
    items.forEach(function (it) {
      var l = document.createElement('div');
      l.className = 'ajout';
      var img = document.createElement('img');
      img.src = it.src;
      img.alt = '';
      var s = document.createElement('span');
      s.textContent = it.mot + (it.temporaire ? ' · Cette séance seulement' : '');
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'btn-retirer-ajout';
      x.textContent = '✕';
      x.setAttribute('aria-label', 'Retirer ' + it.mot);
      x.addEventListener('click', async function () {
        x.disabled = true;
        if (retry) retry.disabled = true;
        var ok = await Perso.retirer(it.uid);
        majListeAjouts();
        $('erreur-ajout').textContent = ok ? '' : 'Retrait impossible. Vérifie le stockage et réessaie.';
      });
      l.append(img, s);
      var retry;
      if (it.temporaire) {
        retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn-sec';
        retry.textContent = 'Réessayer';
        retry.addEventListener('click', async function () {
          x.disabled = retry.disabled = true;
          try {
            var ok = await Perso.reessayer(it.uid);
            $('erreur-ajout').textContent = ok ? '' : 'Enregistrement impossible. Vérifie la mémoire disponible.';
            if (ok) { $('note-cherche').textContent = ''; $('note-photo').textContent = ''; }
          } catch (e) { $('erreur-ajout').textContent = e.message; }
          majListeAjouts();
        });
        l.appendChild(retry);
      }
      l.appendChild(x);
      zone.appendChild(l);
    });
  }

  /* ============ Réglages ============ */

  /* Le nom d'une voix, et s'il y a lieu la mention qu'elle passe par
     Internet. Une voix réseau — les « Google … » de Chrome — envoie le
     texte à prononcer chez son fournisseur : c'est un choix que l'on peut
     faire, mais pas sans le savoir. La mention est dans le libellé même
     de l'option, donc elle suit la voix dans les deux listes et jusque
     dans ce que lit un lecteur d'écran. */
  function etiquetteVoix(v) {
    return v.name + ' (' + v.lang + ') — ' + (Voix.estLocale(v) ? 'sur cet appareil' :
      v.localService === false ? 'passe par Internet' : 'origine inconnue');
  }

  function accordVoix(uri, usage) {
    var liste = usage === 'principal' ? Voix.voixDe('fr') : Traduction.voixDisponibles(usage);
    var v = liste.find(function (x) { return x.voiceURI === uri; });
    if (uri && !v) return false;
    if (v && !Voix.estLocale(v) && !confirm(etiquetteVoix(v) +
        '\nLe fournisseur de cette voix peut recevoir les mots et les messages, y compris les légendes de photos. Évite les informations personnelles. Autoriser cette voix pour cet onglet jusqu’au rechargement ?')) return false;
    Voix.autoriser(v, usage);
    return true;
  }

  function etatVoix() {
    var v = Voix.courante();
    $('btn-dire').hidden = !v;
    $('btn-montrer').classList.toggle('btn-dire', !v);
    var note = $('etat-voix');
    var autre = Traduction.courante() && Traduction.voixPour(Traduction.courante());
    var externe = (v && !Voix.estLocale(v)) || (autre && !Voix.estLocale(autre));
    note.textContent = (!v ? 'Sans voix · Voir les réglages. ' : '') +
      (externe ? 'Voix externe possible · Évite les informations personnelles.' : '');
    note.hidden = !note.textContent;
  }

  function remplirVoix() {
    var sel = $('choix-voix');
    var liste = Voix.voixDe('fr');
    var actuelle = Voix.courante();
    sel.replaceChildren();
    sel.disabled = !liste.length;
    $('btn-tester-voix').disabled = !actuelle;
    if (!actuelle) sel.appendChild(new Option('Montrer le message sans voix', ''));
    if (!Voix.disponible()) {
      $('note-voix').textContent =
        'Ce navigateur ne sait pas lire à voix haute. Essaie Chrome ou Safari.';
      sel.disabled = true;
      return;
    }
    if (!liste.length) {
      $('note-voix').textContent = 'Aucune voix française disponible. Tu peux toujours montrer ton message.';
      return;
    }

    $('note-voix').textContent = '';
    liste.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = etiquetteVoix(v);
      if (actuelle && v.voiceURI === actuelle.voiceURI) o.selected = true;
      sel.appendChild(o);
    });

    if (!actuelle) $('note-voix').textContent = 'Aucune voix française locale trouvée. Tu peux montrer ton message ou choisir une voix.';
    else if (!Voix.estLocale(actuelle)) $('note-voix').textContent =
      'Le fournisseur peut recevoir le texte. Recharge la page pour revenir aux voix locales.';
  }

  function remplirLangues() {
    var sel = $('choix-langue');
    if (sel.options.length) return;             // déjà rempli
    var vide = document.createElement('option');
    vide.value = '';
    vide.textContent = 'aucune';
    sel.appendChild(vide);
    Traduction.langues.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.code;
      o.textContent = l.nom + ' — ' + l.fr;
      sel.appendChild(o);
    });
    sel.value = Traduction.courante() || '';
  }

  function majNoteLangue() {
    var code = Traduction.courante();
    var note = $('note-langue');
    $('trad-etiquettes').disabled = !code;
    if (!code) { note.textContent = ''; return; }
    var inf = Traduction.infos();
    note.textContent = Traduction.voixPour(code)
      ? ''
      : 'Pas de voix autorisée en ' + (inf ? inf.fr : code) + ' sur cet appareil : le message s\u2019affichera en grand, sans être dit.';
  }

  /* ---- Thème clair / sombre ----
     Par défaut on suit le réglage du téléphone. Dès que l'utilisateur
     appuie sur le bouton, son choix l'emporte et il est mémorisé. */

  function themeActuel() {
    var t = document.documentElement.dataset.theme;
    if (t === 'clair' || t === 'sombre') return t;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)
      ? 'clair' : 'sombre';
  }

  function majBoutonTheme() {
    var clair = themeActuel() === 'clair';
    // on montre l'icône du thème vers lequel on irait
    $('icone-soleil').toggleAttribute('hidden', clair);
    $('icone-lune').toggleAttribute('hidden', !clair);
    $('btn-theme').setAttribute('aria-label',
      clair ? 'Passer en thème sombre' : 'Passer en thème clair');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = clair ? '#EEF2F6' : '#1D2733';
  }

  function appliquerTheme(t) {
    if (t === 'clair' || t === 'sombre') {
      document.documentElement.dataset.theme = t;
      ecrire('theme', t);
    } else {
      delete document.documentElement.dataset.theme;
      try { localStorage.removeItem('comon.theme'); } catch (e) {}
    }
    majBoutonTheme();
  }

  /* Un appareil muet ne dit pas pourquoi. Ce bloc donne de quoi le savoir
     sans avoir à deviner : ce que le navigateur annonce, et ce qui s'est
     réellement passé au dernier essai. */
  function majDiagnostic() {
    var d = Voix.diagnostic();
    $('diagnostic-voix').textContent = [
      'synthèse vocale : ' + (d.disponible ? 'oui' : 'non'),
      'voix trouvées : ' + d.nbVoix + ' (dont ' + d.nbVoixFr + ' en français)',
      'voix choisie : ' + d.voixChoisie,
      'parle en ce moment : ' + d.enCours + ' / en pause : ' + d.enPause,
      'moteur WebKit mobile : ' + (d.webkitMobile ? 'oui' : 'non'),
      'derniers essais : ' + (d.journal.length ? d.journal.join(' → ') : 'aucun'),
      navigator.userAgent
    ].join('\n');
  }

  function testerVoix() {
    Voix.debloquer();
    var r = $('resultat-test');
    r.textContent = 'Essai en cours…';
    majDiagnostic();
    Voix.dire('Bonjour, je suis la voix de Com\u2019On.', function () {
      var j = Voix.diagnostic().journal;
      var dernier = j[j.length - 1] || '';
      r.textContent = (dernier.indexOf('erreur') === 0 || dernier === 'speak refusé')
        ? 'Le téléphone a refusé : ' + dernier
        : 'La voix a parlé. Si tu n\u2019as rien entendu, regarde le volume et l\u2019interrupteur Silence.';
      majDiagnostic();
    });
    setTimeout(majDiagnostic, 800);
  }

  /* ---- Voix de la deuxième langue ----
     Un appareil propose souvent plusieurs voix par langue, de qualités
     très inégales. On les liste toutes et on laisse choisir, avec un
     bouton pour écouter avant de décider. */

  function remplirVoixLangue() {
    var code = Traduction.courante();
    var liste = code ? Traduction.voixDisponibles(code) : [];
    var sel = $('choix-voix-langue');
    $('champ-voix-langue').hidden = !liste.length;
    $('btn-tester-langue').hidden = !code || !Traduction.voixPour(code);
    sel.replaceChildren();
    if (!liste.length) return;

    var retenue = Traduction.voixRetenue(code);
    var auto = document.createElement('option');
    auto.value = '';
    auto.textContent = 'automatique';
    sel.appendChild(auto);
    liste.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = etiquetteVoix(v);
      if (retenue === v.voiceURI && Voix.permise(v, code)) o.selected = true;
      sel.appendChild(o);
    });
  }

  // Un exemple local évite une attente réseau et un repli sur « Bonjour » en français.
  var salutations = {
    ar: 'مرحبًا', bg: 'Здравейте', ca: 'Hola', cs: 'Dobrý den', de: 'Guten Tag',
    en: 'Hello', es: 'Hola', eu: 'Kaixo', fa: 'سلام', gl: 'Ola', he: 'שלום',
    hr: 'Dobar dan', hu: 'Jó napot', it: 'Buongiorno', ko: '안녕하세요',
    nl: 'Goedendag', pl: 'Dzień dobry', pt: 'Olá', br: 'Olá', ro: 'Bună ziua',
    ru: 'Здравствуйте', sl: 'Dober dan', sr: 'Добар дан', tr: 'Merhaba', zh: '你好'
  };

  function ecouterVoixLangue() {
    var code = Traduction.courante();
    if (!code) return;
    var v = Traduction.voixPour(code);
    if (v) Voix.direAvec(salutations[code] || Traduction.infos(code).nom, v, null, code);
    else Voix.taire();
  }

  function appliquerTaille(t) {
    document.documentElement.dataset.taille = t;
    ecrire('taille', t);
  }

  /* ============ Démarrage ============ */

  async function demarrer() {
    try { await Perso.pret(); } catch (e) {}

    Tableaux.noyau.forEach(function (d) { elNoyau.appendChild(faireCase(d, true)); });

    var theme = lire('theme', '');
    if (theme === 'clair' || theme === 'sombre') document.documentElement.dataset.theme = theme;
    majBoutonTheme();

    $('confort').checked = lire('confort', '1') === '1';
    document.documentElement.classList.toggle('doux', $('confort').checked);
    $('depart').value = lire('depart', 'accueil') === 'base' ? 'base' : 'accueil';

    var t = lire('taille', 'moyen');
    $('taille').value = t;
    appliquerTaille(t);

    var v = parseFloat(lire('vitesse', '1'));
    if (!isNaN(v)) { Voix.vitesse(v); $('vitesse').value = v; }
    $('val-vitesse').textContent = Voix.vitesse().toFixed(1).replace('.', ',');

    direAuToucher = lire('toucher', '1') === '1';
    $('dire-au-toucher').checked = direAuToucher;

    remplirLangues();
    $('trad-etiquettes').checked = Traduction.traduireEtiquettes();
    majBoutonLangue();

    $('ordre-lettres').value = lire('clavier', 'azerty') === 'abc' ? 'abc' : 'azerty';
    Clavier.ordre($('ordre-lettres').value);
    Clavier.installer({
      phrase: function () { return phrase; },
      poser: poserEcrit,
      changement: majActions,
      etiquettes: chargerEtiquettesVisibles
    });

    // La planche de départ ne change ni la maison ni les mots du message.
    pile = [Tableaux.accueil];
    var base = Tableaux.accueil.cases.find(function (c) { return c.dense; });
    if ($('depart').value === 'base' && base) appuyer(base);
    else afficher();
    dessinerPhrase();

    // ---- phrase ----
    $('btn-montrer').addEventListener('click', montrerMessage);
    $('montrer').addEventListener('close', function () { $('message-grand').textContent = ''; });
    $('btn-dire').addEventListener('click', function () {
      Voix.debloquer();
      Clavier.valider(true);
      if (!phrase.length) return;
      var b = $('btn-dire');
      var texte = texteDuMessage();
      b.classList.add('parle');
      Voix.dire(texte, function (ok) {
        b.classList.remove('parle');
        if (ok === false && texte === texteDuMessage() && !document.querySelector('dialog[open]')) montrerMessage();
      });
    });

    $('btn-traduire').addEventListener('click', direTraduit);
    $('bandeau-dire').addEventListener('click', direTraduit);
    $('btn-corriger').addEventListener('click', ouvrirCorrection);
    $('btn-annuler-corriger').addEventListener('click', function () { $('corriger').close(); });
    $('btn-valider-corriger').addEventListener('click', enregistrerCorrections);

    $('btn-retirer').addEventListener('click', function () {
      if (Clavier.enCours()) { Clavier.vider(); return; }   // d'abord le mot en cours
      phrase.pop();
      dessinerPhrase();
    });

    $('btn-vider').addEventListener('click', function () {
      Voix.taire();
      phrase = [];
      Clavier.vider();
      dessinerPhrase();
    });

    // ---- navigation et réglages ----

    $('btn-accueil').addEventListener('click', function () {
      Voix.debloquer();
      rentrer();
    });

    $('btn-clavier').addEventListener('click', function () {
      Voix.debloquer();
      basculerClavier();
    });

    $('ordre-lettres').addEventListener('change', function (e) {
      Clavier.ordre(e.target.value);
      ecrire('clavier', e.target.value);
    });

    /* Pas de haut-parleur dans l'en-tête, contrairement aux autres
       applications : ici la voix parle à la place de la personne. */
    Reperes.verrou({ bouton: $('btn-ouvrir-reglages'), cle: 'comon.verrou' });
    $('btn-ouvrir-reglages').addEventListener('click', function () {
      remplirVoix();
      $('reglages').showModal();
      $('reglages').scrollTop = 0;
    });
    $('btn-ouvrir-langue').addEventListener('click', function () {
      Voix.debloquer();
      majNoteLangue();
      remplirVoixLangue();
      $('panneau-langue').showModal();
    });
    $('btn-fermer-langue').addEventListener('click', function () { $('panneau-langue').close(); });

    $('reglages').addEventListener('close', function () {
      this.querySelectorAll('details[open]').forEach(function (bloc) { bloc.open = false; });
    });
    $('btn-fermer-reglages').addEventListener('click', function () { $('reglages').close(); });
    $('depart').addEventListener('change', function (e) { ecrire('depart', e.target.value); });
    $('confort').addEventListener('change', function (e) {
      document.documentElement.classList.toggle('doux', e.target.checked);
      ecrire('confort', e.target.checked ? '1' : '0');
    });

    $('choix-voix').addEventListener('change', function (e) {
      if (!accordVoix(e.target.value, 'principal')) { remplirVoix(); return; }
      Voix.choisir(e.target.value);
      remplirVoix();
      etatVoix();
      Voix.dire('Bonjour');
    });

    $('vitesse').addEventListener('input', function (e) {
      var val = parseFloat(e.target.value);
      Voix.vitesse(val);
      $('val-vitesse').textContent = val.toFixed(1).replace('.', ',');
    });
    $('vitesse').addEventListener('change', function () { Voix.dire('Voilà ma vitesse'); });

    $('dire-au-toucher').addEventListener('change', function (e) {
      direAuToucher = e.target.checked;
      ecrire('toucher', direAuToucher ? '1' : '0');
    });

    $('taille').addEventListener('change', function (e) { appliquerTaille(e.target.value); });

    $('btn-tester-voix').addEventListener('click', testerVoix);
    $('bloc-diagnostic').addEventListener('toggle', function () {
      if ($('bloc-diagnostic').open) majDiagnostic();
    });

    $('btn-theme').addEventListener('click', function () {
      appliquerTheme(themeActuel() === 'clair' ? 'sombre' : 'clair');
    });

    // tant que l'utilisateur n'a rien choisi, on suit le téléphone
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var suivre = function () { if (!document.documentElement.dataset.theme) majBoutonTheme(); };
      if (mq.addEventListener) mq.addEventListener('change', suivre);
      else if (mq.addListener) mq.addListener(suivre);
    }

    // ---- deuxième langue ----
    $('choix-langue').addEventListener('change', function (e) {
      Voix.taire();
      Traduction.choisir(e.target.value || null);
      if (!e.target.value) $('trad-etiquettes').checked = false;
      majNoteLangue();
      remplirVoixLangue();
      majBoutonLangue();
      majBoutonTraduire();
      cacherBandeau();
      chargerEtiquettesVisibles();
    });

    $('trad-etiquettes').addEventListener('change', function (e) {
      Traduction.traduireEtiquettes(e.target.checked);
      chargerEtiquettesVisibles();
    });

    // ---- ajouter ----
    $('btn-ouvrir-images').addEventListener('click', function () { ouvrirAjouter('picto'); });

    $('mot-cherche').addEventListener('input', function (e) {
      recherche++;
      $('resultats').replaceChildren();
      $('note-cherche').textContent = '';
      $('vider-cherche').hidden = !e.target.value;
    });

    $('vider-cherche').addEventListener('click', function () {
      recherche++;
      var ch = $('mot-cherche');
      ch.value = '';
      $('vider-cherche').hidden = true;
      $('resultats').replaceChildren();
      $('note-cherche').textContent = '';
      ch.focus();
    });

    $('choix-voix-langue').addEventListener('change', function (e) {
      if (!accordVoix(e.target.value, Traduction.courante())) { remplirVoixLangue(); return; }
      Traduction.choisirVoix(Traduction.courante(), e.target.value || null);
      remplirVoixLangue();
      majNoteLangue();
      etatVoix();
      ecouterVoixLangue();
    });
    $('btn-tester-langue').addEventListener('click', ecouterVoixLangue);

    $('onglet-picto').addEventListener('click', function () { changerVue('picto'); });
    $('onglet-photo').addEventListener('click', function () { changerVue('photo'); });
    $('form-cherche').addEventListener('submit', chercherPictos);
    $('btn-choisir-photo').addEventListener('click', function () {
      if (!$('mot-photo').value.trim()) {
        $('note-photo').textContent = 'Écris d’abord le mot à dire.';
        $('mot-photo').focus();
        return;
      }
      $('fichier-photo').click();
    });
    $('fichier-photo').addEventListener('change', prendrePhoto);
    $('btn-fermer-ajouter').addEventListener('click', function () {
      $('ajouter').close();
      if (courant().perso) afficher();        // on revoit ses ajouts tout de suite
    });

    Perso.auChangement(function () {
      if (courant() && courant().perso) afficher();
    });

    // la liste des voix peut arriver après coup (Android, iOS)
    Voix.auChangement(function () {
      etatVoix();
      if ($('reglages').open) remplirVoix();
      if ($('panneau-langue').open) { majNoteLangue(); remplirVoixLangue(); }
    });

    // ---- clavier ----
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('dialog[open]') || e.target.matches('input, select, textarea')) return;
      if (courant().clavier && Clavier.touche(e)) return;
      if (e.key === 'Escape' && pile.length > 1) { remonter(); e.preventDefault(); }
      if (e.key === 'Backspace') { phrase.pop(); dessinerPhrase(); e.preventDefault(); }
      if (e.key === 'Enter' && e.ctrlKey) { ($('btn-dire').hidden ? $('btn-montrer') : $('btn-dire')).click(); e.preventDefault(); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})();
