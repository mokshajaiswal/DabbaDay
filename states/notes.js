// The design notes beside each screen on Canvas 2.0's Screens page: the thinking behind it, in my own voice.
// Keyed by the screen's id in states.js. Edit them on the canvas (served by states/serve.py) or here; keep it valid JSON.
const NOTES = {
  "lock-standard": [
    "I put the 9 pm cutoff in the notification headline so the user can check the deadline without opening the app. The second line explains when delivery times can still change.",
    "I also considered having the delivery person ask about tomorrow’s meals. I’m unsure how often they’d reach the user in person before 9 pm."
  ],
  "lock-pattern": [
    "The layout stays familiar, but the message changes when there’s a pattern. Mentioning that the user usually skips every second Sunday explains why the reminder is relevant tonight.",
    "“Skipping meals tomorrow?” leaves the decision with the user. A past routine can change."
  ],
  "lock-alarm": [
    "For someone who tends to miss notifications, I tried a more noticeable cue. The alarm rings at 8:30 pm, leaving half an hour to skip tomorrow’s meals.",
    "The visual hierarchy puts the deadline first, with familiar Snooze and Stop controls below. Both act on the alarm, so dismissing it leaves the meals scheduled."
  ],
  "lock-snoozed": [
    "After Snooze, the alarm shrinks to a compact countdown. Showing the next ring time beside the 9 pm cutoff reduces cognitive load when the user is busy."
  ],
  "profile": [
    "I kept Profile focused on a quick plan check, showing how many meals were delivered, how many were skipped and how many are left."
  ],
  "profile-reminder": [
    "I set the default reminder for 8:30 pm, half an hour before skipping closes. That gives the user time to review tomorrow’s meals without setting up a separate phone reminder.",
    "Two familiar previews show how a notification and an alarm will look. This supports recognition over recall and keeps setup to a single choice."
  ],
  "profile-alarm": [
    "An alarm gives the user a more noticeable cue if notifications are easy to miss. The tick moves to Alarm and the text confirms it’ll ring daily at 8:30 pm."
  ],
  "profile-time": [
    "Home handles one-off changes. In Profile, the user can set a usual time for each meal, so a change in routine only needs one edit.",
    "I reused the same time picker and added “Lunch every day” to make it clear which deliveries the change affects."
  ],
  "balance": [
    "The brief says skipped meals are credited at the end of the plan. For this prototype, I assumed the user could withdraw that value or apply it to the next plan.",
    "Showing ₹720 alongside six meals makes the credit tangible. The dated list lets the user check each ₹120 entry against a meal they skipped."
  ],
  "manage-next": [
    "The empty state shows when the current plan ends so the user knows why December has no scheduled meals."
  ],
  "pause-choose": [
    "I added Pause for trips and unexpected breaks. It covers all meals across consecutive days in one go. Skipping breakfast on Monday and Wednesday still takes two separate skips.",
    "The date picker starts with a week selected. The user can drag either end to fit their plans, and the warm orange highlight connects the days in between.",
    "The card shows the dates and the button says “Pause 20 meals”. Seeing the meal count before confirming helps the user catch an accidental extra day."
  ],
  "pause-done": [
    "I carried the same burnt orange from the date picker into the calendar and the pause card so the user can recognise the break at a glance.",
    "Edit dates and Resume meals give the user control if plans change. They can adjust the break or end it early from the same card."
  ],
  "manage-month": [
    "I used a month view so the user can spot patterns and jump to a date without swiping through days of meal cards.",
    "The symbols under each date follow breakfast, lunch and dinner from left to right. Dots mark upcoming meals, ticks show deliveries, hearts show donations and crosses mark skips.",
    "An exclamation mark flags a date worth reviewing based on past skips, like every other Sunday. The user still decides whether to skip.",
    "Tapping a date updates the card below. This progressive disclosure keeps the calendar easy to scan while putting meal times and actions one tap away."
  ],
  "manage-past": [
    "Selecting a past date brings up a summary and delivery times so the user can check what happened to each meal.",
    "I kept the delivered breakfast and dinner in colour and greyed out lunch. The heart and “This meal was donated” label explain why lunch went elsewhere."
  ],
  "donate-sheet": [
    "A few small hearts drift gently around the open dabba. I kept the movement subtle so it adds warmth without distracting from the decision.",
    "I kept the same slide gesture as Skip for consistency. A stray tap on Donate won’t redirect dinner.",
    "The note below the slider spells out the difference that matters here. Donating a meal won’t add a credit to the user’s balance."
  ],
  "donate-thanks": [
    "As the user completes the slide, the dabba closes and a burst of hearts rises around it. The hearts gradually slow to a gentle drift, giving the user a moment to read the thank-you.",
    "I used the user’s name to make the thank-you feel personal and brought the focus back to someone getting dinner tonight."
  ],
  "donate-pending": [
    "“Dinner will be donated” confirms the change of plan while making it clear the handover is still to come."
  ],
  "donate-sharing": [
    "I reused the familiar delivery tracker but added a heart at the end of the route. Together with “on its way to someone”, it signals that the user doesn’t need to wait for the delivery."
  ],
  "donate-done": [
    "The shift from “Donating” to “Donated” closes the feedback loop. The user can see when the handover happened right on Home."
  ],
  "donate-where": [
    "The info button lets the user check where a past meal went without crowding the calendar with delivery details.",
    "Naming the community kitchen and showing the handover time gives the user a concrete record of that donation."
  ],
  "donate-about": [
    "I put the donation count in Profile so the user can see how many meals they’ve shared over time.",
    "Three short answers cover the decision the user faces after 9 pm. Can they still donate, where will the meal go, and will they get a credit?"
  ],
  "time-sheet": [
    "The slider lets the user move quickly across the delivery window. The + and − buttons handle smaller, 15-minute adjustments.",
    "Repeating the selected time on the confirmation button helps prevent errors by giving the user one last chance to check it."
  ],
  "time-saved": [
    "The new time stays visible in both the hero and the Dinner tab, so the user can check it even after the confirmation disappears."
  ],
  "restore-done": [
    "The dabba closes when lunch is skipped and opens again when it’s restored. This small microinteraction gives immediate visual feedback that lunch is back on the schedule."
  ],
  "restore-confirm": [
    "Showing the delivery time and the one-meal deduction together reduces cognitive load when the user decides whether to restore lunch."
  ],
  "skip-card": [
    "The greyed-out dabba and “Skipped” label distinguish lunch from the meals still scheduled.",
    "Restore stays active beside lunch so the user can reverse the skip until 9 pm."
  ],
  "skip-done": [
    "The closed dabba, tick and “Lunch skipped” message confirm the action. The date helps the user check they skipped the right lunch.",
    "“+1 meal” confirms the credit on the spot, saving the user a trip to their balance."
  ],
  "skip-confirm": [
    "The open dabba gives the user a sense of the lunch they’re skipping. For this prototype, I assumed a two-tier dabba with rice and dal.",
    "A stray tap can open the sheet. To prevent accidental skips, I made confirmation a deliberate swipe.",
    "The sheet explains the credit and the deadline for restoring lunch. For this assignment, I assumed the credit carries over to the next plan."
  ],
  "cutoff-countdown": [
    "In the last hour, a countdown replaces the 9 pm deadline. It reduces cognitive load by showing exactly how much time is left to skip.",
    "I kept dinner’s ETA in the hero and the skip countdown on tomorrow’s card so the user can tell which meals each timer refers to.",
    "Only the countdown digits turn red. The colour contrast draws attention to the deadline just above the Skip buttons."
  ],
  "cutoff-closed": [
    "Once today’s deliveries are done, the hero shifts to the next day’s meals. The “Tomorrow” label makes that change clear.",
    "“Skipping has closed” replaces the timer in the same spot, explaining why the Skip buttons disappeared.",
    "The pencil beside the time and the Donate link give the user two ways to change plans after the cutoff."
  ],
  "splash": [
    "After a lot of exploring, I landed on a minimal, abstract dabba in silver with soft shading.",
    "Each meal has its own colour, making breakfast, lunch and dinner easy to tell apart.",
    "The small motif on the steel dabba draws on a familiar sight in Indian homes.",
    "I chose the lotus because it stands for purity, which felt right for clean, home-cooked food.",
    "The logo appears first, followed by each letter with a little bounce.",
    "A circular wipe then opens the home screen, which bounces gently into place."
  ],
  "home-breakfast": [
    "Home groups today’s meals, upcoming meals and banners in that order.",
    "The hero shows the status of breakfast, lunch and dinner at a glance.",
    "Day cards let the user swipe ahead without leaving Home.",
    "I kept reminders about planned skips and holiday pauses below the meals, so delivery details come first."
  ],
  "home-on-the-way": [
    "The ETA comes first because the user is likely checking when lunch will arrive.",
    "“Arrives in 45 minutes” saves the user a calculation, while the scooter shows delivery progress.",
    "Skip disappears once lunch is on the way because the kitchen can no longer cancel it."
  ],
  "home-scheduled": [
    "Missing the cutoff can leave the user frustrated about paying for a meal they won’t eat.",
    "Donate gives that meal a chance to reach someone else.",
    "I kept Donate beside a quiet “Don’t want it?” prompt so the choice feels optional.",
    "Before dispatch, the user can still tap the time to reschedule dinner."
  ],
  "home-delivered": [
    "The green of the lunch dabba carries through to the hero and selected tab, making lunch easy to recognise.",
    "Once lunch arrives, a tick and the delivery time replace the scooter and ETA.",
    "I wanted the open dabba to capture that little moment of excitement when the lid comes off and lunch is revealed.",
    "Dinner’s time stays visible so the user can check the next delivery without switching tabs."
  ],
  "home-suggestions": [
    "I placed tomorrow’s meals below today’s status so even a quick lunch check reminds the user to review tomorrow’s plans before 9 pm.",
    "A single Skip button could suggest skipping the whole day. Placing it beside each meal makes its scope clear.",
    "The user might still want breakfast, just an hour later. The pencil beside the time makes that option easier to spot.",
    "Swiping works for the next few days but gets tedious for a date weeks away. Manage lets the user jump straight to that date."
  ]
}
