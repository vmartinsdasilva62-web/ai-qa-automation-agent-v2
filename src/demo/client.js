const form = document.querySelector('#task-form');
const input = document.querySelector('#title');
const error = document.querySelector('#error');
const list = document.querySelector('#tasks');
async function call(path, options) {
  const res = await fetch(path, options);
  if (res.status === 204) return;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
async function render() {
  const tasks = await call('/api/tasks');
  list.replaceChildren();
  for (const task of tasks) {
    const li = document.createElement('li');
    li.dataset.completed = String(task.completed);
    const title = document.createElement('span'); title.textContent = task.title;
    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Complete ${task.title}`);
    checkbox.addEventListener('change', async () => {
      try { await call(`/api/tasks/${task.id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({completed:checkbox.checked})}); await render(); }
      catch (e) { error.textContent = e.message; }
    });
    const remove = document.createElement('button'); remove.textContent = 'Delete'; remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.addEventListener('click', async () => {
      try { await call(`/api/tasks/${task.id}`, {method:'DELETE'}); await render(); }
      catch (e) { error.textContent = e.message; }
    });
    li.append(checkbox,title,remove); list.append(li);
  }
}
form.addEventListener('submit', async (event) => {
  event.preventDefault(); error.textContent = '';
  try { await call('/api/tasks', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:input.value})}); input.value = ''; await render(); }
  catch (e) { error.textContent = e.message; }
});
render().catch(e => {error.textContent=e.message;});
