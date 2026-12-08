(function () {
  'use strict';

  /* ---------- Einstellungen ---------- */

  var EMPFAENGER = 'suetterlin.m@icloud.com';
  var MAX_ZEICHEN = 1024;
  var MAX_SCHRIFTSTUFE = 4;

  // Muster: etwas vor dem @, danach eine Domain mit mindestens einem Punkt
  var EMAIL_MUSTER = /^[^\s@]+@([^\s@.]+\.)+[^\s@.]{2,}$/;

  var root = document.documentElement;


  /* ---------- Speicher (localStorage kann blockiert sein) ---------- */

  function lesen(schluessel) {
    try {
      return window.localStorage.getItem(schluessel);
    } catch (e) {
      return null;
    }
  }

  function speichern(schluessel, wert) {
    try {
      window.localStorage.setItem(schluessel, wert);
    } catch (e) {
      /* Speichern nicht möglich: Einstellung gilt nur für diese Seite */
    }
  }


  /* ---------- 1. Darstellung anwenden ---------- */

  var theme = lesen('theme');
  if (theme !== 'dark' && theme !== 'light') {
    // Noch keine Wahl getroffen: Einstellung des Geräts übernehmen
    var systemDunkel = window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    theme = systemDunkel ? 'dark' : 'light';
  }

  var hoherKontrast = lesen('kontrast') === 'hoch';

  var schriftstufe = parseInt(lesen('schrift'), 10);
  if (isNaN(schriftstufe) || schriftstufe < 0 || schriftstufe > MAX_SCHRIFTSTUFE) {
    schriftstufe = 0;
  }

  function darstellungAnwenden() {
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-schrift', String(schriftstufe));
    if (hoherKontrast) {
      root.setAttribute('data-kontrast', 'hoch');
    } else {
      root.removeAttribute('data-kontrast');
    }
  }

  darstellungAnwenden();


  /* ---------- 2. Werkzeugleiste ---------- */

  function werkzeugleisteBauen() {
    var kopf = document.querySelector('.kopf');
    if (!kopf) {
      return;
    }

    var leiste = document.createElement('div');
    leiste.className = 'werkzeugleiste';
    leiste.setAttribute('role', 'group');
    leiste.setAttribute('aria-label', 'Barrierefreiheit und Darstellung');

    var knoepfe = {};

    function neuerKnopf(name, text, beschriftung, beiKlick) {
      var knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.textContent = text;
      if (beschriftung) {
        knopf.setAttribute('aria-label', beschriftung);
        knopf.title = beschriftung;
      }
      knopf.addEventListener('click', beiKlick);
      leiste.appendChild(knopf);
      knoepfe[name] = knopf;
    }

    function stufeSetzen(neueStufe) {
      if (neueStufe < 0 || neueStufe > MAX_SCHRIFTSTUFE) {
        return;
      }
      schriftstufe = neueStufe;
      speichern('schrift', String(schriftstufe));
      darstellungAnwenden();
      anzeigeAktualisieren();
    }

    function anzeigeAktualisieren() {
      // aria-disabled statt disabled: Der Tastaturfokus bleibt erhalten
      knoepfe.kleiner.setAttribute('aria-disabled', String(schriftstufe <= 0));
      knoepfe.groesser.setAttribute('aria-disabled', String(schriftstufe >= MAX_SCHRIFTSTUFE));
      knoepfe.kontrast.setAttribute('aria-pressed', String(hoherKontrast));
      knoepfe.dunkel.setAttribute('aria-pressed', String(theme === 'dark'));
    }

    neuerKnopf('kleiner', 'A\u2212', 'Schrift verkleinern', function () {
      stufeSetzen(schriftstufe - 1);
    });

    neuerKnopf('normal', 'A', 'Schriftgröße zurücksetzen', function () {
      stufeSetzen(0);
    });

    neuerKnopf('groesser', 'A+', 'Schrift vergrößern', function () {
      stufeSetzen(schriftstufe + 1);
    });

    neuerKnopf('kontrast', 'Hoher Kontrast', '', function () {
      hoherKontrast = !hoherKontrast;
      speichern('kontrast', hoherKontrast ? 'hoch' : 'normal');
      darstellungAnwenden();
      anzeigeAktualisieren();
    });

    neuerKnopf('dunkel', 'Dark Mode', '', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      speichern('theme', theme);
      darstellungAnwenden();
      anzeigeAktualisieren();
    });

    anzeigeAktualisieren();
    kopf.insertBefore(leiste, kopf.firstChild);
  }


  /* ---------- 3. Kontaktformular ---------- */

  function formularBauen() {
    var ziel = document.getElementById('kontaktformular');
    if (!ziel) {
      return;
    }

    // Feste Vorlage ohne Nutzereingaben, daher kein Sicherheitsrisiko
    ziel.innerHTML =
      '<form class="formular" novalidate>' +
        '<p class="formular-hinweis">Alle Felder sind Pflichtfelder.</p>' +

        '<div class="feld">' +
          '<label for="f-name">Name (Nachname, Vorname)</label>' +
          '<input id="f-name" name="name" type="text" autocomplete="name" ' +
            'placeholder="Mustermann, Max" required aria-describedby="f-name-fehler">' +
          '<p class="fehler" id="f-name-fehler"></p>' +
        '</div>' +

        '<div class="feld">' +
          '<label for="f-email">E-Mail-Adresse</label>' +
          '<input id="f-email" name="email" type="email" autocomplete="email" ' +
            'inputmode="email" placeholder="name@beispiel.de" required ' +
            'aria-describedby="f-email-fehler">' +
          '<p class="fehler" id="f-email-fehler"></p>' +
        '</div>' +

        '<div class="feld">' +
          '<label for="f-betreff">Betreff</label>' +
          '<input id="f-betreff" name="betreff" type="text" maxlength="120" required ' +
            'aria-describedby="f-betreff-fehler">' +
          '<p class="fehler" id="f-betreff-fehler"></p>' +
        '</div>' +

        '<div class="feld">' +
          '<label for="f-nachricht">Nachricht</label>' +
          '<textarea id="f-nachricht" name="nachricht" rows="8" maxlength="' + MAX_ZEICHEN + '" ' +
            'required aria-describedby="f-nachricht-fehler f-nachricht-zaehler"></textarea>' +
          '<p class="zaehler" id="f-nachricht-zaehler">0 / ' + MAX_ZEICHEN + ' Zeichen</p>' +
          '<p class="fehler" id="f-nachricht-fehler"></p>' +
        '</div>' +

        '<p class="formular-hinweis">Hinweise zur Verarbeitung Ihrer Angaben finden Sie in der ' +
          '<a href="datenschutz.html">Datenschutzerklärung</a>.</p>' +

        '<button type="submit" class="senden">Nachricht senden</button>' +
        '<p class="formular-status" role="status" aria-live="polite"></p>' +
      '</form>';

    var formular = ziel.querySelector('form');
    var status = ziel.querySelector('.formular-status');
    var zaehler = document.getElementById('f-nachricht-zaehler');

    var felder = {
      name: document.getElementById('f-name'),
      email: document.getElementById('f-email'),
      betreff: document.getElementById('f-betreff'),
      nachricht: document.getElementById('f-nachricht')
    };

    // Jede Regel liefert eine Fehlermeldung, oder einen leeren Text, wenn alles passt
    var regeln = {
      name: function (wert) {
        return wert.trim().length >= 2
          ? '' : 'Bitte geben Sie Ihren Namen ein (Nachname, Vorname).';
      },
      email: function (wert) {
        var email = wert.trim();
        if (email === '') {
          return 'Bitte geben Sie Ihre E-Mail-Adresse ein.';
        }
        return EMAIL_MUSTER.test(email)
          ? '' : 'Bitte geben Sie eine gültige E-Mail-Adresse ein, z. B. name@beispiel.de.';
      },
      betreff: function (wert) {
        return wert.trim() !== '' ? '' : 'Bitte geben Sie einen Betreff ein.';
      },
      nachricht: function (wert) {
        if (wert.trim() === '') {
          return 'Bitte geben Sie eine Nachricht ein.';
        }
        return wert.length <= MAX_ZEICHEN
          ? '' : 'Die Nachricht darf höchstens ' + MAX_ZEICHEN + ' Zeichen lang sein.';
      }
    };

    function fehlerAnzeigen(schluessel, text) {
      var feld = felder[schluessel];
      document.getElementById(feld.id + '-fehler').textContent = text;
      if (text) {
        feld.setAttribute('aria-invalid', 'true');
      } else {
        feld.removeAttribute('aria-invalid');
      }
    }

    function feldPruefen(schluessel) {
      var text = regeln[schluessel](felder[schluessel].value);
      fehlerAnzeigen(schluessel, text);
      return text === '';
    }

    function zaehlerAktualisieren() {
      zaehler.textContent = felder.nachricht.value.length + ' / ' + MAX_ZEICHEN + ' Zeichen';
    }

    // Prüfung beim Verlassen eines Feldes; Fehler verschwinden beim Korrigieren
    Object.keys(felder).forEach(function (schluessel) {
      felder[schluessel].addEventListener('blur', function () {
        feldPruefen(schluessel);
      });
      felder[schluessel].addEventListener('input', function () {
        if (felder[schluessel].getAttribute('aria-invalid') === 'true') {
          feldPruefen(schluessel);
        }
      });
    });

    felder.nachricht.addEventListener('input', zaehlerAktualisieren);

    formular.addEventListener('submit', function (ereignis) {
      ereignis.preventDefault();
      status.classList.remove('fehlerhaft');
      status.textContent = '';

      var ersterFehler = null;
      Object.keys(felder).forEach(function (schluessel) {
        if (!feldPruefen(schluessel) && !ersterFehler) {
          ersterFehler = felder[schluessel];
        }
      });

      if (ersterFehler) {
        status.classList.add('fehlerhaft');
        status.textContent = 'Bitte korrigieren Sie die markierten Felder.';
        ersterFehler.focus();
        return;
      }

      // Nachricht für das E-Mail-Programm zusammenstellen
      var betreff = 'Visitenkarte: ' + felder.betreff.value.trim();
      var text =
        'Name: ' + felder.name.value.trim() + '\n' +
        'E-Mail: ' + felder.email.value.trim() + '\n\n' +
        felder.nachricht.value.trim();

      var adresse = 'mailto:' + EMPFAENGER +
        '?subject=' + encodeURIComponent(betreff) +
        '&body=' + encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));

      window.location.href = adresse;

      // Rückmeldung (mit direktem Link als Alternative)
      status.textContent =
        'Ihr E-Mail-Programm wurde geöffnet. Bitte senden Sie die Nachricht dort ab. ' +
        'Öffnet sich nichts, schreiben Sie mir direkt an ';
      var link = document.createElement('a');
      link.href = 'mailto:' + EMPFAENGER;
      link.textContent = EMPFAENGER;
      status.appendChild(link);
      status.appendChild(document.createTextNode('.'));
    });
  }


  /* ---------- Start ---------- */

  function start() {
    werkzeugleisteBauen();
    formularBauen();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
