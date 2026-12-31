import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Keyboard, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { AnekLatin_400Regular } from '@expo-google-fonts/anek-latin/400Regular';
import { AnekLatin_500Medium } from '@expo-google-fonts/anek-latin/500Medium';
import { AnekLatin_600SemiBold } from '@expo-google-fonts/anek-latin/600SemiBold';
import { AnekLatin_700Bold } from '@expo-google-fonts/anek-latin/700Bold';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX, bal, calc, now, rs, today, usedFrom } from './src/core';
import { load, save, storage } from './src/store';
import makeBackup from './src/backup';
import * as auth from './src/google';
import { Big, C, Empty, ICON, Icon, T, Tap } from './src/ui';
import { AccountSheet, BudgetSheet, ConfirmBox, PersonSheet, Toast } from './src/Overlays';
import Home from './src/Home';
import Person from './src/Person';
import Expenses from './src/Expenses';
import Entry from './src/Entry';
import ReportScreen from './src/ReportScreen';
import BackupScreen from './src/BackupScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

const BLANK = { name: '', phone: '', amount: '', note: '', date: '', time: '', kind: 'gave', cat: '', acc: 0 };
const TABS = [['hisaab', 'Hisaab', ICON.book], ['expenses', 'Expenses', ICON.wallet]];
const quiet = { toast: '', before: null };
const closed = { sheet: null, asking: '', editId: null, accId: null, error: '' };
const STORED = ['people', 'spends', 'accounts', 'budgets'];
const stored = (x) => ({ people: x.people, spends: x.spends, accounts: x.accounts, budgets: x.budgets, next: x.next });

