'use strict';

/* ==========================================================================
   Darna– comportement du site
   1. Configuration
   2. Utilitaires de dates
   3. Règles de validation (fonctions pures : valeur -> message d'erreur ou '')
   4. Navigation responsive (menu)
   5. Formulaire de réservation
   6. Initialisation
   ========================================================================== */

/* 1. Configuration --------------------------------------------------------- */

// Doit rester identique au breakpoint mobile de style.css.
const MOBILE_NAV_QUERY = '(max-width: 48em)';

const RESERVATION_RULES = Object.freeze({
  minGuests: 1,
  maxGuests: 12,
  maxAdvanceDays: 90,
  closedWeekday: 1, // Convention de Date#getDay() : 0 = dimanche, 1 = lundi.
  minNameLength: 2,
  maxNameLength: 60,
});

// Lettres (accents et alphabet arabe inclus), espaces, tirets et apostrophes.
const NAME_PATTERN = /^\p{L}[\p{L}\s'’-]*$/u;

// Numéro tunisien à 8 chiffres, indicatif +216 ou 00216 facultatif.
const PHONE_PATTERN = /^(?:(?:\+|00)216[\s.-]?)?\d{2}[\s.-]?\d{3}[\s.-]?\d{3}$/;

const VALID_SERVICES = ['dejeuner', 'diner'];

/* 2. Utilitaires de dates -------------------------------------------------- */
/* Les dates sont manipulées en heure locale : `new Date('2026-12-20')` serait
   interprété en UTC et pourrait tomber la veille selon le fuseau horaire. */

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Date locale -> 'AAAA-MM-JJ', le format attendu par <input type="date">. */
function formatIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 'AAAA-MM-JJ' -> Date locale, ou null si le format ou le calendrier est invalide (ex. 2026-02-30). */
function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) {
    return null;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  const isRealDate =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isRealDate ? date : null;
}

/* 3. Règles de validation -------------------------------------------------- */

function validateName(value) {
  const name = value.trim();
  if (name === '') {
    return 'Saisissez votre nom et prénom.';
  }
  if (name.length < RESERVATION_RULES.minNameLength || name.length > RESERVATION_RULES.maxNameLength) {
    return `Le nom doit contenir entre ${RESERVATION_RULES.minNameLength} et ${RESERVATION_RULES.maxNameLength} caractères.`;
  }
  if (!NAME_PATTERN.test(name)) {
    return 'Le nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.';
  }
  return '';
}

function validatePhone(value) {
  const phone = value.trim();
  if (phone === '') {
    return 'Saisissez votre numéro de téléphone.';
  }
  if (!PHONE_PATTERN.test(phone)) {
    return 'Saisissez un numéro tunisien à 8 chiffres, par exemple 20 123 456.';
  }
  return '';
}

/**
 * @param {string} value Date au format AAAA-MM-JJ.
 * @param {Date} [today] Injectable pour pouvoir tester la règle à une date donnée.
 */
function validateDate(value, today = startOfDay(new Date())) {
  if (value === '') {
    return 'Choisissez une date.';
  }
  const date = parseIsoDate(value);
  if (date === null) {
    return 'La date saisie n’est pas valide.';
  }
  if (date < today) {
    return 'Choisissez aujourd’hui ou une date à venir.';
  }
  if (date > addDays(today, RESERVATION_RULES.maxAdvanceDays)) {
    return `Les réservations ouvrent ${RESERVATION_RULES.maxAdvanceDays} jours à l’avance au maximum.`;
  }
  if (date.getDay() === RESERVATION_RULES.closedWeekday) {
    const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(date);
    return `Le restaurant est fermé le ${weekday}. Choisissez un autre jour.`;
  }
  return '';
}

function validateService(value) {
  return VALID_SERVICES.includes(value) ? '' : 'Choisissez un service.';
}

function validateGuests(value) {
  if (value.trim() === '') {
    return 'Indiquez le nombre de personnes.';
  }
  const guests = Number(value);
  if (!Number.isInteger(guests)) {
    return 'Le nombre de personnes doit être un nombre entier.';
  }
  if (guests < RESERVATION_RULES.minGuests || guests > RESERVATION_RULES.maxGuests) {
    return `Nous acceptons de ${RESERVATION_RULES.minGuests} à ${RESERVATION_RULES.maxGuests} personnes par réservation. Pour un groupe plus important, appelez-nous.`;
  }
  return '';
}

