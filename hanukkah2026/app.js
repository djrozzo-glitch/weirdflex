'use strict';

const $ = (id) => document.getElementById(id);
const isRussian = document.documentElement.lang === 'ru';
const localized = isRussian && typeof russianCopy !== 'undefined' ? russianCopy : {};
const locale = isRussian ? 'ru' : 'en';
function t(template, values = {}) {
  const message = localized[template] ?? template;
  return message.replace(/\{(\w+)\}/g, (placeholder, key) => values[key] ?? placeholder);
}
const DAY = 86_400_000;
const MINUTE = 60_000;
const dates = Array.from({length: 8}, (_, i) => new Date(Date.UTC(2026, 11, 4 + i)));
const numbers = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const ordinals = isRussian
  ? ['первую', 'вторую', 'третью', 'четвёртую', 'пятую', 'шестую', 'седьмую', 'восьмую']
  : ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
function candleCount(count) {
  if (!isRussian) return count === 1 ? 'One candle' : `${count} candles`;
  const unit = count === 1 ? 'свеча' : count < 5 ? 'свечи' : 'свечей';
  return `${count} ${unit}`;
}
// Additional city centers and time zones are sourced from GeoNames (CC BY 4.0).
const cities = {
  "Abu Dhabi": [24.45118, 54.39696, "Asia/Dubai"],
  "Adelaide": [-34.92866, 138.59863, "Australia/Adelaide"],
  "Amsterdam": [52.3676, 4.9041, "Europe/Amsterdam"],
  "Athens": [37.98376, 23.72784, "Europe/Athens"],
  "Auckland": [-36.84853, 174.76349, "Pacific/Auckland"],
  "Bangkok": [13.75398, 100.50144, "Asia/Bangkok"],
  "Barcelona": [41.38879, 2.15899, "Europe/Madrid"],
  "Beijing": [39.9075, 116.39723, "Asia/Shanghai"],
  "Belgrade": [44.80401, 20.46513, "Europe/Belgrade"],
  "Berlin": [52.52, 13.405, "Europe/Berlin"],
  "Boston": [42.35843, -71.05977, "America/New_York"],
  "Brisbane": [-27.46794, 153.02809, "Australia/Brisbane"],
  "Brussels": [50.85045, 4.34878, "Europe/Brussels"],
  "Budapest": [47.49835, 19.04045, "Europe/Budapest"],
  "Buenos Aires": [-34.61315, -58.37723, "America/Argentina/Buenos_Aires"],
  "Cairo": [30.06263, 31.24967, "Africa/Cairo"],
  "Cape Town": [-33.92584, 18.42322, "Africa/Johannesburg"],
  "Casablanca": [33.58831, -7.61138, "Africa/Casablanca"],
  "Chicago": [41.85003, -87.65005, "America/Chicago"],
  "Copenhagen": [55.67594, 12.56553, "Europe/Copenhagen"],
  "Denver": [39.73915, -104.9847, "America/Denver"],
  "Doha": [25.28545, 51.53096, "Asia/Qatar"],
  "Dubai": [25.20472, 55.27083, "Asia/Dubai"],
  "Dublin": [53.33306, -6.24889, "Europe/Dublin"],
  "Edinburgh": [55.95206, -3.19648, "Europe/London"],
  "Frankfurt am Main": [50.11552, 8.68417, "Europe/Berlin"],
  "Geneva": [46.20222, 6.14569, "Europe/Zurich"],
  "Haifa": [32.81303, 34.99928, "Asia/Jerusalem"],
  "Helsinki": [60.16952, 24.93545, "Europe/Helsinki"],
  "Hong Kong": [22.27832, 114.17469, "Asia/Hong_Kong"],
  "Honolulu": [21.30694, -157.85833, "Pacific/Honolulu"],
  "Istanbul": [41.01384, 28.94966, "Europe/Istanbul"],
  "Jerusalem": [31.7683, 35.2137, "Asia/Jerusalem", 40],
  "Kyiv": [50.45466, 30.5238, "Europe/Kyiv"],
  "Lisbon": [38.72509, -9.1498, "Europe/Lisbon"],
  "London": [51.5074, -0.1278, "Europe/London"],
  "Los Angeles": [34.0522, -118.2437, "America/Los_Angeles"],
  "Madrid": [40.4165, -3.70256, "Europe/Madrid"],
  "Melbourne": [-37.814, 144.96332, "Australia/Melbourne"],
  "Mexico City": [19.42847, -99.12766, "America/Mexico_City"],
  "Miami": [25.77427, -80.19366, "America/New_York"],
  "Milan": [45.46427, 9.18951, "Europe/Rome"],
  "Montréal": [45.50884, -73.58781, "America/Toronto"],
  "Moscow": [55.75204, 37.61781, "Europe/Moscow"],
  "Mumbai": [19.07283, 72.88261, "Asia/Kolkata"],
  "Munich": [48.13743, 11.57549, "Europe/Berlin"],
  "Muscat": [23.58413, 58.40778, "Asia/Muscat"],
  "New Delhi": [28.62137, 77.2148, "Asia/Kolkata"],
  "New York": [40.7128, -74.006, "America/New_York"],
  "Oslo": [59.91273, 10.74609, "Europe/Oslo"],
  "Paris": [48.8566, 2.3522, "Europe/Paris"],
  "Perth": [-31.95224, 115.8614, "Australia/Perth"],
  "Prague": [50.08804, 14.42076, "Europe/Prague"],
  "Reykjavík": [64.13548, -21.89541, "Atlantic/Reykjavik"],
  "Riyadh": [24.68773, 46.72185, "Asia/Riyadh"],
  "Rome": [41.89193, 12.51133, "Europe/Rome"],
  "Rotterdam": [51.9225, 4.47917, "Europe/Amsterdam"],
  "San Francisco": [37.77493, -122.41942, "America/Los_Angeles"],
  "Santiago": [-33.45694, -70.64827, "America/Santiago"],
  "Seattle": [47.60621, -122.33207, "America/Los_Angeles"],
  "Seoul": [37.566, 126.9784, "Asia/Seoul"],
  "Shanghai": [31.22222, 121.45806, "Asia/Shanghai"],
  "Singapore": [1.28967, 103.85007, "Asia/Singapore"],
  "Stockholm": [59.32938, 18.06871, "Europe/Stockholm"],
  "Sydney": [-33.8688, 151.2093, "Australia/Sydney"],
  "São Paulo": [-23.5475, -46.63611, "America/Sao_Paulo"],
  "Tbilisi": [41.69143, 44.83412, "Asia/Tbilisi"],
  "Tel Aviv": [32.0853, 34.7818, "Asia/Jerusalem"],
  "The Hague": [52.07667, 4.29861, "Europe/Amsterdam"],
  "Tokyo": [35.6895, 139.69171, "Asia/Tokyo"],
  "Toronto": [43.6532, -79.3832, "America/Toronto"],
  "Utrecht": [52.09083, 5.12222, "Europe/Amsterdam"],
  "Vancouver": [49.24966, -123.11934, "America/Vancouver"],
  "Vienna": [48.20849, 16.37208, "Europe/Vienna"],
  "Warsaw": [52.22977, 21.01178, "Europe/Warsaw"],
  "Zürich": [47.36667, 8.55, "Europe/Zurich"],
};
const blessings = [
  {title: 'Blessing over the candles', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל חֲנֻכָּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, asher kid’shanu b’mitzvotav v’tzivanu l’hadlik ner shel Hanukkah.', english: 'Blessed are You, our God, Sovereign of the universe, who made us holy through Your commandments and instructed us to kindle the Hanukkah light.'},
  {title: 'Blessing for the miracles', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, she-asah nissim la-avoteinu ba-yamim ha-hem ba-zman ha-zeh.', english: 'Blessed are You, our God, Sovereign of the universe, who worked miracles for our ancestors in those days at this season.'},
  {title: 'Shehecheyanu', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, shehecheyanu v’kiy’manu v’higi’anu la-zman ha-zeh.', english: 'Blessed are You, our God, Sovereign of the universe, who gave us life, sustained us, and brought us to this season.'}
];
const afterLightingReadings = [
  {
    title: 'Hanerot Halalu',
    hebrew: 'הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין עַל הַתְּשׁוּעוֹת וְעַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.\nוְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֶם, אֶלָּא לִרְאוֹתָם בִּלְבָד, כְּדֵי לְהוֹדוֹת וּלְהַלֵּל לְשִׁמְךָ הַגָּדוֹל עַל נִסֶּיךָ וְעַל נִפְלְאוֹתֶיךָ וְעַל יְשׁוּעֹתֶיךָ.',
    words: 'Ha-nerot halalu anu madlikin al ha-teshuot ve-al ha-nissim ve-al ha-niflaot, she-asita la-avoteinu ba-yamim ha-hem ba-zman ha-zeh, al yedei kohanekha ha-kedoshim.\nVe-khol shemonat yemei Hanukkah, ha-nerot halalu kodesh hem, ve-ein lanu reshut le-hishtamesh bahem, ela lirotam bilvad, kedei le-hodot u-lehalel le-shimkha ha-gadol al nissekha ve-al nifleotekha ve-al yeshuotekha.',
    english: 'We kindle these lights for the rescues, miracles, and wonders You worked for our ancestors in those days at this season, through Your holy priests. Throughout the eight days of Hanukkah, these lights are sacred. We may only look at them, so that we may thank and praise Your great name for Your miracles, wonders, and rescues.'
  },
  {
    title: 'Maoz Tzur',
    hebrew: 'מָעוֹז צוּר יְשׁוּעָתִי, לְךָ נָאֶה לְשַׁבֵּחַ.\nתִּכּוֹן בֵּית תְּפִלָּתִי, וְשָׁם תּוֹדָה נְזַבֵּחַ.\nלְעֵת תָּכִין מַטְבֵּחַ, מִצָּר הַמְנַבֵּחַ.\nאָז אֶגְמֹר בְּשִׁיר מִזְמוֹר, חֲנֻכַּת הַמִּזְבֵּחַ.',
    words: 'Ma’oz tzur yeshu’ati, l’kha na’eh l’shabe’ach. Tikon beit t’filati, v’sham todah n’zabe’ach. L’et takhin matbe’ach mi-tzar ha-m’nabe’ach. Az egmor b’shir mizmor, hanukat ha-mizbe’ach.',
    english: 'Rock of my deliverance, You are worthy of praise. Restore my house of prayer, where we will offer thanks. When the oppressor has fallen, I will sing a song of dedication for the altar.'
  }
];

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Continue in memory when storage is disabled. */ }
}
function citySettings(name) {
  const [lat, lon, tz, friday = 18] = cities[name];
  return {name, lat, lon, tz, friday, weekday: 'sunset', nightfall: 'angle'};
}
let settings = load('eight-lights:location', citySettings('Amsterdam'));
if (settings.name === 'Custom location') settings = {...settings, name: 'Saved location'};
let sessions = load('eight-lights:2026:sessions', {});
let schedule;
let selected = null;
let practice = null;
let previousView;
let pendingGeo = 0;

// Refine the descending crossing with equatorial solar coordinates and sidereal time.
function altitude(time, lat, lon) {
  const rad = Math.PI / 180;
  const d = time / DAY - 10957.5;
  const t = d / 36525;
  const meanLongitude = 280.46646 + t * (36000.76983 + t * 0.0003032);
  const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * rad;
  const longitude = (meanLongitude + Math.sin(anomaly) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly) * 0.000289) * rad;
  const tilt = (23.439291 - 0.0130042 * t) * rad;
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const hourAngle = ((280.46061837 + 360.98564736629 * d + lon) % 360) * rad - rightAscension;
  return Math.asin(Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hourAngle)) / rad;
}
function descendingCrossing(day, location, target) {
  const noon = +day + (720 - 4 * location.lon) * MINUTE;
  const elevation = (time) => altitude(time, location.lat, location.lon);
  let low = noon - 20 * MINUTE;
  const end = noon + 12 * 60 * MINUTE + 20 * MINUTE;
  for (let high = low + 5 * MINUTE; high <= end; high += 5 * MINUTE) {
    if (elevation(low) >= target && elevation(high) < target) {
      let left = low;
      let right = high;
      while (right - left > 1000) {
        const middle = (left + right) / 2;
        if (elevation(middle) >= target) left = middle;
        else right = middle;
      }
      return Math.round(right / MINUTE) * MINUTE;
    }
    low = high;
  }
  return null;
}
function localParts(time, tz) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23'}).formatToParts(time);
  return Object.fromEntries(parts.filter(({type}) => type !== 'literal').map(({type, value}) => [type, Number(value)]));
}
function solarForCivilDate(date, location, target) {
  for (const shift of [0, -DAY, DAY]) {
    const event = descendingCrossing(+date + shift, location, target);
    if (event === null) continue;
    const {year, month, day} = localParts(event, location.tz);
    if (Date.UTC(year, month - 1, day) === +date) return event;
  }
  return null;
}
function effectiveNightfall(date, location, sunset) {
  if (sunset === null) return null;
  if (location.nightfall !== 'angle') return sunset + Number(location.nightfall) * MINUTE;
  const todayNightfall = solarForCivilDate(date, location, -8.5);
  if (todayNightfall !== null && todayNightfall > sunset) return todayNightfall;
  const nextNightfall = solarForCivilDate(new Date(+date + DAY), location, -8.5);
  return nextNightfall !== null && nextNightfall > sunset && nextNightfall - sunset < DAY / 2 ? nextNightfall : null;
}
function makeSchedule(location) {
  return dates.map((date) => {
    const sunset = solarForCivilDate(date, location, -0.833);
    const nightfall = effectiveNightfall(date, location, sunset);
    const weekday = date.getUTCDay();
    const onFriday = weekday === 5;
    const onSaturday = weekday === 6;
    const useNightfall = onSaturday || (!onFriday && location.weekday === 'nightfall');
    let opening = useNightfall ? nightfall : sunset;
    if (onFriday && sunset !== null) opening = sunset - location.friday * MINUTE;
    return {sunset, nightfall, opening, onFriday, onSaturday, useNightfall};
  });
}
function timeLabel(value) {
  if (value === null) return t('Unavailable');
  return new Intl.DateTimeFormat('en-GB', {timeZone: settings.tz, hour: '2-digit', minute: '2-digit'}).format(value);
}
function ritualDay(now) {
  const {year, month, day, hour} = localParts(now, settings.tz);
  return Date.UTC(year, month - 1, day) - (hour < 6 ? DAY : 0);
}
function todayIndex(now) { return (ritualDay(now) - +dates[0]) / DAY; }
function currentIndex(now) { return selected ?? Math.max(0, Math.min(7, todayIndex(now))); }
function canLight(index, now) {
  const {opening} = schedule[index];
  return todayIndex(now) === index && opening !== null && now >= opening;
}
function newSession() { return {step: 'setup', lit: 0, includeThird: false}; }
function activeSession(index) { return practice?.index === index ? practice.session : sessions[index]; }
function displayedNight(index, today, available) {
  if (selected !== null || index !== today || available || sessions[index]) return index;
  const previous = dates.findLastIndex((_, night) => night < index && sessions[night]?.step === 'done');
  return previous < 0 ? index : previous;
}
function lightInstruction(index) {
  const night = schedule[index];
  if (night.onFriday) return t('Light the Hanukkah candles before the Shabbat candles and before sunset.');
  if (night.onSaturday) return t('Light after Shabbat has ended. At home, many communities make Havdalah first. Follow your custom.');
  return night.useNightfall ? t('Your chosen lighting time is nightfall.') : t('Your chosen lighting time is sunset. Some communities light at nightfall.');
}
function createCandles() {
  for (let position = 0; position < 9; position++) {
    const button = document.createElement('button');
    button.className = 'candle';
    button.type = 'button';
    button.style.setProperty('--x', `${6 + position * 11}%`);
    button.innerHTML = '<span class="cup" aria-hidden="true"></span><span class="wax" aria-hidden="true"><span class="wick"></span><span class="flame"></span></span>';
    button.addEventListener('click', advance);
    $('candles').append(button);
  }

}
function readingParagraphs(reading) {
  const hebrew = document.createElement('p');
  hebrew.className = 'reading-hebrew';
  hebrew.lang = 'he';
  hebrew.dir = 'rtl';
  hebrew.textContent = reading.hebrew;
  const pronunciation = document.createElement('p');
  pronunciation.className = 'reading-pronunciation';
  pronunciation.textContent = t(reading.words);
  const translation = document.createElement('p');
  translation.className = 'reading-translation';
  translation.textContent = t(reading.english);
  return [hebrew, pronunciation, translation];
}
function songDetails(reading) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = t(reading.title);
  const versions = document.createElement('dl');
  versions.className = 'reading-versions';
  const labels = ['Hebrew', 'Pronunciation', 'Translation'];
  readingParagraphs(reading).forEach((paragraph, index) => {
    const label = document.createElement('dt');
    label.textContent = t(labels[index]);
    const version = document.createElement('dd');
    version.append(paragraph);
    versions.append(label, version);
  });
  details.append(summary, versions);
  return details;
}
function renderSongs() {
  const songs = $('songs');
  if (!songs.childElementCount) songs.append(...afterLightingReadings.map(songDetails));
}
function paintCandles(index, session, enabled, showLastLit = false) {
  const lit = session?.lit ?? 0;
  const shamashLit = !!session && session.step !== 'setup' && session.step !== 'shamash';
  const buttons = Array.from($('candles').children);
  buttons.forEach((button, position) => {
    const helper = position === 4;
    const candle = position < 4 ? 8 - position : 9 - position;
    const hasWax = helper || candle <= index + 1;
    const isLit = helper ? shamashLit : hasWax && candle > index + 1 - lit;
    const next = enabled && (helper ? session?.step === 'shamash' : session?.step === 'light' && candle === index + 1 - lit);
    button.classList.toggle('helper', helper);
    button.classList.toggle('has-wax', hasWax);
    button.classList.toggle('lit', isLit);
    button.classList.toggle('next', next);
    button.disabled = !next;
    button.setAttribute('aria-hidden', String(!next));
    button.setAttribute('aria-label', helper ? t('Light the shamash') : t('Light Hanukkah candle {number} of {count}', {number: lit + 1, count: index + 1}));
  });
  document.querySelector('.stage').classList.toggle('has-flame', shamashLit);
  const count = index + 1;
  const candles = candleCount(count);
  const description = lit === count ? t('{candles} lit, plus the shamash', {candles})
    : lit > 0 ? t('{lit} of {count} candles lit, plus the shamash', {lit, count})
    : t('{candles} and the shamash', {candles}) + (shamashLit ? ` · ${t('shamash lit')}` : '');
  $('candle-description').textContent = showLastLit ? t('Last lit · {description}', {description}) : description;
}
function renderCalendar(index, now) {
  const list = $('night-list');
  if (!list.children.length) dates.forEach((date, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'night';
    button.innerHTML = `<span class="night-title">${t('Night {night}', {night: i + 1})}</span><span class="night-date">${t('Dec {day}', {day: date.getUTCDate()})} <i class="saved-dot" hidden aria-hidden="true"></i></span><span class="night-time"></span><span class="night-timing-note" hidden></span>`;
    button.addEventListener('click', () => {
      if (practice?.index !== i) practice = null;
      selected = i;
      render();
    });
    list.append(button);
  });
  [...list.children].forEach((button, i) => {
    const {opening, onFriday, onSaturday} = schedule[i];
    const time = timeLabel(opening);
    const timingNote = onSaturday ? t('After Shabbat') : onFriday ? t('Before Shabbat') : '';
    const note = button.querySelector('.night-timing-note');
    const done = sessions[i]?.step === 'done';
    button.setAttribute('aria-pressed', String(i === index));
    button.querySelector('.saved-dot').hidden = !done;
    button.querySelector('.night-time').textContent = opening === null ? '—' : time;
    note.textContent = timingNote;
    note.hidden = !timingNote;
    button.setAttribute('aria-label', [t('Night {night}', {night: i + 1}), t('December {day}', {day: dates[i].getUTCDate()}), time, timingNote, done && t('lit')].filter(Boolean).join(', '));
    if (i === todayIndex(now)) button.setAttribute('aria-current', 'date');
    else button.removeAttribute('aria-current');
  });
}
function displayCountdown(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days && t('{value}d', {value: days}), hours && t('{value}h', {value: hours}), t('{value}m', {value: minutes}), t('{value}s', {value: seconds % 60})].filter(Boolean).join(' ');
}
function render(now = Date.now()) {
  const index = currentIndex(now);
  const today = todayIndex(now);
  const session = activeSession(index);
  const night = schedule[index];
  const practicing = practice?.index === index;
  const available = canLight(index, now);
  const interactive = practicing || available;
  const stageIndex = displayedNight(index, today, available);
  const showLastLit = stageIndex !== index;
  const step = !interactive && session?.step !== 'done' ? 'idle' : session?.step ?? 'idle';
  const view = JSON.stringify([index, today, stageIndex, practicing, available, step, sessions, session, settings]);
  if (view === previousView) {
    updateClock(now, index, available, session, practicing, step);
    return;
  }
  previousView = view;
  paintCandles(stageIndex, showLastLit ? sessions[stageIndex] : session, interactive && !showLastLit, showLastLit);
  renderCalendar(index, now);
  $('location-name').textContent = t(settings.name);
  $('stage-night').textContent = t('NIGHT {word}', {word: numbers[stageIndex].toUpperCase(), night: stageIndex + 1});
  $('stage-date').textContent = t('DECEMBER {day}', {day: dates[stageIndex].getUTCDate()});
  $('follow-today').hidden = selected === null;
  $('mode').hidden = !practicing;
  $('ritual').dataset.step = step;
  $('ritual-kicker').textContent = step === 'idle' ? today === index ? t('TONIGHT') : t('NIGHT {night}', {night: index + 1}) : t('NIGHT {night} OF 8', {night: index + 1});
  $('timing').hidden = step !== 'idle';
  $('time-value').textContent = timeLabel(night.opening);
  $('sunset-value').textContent = timeLabel(night.sunset);
  $('time-label').textContent = night.onSaturday ? t('After Shabbat') : t('Candle lighting');
  $('readings').hidden = true;
  $('after-lighting').hidden = step !== 'done';
  $('primary').disabled = false;
  $('primary').hidden = false;
  $('secondary').hidden = !practicing;
  $('secondary').textContent = practicing ? t('Exit practice') : t('Practice this night');
  let title = t('Light the {ordinal} candle', {ordinal: ordinals[index]});
  let copy = lightInstruction(index);
  let action = session ? t('Continue lighting') : t('Begin lighting');
  if (step === 'idle') {
    $('primary').hidden = !available;
    $('secondary').hidden = available;
    if (available && night.onFriday && now >= night.sunset) {
      copy = t('The traditional Friday lighting was before sunset and before the Shabbat candles. You can follow the digital ritual here.');
    }
  } else if (step === 'setup') {
    title = index === 0 ? t('Set the first candle') : t('Set {count} candles', {count: numbers[index], candles: candleCount(index + 1)});
    copy = index === 0 ? t('Place the first candle at the far right. The raised candle in the middle is the shamash, the helper candle.') : t('Fill {count} holders starting at the far right. Add the newest candle to the left of the others. The raised shamash lights them all.', {count: numbers[index], candles: candleCount(index + 1)});
    action = t('Candles are ready');
    if (index > 0) {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = session.includeThird;
      checkbox.addEventListener('change', () => {
        session.includeThird = checkbox.checked;
        if (!practicing) save('eight-lights:2026:sessions', sessions);
      });
      const label = document.createElement('label');
      label.className = 'first-time';
      label.append(checkbox, t(' This is my first lighting this Hanukkah'));
      $('readings').replaceChildren(label);
      $('readings').hidden = false;
    }
  } else if (step === 'shamash') {
    title = t('Light the shamash');
    copy = t('Kindle the raised helper candle first. You can tap it on the Hanukkiah or use the button below.');
    action = t('Light the shamash');
  } else if (step.startsWith('blessing-')) {
    const i = Number(step.at(-1));
    title = t(blessings[i].title);
    const total = index === 0 || session.includeThird ? 3 : 2;
    copy = t('Blessing {number} of {total}.', {number: i + 1, total}) + ' ' + (practicing ? t('Read along to learn the words.') : t('Follow along while holding the lit shamash.'));
    action = i + 1 === total ? t('Continue to the candles') : t('Next blessing');
    $('readings').replaceChildren(...readingParagraphs(blessings[i]));
    $('readings').hidden = false;
  } else if (step === 'light') {
    title = session.lit === 0 ? t('Light the newest candle') : t('Light the next candle');
    copy = session.lit === 0 ? t('Use the shamash to kindle the highlighted candle. Start with the leftmost candle you set out.') : t('Keep moving to the right, using the shamash for each candle.');
    action = t('Light candle {number} of {count}', {number: session.lit + 1, count: index + 1});
  } else if (step === 'done') {
    title = practicing ? t('Practice complete') : t('Let the lights shine');
    copy = t('Return the shamash to its holder. Traditionally, the lights are set aside to look at and enjoy. Read Hanerot Halalu or sing Maoz Tzur.');
    renderSongs();
    $('primary').hidden = true;
  }
  $('ritual-title').textContent = title;
  $('ritual-copy').textContent = copy;
  $('primary').textContent = action;
  updateClock(now, index, available, session, practicing, step);
}
function updateClock(now, index, available, session, practicing, step) {
  const opening = schedule[index].opening;
  let label = '';
  if (step === 'idle' && !available) {
    if (opening === null) label = t('Local lighting time is unavailable.');
    else if (now < opening) label = t('Lighting opens in {time}', {time: displayCountdown(opening - now)});
    else label = t('The lighting window for this night has ended.');
  }
  if (step === 'done' && !practicing) {
    const remaining = session.until - now;
    label = remaining > 0 ? t('Time with the lights · {time}', {time: displayCountdown(remaining)}) : t('Your lighting is saved on this device.');
  }
  $('countdown').hidden = !label;
  $('countdown').textContent = label;
}
function advance(event) {
  const now = Date.now();
  const index = currentIndex(now);
  const practicing = practice?.index === index;
  if (!practicing && !canLight(index, now)) return;
  const session = activeSession(index);
  if (!session) sessions[index] = newSession();
  else if (session.step === 'setup') session.step = 'shamash';
  else if (session.step === 'shamash') session.step = 'blessing-0';
  else if (session.step.startsWith('blessing-')) {
    const i = Number(session.step.at(-1));
    const total = index === 0 || session.includeThird ? 3 : 2;
    session.step = i + 1 === total ? 'light' : `blessing-${i + 1}`;
  } else if (session.step === 'light') {
    session.lit++;
    if (session.lit === index + 1) {
      session.step = 'done';
      const {nightfall} = schedule[index];
      session.until = Math.max(now, nightfall ?? now) + 30 * MINUTE;
    }
  }
  if (!practicing) save('eight-lights:2026:sessions', sessions);
  render(now);
  $('announcement').textContent = `${$('ritual-title').textContent}. ${$('candle-description').textContent}.`;
  const nextCandle = $('candles').querySelector('.next');
  if (event.currentTarget.classList.contains('candle') && nextCandle) nextCandle.focus({preventScroll:true});
  else if (session?.step !== 'light' || event.currentTarget.classList.contains('candle')) $('ritual-title').focus();
}

