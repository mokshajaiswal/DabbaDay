// The reminder that goes out at 8 pm, an hour before skipping closes. Tapping it opens the calendar that same evening, with tomorrow chosen.
// Only skipping closes at 9. A delivery time can change until the meal leaves the kitchen.
// Two more versions go out the night before a day this person usually skips, in place of the standard one:
// ?pattern says so openly, and ?routine is the discarded one in Rough work.
const lock = document.querySelector('.lock'), alert = document.querySelector('.alert')
const calm = matchMedia('(prefers-reduced-motion:reduce)')
const asked = new URLSearchParams(location.search)
const usualSkip = {
  pattern:['Skipping meals tomorrow?', 'You usually skip every second Sunday. Act before the skipping window closes.'],
  routine:['Any change of plans for tomorrow?', 'Your Sunday meals are all set. You can skip any of them until 9\u00a0pm tonight.']
}
for(const version in usualSkip) if(asked.has(version)){
  document.querySelector('header p').textContent = 'Saturday, 21 November'
  document.querySelector('.alert strong').textContent = usualSkip[version][0]
  document.querySelector('#alertNote').textContent = usualSkip[version][1]
  alert.href = alert.href.replace('on=20', 'on=21')
}
if(asked.has('phone')) alert.href += '&phone'

function wake(){
  document.querySelector('.door')?.remove()
  lock.classList.remove('wake')
  void lock.offsetWidth // lets the arrival play again
  lock.classList.add('wake')
}
wake()
addEventListener('message', event => { if(event.source === parent && event.data === 'open') wake() }) // the board, going full screen
addEventListener('pageshow', event => { if(event.persisted) wake() }) // coming back from the app

alert.onclick = event => {
  if(calm.matches || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  if(document.querySelector('.door')) return
  const {left, top, width, height} = alert.getBoundingClientRect()
  const door = document.createElement('div')
  door.className = 'door'
  document.body.append(door)
  door.animate([{left:`${left}px`, top:`${top}px`, width:`${width}px`, height:`${height}px`, borderRadius:'24px', opacity:0}, {opacity:1, offset:.3},
    {left:0, top:0, width:`${innerWidth}px`, height:`${innerHeight}px`, borderRadius:'0px', opacity:1}], {duration:420, easing:'cubic-bezier(.3,.7,.1,1)', fill:'forwards'})
    .onfinish = () => location.href = alert.href
}