// Associe chaque champ (attribut `name`) à sa règle.
const FIELD_VALIDATORS = new Map([
  ['name', validateName],
  ['phone', validatePhone],
  ['date', validateDate],
  ['service', validateService],
  ['guests', validateGuests],
]);

/* 4. Navigation responsive ------------------------------------------------- */

function initNavigation() {
  const nav = document.querySelector('.nav');
  const toggle = nav?.querySelector('.nav__toggle');
  if (!nav || !toggle) {
    return;
  }

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setOpen = (open) => {
    nav.classList.toggle('nav--open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  // Amélioration progressive : sans JavaScript, la liste de liens reste visible.
  nav.classList.add('nav--collapsible');
  toggle.hidden = false;

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  // Un clic sur un lien referme le menu (la page défile vers l'ancre).
  nav.addEventListener('click', (event) => {
    if (event.target.closest('.nav__link')) {
      setOpen(false);
    }
  });

  // Un clic en dehors du menu le referme.
  document.addEventListener('click', (event) => {
    if (isOpen() && !nav.contains(event.target)) {
      setOpen(false);
    }
  });

  // Échap referme le menu et rend le focus au bouton (accessibilité clavier).
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Le passage mobile <-> bureau réinitialise l'état du menu.
  window.matchMedia(MOBILE_NAV_QUERY).addEventListener('change', () => setOpen(false));
}

/* 5. Formulaire de réservation --------------------------------------------- */

/** Affiche (ou efface, si message vide) l'erreur d'un champ. Retourne true si le champ est valide. */
function showFieldError(field, message) {
  document.getElementById(`${field.id}-error`).textContent = message;
  field.setAttribute('aria-invalid', String(message !== ''));
  return message === '';
}

function validateField(field) {
  const validate = FIELD_VALIDATORS.get(field.name);
  return showFieldError(field, validate(field.value));
}

/** Contraint le sélecteur de date natif à la fenêtre de réservation. */
function setDateBounds(input) {
  const today = startOfDay(new Date());
  input.min = formatIsoDate(today);
  input.max = formatIsoDate(addDays(today, RESERVATION_RULES.maxAdvanceDays));
}

/**
 * Compose le message de confirmation. Tout est inséré via textContent par
 * l'appelant : les saisies de l'utilisateur ne sont jamais interprétées comme du HTML.
 */
function buildConfirmation({ name, phone, date, guests, serviceLabel }) {
  const dateLabel = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(parseIsoDate(date));
  const guestsLabel = `${guests} personne${Number(guests) > 1 ? 's' : ''}`;
  return `Merci ${name.trim()} ! Votre demande pour ${guestsLabel}, le ${dateLabel} (${serviceLabel}), a bien été prise en compte. Nous vous appellerons au ${phone.trim()} pour la confirmer.`;
}

function initReservationForm() {
  const form = document.getElementById('reservation-form');
  if (!form) {
    return;
  }

  const status = form.querySelector('.form__status');
  const fields = Array.from(form.elements).filter((element) => FIELD_VALIDATORS.has(element.name));

  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle('form__status--error', isError);
  };

  setDateBounds(form.elements.date);

  // Validation à la sortie d'un champ (focusout, contrairement à blur, se propage jusqu'au formulaire).
  form.addEventListener('focusout', (event) => {
    if (FIELD_VALIDATORS.has(event.target.name)) {
      validateField(event.target);
    }
  });

  // Une fois un champ en erreur, on le revalide à chaque frappe pour que le message disparaisse dès la correction.
  form.addEventListener('input', (event) => {
    if (event.target.getAttribute('aria-invalid') === 'true') {
      validateField(event.target);
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setStatus('');

    // `filter` n'a pas de court-circuit : tous les champs sont validés, donc toutes les erreurs s'affichent d'un coup.
    const invalidFields = fields.filter((field) => !validateField(field));
    if (invalidFields.length > 0) {
      setStatus('Corrigez les champs signalés avant d’envoyer la demande.', true);
      invalidFields[0].focus();
      return;
    }

    const { name, phone, date, guests, service } = form.elements;
    const confirmation = buildConfirmation({
      name: name.value,
      phone: phone.value,
      date: date.value,
      guests: guests.value,
      serviceLabel: service.selectedOptions[0].textContent,
    });

    // Aucun serveur dans ce TP : c'est ici qu'un appel `fetch()` vers une API enverrait la demande.
    form.reset();
    fields.forEach((field) => showFieldError(field, ''));
    setStatus(confirmation);
  });
}

initNavigation();
initReservationForm();