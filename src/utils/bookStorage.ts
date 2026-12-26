import { Book, Bookmark } from '../types';

const DATABASE_NAME = 'ebook-reader';
const DATABASE_VERSION = 2;
const STORE_NAME = 'books';
const BOOKMARK_STORE_NAME = 'bookmarks';

interface StoredBook extends Omit<Book, 'pages'> {
  pdf: Blob;
  position: number;
}

interface StoredBookmarks {
  bookId: string;
  bookmarks: Bookmark[];
}

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(BOOKMARK_STORE_NAME)) {
        database.createObjectStore(BOOKMARK_STORE_NAME, { keyPath: 'bookId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('無法開啟瀏覽器書庫'));
  });

const requestResult = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('瀏覽器書庫操作失敗'));
  });

const transactionComplete = (transaction: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('瀏覽器書庫操作失敗'));
    transaction.onabort = () => reject(transaction.error ?? new Error('瀏覽器書庫操作已取消'));
  });

export async function getStoredBooks(): Promise<Book[]> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const complete = transactionComplete(transaction);
    const records = await requestResult<StoredBook[]>(
      transaction.objectStore(STORE_NAME).getAll()
    );
    await complete;
    return records
      .sort((a, b) => a.position - b.position)
      .map(({ pdf: _pdf, position: _position, ...book }) => ({ ...book, pages: [] }));
  } finally {
    database.close();
  }
}

export async function getStoredPdf(id: string): Promise<Blob> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const complete = transactionComplete(transaction);
    const record = await requestResult<StoredBook | undefined>(
      transaction.objectStore(STORE_NAME).get(id)
    );
    await complete;
    if (!record) throw new Error('找不到已儲存的 PDF');
    return record.pdf;
  } finally {
    database.close();
  }
}

export async function getStoredBookmarks(bookId: string): Promise<Bookmark[]> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(BOOKMARK_STORE_NAME, 'readonly');
    const complete = transactionComplete(transaction);
    const record = await requestResult<StoredBookmarks | undefined>(
      transaction.objectStore(BOOKMARK_STORE_NAME).get(bookId)
    );
    await complete;
    return record?.bookmarks ?? [];
  } finally {
    database.close();
  }
}

export async function saveStoredBookmarks(
  bookId: string,
  bookmarks: Bookmark[]
): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(BOOKMARK_STORE_NAME, 'readwrite');
    const complete = transactionComplete(transaction);
    transaction.objectStore(BOOKMARK_STORE_NAME).put({ bookId, bookmarks });
    await complete;
  } finally {
    database.close();
  }
}

export async function saveUploadedPdf(file: File, book: Book): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const complete = transactionComplete(transaction);
    const store = transaction.objectStore(STORE_NAME);
    const { pages: _pages, ...metadata } = book;
    const request = store.getAll();
    request.onsuccess = () => {
      (request.result as StoredBook[]).forEach((record) => {
        store.put({ ...record, position: record.position + 1 });
      });
      store.put({
        ...metadata,
        thumbnailDataUrl: book.thumbnailDataUrl ?? book.pages[0]?.dataUrl,
        pdf: file,
        position: 0,
      } satisfies StoredBook);
    };
    await complete;
  } finally {
    database.close();
  }
}

export async function saveBookOrder(ids: string[]): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const complete = transactionComplete(transaction);
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => {
      const records = request.result as StoredBook[];
      const requestedIds = [...new Set(ids)];
      const orderedIds = [
        ...requestedIds,
        ...records
          .filter((record) => !requestedIds.includes(record.id))
          .sort((a, b) => a.position - b.position)
          .map((record) => record.id),
      ];
      const positions = new Map(orderedIds.map((id, index) => [id, index]));
      records.forEach((record) => {
        const position = positions.get(record.id);
        if (position !== undefined) store.put({ ...record, position });
      });
    };
    await complete;
  } finally {
    database.close();
  }
}

export async function updateStoredBook(book: Book): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const complete = transactionComplete(transaction);
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(book.id);
    getRequest.onsuccess = () => {
      const existing = getRequest.result as StoredBook | undefined;
      if (!existing) return;
      const { pages: _pages, ...metadata } = book;
      store.put({
        ...existing,
        ...metadata,
        thumbnailDataUrl:
          book.thumbnailDataUrl ??
          book.pages[0]?.dataUrl ??
          existing.thumbnailDataUrl,
      });
    };
    await complete;
  } finally {
    database.close();
  }
}

export async function deleteStoredBook(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(
      [STORE_NAME, BOOKMARK_STORE_NAME],
      'readwrite'
    );
    const complete = transactionComplete(transaction);
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.objectStore(BOOKMARK_STORE_NAME).delete(id);
    await complete;
  } finally {
    database.close();
  }
}
