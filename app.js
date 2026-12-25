(function () {
  'use strict';

  var STORAGE_KEY = 'kids-calendar:v1';
  var DEFAULT_NAME = '宝贝';
  var EMOJIS = ['🧺', '🦁', '🎂', '🎬', '🏃', '🎨', '🍦', '✨', '🎠', '🏖️', '🎁', '🌈', '⚽', '📚', '🎵', '🚀', '🏠', '👋', '🩺', '🎄', '🎉'];
  var COLORS = {
    mint: '薄荷绿',
    yellow: '阳光黄',
    lav: '香芋紫',
    sky: '天空蓝',
    coral: '珊瑚红'
  };
  var WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'];
  var WEEKDAY_FULL = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
  var HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  var els = {
    childEyebrow: document.getElementById('child-eyebrow'),
    monthLabel: document.getElementById('month-label'),
    prevMonth: document.getElementById('prev-month'),
    nextMonth: document.getElementById('next-month'),
    todayJump: document.getElementById('today-jump'),
    viewRollingBtn: document.getElementById('view-rolling-btn'),
    viewMonthBtn: document.getElementById('view-month-btn'),

    settingsBtn: document.getElementById('settings-btn'),
    imageBtn: document.getElementById('image-btn'),
    printBtn: document.getElementById('print-btn'),
    addBtn: document.getElementById('add-btn'),

    todayPill: document.getElementById('today-pill'),
    heroTitle: document.getElementById('hero-title'),
    heroSub: document.getElementById('hero-sub'),
    heroAdd: document.getElementById('hero-add'),

    weekdays: document.getElementById('weekdays'),
    days: document.getElementById('days'),

    upcomingTitle: document.getElementById('upcoming-title'),
    upcomingCount: document.getElementById('upcoming-count'),
    upcomingList: document.getElementById('upcoming-list'),
    upcomingEmpty: document.getElementById('upcoming-empty'),
    emptyText: document.getElementById('empty-text'),
    emptyAdd: document.getElementById('empty-add'),

    eventDialog: document.getElementById('event-dialog'),
    eventForm: document.getElementById('event-form'),
    eventDialogTitle: document.getElementById('event-dialog-title'),
    eventDialogSub: document.getElementById('event-dialog-sub'),
    eventDate: document.getElementById('event-date'),
    eventTitle: document.getElementById('event-title'),
    eventNote: document.getElementById('event-note'),
    emojiRow: document.getElementById('emoji-row'),
    swatchRow: document.getElementById('swatch-row'),
    deleteEvent: document.getElementById('delete-event'),
    saveEvent: document.getElementById('save-event'),

    settingsDialog: document.getElementById('settings-dialog'),
    settingsForm: document.getElementById('settings-form'),
    childName: document.getElementById('child-name'),
    showHolidays: document.getElementById('show-holidays'),
    holidayPicker: document.getElementById('holiday-picker'),
    holidayList: document.getElementById('holiday-list'),
    holidayCount: document.getElementById('holiday-count'),
    selectAllHolidays: document.getElementById('select-all-holidays'),
    clearHolidays: document.getElementById('clear-holidays'),
    exportBtn: document.getElementById('export-btn'),
    importBtn: document.getElementById('import-btn'),
    importFile: document.getElementById('import-file'),

    toast: document.getElementById('toast')
  };

  var state = loadState();
  var now = startOfDay(new Date());
  var view = { year: now.getFullYear(), month: now.getMonth() };
  /* Rolling view: at least 30 days starting at rollingStart (default: today),
     extended to the end of the final week so the grid has no empty cells.
     This is the default view so events a few days into next month (e.g. Dec 1
     when today is Nov 29) stay visible on screen and on the printed page. */
  var ROLLING_MIN_DAYS = 30;
  var viewMode = state.settings.viewMode === 'month' ? 'month' : 'rolling';
  var rollingStart = startOfDay(new Date());
  var lastToday = now;
  var editingId = null;
  var selectedEmoji = EMOJIS[0];
  var selectedColor = 'mint';
  var toastTimer = null;
  var HOLIDAY_CACHE = {};

  var HOLIDAY_DEFS = [
    { key: 'new-year', title: "New Year's Day", emoji: '🎉', color: 'coral', dateHint: 'Jan 1', date: function (year) { return new Date(year, 0, 1); } },
    { key: 'mlk-day', title: 'MLK Day', emoji: '🕊️', color: 'sky', dateHint: '3rd Mon Jan', note: 'Martin Luther King Jr. Day', date: function (year) { return nthWeekdayOfMonth(year, 0, 1, 3); } },
    { key: 'valentines', title: "Valentine's Day", emoji: '💝', color: 'coral', dateHint: 'Feb 14', date: function (year) { return new Date(year, 1, 14); } },
    { key: 'presidents', title: "Presidents' Day", emoji: '🏛️', color: 'lav', dateHint: '3rd Mon Feb', note: "Washington's Birthday", date: function (year) { return nthWeekdayOfMonth(year, 1, 1, 3); } },
    { key: 'st-patricks', title: "St. Patrick's Day", emoji: '🍀', color: 'mint', dateHint: 'Mar 17', date: function (year) { return new Date(year, 2, 17); } },
    { key: 'april-fools', title: "April Fools' Day", emoji: '🤡', color: 'yellow', dateHint: 'Apr 1', date: function (year) { return new Date(year, 3, 1); } },
    { key: 'good-friday', title: 'Good Friday', emoji: '🌿', color: 'mint', dateHint: 'Easter - 2 days', date: function (year) { return addDays(easterSunday(year), -2); } },
    { key: 'easter', title: 'Easter Sunday', emoji: '🐰', color: 'yellow', dateHint: 'Movable', date: function (year) { return easterSunday(year); } },
    { key: 'earth-day', title: 'Earth Day', emoji: '🌍', color: 'mint', dateHint: 'Apr 22', date: function (year) { return new Date(year, 3, 22); } },
    { key: 'may-day', title: 'May Day', emoji: '🌷', color: 'coral', dateHint: 'May 1', date: function (year) { return new Date(year, 4, 1); } },
    { key: 'mothers-day', title: "Mother's Day", emoji: '💐', color: 'coral', dateHint: '2nd Sun May', note: 'Second Sunday in May (US)', date: function (year) { return nthWeekdayOfMonth(year, 4, 0, 2); } },
    { key: 'memorial-day', title: 'Memorial Day', emoji: '🎖️', color: 'sky', dateHint: 'Last Mon May', date: function (year) { return lastWeekdayOfMonth(year, 4, 1); } },
    { key: 'fathers-day', title: "Father's Day", emoji: '👔', color: 'sky', dateHint: '3rd Sun Jun', note: 'Third Sunday in June', date: function (year) { return nthWeekdayOfMonth(year, 5, 0, 3); } },
    { key: 'independence', title: 'Independence Day', emoji: '🎆', color: 'coral', dateHint: 'Jul 4', date: function (year) { return new Date(year, 6, 4); } },
    { key: 'labor-day', title: 'Labor Day', emoji: '🛠️', color: 'yellow', dateHint: '1st Mon Sep', date: function (year) { return nthWeekdayOfMonth(year, 8, 1, 1); } },
    { key: 'columbus-day', title: 'Columbus Day', emoji: '⛵', color: 'sky', dateHint: '2nd Mon Oct', date: function (year) { return nthWeekdayOfMonth(year, 9, 1, 2); } },
    { key: 'halloween', title: 'Halloween', emoji: '🎃', color: 'coral', dateHint: 'Oct 31', date: function (year) { return new Date(year, 9, 31); } },
    { key: 'guy-fawkes', title: 'Guy Fawkes Night', emoji: '🎇', color: 'lav', dateHint: 'Nov 5', note: 'Bonfire Night (UK)', date: function (year) { return new Date(year, 10, 5); } },
    { key: 'veterans-day', title: 'Veterans Day', emoji: '🎖️', color: 'sky', dateHint: 'Nov 11', note: 'Remembrance Day in the UK and Commonwealth', date: function (year) { return new Date(year, 10, 11); } },
    { key: 'thanksgiving', title: 'Thanksgiving', emoji: '🦃', color: 'yellow', dateHint: '4th Thu Nov', note: 'Fourth Thursday in November (US)', date: function (year) { return nthWeekdayOfMonth(year, 10, 4, 4); } },
    { key: 'christmas-eve', title: 'Christmas Eve', emoji: '🕯️', color: 'yellow', dateHint: 'Dec 24', date: function (year) { return new Date(year, 11, 24); } },
    { key: 'christmas', title: 'Christmas Day', emoji: '🎄', color: 'coral', dateHint: 'Dec 25', date: function (year) { return new Date(year, 11, 25); } },
    { key: 'boxing-day', title: 'Boxing Day', emoji: '🎁', color: 'mint', dateHint: 'Dec 26', note: 'UK', date: function (year) { return new Date(year, 11, 26); } },
    { key: 'new-years-eve', title: "New Year's Eve", emoji: '🎊', color: 'lav', dateHint: 'Dec 31', date: function (year) { return new Date(year, 11, 31); } }
  ];

  /* Short Chinese labels for the corner tag shown when a holiday shares a
     day with a personal event; the sidebar keeps the full English name. */
  var HOLIDAY_SHORT_CN = {
    'new-year': '元旦', 'mlk-day': 'MLK 日', 'valentines': '情人节',
    'presidents': '总统日', 'st-patricks': '圣帕特里克节', 'april-fools': '愚人节',
    'good-friday': '受难日', 'easter': '复活节', 'earth-day': '地球日',
    'may-day': '五一', 'mothers-day': '母亲节', 'memorial-day': '纪念日',
    'fathers-day': '父亲节', 'independence': '独立日', 'labor-day': '劳动节',
    'columbus-day': '哥伦布日', 'halloween': '万圣节', 'guy-fawkes': '篝火夜',
    'veterans-day': '退伍军人节', 'thanksgiving': '感恩节',
    'christmas-eve': '平安夜', 'christmas': '圣诞节', 'boxing-day': '节礼日',
    'new-years-eve': '跨年夜'
  };

  init();

  function init() {
    buildPickers();
    buildHolidayPicker();
    bindEvents();
    render();
    window.setInterval(checkDateRollover, 60000);
  }

  /* ---------- storage ---------- */

  function defaultState() {
    return {
      version: 1,
      childName: DEFAULT_NAME,
      settings: { weekStart: 1, theme: 'cream', showHolidays: true, hiddenHolidays: [], viewMode: 'rolling' },
      events: []
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (error) {
      return defaultState();
    }
  }

  function normalizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== 'object') return base;

    var name = typeof raw.childName === 'string' && raw.childName.trim()
      ? raw.childName.trim().slice(0, 12)
      : base.childName;

    var seen = new Set();
    var events = [];
    if (Array.isArray(raw.events)) {
      raw.events.forEach(function (item) {
        var event = normalizeEvent(item);
        if (!event || seen.has(event.id)) return;
        seen.add(event.id);
        events.push(event);
      });
    }

    var settings = Object.assign({}, base.settings, raw.settings && typeof raw.settings === 'object' ? raw.settings : {});
    if (settings.viewMode !== 'month' && settings.viewMode !== 'rolling') settings.viewMode = 'rolling';
    if (typeof settings.showHolidays !== 'boolean') settings.showHolidays = true;
    if (!Array.isArray(settings.hiddenHolidays)) {
      settings.hiddenHolidays = [];
    } else {
      settings.hiddenHolidays = settings.hiddenHolidays.filter(function (key) {
        return typeof key === 'string';
      }).slice(0, 100);
    }

    return {
      version: 1,
      childName: name,
      settings: settings,
      events: events
    };
  }

  function normalizeEvent(raw) {
    if (!raw || typeof raw !== 'object') return null;

    var date = parseDateKey(String(raw.date || ''));
    if (!date) return null;

    var title = String(raw.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!title) return null;

    var emoji = Array.from(String(raw.emoji || '✨')).slice(0, 2).join('') || '✨';
    var color = Object.prototype.hasOwnProperty.call(COLORS, raw.color) ? raw.color : 'mint';
    var note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 120) : '';
    var createdAt = Number(raw.createdAt);
    if (!Number.isFinite(createdAt)) createdAt = Date.now();

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : makeId(),
      date: dateKey(date),
      title: title,
      emoji: emoji,
      color: color,
      note: note,
      createdAt: createdAt
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      showToast('保存失败：浏览器不允许本地存储，请先导出备份');
      return false;
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return 'evt_' + window.crypto.randomUUID();
    }
    return 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- date helpers ---------- */

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function parseDateKey(key) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function dayDiff(from, to) {
    var fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    var toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((toUtc - fromUtc) / 86400000);
  }

  function sameDate(a, b) {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function formatDateCN(date) {
    return (date.getMonth() + 1) + '月' + date.getDate() + '日';
  }

  function formatWeekday(date) {
    return WEEKDAY_FULL[date.getDay() === 0 ? 6 : date.getDay() - 1];
  }

  function monthGrid(year, month) {
    var first = new Date(year, month, 1);
    var offset = (first.getDay() + 6) % 7;
    var cells = [];
    for (var index = 0; index < 42; index += 1) {
      var date = new Date(year, month, 1 - offset + index);
      var inMonth = date.getFullYear() === year && date.getMonth() === month;
      cells.push({
        date: date,
        key: dateKey(date),
        inMonth: inMonth,
        inView: inMonth
      });
    }
    return cells;
  }

  /* Rolling window: at least 30 days from start, extended to the Sunday of
     the week containing start + 29 days, so the grid always ends on a full
     week (30-36 days in total) with no empty cells in the last row. */
  function rollingEnd(start) {
    var minEnd = addDays(start, ROLLING_MIN_DAYS - 1);
    var offset = (minEnd.getDay() + 6) % 7;
    return addDays(minEnd, 6 - offset);
  }

  function rollingDays(start) {
    return dayDiff(start, rollingEnd(start)) + 1;
  }

  /* Rolling grid: at least 30 days from start, laid out Mon-first like the
     month view. The first week is padded with the days before start (shown as
     grey out-of-range cells) so weekdays stay in the right columns; the grid
     ends on the Sunday of the week containing start + 29 days. */
  function rollingGrid(start) {
    var offset = (start.getDay() + 6) % 7;
    var end = rollingEnd(start);
    var cells = [];
    for (var index = 0; index < offset + rollingDays(start); index += 1) {
      var date = addDays(start, index - offset);
      var inView = date >= start && date <= end;
      cells.push({
        date: date,
        key: dateKey(date),
        inMonth: inView,
        inView: inView
      });
    }
    return cells;
  }

  function formatRangeLabel(start, end) {
    var startPart = (start.getMonth() + 1) + '月' + start.getDate() + '日';
    var endPart = (end.getMonth() + 1) + '月' + end.getDate() + '日';
    if (start.getFullYear() === end.getFullYear()) {
      return '<strong>' + start.getFullYear() + '</strong> 年 <strong>' + startPart + '</strong> — <strong>' + endPart + '</strong>';
    }
    return '<strong>' + start.getFullYear() + '</strong> 年 <strong>' + startPart + '</strong> — <strong>' + end.getFullYear() + '</strong> 年 <strong>' + endPart + '</strong>';
  }

  function getEventsInRange(start, end) {
    var from = dateKey(start);
    var to = dateKey(end);
    return state.events
      .filter(function (event) { return event.date >= from && event.date <= to; })
      .sort(compareEvents);
  }

  function getHolidaysInRange(start, end) {
    if (state.settings.showHolidays === false) return [];
    var hidden = state.settings.hiddenHolidays || [];
    var from = dateKey(start);
    var to = dateKey(end);
    var list = [];
    for (var year = start.getFullYear(); year <= end.getFullYear(); year += 1) {
      getHolidaysForYear(year).forEach(function (holiday) {
        if (holiday.date >= from && holiday.date <= to && hidden.indexOf(holiday.key) === -1) {
          list.push(holiday);
        }
      });
    }
    return list.sort(function (a, b) {
      return a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'en');
    });
  }

  /* Next personal / holiday event from today onwards, regardless of the
     visible window. Used as a fallback for the hero countdown when the
     rolling window itself has no event yet. */
  function getNextOverall(today) {
    var from = dateKey(today);
    var personal = state.events
      .filter(function (event) { return event.date >= from; })
      .sort(compareEvents)[0] || null;
    var holiday = null;
    if (state.settings.showHolidays !== false) {
      var hidden = state.settings.hiddenHolidays || [];
      var candidates = [];
      for (var year = today.getFullYear(); year <= today.getFullYear() + 1; year += 1) {
        getHolidaysForYear(year).forEach(function (item) {
          if (item.date >= from && hidden.indexOf(item.key) === -1) candidates.push(item);
        });
      }
      candidates.sort(function (a, b) {
        return a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'en');
      });
      holiday = candidates[0] || null;
    }
    return { personal: personal, holiday: holiday };
  }

  function compareEvents(a, b) {
    return a.date.localeCompare(b.date)
      || a.createdAt - b.createdAt
      || a.title.localeCompare(b.title, 'zh-CN');
  }

  function getMonthEvents(year, month) {
    var prefix = year + '-' + pad(month + 1);
    return state.events
      .filter(function (event) { return event.date.slice(0, 7) === prefix; })
      .sort(compareEvents);
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function lastWeekdayOfMonth(year, monthIndex, weekday) {
    var last = new Date(year, monthIndex + 1, 0);
    var offset = (last.getDay() - weekday + 7) % 7;
    return new Date(year, monthIndex, last.getDate() - offset);
  }

  function nthWeekdayOfMonth(year, monthIndex, weekday, n) {
    var first = new Date(year, monthIndex, 1);
    var offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, monthIndex, 1 + offset + (n - 1) * 7);
  }

  function easterSunday(year) {
    var a = year % 19;
    var b = Math.floor(year / 100);
    var c = year % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  function makeHoliday(def, date) {
    return {
      id: 'holiday-' + def.key + '-' + date.getFullYear(),
      key: def.key,
      date: dateKey(date),
      title: def.title,
      shortCn: HOLIDAY_SHORT_CN[def.key] || def.title,
      emoji: def.emoji,
      color: def.color || 'yellow',
      note: def.note || '',
      createdAt: 0,
      isHoliday: true
    };
  }

  function getHolidaysForYear(year) {
    if (HOLIDAY_CACHE[year]) return HOLIDAY_CACHE[year];

    var list = HOLIDAY_DEFS.map(function (def) {
      return makeHoliday(def, def.date(year));
    });
    list.sort(function (a, b) {
      return a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'en');
    });
    HOLIDAY_CACHE[year] = list;
    return list;
  }

  function getMonthHolidays(year, month) {
    if (state.settings.showHolidays === false) return [];
    var hidden = state.settings.hiddenHolidays || [];
    var prefix = year + '-' + pad(month + 1);
    return getHolidaysForYear(year).filter(function (holiday) {
      return holiday.date.slice(0, 7) === prefix
        && hidden.indexOf(holiday.key) === -1;
    });
  }

  function compareItems(a, b) {
    return a.date.localeCompare(b.date)
      || (a.isHoliday ? 1 : 0) - (b.isHoliday ? 1 : 0)
      || (a.createdAt || 0) - (b.createdAt || 0)
      || a.title.localeCompare(b.title, 'en');
  }

  function isPastMonth(year, month, today) {
    return year < today.getFullYear()
      || (year === today.getFullYear() && month < today.getMonth());
  }

  function isCurrentMonth(year, month, today) {
    return year === today.getFullYear() && month === today.getMonth();
  }

  function getUpcomingEvents(monthEvents, today, current, past) {
    if (past) return monthEvents;
    if (!current) return monthEvents;
    return monthEvents.filter(function (event) {
      var date = parseDateKey(event.date);
      return date && dayDiff(today, date) >= 0;
    });
  }

  function defaultDateForView(today) {
    if (viewMode === 'rolling') {
      return dateKey(rollingStart >= today ? rollingStart : today);
    }
    if (isCurrentMonth(view.year, view.month, today)) return dateKey(today);
    if (view.year > today.getFullYear()
      || (view.year === today.getFullYear() && view.month > today.getMonth())) {
      return view.year + '-' + pad(view.month + 1) + '-01';
    }
    return dateKey(today);
  }

  /* ---------- rendering ---------- */

  function render() {
    var today = startOfDay(new Date());
    syncViewToggle();
    if (viewMode === 'rolling') {
      renderRolling(today);
      return;
    }
    var year = view.year;
    var month = view.month;
    var current = isCurrentMonth(year, month, today);
    var past = isPastMonth(year, month, today);
    var monthEvents = getMonthEvents(year, month);
    var monthHolidays = getMonthHolidays(year, month);
    var monthItems = monthEvents.concat(monthHolidays).sort(compareItems);
    var upcomingEvents = getUpcomingEvents(monthEvents, today, current, past);
    var upcomingHolidays = getUpcomingEvents(monthHolidays, today, current, past);
    var upcomingItems = upcomingEvents.concat(upcomingHolidays).sort(compareItems);
    var nextPersonal = past ? null : (upcomingEvents[0] || null);
    var nextHoliday = past ? null : (upcomingHolidays[0] || null);
    var heroNext = nextPersonal || nextHoliday;

    renderHeader(year, month, current);
    renderHero(monthEvents, monthHolidays, nextPersonal, nextHoliday, today, current, past);
    renderWeekdays();
    renderCalendar(monthGrid(year, month), monthItems, today);
    renderSidebar(monthItems, upcomingItems, heroNext ? heroNext.id : null, today, past);
    updateDocumentTitle();
  }

  function renderRolling(today) {
    var start = rollingStart;
    var end = rollingEnd(start);
    var rangeEvents = getEventsInRange(start, end);
    var rangeHolidays = getHolidaysInRange(start, end);
    var rangeItems = rangeEvents.concat(rangeHolidays).sort(compareItems);
    /* Sidebar shows only what is still ahead: from today if the window
       starts in the past, otherwise everything in the window (30-36 days). */
    var upcomingItems = rangeItems.filter(function (item) {
      return start > today || item.date >= dateKey(today);
    });
    var upcomingEvents = upcomingItems.filter(function (item) { return !item.isHoliday; });
    var upcomingHolidays = upcomingItems.filter(function (item) { return item.isHoliday; });
    var nextPersonal = upcomingEvents[0] || null;
    var nextHoliday = upcomingHolidays[0] || null;
    if (!nextPersonal && !nextHoliday) {
      var overall = getNextOverall(today);
      nextPersonal = overall.personal;
      nextHoliday = overall.holiday;
    }
    var heroNext = nextPersonal || nextHoliday;
    var atToday = sameDate(start, today);

    els.childEyebrow.textContent = state.childName + '的';
    els.monthLabel.innerHTML = formatRangeLabel(start, end);
    els.todayJump.classList.toggle('hidden', atToday);
    els.prevMonth.setAttribute('aria-label', '往前一周');
    els.nextMonth.setAttribute('aria-label', '往后一周');
    if (atToday) {
      els.todayPill.innerHTML = '<span class="dot"></span> 今天 · '
        + (today.getMonth() + 1) + '月' + today.getDate() + '日 ' + formatWeekday(today);
    } else {
      els.todayPill.innerHTML = '<span class="dot"></span> 正在看 · '
        + (start.getMonth() + 1) + '月' + start.getDate() + '日 — '
        + (end.getMonth() + 1) + '月' + end.getDate() + '日';
    }

    renderHeroRolling(rangeEvents, rangeHolidays, nextPersonal, nextHoliday, today, upcomingItems.length);
    renderWeekdays();
    renderCalendar(rollingGrid(start), rangeItems, today);
    renderSidebarRolling(rangeItems, upcomingItems, heroNext ? heroNext.id : null, today);
    updateDocumentTitle();
  }

  function renderHeroRolling(rangeEvents, rangeHolidays, nextPersonal, nextHoliday, today, upcomingCount) {
    var next = nextPersonal || nextHoliday;
    if (next) {
      var nextDate = parseDateKey(next.date);
      var diff = nextDate ? dayDiff(today, nextDate) : 0;
      var label = '<em>' + escapeHtml(next.emoji) + ' ' + escapeHtml(next.title) + '</em>';
      if (diff === 0) {
        els.heroTitle.innerHTML = '今天就是 ' + label + ' 的日子！';
      } else if (diff === 1) {
        els.heroTitle.innerHTML = '明天就是 ' + label + ' 啦！';
      } else {
        els.heroTitle.innerHTML = '距离 ' + label + ' <span class="countdown-phrase">还有 <strong>' + diff + '</strong> 天</span>';
      }
      els.heroSub.innerHTML = heroSubText(rangeEvents, rangeHolidays, true);
      els.heroAdd.classList.add('hidden');
      return;
    }
    els.heroAdd.classList.remove('hidden');
    if (rangeEvents.length || rangeHolidays.length) {
      els.heroTitle.textContent = '这段时间的期待都实现啦';
      els.heroSub.textContent = '再写一个新的期待，或者往后翻一周看看。';
      els.heroAdd.textContent = '＋ 再写一个期待';
    } else {
      els.heroTitle.textContent = '这段时间还没有期待';
      els.heroSub.textContent = '点「添加期待」，把下一件好事放进来。';
      els.heroAdd.textContent = '＋ 写下第一个期待';
    }
  }

  function renderSidebarRolling(rangeItems, upcoming, heroNextId, today) {
    els.upcomingTitle.textContent = '未来一个月的期待';
    els.upcomingCount.textContent = mergeSameDayHolidays(upcoming).length + ' 个';
    if (!upcoming.length) {
      els.upcomingList.innerHTML = '';
      els.upcomingEmpty.classList.remove('hidden');
      if (rangeItems.length) {
        els.emptyText.textContent = '这段时间的期待都实现啦';
        els.emptyAdd.textContent = '再写一个期待 →';
      } else {
        els.emptyText.textContent = '这段时间还没有期待';
        els.emptyAdd.textContent = '写下第一件好事 →';
      }
      return;
    }
    els.upcomingEmpty.classList.add('hidden');
    renderSidebarList(upcoming, heroNextId, today, false);
  }

  function syncViewToggle() {
    if (els.viewRollingBtn) {
      els.viewRollingBtn.setAttribute('aria-pressed', String(viewMode === 'rolling'));
    }
    if (els.viewMonthBtn) {
      els.viewMonthBtn.setAttribute('aria-pressed', String(viewMode === 'month'));
    }
    if (viewMode === 'month') {
      els.prevMonth.setAttribute('aria-label', '上个月');
      els.nextMonth.setAttribute('aria-label', '下个月');
    }
  }

  function setViewMode(mode) {
    if (mode !== 'month' && mode !== 'rolling') return;
    if (viewMode === mode) return;
    viewMode = mode;
    state.settings.viewMode = mode;
    if (mode === 'rolling') rollingStart = startOfDay(new Date());
    saveState();
    render();
  }

  function renderHeader(year, month, current) {
    els.childEyebrow.textContent = state.childName + '的';
    els.monthLabel.innerHTML = '<strong>' + year + '</strong> 年 <strong>' + (month + 1) + '</strong> 月';
    els.todayJump.classList.toggle('hidden', current);
  }

  function heroSubText(monthEvents, monthHolidays, rolling) {
    var parts = [];
    var scope = rolling ? '未来一个月有 ' : '本月有 ';
    if (monthEvents.length) parts.push(scope + '<b>' + monthEvents.length + '</b> 个小小期待');
    if (monthHolidays.length) {
      parts.push((parts.length ? '还有 ' : scope) + '<b>' + monthHolidays.length + '</b> 个节日');
    }
    return parts.length ? parts.join('，') + '。' : '';
  }

  function renderHero(monthEvents, monthHolidays, nextPersonal, nextHoliday, today, current, past) {
    if (current) {
      els.todayPill.innerHTML = '<span class="dot"></span> 今天 · '
        + (today.getMonth() + 1) + '月' + today.getDate() + '日 ' + formatWeekday(today);
    } else {
      els.todayPill.innerHTML = '<span class="dot"></span> 正在看 · '
        + view.year + '年' + (view.month + 1) + '月';
    }

    if (past) {
      var memoryCount = monthEvents.length + monthHolidays.length;
      els.heroTitle.textContent = '这个月已经过去啦';
      if (memoryCount) {
        els.heroSub.innerHTML = '这个月留下了 <b>' + memoryCount + '</b> 个小小回忆。点「今天」回去看看接下来的好事。';
      } else {
        els.heroSub.textContent = '这个月没有留下期待。点「今天」回去看看接下来的好事。';
      }
      els.heroAdd.classList.add('hidden');
      return;
    }

    var next = nextPersonal || nextHoliday;
    if (next) {
      var nextDate = parseDateKey(next.date);
      var diff = nextDate ? dayDiff(today, nextDate) : 0;
      var label = '<em>' + escapeHtml(next.emoji) + ' ' + escapeHtml(next.title) + '</em>';

      if (diff === 0) {
        els.heroTitle.innerHTML = '今天就是 ' + label + ' 的日子！';
      } else if (diff === 1) {
        els.heroTitle.innerHTML = '明天就是 ' + label + ' 啦！';
      } else {
        els.heroTitle.innerHTML = '距离 ' + label + ' <span class="countdown-phrase">还有 <strong>' + diff + '</strong> 天</span>';
      }

      els.heroSub.innerHTML = heroSubText(monthEvents, monthHolidays);
      els.heroAdd.classList.add('hidden');
      return;
    }

    els.heroAdd.classList.remove('hidden');
    if (monthEvents.length || monthHolidays.length) {
      els.heroTitle.textContent = '这个月的期待都实现啦';
      els.heroSub.textContent = '再写一个新的期待，或者翻到下个月看看。';
      els.heroAdd.textContent = '＋ 再写一个期待';
    } else {
      els.heroTitle.textContent = '这个月还没有期待';
      els.heroSub.textContent = '点「添加期待」，把下一件好事放进来。';
      els.heroAdd.textContent = '＋ 写下第一个期待';
    }
  }

  function renderWeekdays() {
    els.weekdays.innerHTML = WEEKDAY_SHORT.map(function (day) {
      return '<span>' + day + '</span>';
    }).join('');
  }

  function renderCalendar(cells, monthItems, today) {
    var itemsByDate = {};
    monthItems.forEach(function (item) {
      if (!itemsByDate[item.date]) itemsByDate[item.date] = [];
      itemsByDate[item.date].push(item);
    });

    els.days.classList.toggle('six-rows', cells.length > 35);
    els.days.innerHTML = cells.map(function (cell) {
      var items = itemsByDate[cell.key] || [];
      var events = items.filter(function (item) { return !item.isHoliday; });
      var holidays = items.filter(function (item) { return item.isHoliday; });
      var hasEvents = events.length > 0;
      var hasHolidays = holidays.length > 0;
      var isToday = cell.inView && sameDate(cell.date, today);
      var isWeekend = cell.date.getDay() === 0 || cell.date.getDay() === 6;
      var classes = ['day'];
      if (!cell.inView) classes.push('out');
      if (isWeekend) classes.push('weekend');
      if (isToday) classes.push('today');
      if (hasEvents) {
        classes.push('cat-' + events[0].color);
      } else if (hasHolidays) {
        classes.push('has-holiday');
      }
      if (!hasEvents && !hasHolidays) classes.push('is-empty');
      if (events.length === 2) classes.push('dense-2');
      if (events.length >= 3) classes.push('dense-3');
      if (hasEvents && hasHolidays) classes.push('has-corner-holiday');

      var detailParts = [];
      if (hasEvents) detailParts.push(events.length + ' 个期待');
      if (hasHolidays) detailParts.push(holidays.map(function (holiday) { return holiday.title; }).join(', '));
      var detail = detailParts.length ? '，' + detailParts.join('，') : '，点击添加期待';
      var label = formatDateCN(cell.date) + ' ' + formatWeekday(cell.date)
        + (isToday ? '，今天' : '') + detail;
      var interactive = hasEvents ? '' : ' role="button" tabindex="0"';

      return '<div class="' + classes.join(' ') + '"' + interactive + ' data-date="' + cell.key + '" aria-label="' + escapeAttr(label) + '">'
        + '<span class="day-num">' + cell.date.getDate() + '</span>'
        + (isToday ? '<span class="today-label">今天</span>' : '')
        /* A holiday sharing the day with a personal event shrinks to a
           corner tag so the cell never stacks two full-width chips. */
        + (hasEvents && hasHolidays ? holidays.map(holidayCorner).join('') : '')
        + (hasEvents || hasHolidays
          ? '<div class="day-events">'
            + events.map(eventChip).join('')
            + (hasEvents ? '' : holidays.map(holidayChip).join(''))
            + '</div>'
          : '')
        + '</div>';
    }).join('');
  }

  function eventChip(event) {
    var date = parseDateKey(event.date);
    var label = '编辑期待：' + (date ? formatDateCN(date) : '') + ' ' + event.title;
    var tooltip = event.title + (event.note ? ' · ' + event.note : '');
    return '<button type="button" class="event ev-' + event.color + '" data-event-id="' + escapeAttr(event.id) + '"'
      + ' aria-label="' + escapeAttr(label) + '" title="' + escapeAttr(tooltip) + '">'
      + '<span class="ev-emoji" aria-hidden="true">' + escapeHtml(event.emoji) + '</span>'
      + '<span class="ev-text">' + escapeHtml(event.title) + '</span>'
      + '</button>';
  }

  function holidayChip(holiday) {
    return '<div class="holiday-chip" title="' + escapeAttr('西方节日：' + holiday.title) + '">'
      + '<span class="ev-emoji" aria-hidden="true">' + escapeHtml(holiday.emoji) + '</span>'
      + '<span class="ev-text">' + escapeHtml(holiday.title) + '</span>'
      + '</div>';
  }

  function holidayCorner(holiday) {
    return '<span class="holiday-corner" title="' + escapeAttr('西方节日：' + holiday.title) + '">'
      + escapeHtml(holiday.emoji) + escapeHtml(holiday.shortCn || holiday.title)
      + '</span>';
  }

  /* When a holiday falls on the same day as a personal event, fold it into
     that event's sidebar line instead of listing it as its own item. */
  function mergeSameDayHolidays(list) {
    var personalDates = {};
    list.forEach(function (item) {
      if (!item.isHoliday && !personalDates[item.date]) personalDates[item.date] = item;
    });
    var merged = [];
    var attached = {};
    list.forEach(function (item) {
      if (item.isHoliday && personalDates[item.date]) {
        var host = personalDates[item.date];
        if (!attached[host.id]) {
          attached[host.id] = Object.assign({}, host, { sameDayHolidays: [] });
        }
        attached[host.id].sameDayHolidays.push(item.shortCn || item.title);
        return;
      }
      merged.push(item);
    });
    return merged.map(function (item) {
      return attached[item.id] || item;
    });
  }

  function renderSidebar(monthItems, upcoming, heroNextId, today, past) {
    var list = past ? monthItems : upcoming;
    els.upcomingTitle.textContent = past ? '这个月的期待' : '接下来的期待';
    els.upcomingCount.textContent = mergeSameDayHolidays(list).length + ' 个';

    if (!list.length) {
      els.upcomingList.innerHTML = '';
      els.upcomingEmpty.classList.remove('hidden');
      if (past) {
        els.emptyText.textContent = '这个月没有留下期待';
        els.emptyAdd.textContent = '写下第一件好事 →';
      } else if (monthItems.length) {
        els.emptyText.textContent = '这个月的期待都实现啦';
        els.emptyAdd.textContent = '再写一个期待 →';
      } else {
        els.emptyText.textContent = '这个月还没有期待';
        els.emptyAdd.textContent = '写下第一件好事 →';
      }
      return;
    }

    els.upcomingEmpty.classList.add('hidden');
    renderSidebarList(list, heroNextId, today, past);
  }

  function renderSidebarList(rawList, heroNextId, today, past) {
    var list = mergeSameDayHolidays(rawList);
    els.upcomingList.innerHTML = list.map(function (item) {
      var date = parseDateKey(item.date);
      if (!date) return '';
      var diff = dayDiff(today, date);
      var countdown;
      var countdownClass = '';
      if (diff < 0) {
        countdown = '已经过去';
        countdownClass = 'past';
      } else if (diff === 0) {
        countdown = '就是今天';
        countdownClass = 'soon';
      } else if (diff === 1) {
        countdown = '明天';
        countdownClass = 'soon';
      } else {
        countdown = '还有 ' + diff + ' 天';
        if (diff <= 7) countdownClass = 'soon';
      }

      var next = !past && item.id === heroNextId;
      var liClass = (item.isHoliday ? 'holiday-item' : '') + (next ? ' next' : '');

      if (item.isHoliday) {
        return '<li' + (liClass ? ' class="' + liClass + '"' : '') + '>'
          + '<div class="up-item" title="' + escapeAttr('西方节日：' + item.title + (item.note ? ' · ' + item.note : '')) + '">'
          + '<span class="date-badge" aria-hidden="true"><span>' + (date.getMonth() + 1) + '月</span><strong>' + pad(date.getDate()) + '</strong></span>'
          + '<span class="up-body"><p>' + escapeHtml(item.emoji) + ' ' + escapeHtml(item.title)
          + '<span class="holiday-badge">HOLIDAY</span></p>'
          + '<small>' + formatWeekday(date) + ' · <span class="' + countdownClass + '">' + countdown + '</span></small></span>'
          + '</div></li>';
      }

      var label = '编辑期待：' + formatDateCN(date) + ' ' + item.title;
      var tooltip = item.title + (item.note ? ' · ' + item.note : '');

      return '<li' + (liClass ? ' class="' + liClass + '"' : '') + '>'
        + '<button type="button" class="up-item" data-event-id="' + escapeAttr(item.id) + '"'
        + ' aria-label="' + escapeAttr(label) + '" title="' + escapeAttr(tooltip) + '">'
        + '<span class="date-badge" aria-hidden="true"><span>' + (date.getMonth() + 1) + '月</span><strong>' + pad(date.getDate()) + '</strong></span>'
        + '<span class="up-body"><p>' + escapeHtml(item.emoji) + ' ' + escapeHtml(item.title) + '</p>'
        + '<small>' + formatWeekday(date) + ' · <span class="' + countdownClass + '">' + countdown + '</span>'
        + (item.sameDayHolidays && item.sameDayHolidays.length
            ? ' · ' + escapeHtml(item.sameDayHolidays.join('、')) : '')
        + '</small></span>'
        + '</button></li>';
    }).join('');
  }

  function updateDocumentTitle() {
    if (viewMode === 'rolling') {
      var end = rollingEnd(rollingStart);
      document.title = state.childName + '的期待日历 · 未来一个月 '
        + (rollingStart.getMonth() + 1) + '月' + rollingStart.getDate() + '日-'
        + (end.getMonth() + 1) + '月' + end.getDate() + '日';
      return;
    }
    document.title = state.childName + '的期待日历 · ' + view.year + '年' + (view.month + 1) + '月';
  }

  /* ---------- events ---------- */

  function bindEvents() {
    els.prevMonth.addEventListener('click', function () { changeMonth(-1); });
    els.nextMonth.addEventListener('click', function () { changeMonth(1); });
    els.todayJump.addEventListener('click', goToday);
    if (els.viewRollingBtn) els.viewRollingBtn.addEventListener('click', function () { setViewMode('rolling'); });
    if (els.viewMonthBtn) els.viewMonthBtn.addEventListener('click', function () { setViewMode('month'); });

    els.addBtn.addEventListener('click', function () {
      openAddDialog(defaultDateForView(startOfDay(new Date())));
    });
    els.heroAdd.addEventListener('click', function () {
      openAddDialog(defaultDateForView(startOfDay(new Date())));
    });
    els.emptyAdd.addEventListener('click', function () {
      openAddDialog(defaultDateForView(startOfDay(new Date())));
    });

    els.days.addEventListener('click', onCalendarClick);
    els.days.addEventListener('keydown', onCalendarKeydown);
    els.upcomingList.addEventListener('click', function (event) {
      var button = event.target.closest('[data-event-id]');
      if (button) openEditDialog(button.getAttribute('data-event-id'));
    });

    els.settingsBtn.addEventListener('click', openSettings);
    if (els.imageBtn) els.imageBtn.addEventListener('click', exportImage);
    els.printBtn.addEventListener('click', printCalendar);
    els.eventForm.addEventListener('submit', submitEventForm);
    els.deleteEvent.addEventListener('click', deleteCurrentEvent);
    els.settingsForm.addEventListener('submit', saveSettings);

    els.exportBtn.addEventListener('click', exportJson);
    els.importBtn.addEventListener('click', function () { els.importFile.click(); });
    els.importFile.addEventListener('change', importJson);

    if (els.showHolidays) {
      els.showHolidays.addEventListener('change', updateHolidayPickerState);
    }
    if (els.selectAllHolidays) {
      els.selectAllHolidays.addEventListener('click', function () {
        if (!els.holidayList) return;
        els.holidayList.querySelectorAll('input[type="checkbox"]').forEach(function (checkbox) {
          checkbox.checked = true;
        });
        updateHolidayPickerState();
      });
    }
    if (els.clearHolidays) {
      els.clearHolidays.addEventListener('click', function () {
        if (!els.holidayList) return;
        els.holidayList.querySelectorAll('input[type="checkbox"]').forEach(function (checkbox) {
          checkbox.checked = false;
        });
        updateHolidayPickerState();
      });
    }

    els.emojiRow.addEventListener('click', function (event) {
      var button = event.target.closest('.emoji-btn');
      if (!button) return;
      selectedEmoji = button.getAttribute('data-emoji');
      syncPickers();
    });

    els.swatchRow.addEventListener('click', function (event) {
      var button = event.target.closest('.swatch');
      if (!button) return;
      selectedColor = button.getAttribute('data-color');
      syncPickers();
    });

    document.querySelectorAll('[data-close]').forEach(function (button) {
      button.addEventListener('click', function () {
        closeDialog(button.closest('dialog'));
      });
    });

    [els.eventDialog, els.settingsDialog].forEach(function (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeDialog(dialog);
      });
      dialog.addEventListener('close', function () {
        if (!document.querySelector('dialog[open]')) {
          document.body.classList.remove('dialog-open');
        }
      });
    });

    window.addEventListener('beforeprint', updateDocumentTitle);
    window.addEventListener('afterprint', updateDocumentTitle);
  }

  function changeMonth(delta) {
    if (viewMode === 'rolling') {
      /* In rolling view the arrows move one week at a time, so the user can
         peek a little further ahead without jumping a whole month. */
      rollingStart = addDays(rollingStart, delta * 7);
      render();
      return;
    }
    var date = new Date(view.year, view.month + delta, 1);
    view = { year: date.getFullYear(), month: date.getMonth() };
    render();
  }

  function goToday() {
    var today = startOfDay(new Date());
    if (viewMode === 'rolling') rollingStart = today;
    view = { year: today.getFullYear(), month: today.getMonth() };
    render();
  }

  function onCalendarClick(event) {
    var eventButton = event.target.closest('[data-event-id]');
    if (eventButton) {
      openEditDialog(eventButton.getAttribute('data-event-id'));
      return;
    }
    if (event.target.closest('.holiday-chip')) return;
    var day = event.target.closest('.day');
    if (day && day.getAttribute('data-date')) {
      openAddDialog(day.getAttribute('data-date'));
    }
  }

  function onCalendarKeydown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('[data-event-id]')) return;
    var day = event.target.closest('.day');
    if (!day || !day.getAttribute('data-date')) return;
    event.preventDefault();
    openAddDialog(day.getAttribute('data-date'));
  }

  /* ---------- event dialog ---------- */

  function buildPickers() {
    els.emojiRow.innerHTML = EMOJIS.map(function (emoji, index) {
      return '<button type="button" class="emoji-btn" data-emoji="' + escapeAttr(emoji) + '"'
        + ' aria-pressed="' + String(index === 0) + '" aria-label="选择 ' + escapeAttr(emoji) + '">'
        + escapeHtml(emoji) + '</button>';
    }).join('');

    els.swatchRow.innerHTML = Object.keys(COLORS).map(function (key, index) {
      return '<button type="button" class="swatch ' + key + '" data-color="' + key + '"'
        + ' aria-pressed="' + String(index === 0) + '" aria-label="' + escapeAttr(COLORS[key]) + '"></button>';
    }).join('');
  }

  function syncPickers() {
    els.emojiRow.querySelectorAll('.emoji-btn').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-emoji') === selectedEmoji));
    });
    els.swatchRow.querySelectorAll('.swatch').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-color') === selectedColor));
    });
  }

  function buildHolidayPicker() {
    if (!els.holidayList) return;
    els.holidayList.innerHTML = HOLIDAY_DEFS.map(function (def) {
      return '<label class="holiday-option">'
        + '<input type="checkbox" value="' + escapeAttr(def.key) + '">'
        + '<span class="holiday-option-emoji" aria-hidden="true">' + escapeHtml(def.emoji) + '</span>'
        + '<span class="holiday-option-text">'
        + '<strong>' + escapeHtml(def.title) + '</strong>'
        + '<small>' + escapeHtml(def.dateHint) + '</small>'
        + '</span></label>';
    }).join('');
  }

  function syncHolidayPicker() {
    if (!els.holidayList) return;
    var hidden = state.settings.hiddenHolidays || [];
    els.holidayList.querySelectorAll('input[type="checkbox"]').forEach(function (checkbox) {
      checkbox.checked = hidden.indexOf(checkbox.value) === -1;
    });
    updateHolidayPickerState();
  }

  function updateHolidayPickerState() {
    if (!els.holidayList) return;
    var boxes = els.holidayList.querySelectorAll('input[type="checkbox"]');
    var checked = 0;
    boxes.forEach(function (checkbox) { if (checkbox.checked) checked += 1; });
    if (els.holidayCount) {
      els.holidayCount.textContent = checked + ' / ' + boxes.length + ' 个显示';
    }
    if (els.holidayPicker) {
      var masterOn = !els.showHolidays || els.showHolidays.checked;
      els.holidayPicker.classList.toggle('hidden', !masterOn);
    }
  }

  function openAddDialog(dateString) {
    editingId = null;
    selectedEmoji = EMOJIS[0];
    selectedColor = 'mint';
    els.eventDialogTitle.textContent = '添加一个期待';
    els.eventDialogSub.textContent = '写下一件会发生的好事，给它选个贴纸。';
    els.eventForm.reset();
    els.eventDate.value = dateString || defaultDateForView(startOfDay(new Date()));
    els.eventNote.value = '';
    els.deleteEvent.classList.add('hidden');
    els.saveEvent.textContent = '存起来';
    syncPickers();
    openDialog(els.eventDialog);
    window.setTimeout(function () { els.eventTitle.focus(); }, 80);
  }

  function openEditDialog(id) {
    var found = state.events.find(function (event) { return event.id === id; });
    if (!found) return;

    editingId = id;
    selectedEmoji = found.emoji;
    selectedColor = found.color;
    els.eventDialogTitle.textContent = '编辑期待';
    els.eventDialogSub.textContent = '改一改时间、贴纸或名字都可以。';
    els.eventDate.value = found.date;
    els.eventTitle.value = found.title;
    els.eventNote.value = found.note || '';
    els.deleteEvent.classList.remove('hidden');
    els.saveEvent.textContent = '保存修改';
    syncPickers();
    openDialog(els.eventDialog);
    window.setTimeout(function () {
      els.eventTitle.focus();
      els.eventTitle.select();
    }, 80);
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    document.body.classList.add('dialog-open');
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    if (!document.querySelector('dialog[open]')) {
      document.body.classList.remove('dialog-open');
    }
  }

  function submitEventForm(event) {
    event.preventDefault();

    var date = parseDateKey(els.eventDate.value);
    var title = els.eventTitle.value.trim().replace(/\s+/g, ' ').slice(0, 40);
    var note = els.eventNote.value.trim().slice(0, 120);

    if (!date) {
      showToast('先选一个日期吧');
      els.eventDate.focus();
      return;
    }
    if (!title) {
      showToast('给这个期待起个名字吧');
      els.eventTitle.focus();
      return;
    }

    var wasEditing = Boolean(editingId);

    if (wasEditing) {
      state.events = state.events.map(function (item) {
        if (item.id !== editingId) return item;
        return {
          id: item.id,
          date: dateKey(date),
          title: title,
          emoji: selectedEmoji,
          color: selectedColor,
          note: note,
          createdAt: item.createdAt
        };
      });
    } else {
      state.events.push({
        id: makeId(),
        date: dateKey(date),
        title: title,
        emoji: selectedEmoji,
        color: selectedColor,
        note: note,
        createdAt: Date.now()
      });
    }

    editingId = null;
    var saved = saveState();
    closeDialog(els.eventDialog);
    if (viewMode === 'rolling') {
      var today = startOfDay(new Date());
      var end = rollingEnd(rollingStart);
      if (date < rollingStart || date > end) {
        rollingStart = date >= today ? startOfDay(date) : today;
      }
    } else {
      view = { year: date.getFullYear(), month: date.getMonth() };
    }
    render();
    if (saved) showToast(wasEditing ? '期待已更新 ✨' : '期待贴上日历啦 ✨');
  }

  function deleteCurrentEvent() {
    if (!editingId) return;
    var found = state.events.find(function (event) { return event.id === editingId; });
    if (!found) return;
    if (!window.confirm('删除「' + found.title + '」这个期待吗？')) return;

    state.events = state.events.filter(function (event) { return event.id !== editingId; });
    editingId = null;
    var saved = saveState();
    closeDialog(els.eventDialog);
    render();
    if (saved) showToast('已删除这个期待');
  }

  /* ---------- settings & backup ---------- */

  function openSettings() {
    els.childName.value = state.childName;
    if (els.showHolidays) {
      els.showHolidays.checked = state.settings.showHolidays !== false;
    }
    if (els.holidayList) syncHolidayPicker();
    openDialog(els.settingsDialog);
    window.setTimeout(function () { els.childName.focus(); els.childName.select(); }, 80);
  }

  function saveSettings(event) {
    event.preventDefault();
    var name = els.childName.value.trim().replace(/\s+/g, ' ').slice(0, 12);
    state.childName = name || DEFAULT_NAME;
    if (els.showHolidays) {
      state.settings.showHolidays = els.showHolidays.checked;
    }
    if (els.holidayList) {
      state.settings.hiddenHolidays = [];
      els.holidayList.querySelectorAll('input[type="checkbox"]').forEach(function (checkbox) {
        if (!checkbox.checked) state.settings.hiddenHolidays.push(checkbox.value);
      });
    }
    var saved = saveState();
    closeDialog(els.settingsDialog);
    render();
    if (saved) showToast('设置已保存');
  }

  function exportJson() {
    var payload = {
      version: 1,
      childName: state.childName,
      settings: state.settings,
      events: state.events,
      exportedAt: new Date().toISOString()
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'kids-calendar-' + dateKey(new Date()) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('备份已导出');
  }

  function importJson() {
    var file = els.importFile.files && els.importFile.files[0];
    els.importFile.value = '';
    if (!file) return;

    file.text().then(function (text) {
      var data = JSON.parse(text);
      var rawEvents = Array.isArray(data) ? data : (data && Array.isArray(data.events) ? data.events : null);
      if (!rawEvents) throw new Error('格式不正确');

      var imported = [];
      var seen = new Set();
      rawEvents.forEach(function (item) {
        var event = normalizeEvent(item);
        if (!event || seen.has(event.id)) return;
        seen.add(event.id);
        imported.push(event);
      });

      if (rawEvents.length && !imported.length) throw new Error('没有可用的期待');

      if (!window.confirm('导入 ' + imported.length + ' 个期待，会替换当前日历。继续吗？')) return;

      state.events = imported;
      if (data && !Array.isArray(data) && typeof data.childName === 'string' && data.childName.trim()) {
        state.childName = data.childName.trim().slice(0, 12);
      }
      if (data && !Array.isArray(data) && data.settings && typeof data.settings.showHolidays === 'boolean') {
        state.settings.showHolidays = data.settings.showHolidays;
      }
      if (data && !Array.isArray(data) && data.settings && Array.isArray(data.settings.hiddenHolidays)) {
        state.settings.hiddenHolidays = data.settings.hiddenHolidays.filter(function (key) {
          return typeof key === 'string';
        }).slice(0, 100);
      }
      var saved = saveState();
      goToday();
      closeDialog(els.settingsDialog);
      if (saved) showToast('已导入 ' + imported.length + ' 个期待');
    }).catch(function () {
      showToast('导入失败：请选择正确的 JSON 备份');
    });
  }

  /* ---------- image export ---------- */

  function exportImage() {
    if (!window.htmlToImage) {
      showToast('图片导出组件未加载，请刷新页面或改用打印 / PDF');
      return;
    }
    var page = document.querySelector('.page');
    if (!page) return;

    if (els.imageBtn) els.imageBtn.disabled = true;
    showToast('正在生成图片…');

    var fontsReady = document.fonts && document.fonts.ready
      ? document.fonts.ready
      : Promise.resolve();

    /* Export in the same A4-landscape layout as print (see body.exporting
       in styles.css) instead of the tall screen layout, so the image fills
       one landscape page with no blank bottom half. */
    document.body.classList.add('exporting');

    fontsReady.then(function () {
      return new Promise(function (resolve) {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(resolve);
        });
      });
    }).then(function () {
      return window.htmlToImage.toBlob(page, {
        backgroundColor: '#FFF9EF',
        pixelRatio: 2,
        width: 1684,
        height: 1191,
        skipFonts: true,
        cacheBust: true,
        style: {
          margin: '0',
          width: '1684px',
          height: '1191px',
          backgroundColor: '#FFF9EF',
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(151, 116, 77, 0.12) 1px, transparent 0)',
          backgroundSize: '22px 22px'
        },
        filter: function (node) {
          if (!(node instanceof Element)) return true;
          return !node.matches('.top-actions, .month-switch button, .today-jump, .view-toggle, .tip-card, footer, .toast, dialog, .hero-add, #empty-add');
        }
      });
    }).then(function (blob) {
      if (!blob) throw new Error('empty image');
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      if (viewMode === 'rolling') {
        var rollingFileEnd = rollingEnd(rollingStart);
        link.download = 'kids-calendar-rolling-' + dateKey(rollingStart) + '-to-' + dateKey(rollingFileEnd) + '.png';
      } else {
        link.download = 'kids-calendar-' + view.year + '-' + pad(view.month + 1) + '.png';
      }
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      showToast('图片已导出');
    }).catch(function () {
      showToast('图片导出失败，可以改用打印 / PDF');
    }).finally(function () {
      document.body.classList.remove('exporting');
      if (els.imageBtn) els.imageBtn.disabled = false;
    });
  }

  /* ---------- print ---------- */

  function printCalendar() {
    document.querySelectorAll('dialog[open]').forEach(closeDialog);
    window.setTimeout(function () { window.print(); }, 80);
  }

  /* ---------- misc ---------- */

  function checkDateRollover() {
    var today = startOfDay(new Date());
    if (dateKey(today) === dateKey(lastToday)) return;

    if (viewMode === 'rolling') {
      if (dateKey(rollingStart) === dateKey(lastToday)) rollingStart = today;
    } else if (view.year === lastToday.getFullYear() && view.month === lastToday.getMonth()) {
      view = { year: today.getFullYear(), month: today.getMonth() };
    }
    lastToday = today;
    render();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return HTML_ESCAPES[character];
    });
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2600);
  }
}());
