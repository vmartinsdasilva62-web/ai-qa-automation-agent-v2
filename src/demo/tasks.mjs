/** @param {unknown} input */
export function normalizeTitle(input) {
  if (typeof input !== 'string') throw new Error('Title must be a string');
  const title = input.trim();
  if (title.length < 3 || title.length > 80) throw new Error('Title must contain 3 to 80 characters');
  return title;
}

export class MemoryTaskRepository {
  /** @type {Map<string, {id: string, title: string, completed: boolean}>} */
  #items = new Map();
  /** @param {{id: string, title: string, completed: boolean}} task */
  save(task) { this.#items.set(task.id, {...task}); return {...task}; }
  /** @param {string} id */
  get(id) { const task = this.#items.get(id); return task ? {...task} : undefined; }
  all() { return Array.from(this.#items.values(), task => ({...task})); }
  /** @param {string} id */
  delete(id) { return this.#items.delete(id); }
}

export class TaskService {
  /** @param {MemoryTaskRepository} repository @param {() => string} nextId */
  constructor(repository, nextId) { this.repository = repository; this.nextId = nextId; }
  /** @param {unknown} input */
  create(input) { return this.repository.save({ id: this.nextId(), title: normalizeTitle(input), completed: false }); }
  list() { return this.repository.all(); }
  /** @param {string} id @param {boolean} completed */
  update(id, completed) {
    if (typeof completed !== 'boolean') throw new Error('Completed must be a boolean');
    const task = this.repository.get(id);
    return task ? this.repository.save({...task, completed}) : undefined;
  }
  /** @param {string} id */
  remove(id) { return this.repository.delete(id); }
}
