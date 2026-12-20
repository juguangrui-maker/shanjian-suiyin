export const find = selector=>document.querySelector(selector)
export const panel = find('#panel')
export const content = find('#content')
const actionButton = find('#action')
const effects = {
  sound:'M11 5 6 9H3v6h3l5 4z M15 9q3 3 0 6 M18 6q6 6 0 12',
  silent:'M11 5 6 9H3v6h3l5 4z M16 10l5 5 M21 10l-5 5',
  light:'M19 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 10 11Z',
  day:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  reset:'M8 5H4v4M16 5h4v4M4 15v4h4m8 0h4v-4M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  bell:'M5 16c4-3-1-10 7-11 8 1 3 8 7 11H5ZM10 19q2 3 4 0M12 3v2'
}
export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+effects[name]+'"/></svg>'
}
for(const name of ['sound','map','light','reset']) find('#'+name).insertAdjacentHTML('afterbegin',icon(name))
export function makeButton(title,press,subtitle='') {
  const button = document.createElement('button')
  button.textContent = title
  if(subtitle) {
    const hint = document.createElement('small')
    hint.textContent = subtitle
    button.append(hint)
  }
  button.onclick = press
  return button
}
export function open(title,category,markup) {
  find('#category').textContent = category
  find('h2').textContent = title
  content.innerHTML = markup
  if(!panel.open) panel.showModal()
  panel.scrollTop = 0
}
export function primary(title,press) {
  const button = makeButton(title,press)
  button.className = 'action'
  content.append(button)
}
export function list(items) {
  const grid = document.createElement('div')
  grid.className = 'grid'
  for(const [title,press,subtitle] of items) grid.append(makeButton(title,press,subtitle))
  content.append(grid)
}
export function select(label,id,choices,value) {
  const line = document.createElement('label')
  line.textContent = label
  const menu = document.createElement('select')
  menu.id = id
  choices.forEach((name,index)=>menu.add(new Option(name,index)))
  menu.selectedIndex = value
  line.append(menu)
  content.append(line)
  return menu
}
find('#close').onclick = ()=>panel.close()
let timer
export function toast(words) {
  const node = find('#toast')
  clearTimeout(timer)
  node.hidden = !words
  node.textContent = words
  timer = setTimeout(()=>node.hidden=true,3100)
}
export function action(label,press) {
  actionButton.hidden = !label
  actionButton.onclick = press??null
  if(actionButton.dataset.title===label) return
  actionButton.dataset.title = label||''
  actionButton.textContent = label||''
  if(label) actionButton.insertAdjacentHTML('afterbegin',icon('bell'))
}
export function cue(title,verse) {
  find('#cue').hidden = !title
  find('#sceneName').textContent = title||''
  find('#verse').textContent = verse||''
}
export function meter(caption,ratio) {
  find('#meter').hidden = !caption
  find('#caption').textContent = caption||''
  find('progress').value = Number.isFinite(ratio)?ratio:0
}
export function dissolve() {
  find('#veil').animate([{opacity:.87},{opacity:0}],{duration:500,easing:'ease-out'})
}
