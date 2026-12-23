const DATABASE_NAME = 'sinhnhatvy.characters.v1';
const STORE_NAME = 'characters';
const DATABASE_VERSION = 1;

export class CharacterStorage {
  constructor() {
    this.databasePromise = null;
  }

  open() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB.'));
    if (this.databasePromise) return this.databasePromise;
    this.databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Không mở được kho dữ liệu nhân vật.'));
      request.onblocked = () => reject(new Error('Kho dữ liệu nhân vật đang bị khóa ở thẻ khác.'));
    });
    return this.databasePromise;
  }

  async loadAll() {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error('Không đọc được dữ liệu nhân vật.'));
    });
  }

  async save(record) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(record);
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error || new Error('Không lưu được dữ liệu nhân vật.'));
      transaction.onabort = () => reject(transaction.error || new Error('Đã hủy lưu dữ liệu nhân vật.'));
    });
  }

  async remove(id) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error || new Error('Không xóa được dữ liệu nhân vật.'));
    });
  }
}
