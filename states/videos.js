// The flow videos on Canvas 2.0's Prototype page. Each is one continuous take of the real app, recorded by
// `node --experimental-websocket states/record.mjs [id…]` into states/videos/<id>.mp4 (and a poster .jpg).
// Actions: ['open'] plays the splash · ['tap', selector] · ['tap?', selector] taps only if it's there ·
// ['scroll', selector, top] glides a scroller · ['card', selector, n] glides a carousel to its nth card · ['wait', ms]
const VIDEO_APP = 'landing/two.html?card-art=glossy'
const LUNCH_TOMORROW = '#days .day:not([inert]) [data-do=skip][data-m="1"]'
const VIDEOS = [
  ['opening', 'Opening the app', VIDEO_APP + '&splash=stacked', [
    ['open'], ['wait', 3800],
    ['tap', '#today button:nth-child(1)'], ['wait', 1800],
    ['tap', '#today button:nth-child(3)'], ['wait', 1800],
    ['tap', '#today button:nth-child(2)'], ['wait', 1400],
    ['scroll', 'main', 1200], ['wait', 2400],
    ['scroll', 'main', 0], ['wait', 1600],
  ]],
  ['banners', 'Banners on home', VIDEO_APP, [
    ['wait', 1400],
    ['scroll', 'main', 2000], ['wait', 2600],
    ['card', '#tips', 1], ['wait', 2400],
    ['card', '#tips', 2], ['wait', 2400],
    ['card', '#tips', 0], ['wait', 1800],
    ['scroll', 'main', 0], ['wait', 1400],
  ]],
  ['skip', 'Skipping and restoring a meal', VIDEO_APP, [
    ['wait', 1400],
    ['tap', LUNCH_TOMORROW], ['wait', 1800],
    ['tap', '.slide'], ['wait', 2400],
    ['tap', 'dialog[open] .primary'], ['wait', 2000],
    ['tap', LUNCH_TOMORROW], ['wait', 1800],
    ['tap', 'dialog[open] .primary'], ['wait', 2400],
  ]],
  ['time', 'Changing a delivery time', VIDEO_APP + '&meal=dinner', [
    ['wait', 1400],
    ['tap', '#now [data-do=time]'], ['wait', 1600],
    ['tap', 'dialog[open] [data-by="1"]'], ['wait', 800],
    ['tap', 'dialog[open] [data-by="1"]'], ['wait', 1000],
    ['tap', 'dialog[open] .primary'], ['wait', 3200],
  ]],
  ['donate', 'Donating a meal', VIDEO_APP + '&meal=dinner', [
    ['wait', 1400],
    ['tap', '#now [data-do=donate]'], ['wait', 1800],
    ['tap', '.slide'], ['wait', 3200],
    ['tap?', 'dialog[open] .primary'], ['wait', 2600],
  ]],
  ['pause', 'Managing the month and pausing', VIDEO_APP, [
    ['wait', 1400],
    ['tap', '#monthSwitch'], ['wait', 2000],
    ['tap', '#pause'], ['wait', 2400],
    ['tap', '#break [data-do=break]'], ['wait', 2400],
    ['tap', '#back'], ['wait', 1600],
  ]],
  ['profile', 'Profile, balance and reminders', VIDEO_APP, [
    ['wait', 1400],
    ['tap', '#hello'], ['wait', 2000],
    ['scroll', '#me', 700], ['wait', 1600],
    ['tap', '#plan [data-rem=alarm]'], ['wait', 2000],
    ['scroll', '#me', 0], ['wait', 1200],
    ['tap', '#plan [data-do=balance]'], ['wait', 2800],
    ['tap', '#balanceBack'], ['wait', 1400],
    ['tap', '#leave'], ['wait', 1600],
  ]],
]