function Hisaab({ data }) {
  const { top, bottom } = useSafeAreaInsets();
  const [st, change] = useState(() => ({
    ...data, ...closed, ...quiet, tab: 'hisaab', view: 'home', from: 'home', target: 'person', filter: 'all', q: '', searching: false,
    month: today().slice(0, 7), allCats: false, report: 'all', openId: null, form: BLANK, start: BLANK,
  }));
  // Accepts a patch or a function of the latest state, so quick double taps cannot act on old data.
  const set = (patch) => change((x) => ({ ...x, ...(typeof patch === 'function' ? patch(x) : patch) }));
  const timer = useRef(), saved = useRef(data), latest = useRef(data);
  latest.current = stored(st);
  const [cloud, setCloud] = useState({ email: '', status: 'idle', files: [], pending: null });
  const [backup] = useState(() => makeBackup({ storage, auth, fetch: (...a) => fetch(...a), getData: () => latest.current, onChange: setCloud }));
  const { people, spends, accounts, budgets, next } = st;
  const me = people.find((p) => p.id === st.openId);

  const say = (toast, before = null) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(quiet), 6000);
    set({ toast, before });
  };
  useEffect(() => {
    if (STORED.every((k) => st[k] === saved.current[k])) return;
    saved.current = stored(st);
    backup.changed();
    save(saved.current).catch(() => say('Could not save to this phone. Free up some space, then try again.'));
  }, [people, spends, accounts, budgets, next]);
  useEffect(() => {
    backup.start();
    // Send what is waiting when the app is left, and look again when it is opened.
    const sub = AppState.addEventListener('change', (to) => { if (to !== 'inactive') backup.run(); });
    return () => { sub.remove(); clearTimeout(timer.current); };
  }, []);

  const field = (key, value) => set((x) => ({ form: { ...x.form, [key]: typeof value === 'function' ? value(x.form[key]) : value }, error: '' }));
  const openReport = (report) => set((x) => ({ view: 'report', from: x.view, report, ...quiet }));
  const openPerson = (p) => set({ ...closed, ...quiet, sheet: 'person', editId: p ? p.id : null, form: { ...BLANK, name: p ? p.name : '', phone: p ? p.phone : '' } });
  const openEntry = (target, preset, e) => {
    // A new expense starts on the account used last.
    const known = (id) => accounts.some((a) => a.id === id), last = spends.filter((x) => known(x.acc)).sort((a, b) => b.id - a.id)[0];
    const acc = e || target !== 'spend' ? 0 : last ? last.acc : accounts.length === 1 ? accounts[0].id : 0;
    const form = { ...BLANK, acc, date: today(), time: now(), ...preset, ...(e && { ...e, amount: String(e.amount), time: e.time || now() }) };
    set((x) => ({ ...closed, ...quiet, view: 'entry', from: x.view, target, form, start: form, editId: e ? e.id : null }));
  };

  const savePerson = () => set((x) => {
    if (!x.sheet) return {};
    const name = x.form.name.trim(), phone = x.form.phone.trim();
    if (!name) return { error: 'Enter a name to save this person.' };
    if (x.editId) return { ...closed, people: x.people.map((p) => p.id === x.editId ? { ...p, name, phone } : p) };
    return { ...closed, people: [{ id: x.next, name, phone, entries: [] }, ...x.people], next: x.next + 1, view: 'person', openId: x.next, filter: 'all', q: '', searching: false };
  });
  const saveEntry = () => {
    Keyboard.dismiss();
    set((x) => {
      if (x.view !== 'entry') return {};
      const { form, editId, openId } = x, amount = calc(form.amount), note = form.note.trim(), { date, time } = form;
      if (!amount) return { error: 'Enter an amount to save.' };
      if (amount > MAX) return { error: 'That amount is too large to save.' };
      if (x.target === 'spend' && !form.cat) return { error: 'Pick a category to save.' };
      if (x.target === 'spend' && !editId && x.accounts.length && !form.acc) return { error: 'Pick the account you paid from.' };
      const id = editId || x.next, done = { ...closed, view: x.from, next: editId ? x.next : x.next + 1 };
      const put = (list, e) => editId ? list.map((o) => o.id === editId ? e : o) : [...list, e];
      if (x.target === 'spend') return { ...done, month: date.slice(0, 7), spends: put(x.spends, { id, cat: form.cat, amount, note: note || form.cat, date, time, ...(form.acc ? { acc: form.acc } : {}) }) };
      const e = { id, kind: form.kind, amount, note: note || 'No description', date, time };
      return { ...done, people: x.people.map((p) => p.id !== openId ? p : { ...p, entries: put(p.entries, e) }) };
    });
  };
  const openSheet = (sheet, accId = null) => { Keyboard.dismiss(); set({ sheet, accId, ...quiet }); };
  const closeSheet = () => { Keyboard.dismiss(); set({ sheet: null, accId: null }); };
  const saveBudget = (n) => { set((x) => ({ budgets: { ...x.budgets, [x.month]: n } })); closeSheet(); };
  const saveAccount = (name, money) => {
    set((x) => {
      if (x.sheet !== 'account') return {};
      const id = x.accId || x.next, a = { id, name, base: money === null ? null : Math.round((money + usedFrom(x.spends, id)) * 100) / 100 };
      if (x.accId) return { sheet: null, accId: null, accounts: x.accounts.map((o) => o.id === id ? a : o) };
      return { sheet: null, accId: null, accounts: [...x.accounts, a], next: id + 1, ...(x.view === 'entry' && { form: { ...x.form, acc: id }, error: '' }) };
    });
    Keyboard.dismiss();
  };
  const removeAccount = () => {
    set({ sheet: null, accId: null, asking: '', accounts: accounts.filter((a) => a.id !== st.accId) });
    say('Account deleted', { accounts });
  };
  const restore = async (file) => {
    const before = latest.current;
    const copy = await backup.fetchCopy(file);
    await save(copy);
    await backup.accepted();
    set({ ...copy, openId: null });
    say('Records restored', before.people.length + before.spends.length + before.accounts.length ? before : null);
  };
  const ask = (asking) => { Keyboard.dismiss(); set({ asking }); };
  const removeEntry = () => {
    const spend = st.target === 'spend';
    set((x) => ({
      ...closed, view: x.from,
      ...(spend ? { spends: spends.filter((e) => e.id !== st.editId) } : { people: people.map((p) => p.id !== st.openId ? p : { ...p, entries: p.entries.filter((e) => e.id !== st.editId) }) }),
    }));
    say(spend ? 'Expense deleted' : 'Entry deleted', { people, spends, view: st.from });
  };
  const removePerson = () => {
    set({ ...closed, people: people.filter((p) => p.id !== st.editId), view: 'home' });
    say('Person deleted', { people, view: 'person' });
  };

  const leave = () => {
    Keyboard.dismiss();
    set((x) => ['amount', 'note', 'cat', 'acc', 'kind', 'date', 'time'].some((k) => x.form[k] !== x.start[k]) ? { asking: 'leave' } : { ...closed, view: x.from });
  };
  // Android's back button or gesture. Returns false when there is nowhere to go back to, which closes the app.
  const goBack = () => {
    if (st.asking) set({ asking: '' });
    else if (st.sheet === 'person') set(closed);
    else if (st.sheet) closeSheet();
    else if (st.view === 'entry') leave();
    else if (st.view === 'report') set({ view: st.from, ...quiet });
    else if (st.view === 'backup') set({ view: 'home', ...quiet });
    else if (st.view === 'person') set({ view: 'home', ...quiet });
    else if (st.searching) set({ searching: false, q: '' });
    else if (st.tab !== 'hisaab') set({ tab: 'hisaab', ...quiet });
    else return false;
    return true;
  };
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', goBack); return () => sub.remove(); });

  const openBackup = () => { set({ view: 'backup', ...quiet }); backup.run(); };
  const entry = st.asking === 'entry' && (st.target === 'spend' ? spends : me.entries).find((e) => e.id === st.editId);
  const person = st.asking === 'person' && people.find((p) => p.id === st.editId);
  const account = accounts.find((a) => a.id === st.accId);
  const count = person ? person.entries.length : 0;

  const ui = { cloud, openBackup, st, set, me, top, bottom, field, openPerson, openEntry, openReport, openSheet };
  return (
    <View style={{ flex: 1, backgroundColor: C.white }}>
      <StatusBar style="light" />
      {st.view === 'home' && (st.tab === 'hisaab' ? <Home {...ui} /> : <Expenses {...ui} />)}
      {st.view === 'home' && (
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line }}>
          {TABS.map(([id, text, icon]) => {
            const on = st.tab === id, color = on ? C.cover : C.grey;
            return (
              <Tap key={id} accessibilityRole="tab" on={on} style={{ flex: 1, alignItems: 'center', gap: 2, paddingTop: 9, paddingBottom: bottom + 8, borderTopWidth: 3, borderTopColor: on ? C.cover : 'transparent' }} onPress={() => set({ tab: id, ...quiet })}>
                <Icon d={icon} color={color} width={1.9} /><T size={14} w={on ? 700 : 500} color={color}>{text}</T>
              </Tap>
            );
          })}
        </View>
      )}
      {st.view === 'person' && me && <Person {...ui} />}
      {st.view === 'entry' && <Entry {...ui} leave={leave} save={saveEntry} remove={() => ask('entry')} />}
      {st.view === 'report' && <ReportScreen {...ui} say={say} close={() => set({ view: st.from, ...quiet })} />}
      {st.view === 'backup' && <BackupScreen {...ui} backup={backup} restore={restore} close={() => set({ view: 'home', ...quiet })} />}
      {!!st.toast && <Toast text={st.toast} bottom={bottom + (st.view === 'home' ? 146 : st.view === 'backup' ? 20 : 92)} undo={st.before && (() => { clearTimeout(timer.current); set((x) => ({ ...x.before, ...quiet })); })} />}
      {st.sheet === 'budget' && <BudgetSheet {...ui} close={closeSheet} save={saveBudget} />}
      {st.sheet === 'account' && <AccountSheet {...ui} account={account} close={closeSheet} save={saveAccount} remove={() => ask('account')} />}
      {st.asking === 'account' && account && <ConfirmBox danger title={`Delete ${account.name}?`} text="Its expenses stay in your list, without an account name." yes="Delete" no="Cancel" onNo={() => ask('')} onYes={removeAccount} />}
      {st.sheet === 'person' && <PersonSheet {...ui} close={() => set(closed)} save={savePerson} remove={() => ask('person')} />}
      {st.asking === 'leave' && <ConfirmBox title="Leave without saving?" yes="Leave" no="Keep editing" onNo={() => ask('')} onYes={() => set((x) => ({ ...closed, view: x.from }))} />}
      {entry && <ConfirmBox danger title={st.target === 'spend' ? 'Delete this expense?' : 'Delete this entry?'} text={`${entry.note}, ${rs(entry.amount)}`} yes="Delete" no="Cancel" onNo={() => ask('')} onYes={removeEntry} />}
      {person && <ConfirmBox danger title={`Delete ${person.name}?`} text={(count ? `This also deletes ${count === 1 ? 'their 1 entry' : `all ${count} of their entries`}. ` : '') + `Balance: ${rs(bal(person))}.`} yes="Delete" no="Cancel" onNo={() => ask('')} onYes={removePerson} />}
    </View>
  );
}

export default function App() {
  const [fonts, fontError] = useFonts({ AnekLatin_400Regular, AnekLatin_500Medium, AnekLatin_600SemiBold, AnekLatin_700Bold });
  const [data, setData] = useState(null), [failed, setFailed] = useState(false);
  const open = () => { setFailed(false); load().then(setData, () => setFailed(true)); };
  useEffect(open, []);
  const ready = (fonts || fontError) && (data || failed);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      {data ? <Hisaab data={data} /> : (
        <View style={{ flex: 1, justifyContent: 'center', padding: 16, backgroundColor: C.white }}>
          <Empty>Your records could not be opened. Nothing has been changed or deleted.</Empty>
          <Big text="Try again" onPress={open} />
        </View>
      )}
    </SafeAreaProvider>
  );
}
