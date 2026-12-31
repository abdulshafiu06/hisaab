// On the phone, records live in a SQLite database inside the app's private storage.
import Storage from 'expo-sqlite/kv-store';
import records from './records';

export const storage = Storage;
export const { load, save } = records(Storage);