const dialog = $('location-dialog');
const citySelect = $('city');
const deviceOption = new Option('My device location', 'device');
let draftDevice = null;

function utcOffset(timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {timeZone, timeZoneName: 'longOffset'}).formatToParts(dates[0]);
  const zone = parts.find(({type}) => type === 'timeZoneName').value;
  const [, sign, hours, minutes] = /^GMT([+-])(\d{2}):(\d{2})$/.exec(zone) ?? [];
  return sign ? (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) : 0;
}
function offsetLabel(offset) {
  const minutes = Math.abs(offset);
  const hoursText = String(Math.floor(minutes / 60)).padStart(2, '0');
  const minutesText = String(minutes % 60).padStart(2, '0');
  return `UTC${offset < 0 ? '−' : '+'}${hoursText}:${minutesText}`;
}
function populateCities() {
  const groups = new Map();
  for (const name of Object.keys(cities)) {
    const offset = utcOffset(citySettings(name).tz);
    if (!groups.has(offset)) groups.set(offset, []);
    groups.get(offset).push(name);
  }
  for (const [offset, names] of [...groups].sort(([a], [b]) => a - b)) {
    const group = document.createElement('optgroup');
    group.label = offsetLabel(offset);
    for (const name of names.sort((a, b) => t(a).localeCompare(t(b), locale))) group.append(new Option(t(name), name));
    citySelect.append(group);
  }
}
function showDeviceLocation(location) {
  draftDevice = location;
  if (location) {
    deviceOption.text = t(location.name);
    citySelect.prepend(deviceOption);
    citySelect.value = deviceOption.value;
  } else {
    deviceOption.remove();
  }
}
function locationStatus(message = '') { $('form-status').textContent = message; }
function setGeolocationPending(pending) {
  $('use-device').disabled = pending;
  $('save-location').disabled = pending;
}

