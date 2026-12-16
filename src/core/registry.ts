/** Minimal ordered registry used for sites, rules, hide strategies and list sources. */
export class Registry<T extends { readonly id: string }> {
  readonly #items = new Map<string, T>();

  constructor(items: readonly T[] = []) {
    items.forEach((item) => this.register(item));
  }

  register(item: T): this {
    if (this.#items.has(item.id)) {
      throw new Error(`Duplicate registry id: ${item.id}`);
    }
    this.#items.set(item.id, item);
    return this;
  }

  get(id: string): T | undefined {
    return this.#items.get(id);
  }

  all(): T[] {
    return [...this.#items.values()];
  }
}
