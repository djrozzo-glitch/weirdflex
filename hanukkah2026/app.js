'use strict';

const $ = (id) => document.getElementById(id);
const DAY = 86_400_000;
const MINUTE = 60_000;
const dates = Array.from({length: 8}, (_, i) => new Date(Date.UTC(2026, 11, 4 + i)));
const numbers = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const ordinals = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const cities = {
  Amsterdam: [52.3676, 4.9041, 'Europe/Amsterdam', 18], London: [51.5074, -0.1278, 'Europe/London', 18],
  Paris: [48.8566, 2.3522, 'Europe/Paris', 18], Berlin: [52.52, 13.405, 'Europe/Berlin', 18],
  'New York': [40.7128, -74.006, 'America/New_York', 18], Toronto: [43.6532, -79.3832, 'America/Toronto', 18],
  'Los Angeles': [34.0522, -118.2437, 'America/Los_Angeles', 18], Jerusalem: [31.7683, 35.2137, 'Asia/Jerusalem', 40],
  'Tel Aviv': [32.0853, 34.7818, 'Asia/Jerusalem', 18], Sydney: [-33.8688, 151.2093, 'Australia/Sydney', 18]
};
const blessings = [
  {title: 'Blessing over the candles', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל חֲנֻכָּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, asher kid’shanu b’mitzvotav v’tzivanu l’hadlik ner shel Hanukkah.', english: 'Blessed are You, our God, Sovereign of the universe, who made us holy through Your commandments and instructed us to kindle the Hanukkah light.'},
  {title: 'Blessing for the miracles', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, she-asah nissim la-avoteinu ba-yamim ha-hem ba-zman ha-zeh.', english: 'Blessed are You, our God, Sovereign of the universe, who worked miracles for our ancestors in those days at this season.'},
  {title: 'Shehecheyanu', hebrew: 'בָּרוּךְ אַתָּה אֲדֹנָי אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה׃', words: 'Barukh atah Adonai, Eloheinu melekh ha-olam, shehecheyanu v’kiy’manu v’higi’anu la-zman ha-zeh.', english: 'Blessed are You, our God, Sovereign of the universe, who gave us life, sustained us, and brought us to this season.'}
];

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Continue in memory when storage is disabled. */ }
}
function citySettings(name) {
  const [lat, lon, tz, friday] = cities[name];
  return {name, lat, lon, tz, friday, weekday: 'sunset', nightfall: 'angle'};
}
let settings = load('eight-lights:location', citySettings('Amsterdam'));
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
  if (value === null) return 'Unavailable';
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
  if (night.onFriday) return 'Light the Hanukkah candles before the Shabbat candles and before sunset.';
  if (night.onSaturday) return 'Light after Shabbat has ended. At home, many communities make Havdalah first. Follow your custom.';
  return night.useNightfall ? 'Your chosen lighting time is nightfall.' : 'Your chosen lighting time is sunset. Some communities light at nightfall.';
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
function ritualReading(reading) {
  const hebrew = document.createElement('p');
  hebrew.className = 'reading-hebrew';
  hebrew.lang = 'he';
  hebrew.dir = 'rtl';
  hebrew.textContent = reading.hebrew;
  const pronunciation = document.createElement('p');
  pronunciation.className = 'reading-pronunciation';
  pronunciation.textContent = reading.words;
  const translation = document.createElement('p');
  translation.className = 'reading-translation';
  translation.textContent = reading.english;
  $('readings').replaceChildren(hebrew, pronunciation, translation);
}
function addDetails(title, content) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = title;
  details.append(summary, ...content);
  $('readings').append(details);
}
function paragraph(text) {
  const element = document.createElement('p');
  element.textContent = text;
  return element;
}
function renderSongs() {
  $('readings').replaceChildren();
  addDetails('Hanerot Halalu', [paragraph('We kindle these lights for the rescues, miracles, and wonders You worked for our ancestors in those days at this season, through Your holy priests. Throughout the eight days of Hanukkah, these lights are sacred. We may only look at them, so that we may thank and praise Your great name for Your miracles, wonders, and rescues.')]);
  addDetails('Maoz Tzur', [paragraph('Ma’oz tzur yeshu’ati, l’kha na’eh l’shabe’ach. Tikon beit t’filati, v’sham todah n’zabe’ach. L’et takhin matbe’ach mi-tzar ha-m’nabe’ach. Az egmor b’shir mizmor, hanukat ha-mizbe’ach.'), paragraph('Rock of my deliverance, You are worthy of praise. Restore my house of prayer, where we will offer thanks. When the oppressor has fallen, I will sing a song of dedication for the altar.')]);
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
    button.setAttribute('aria-label', helper ? 'Light the shamash' : `Light Hanukkah candle ${lit + 1} of ${index + 1}`);
  });
  document.querySelector('.stage').classList.toggle('has-flame', shamashLit);
  const count = index + 1;
  const description = lit === count ? `${count === 1 ? 'One candle' : `${count} candles`} lit, plus the shamash`
    : lit > 0 ? `${lit} of ${count} candles lit, plus the shamash`
    : `${count === 1 ? 'One candle' : `${count} candles`} and the shamash${shamashLit ? ' • shamash lit' : ''}`;
  $('candle-description').textContent = showLastLit ? `Last lit · ${description}` : description;
}
function renderCalendar(index, now) {
  const list = $('night-list');
  if (!list.children.length) dates.forEach((date, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'night';
    button.innerHTML = `<span class="night-title">Night ${i + 1}</span><span class="night-date">Dec ${date.getUTCDate()} <i class="saved-dot" hidden aria-hidden="true"></i></span><span class="night-time"></span>`;
    button.addEventListener('click', () => {
      if (practice?.index !== i) practice = null;
      selected = i;
      render();
    });
    list.append(button);
  });
  [...list.children].forEach((button, i) => {
    const done = sessions[i]?.step === 'done';
    button.setAttribute('aria-pressed', String(i === index));
    button.querySelector('.saved-dot').hidden = !done;
    button.querySelector('.night-time').textContent = schedule[i].opening === null ? '—' : timeLabel(schedule[i].opening);
    button.setAttribute('aria-label', `Night ${i + 1}, December ${dates[i].getUTCDate()}, ${timeLabel(schedule[i].opening)}${done ? ', lit' : ''}`);
    if (i === todayIndex(now)) button.setAttribute('aria-current', 'date');
    else button.removeAttribute('aria-current');
  });
}
function displayCountdown(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days && `${days}d`, hours && `${hours}h`, `${minutes}m`, `${seconds % 60}s`].filter(Boolean).join(' ');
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
  $('location-name').textContent = settings.name;
  $('stage-night').textContent = `NIGHT ${numbers[stageIndex].toUpperCase()}`;
  $('stage-date').textContent = `DECEMBER ${dates[stageIndex].getUTCDate()}`;
  $('follow-today').hidden = selected === null;
  $('mode').hidden = !practicing;
  $('ritual').dataset.step = step;
  $('ritual-kicker').textContent = step === 'idle' ? today === index ? 'TONIGHT' : `NIGHT ${index + 1}` : `NIGHT ${index + 1} OF 8`;
  $('timing').hidden = step !== 'idle';
  $('time-value').textContent = timeLabel(night.opening);
  $('sunset-value').textContent = timeLabel(night.sunset);
  $('time-label').textContent = night.onSaturday ? 'After Shabbat' : 'Candle lighting';
  $('readings').hidden = true;
  $('primary').disabled = false;
  $('primary').hidden = false;
  $('secondary').hidden = !practicing;
  $('secondary').textContent = practicing ? 'Exit practice' : 'Practice this night';
  let title = `Light the ${ordinals[index]} candle`;
  let copy = lightInstruction(index);
  let action = session ? 'Continue lighting' : 'Begin lighting';
  if (step === 'idle') {
    $('primary').hidden = !available;
    $('secondary').hidden = available;
    if (available && night.onFriday && now >= night.sunset) {
      copy = 'The traditional Friday lighting was before sunset and before the Shabbat candles. You can follow the digital ritual here.';
    }
  } else if (step === 'setup') {
    title = index === 0 ? 'Set the first candle' : `Set ${numbers[index]} candles`;
    copy = index === 0 ? 'Place the first candle at the far right. The raised candle in the middle is the shamash, the helper candle.' : `Fill ${numbers[index]} holders starting at the far right. Add the newest candle to the left of the others. The raised shamash lights them all.`;
    action = 'Candles are ready';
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
      label.append(checkbox, ' This is my first lighting this Hanukkah');
      $('readings').replaceChildren(label);
      $('readings').hidden = false;
    }
  } else if (step === 'shamash') {
    title = 'Light the shamash';
    copy = 'Kindle the raised helper candle first. You can tap it on the Hanukkiah or use the button below.';
    action = 'Light the shamash';
  } else if (step.startsWith('blessing-')) {
    const i = Number(step.at(-1));
    title = blessings[i].title;
    const total = index === 0 || session.includeThird ? 3 : 2;
    copy = `Blessing ${i + 1} of ${total}. ${practicing ? 'Read along to learn the words.' : 'Follow along while holding the lit shamash.'}`;
    action = i + 1 === total ? 'Continue to the candles' : 'Next blessing';
    ritualReading(blessings[i]);
    $('readings').hidden = false;
  } else if (step === 'light') {
    title = session.lit === 0 ? 'Light the newest candle' : 'Light the next candle';
    copy = session.lit === 0 ? 'Use the shamash to kindle the highlighted candle. Start with the leftmost candle you set out.' : 'Keep moving to the right, using the shamash for each candle.';
    action = `Light candle ${session.lit + 1} of ${index + 1}`;
  } else if (step === 'done') {
    title = practicing ? 'Practice complete' : 'Let the lights shine';
    copy = 'Return the shamash to its holder. Traditionally, the lights are set aside to look at and enjoy. Read Hanerot Halalu or sing Maoz Tzur.';
    renderSongs();
    $('readings').hidden = false;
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
    if (opening === null) label = 'Local lighting time is unavailable.';
    else if (now < opening) label = `Lighting opens in ${displayCountdown(opening - now)}`;
    else label = 'The lighting window for this night has ended.';
  }
  if (step === 'done' && !practicing) {
    const remaining = session.until - now;
    label = remaining > 0 ? `Time with the lights · ${displayCountdown(remaining)}` : 'Your lighting is saved on this device.';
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
for (const name of [...Object.keys(cities), 'Custom location']) $('city').add(new Option(name, name));
function footerInfo(message = '') { $('form-status').textContent = message; }
function setCoordinates() {
  const custom = $('city').value === 'Custom location';
  $('coordinates').hidden = !custom;
  ['latitude', 'longitude', 'timezone'].forEach((id) => { $(id).disabled = !custom; $(id).required = custom; });
}
$('location-open').addEventListener('click', () => {
  $('city').value = Object.hasOwn(cities, settings.name) ? settings.name : 'Custom location';
  $('latitude').value = settings.lat;
  $('longitude').value = settings.lon;
  $('timezone').value = settings.tz;
  $('friday-lead').value = settings.friday;
  $('weekday-rule').value = settings.weekday;
  $('nightfall-rule').value = settings.nightfall;
  footerInfo();
  setCoordinates();
  dialog.showModal();
});
$('location-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { pendingGeo++; $('use-device').disabled = false; });
$('city').addEventListener('change', () => {
  pendingGeo++;
  $('use-device').disabled = false;
  footerInfo();
  if (Object.hasOwn(cities, $('city').value)) $('friday-lead').value = cities[$('city').value][3];
  setCoordinates();
});
$('use-device').addEventListener('click', () => {
  if (!navigator.geolocation) { footerInfo('Device location is unavailable. Choose a city or enter coordinates.'); return; }
  const request = ++pendingGeo;
  $('use-device').disabled = true;
  footerInfo('Finding your location…');
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if (request !== pendingGeo || !dialog.open) return;
    $('use-device').disabled = false;
    $('city').value = 'Custom location';
    $('latitude').value = coords.latitude.toFixed(5);
    $('longitude').value = coords.longitude.toFixed(5);
    $('timezone').value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    $('friday-lead').value = 18;
    setCoordinates();
    footerInfo('Location found. Check the device time zone and save.');
  }, () => {
    if (request !== pendingGeo || !dialog.open) return;
    $('use-device').disabled = false;
    footerInfo('Location access was unavailable. Choose a city or enter coordinates.');
  }, {timeout: 10000, maximumAge: 300000});
});
$('location-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('city').value;
  const choice = name !== 'Custom location' ? citySettings(name) : {
    name, lat: $('latitude').valueAsNumber, lon: $('longitude').valueAsNumber, tz: $('timezone').value.trim()
  };
  try { new Intl.DateTimeFormat('en', {timeZone: choice.tz}); } catch {
    footerInfo('Enter a time zone like Europe/Amsterdam or America/New_York.');
    $('timezone').focus();
    return;
  }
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
