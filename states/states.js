// Every screen and state of the app, as flows. The board lays these out on page 2 as still mocks with room for notes,
// and capture.sh takes their pictures. To add one: add a line here, then run `sh states/capture.sh <id>`.
// [id, title, when you see it, page to open, steps that reach the state]
const APP = 'landing/two.html?card-art=glossy'
const LOCK = 'landing/lock.html'
const TOMORROW = '#days .day:not([inert])', CHOSEN = '#chosen .day:not([inert])'
const skipLunch = [`${TOMORROW} [data-do=skip][data-m="1"]`]
const FLOWS = [
  ['Opening the app and today’s meals', [
    ['splash', 'Splash', 'Shown while the app opens.', APP+'&splash=stacked'],
    ['home-breakfast', 'Home · breakfast delivered', 'Breakfast tab, 12:15 pm.', APP+'&meal=breakfast'],
    ['home-on-the-way', 'Home · lunch on the way', 'Lunch has left the kitchen: ETA and progress.', APP],
    ['home-scheduled', 'Home · dinner scheduled', 'Not cooked yet: time can change, or donate.', APP+'&meal=dinner'],
    ['home-delivered', 'Home · lunch delivered', 'Lunch tab at 2 pm.', APP+'&at=14:00&meal=lunch'],
    ['home-suggestions', 'Home · suggestions', 'Scrolled to the banners under the meals.', APP, ['scroll:main']],
  ]],
  ['The 9 pm cutoff', [
    ['cutoff-countdown', 'Last hour', 'A running timer replaces the deadline line.', APP+'&at=20:15'],
    ['cutoff-closed', 'Skipping has closed', 'After 9 pm, once today is done: the top moves to tomorrow.', APP+'&at=21:15&meal=lunch'],
  ]],
  ['Skipping and restoring a meal', [
    ['skip-confirm', 'Skip sheet', 'What happens to the meal, then slide to confirm.', APP, skipLunch],
    ['skip-done', 'Meal skipped', 'Confirmation: one meal added to the balance.', APP, [...skipLunch, '.slide']],
    ['skip-card', 'Skipped on the day card', 'The card offers Restore.', APP, [...skipLunch, '.slide', 'dialog .primary']],
    ['restore-confirm', 'Restore sheet', 'One tap brings the meal back.', APP, [...skipLunch, '.slide', 'dialog .primary', ...skipLunch]],
    ['restore-done', 'Meal restored', 'Confirmation that it is back on.', APP, [...skipLunch, '.slide', 'dialog .primary', ...skipLunch, 'dialog .primary']],
  ]],
  ['Changing a delivery time', [
    ['time-sheet', 'Time sheet', 'Dial and slider within the meal’s window.', APP+'&meal=dinner', ['#now [data-do=time]']],
    ['time-saved', 'New time on home', 'The confirmation closes by itself; home shows the new time.', APP+'&meal=dinner', ['#now [data-do=time]', 'dialog [data-by="1"]', 'dialog .primary']],
  ]],
  ['Donating a meal', [
    ['donate-sheet', 'Donate sheet', 'Slide to donate; no credit is given.', APP+'&meal=dinner', ['#now [data-do=donate]']],
    ['donate-thanks', 'Thank you', 'Right after sliding.', APP+'&meal=dinner', ['#now [data-do=donate]', '.slide']],
    ['donate-pending', 'Will be donated', 'Home before the meal leaves the kitchen.', APP+'&donated=dinner'],
    ['donate-sharing', 'On its way to someone', 'The same journey, to someone else.', APP+'&donated=dinner&at=20:00'],
    ['donate-done', 'Donated', 'After it has arrived.', APP+'&donated=dinner&at=21:00'],
    ['donate-where', 'Where it went', 'The info button on a donated meal in a past day.', APP+'&open=calendar', ['.cal [data-index="12"]', `${CHOSEN} [data-do=where]`]],
    ['donate-about', 'How donating works', 'From the donations card in Profile.', APP, ['#hello', '#plan [data-do=about]']],
  ]],
  ['Managing the month and pausing', [
    ['manage-month', 'Manage meals', 'The month, with tomorrow chosen.', APP+'&open=calendar'],
    ['manage-past', 'A past day', 'What was delivered, skipped or donated.', APP+'&open=calendar', ['.cal [data-index="9"]']],
    ['manage-next', 'A month with no plan', 'Beyond the current plan.', APP+'&open=calendar', ['#manage [data-step="1"]']],
    ['pause-choose', 'Choosing a pause', 'A week is suggested; drag to change it.', APP+'&open=calendar', ['#pause']],
    ['pause-done', 'Meals paused', 'The break shows on the calendar.', APP+'&open=calendar', ['#pause', '#break [data-do=break]']],
  ]],
  ['Profile and meal balance', [
    ['profile', 'Profile', 'Meals left, balance, preferences.', APP, ['#hello']],
    ['profile-reminder', 'Reminder settings', 'Notification or alarm before the cutoff.', APP, ['#hello', 'scroll:#me']],
    ['profile-alarm', 'Alarm chosen', 'The alarm option selected.', APP, ['#hello', '#plan [data-rem=alarm]', 'scroll:#me']],
    ['profile-time', 'Usual delivery time', 'Changes every day that can still change.', APP, ['#hello', '#plan [data-pref=time][data-m="1"]']],
    ['balance', 'Meal balance', 'The amount and where it came from.', APP, ['#hello', '#plan [data-do=balance]']],
  ]],
  ['Reminders on the lock screen', [
    ['lock-standard', 'Standard reminder', 'The evening before, ahead of the 9 pm close.', LOCK],
    ['lock-pattern', 'Pattern-based reminder', 'Before a day this person usually skips.', LOCK+'?pattern'],
    ['lock-alarm', 'Alarm ringing', 'For those who chose Alarm.', LOCK+'?alarm'],
    ['lock-snoozed', 'Alarm snoozed', 'A countdown stays until it rings again.', LOCK+'?alarm', ['.snooze']],
  ]],
]
// Canvas 2.0 groups the flows for its side nav: [category, flow numbers from FLOWS above].
const CATEGORIES = [
  ['Everyday', [0, 1]],
  ['Changing plans', [2, 3, 5]],
  ['Giving back', [4]],
  ['Account', [6]],
  ['Reminders', [7]],
]
