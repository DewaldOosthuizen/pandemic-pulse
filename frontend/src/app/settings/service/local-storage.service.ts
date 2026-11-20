import { Injectable } from '@angular/core';

export interface IStorageItem {
  key: string;
  value: string | null;
}

export class StorageItem {
  key: string;
  value: string | null;

  constructor(data: IStorageItem) {
    this.key = data.key;
    this.value = data.value;
  }
}

@Injectable({ providedIn: 'root' })
export class LocalStorageWorker {
  localStorageSupported: boolean;

  constructor() {
    this.localStorageSupported =
      typeof window.localStorage !== 'undefined' && window.localStorage != null;
  }

  add(key: string, item: string): void {
    if (this.localStorageSupported) {
      localStorage.setItem(key, item);
    }
  }

  getAllItems(): StorageItem[] {
    const list: StorageItem[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key != null) {
        const value = localStorage.getItem(key);
        list.push(
          new StorageItem({
            key,
            value,
          }),
        );
      }
    }

    return list;
  }

  getAllValues(): Array<string | null> {
    const list: Array<string | null> = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key != null) {
        const value = localStorage.getItem(key);
        list.push(value);
      }
    }

    return list;
  }

  get(key: string): string | null {
    if (this.localStorageSupported) {
      return localStorage.getItem(key);
    }

    return null;
  }

  remove(key: string): void {
    if (this.localStorageSupported) {
      localStorage.removeItem(key);
    }
  }

  clear(): void {
    if (this.localStorageSupported) {
      localStorage.clear();
    }
  }
}
