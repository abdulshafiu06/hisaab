// Browser preview only.
import records from './records';

export const storage = { getItem: async (k) => localStorage.getItem(k), setItem: async (k, v) => localStorage.setItem(k, v) };
export const { load, save } = records(storage);
