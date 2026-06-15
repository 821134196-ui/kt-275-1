export class InMemoryStore<T extends { id: string }> {
  private data: Map<string, T> = new Map();

  create(item: T): T {
    this.data.set(item.id, item);
    return item;
  }

  findById(id: string): T | undefined {
    return this.data.get(id);
  }

  findAll(): T[] {
    return Array.from(this.data.values());
  }

  update(id: string, updates: Partial<T>): T | undefined {
    const existing = this.data.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates } as T;
    this.data.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.data.delete(id);
  }

  findMany(filter: (item: T) => boolean): T[] {
    return this.findAll().filter(filter);
  }

  findOne(filter: (item: T) => boolean): T | undefined {
    return this.findAll().find(filter);
  }

  count(): number {
    return this.data.size;
  }

  paginate(
    page: number,
    pageSize: number,
    filter?: (item: T) => boolean,
    sorter?: (a: T, b: T) => number
  ): { list: T[]; total: number; page: number; pageSize: number } {
    let items = this.findAll();
    if (filter) {
      items = items.filter(filter);
    }
    if (sorter) {
      items.sort(sorter);
    }
    const total = items.length;
    const start = (page - 1) * pageSize;
    const list = items.slice(start, start + pageSize);
    return { list, total, page, pageSize };
  }
}

export class SimpleLock {
  private locks: Set<string> = new Set();

  acquire(key: string): boolean {
    if (this.locks.has(key)) return false;
    this.locks.add(key);
    return true;
  }

  release(key: string): void {
    this.locks.delete(key);
  }

  withLock<T>(key: string, fn: () => T): T {
    const acquired = this.acquire(key);
    if (!acquired) {
      throw new Error(`Lock acquisition failed: ${key}`);
    }
    try {
      return fn();
    } finally {
      this.release(key);
    }
  }
}