populateCities();
$('location-open').addEventListener('click', () => {
  const preset = Object.hasOwn(cities, settings.name);
  showDeviceLocation(preset ? null : settings);
  if (preset) citySelect.value = settings.name;
  $('friday-lead').value = settings.friday;
  $('weekday-rule').value = settings.weekday;
  $('nightfall-rule').value = settings.nightfall;
  locationStatus();
  dialog.showModal();
});
$('location-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  pendingGeo++;
  setGeolocationPending(false);
});
citySelect.addEventListener('change', () => {
  pendingGeo++;
  setGeolocationPending(false);
  locationStatus();
  const choice = citySelect.value === deviceOption.value ? draftDevice : citySettings(citySelect.value);
  $('friday-lead').value = choice.friday;
});
$('use-device').addEventListener('click', () => {
  if (!navigator.geolocation) { locationStatus(t('Device location is unavailable. Choose a city.')); return; }
  const request = ++pendingGeo;
  setGeolocationPending(true);
  locationStatus(t('Finding your location…'));
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if (request !== pendingGeo || !dialog.open) return;
    setGeolocationPending(false);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    showDeviceLocation({name: 'My device location', lat: coords.latitude, lon: coords.longitude, tz, friday: 18});
    $('friday-lead').value = draftDevice.friday;
    locationStatus(t('Location found. Times use your device’s time zone ({offset}).', {offset: offsetLabel(utcOffset(tz))}));
  }, () => {
    if (request !== pendingGeo || !dialog.open) return;
    setGeolocationPending(false);
    locationStatus(t('Location access was unavailable. Choose a city.'));
  }, {timeout: 10000, maximumAge: 300000});
});
$('location-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const choice = citySelect.value === deviceOption.value ? draftDevice : citySettings(citySelect.value);
  settings = {...choice, friday: $('friday-lead').valueAsNumber, weekday: $('weekday-rule').value, nightfall: $('nightfall-rule').value};
  schedule = makeSchedule(settings);
  save('eight-lights:location', settings);
  dialog.close();
  render();
});
$('primary').addEventListener('click', advance);
$('secondary').addEventListener('click', () => {
  if (practice) practice = null;
  else {
    selected = currentIndex(Date.now());
    practice = {index: selected, session: newSession()};
  }
  render();
  $('ritual-title').focus();
});
$('follow-today').addEventListener('click', () => {
  selected = null;
  practice = null;
  render();
  $('ritual-title').focus();
});

