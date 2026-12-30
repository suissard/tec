/**
 * FORMULAIRES DU SITE TEC : contact + candidature bénévole
 * À coller dans : Google Sheet > Extensions > Apps Script.
 *
 * À chaque envoi depuis le site :
 *   1. une ligne est ajoutée dans l'onglet « Messages » ou « Bénévoles » ;
 *   2. un mail part vers les adresses ci-dessous.
 * Répondre au mail répond directement à la personne.
 */

// Adresses qui reçoivent les mails, séparées par une virgule. Seule ligne à modifier.
const DESTINATAIRE = 'contact@toulouse-esport-connect.fr';

const CONTACT = {
  onglet: 'Messages',
  colonnes: ['Reçu le', 'Nom', 'Email', 'Sujet', 'Message', 'Mail envoyé', 'Suivi'],
  suivi: 'À traiter',
};

const BENEVOLE = {
  onglet: 'Bénévoles',
  colonnes: [
    'Reçu le', 'Prénom', 'Nom', 'Email', 'Téléphone', 'Ville', 'Date de naissance', 'Domaines',
    'Disponibilités', 'Motivations', 'Compétences', 'Langues', 'Permis', 'Véhicule', 'Expérience',
    'Mail envoyé', 'Suivi',
  ],
  suivi: 'Entretien à planifier',
};

// Protection contre les robots : 20 envois au maximum toutes les 10 minutes.
const LIMITE = 20;

/** Test du formulaire de contact : une ligne et un mail doivent arriver. */
function tester() {
  recevoirContact({
    name: 'Test du formulaire',
    email: premiereAdresse(),
    subject: 'Test',
    message: 'Si vous lisez ce mail, le programme fonctionne.',
  });
}

/** Test du formulaire bénévole : crée l'onglet « Bénévoles » et envoie un mail. */
function testerBenevole() {
  recevoirBenevole({
    firstName: 'Test',
    lastName: 'Bénévole',
    email: premiereAdresse(),
    city: 'Toulouse',
    interests: ['Événementiel'],
    availability: ['Soirée'],
    motivations: 'Si vous lisez ce mail, le programme fonctionne.',
  });
}

/** Page affichée quand on ouvre l'adresse du programme dans un navigateur. */
function doGet() {
  return ContentService.createTextOutput('Formulaires TEC : le programme est en ligne.');
}

/** Reçoit les envois du site. */
function doPost(e) {
  try {
    const recu = JSON.parse(e.postData.contents);

    // Champ invisible : seul un robot le remplit. On fait semblant d'accepter.
    if (recu.trap) return repondre({ ok: true });
    if (tropDEnvois()) return repondre({ ok: false, error: 'limit' });

    const accepte = recu.type === 'benevole' ? recevoirBenevole(recu) : recevoirContact(recu);
    return repondre(accepte ? { ok: true } : { ok: false, error: 'invalid' });
  } catch (erreur) {
    console.error(erreur);
    return repondre({ ok: false, error: 'server' });
  }
}

function recevoirContact(recu) {
  const nom = ligneSimple(recu.name, 120);
  const email = ligneSimple(recu.email, 200);
  const sujet = ligneSimple(recu.subject, 200);
  const message = nettoyer(recu.message, 5000);
  if (!nom || !emailValide(email) || !sujet || !message) return false;

  enregistrer(CONTACT, [nom, email, sujet, message], {
    replyTo: email,
    subject: '[Site TEC] ' + sujet,
    body:
      'Nouveau message depuis le site.\n\n' +
      'Nom : ' + nom + '\nEmail : ' + email + '\nSujet : ' + sujet + '\n\n' + message,
  });
  return true;
}

function recevoirBenevole(recu) {
  const prenom = ligneSimple(recu.firstName, 80);
  const nom = ligneSimple(recu.lastName, 80);
  const email = ligneSimple(recu.email, 200);
  if (!prenom || !nom || !emailValide(email)) return false;

  const valeurs = [
    prenom, nom, email,
    ligneSimple(recu.phone, 40),
    ligneSimple(recu.city, 100),
    ligneSimple(recu.birthDate, 20),
    liste(recu.interests),
    liste(recu.availability),
    nettoyer(recu.motivations, 3000),
    liste(recu.skills),
    ligneSimple(recu.languages, 100),
    recu.hasDrivingLicence ? 'Oui' : 'Non',
    recu.hasVehicle ? 'Oui' : 'Non',
    nettoyer(recu.pastExperience, 3000),
  ];
  const resume = valeurs
    .map(function (valeur, i) {
      return valeur ? BENEVOLE.colonnes[i + 1] + ' : ' + valeur : '';
    })
    .filter(String)
    .join('\n');

  enregistrer(BENEVOLE, valeurs, {
    replyTo: email,
    subject: '[Site TEC] Candidature bénévole : ' + prenom + ' ' + nom,
    body: 'Nouvelle candidature bénévole. Prochaine étape : proposer un entretien.\n\n' + resume,
  });
  return true;
}

/** Ajoute la ligne d'abord, puis envoie le mail : rien n'est perdu si le mail échoue. */
function enregistrer(modele, valeurs, mail) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  let feuille, ligne;
  try {
    const classeur = SpreadsheetApp.getActiveSpreadsheet();
    feuille = classeur.getSheetByName(modele.onglet);
    if (!feuille) {
      feuille = classeur.insertSheet(modele.onglet);
      feuille.appendRow(modele.colonnes);
      feuille.setFrozenRows(1);
      feuille.getRange(1, 1, 1, modele.colonnes.length).setFontWeight('bold');
    }
    feuille.appendRow([new Date()].concat(valeurs.map(cellule), ['non', modele.suivi]));
    ligne = feuille.getLastRow();
    SpreadsheetApp.flush();
  } finally {
    verrou.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: DESTINATAIRE,
      replyTo: mail.replyTo,
      name: 'Site TEC',
      subject: mail.subject,
      body: mail.body + '\n\n---\nRépondez à ce mail pour écrire directement à cette personne.',
    });
    feuille.getRange(ligne, modele.colonnes.indexOf('Mail envoyé') + 1).setValue('oui');
  } catch (erreur) {
    // La ligne reste dans le tableau, avec « non » dans la colonne « Mail envoyé ».
    console.error(erreur);
  }
}

function tropDEnvois() {
  const cache = CacheService.getScriptCache();
  const total = Number(cache.get('total') || 0) + 1;
  cache.put('total', String(total), 600);
  return total > LIMITE;
}

function premiereAdresse() {
  return DESTINATAIRE.split(',')[0].trim();
}

function emailValide(email) {
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);
}

function nettoyer(valeur, max) {
  return String(valeur == null ? '' : valeur).trim().slice(0, max);
}

function ligneSimple(valeur, max) {
  return nettoyer(valeur, max).replace(/[\r\n]+/g, ' ');
}

function liste(valeurs) {
  return ligneSimple(Array.isArray(valeurs) ? valeurs.slice(0, 30).join(', ') : '', 1000);
}

/**
 * Empêche qu'un texte commençant par « = » soit exécuté comme une formule,
 * et garde le 0 au début des numéros de téléphone.
 */
function cellule(texte) {
  return /^[=+\-@\t\r0]/.test(texte) ? "'" + texte : texte;
}

function repondre(contenu) {
  return ContentService.createTextOutput(JSON.stringify(contenu)).setMimeType(
    ContentService.MimeType.JSON
  );
}