const musicButton = $('music-toggle');
const musicHint = $('music-hint');
const musicFile = new URL('audio/dreidl.mp3', document.currentScript.src);
const musicPreference = isRussian ? 'eight-lights:music:ru' : 'eight-lights:music';
// Skip the near-silent pre-roll in the untagged MP3, including at the loop seam.
const dreidlLoopStart = 0.058;
let resumeMusicOnInteraction = load(musicPreference, isRussian) === true;
let musicContext;
let musicBuffer;
let musicSource;
let musicRequest;

function showMusicState(state, message = '') {
  musicButton.setAttribute('aria-pressed', String(state === 'playing'));
  musicButton.setAttribute('aria-busy', String(state === 'loading'));
  musicButton.title = t(state === 'playing' ? 'Turn music off' : state === 'loading' ? 'Cancel loading music' : 'Turn music on');
  if (musicHint) musicHint.hidden = state !== 'waiting';
  $('music-status').textContent = message;
}
function getMusicContext() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  musicContext ??= new AudioEngine();
  return musicContext;
}
function loadMusic() {
  musicBuffer ??= fetch(musicFile).then((response) => {
    if (!response.ok) throw new Error('Dreidl audio could not be loaded');
    return response.arrayBuffer();
  }).then((data) => musicContext.decodeAudioData(data)).catch((error) => {
    musicBuffer = null;
    throw error;
  });
  return musicBuffer;
}
async function startMusic() {
  resumeMusicOnInteraction = false;
  const request = {};
  musicRequest = request;
  showMusicState('loading', t('Loading background music.'));
  try {
    const context = getMusicContext();
    const [, buffer] = await Promise.all([context.resume(), loadMusic()]);
    if (musicRequest !== request) return;
    const source = context.createBufferSource();
    const volume = context.createGain();
    volume.gain.value = 0.28;
    volume.connect(context.destination);
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = dreidlLoopStart;
    source.connect(volume);
    source.addEventListener('ended', () => volume.disconnect(), {once: true});
    source.start(0, source.loopStart);
    musicSource = source;
    showMusicState('playing');
    save(musicPreference, true);
  } catch {
    if (musicRequest === request) showMusicState('off', t('Background music could not start. Tap the music button to try again.'));
  } finally {
    if (musicRequest === request) musicRequest = null;
  }
}
musicButton.addEventListener('click', () => {
  if (!musicSource && !musicRequest) {
    void startMusic();
    return;
  }
  musicRequest = null;
  musicSource?.stop();
  musicSource = null;
  showMusicState('off');
  save(musicPreference, false);
});
document.addEventListener('click', (event) => {
  if (resumeMusicOnInteraction && !musicButton.contains(event.target)) void startMusic();
});
if (isRussian && resumeMusicOnInteraction) {
  try {
    const context = getMusicContext();
    const startWhenAllowed = () => {
      if (resumeMusicOnInteraction && context.state === 'running') void startMusic();
    };
    showMusicState('waiting');
    context.addEventListener('statechange', startWhenAllowed);
    startWhenAllowed();
  } catch {
    resumeMusicOnInteraction = false;
    showMusicState('off', t('Background music could not start. Tap the music button to try again.'));
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === 'eight-lights:2026:sessions') {
    sessions = load(event.key, {});
    render();
  }
});
createCandles();
schedule = makeSchedule(settings);
render();
setInterval(render, 1000);
