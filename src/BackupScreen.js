import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { clock, day, isoDate, isoTime } from './core';
import { ConfirmBox } from './Overlays';
import { Back, Big, C, T, Tap, s } from './ui';

const at = (stamp) => { const d = new Date(stamp); return day(isoDate(d)) + ', ' + clock(isoTime(d)); };
const holds = (f) => `${f.people} ${f.people === 1 ? 'person' : 'people'}, ${f.spends} ${f.spends === 1 ? 'expense' : 'expenses'}`;
const PROBLEM = {
  offline: 'Could not reach Google Drive. Your changes are safe on this phone and will be backed up when there is internet.',
  signin: 'Google needs you to sign in again before backups can continue.',
  permission: 'Hisaab needs permission to save its files on your Drive. Sign in again and tick the Google Drive box.',
  full: 'Your Google storage is full. Free up some space, then try again.',
  error: 'The backup did not work. Your records are safe on this phone. Hisaab will try again.',
  setup: 'Google sign-in is not set up for this app yet.',
  play: 'This phone needs Google Play services to sign in.',
};

export default function BackupScreen({ st, cloud, backup, top, bottom, close, restore }) {
  const [error, setError] = useState(''), [working, setWorking] = useState(false), [chosen, setChosen] = useState(null);
  const { email, status, pending, files } = cloud, busy = working || status === 'busy';
  const act = async (job, message) => {
    setError(''); setWorking(true);
    try { await job(); } catch (e) { setError(message || PROBLEM[e.code] || PROBLEM.error); }
    setWorking(false);
  };
  const signIn = () => act(backup.signIn);
  const load = (file) => act(() => restore(file), 'That backup could not be opened. Your records have not been changed.');
  const pick = (file) => (st.people.length + st.spends.length + st.accounts.length ? setChosen(file) : load(file));
  const problem = error || (email && PROBLEM[status]);
  const again = status === 'signin' || status === 'permission';
  return (
    <View style={s.fill}>
      <View style={[s.header, s.row, { paddingTop: top + 12, paddingBottom: 12, gap: 8 }]}>
        <Back onPress={close} /><T size={22} w={700} color={C.white} accessibilityRole="header">Backup</T>
      </View>
      <ScrollView style={s.fill} contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 14 }}>
        {!email && (
          <>
            <T size={20} w={700}>Keep a copy on your Google Drive</T>
            <T color={C.grey}>Sign in once. After that, every change is backed up by itself. If you lose this phone, sign in on a new one to get your records back.</T>
            <T color={C.grey}>Copies go in a folder named “Hisaab backup”. The app cannot see your other files.</T>
          </>
        )}
        {!!email && !pending && (
          <View style={b.card}>
            <T size={14} color={C.grey}>{email}</T>
            <T size={20} w={700}>{busy ? 'Backing up…' : cloud.waiting ? 'Changes waiting to back up' : cloud.lastAt ? 'Everything is backed up' : 'Ready. Your first change will be backed up.'}</T>
            {!!cloud.lastAt && <T color={C.grey}>Last backup: {at(cloud.lastAt)}</T>}
          </View>
        )}
        {!!problem && <T w={600} color={C.red} accessibilityRole="alert">{problem}</T>}
        {pending && (
          <View style={[b.card, { gap: 12 }]}>
            <T size={20} w={700}>Which records do you want to keep?</T>
            <T color={C.grey}>Your Drive has a backup that did not come from this phone. Nothing will be backed up until you choose.</T>
            <T>On Drive: {holds(pending)}{'\n'}Saved {at(pending.at)}</T>
            <T>On this phone: {holds({ people: st.people.length, spends: st.spends.length })}</T>
            <Big text="Restore from Drive" disabled={busy} onPress={() => pick(pending)} />
            <Tap disabled={busy} style={[s.big, b.plain]} onPress={() => act(backup.keepPhone)}><T size={17} w={600}>Keep this phone’s records</T></Tap>
          </View>
        )}
        {(!email || again) && <Big text={working ? 'Please wait…' : 'Sign in with Google'} disabled={working} onPress={signIn} />}
        {!!email && !pending && !again && !!files.length && (
          <View>
            <T size={18} w={700}>Saved copies</T>
            <T size={14} color={C.grey}>One for each day you made changes, up to 20.</T>
            {files.map((f) => (
              <View key={f.id} style={[s.item, { marginHorizontal: 0 }]}>
                <View style={s.fill}><T w={600}>{at(f.at)}</T><T size={14} color={C.grey}>{holds(f)}</T></View>
                <Tap label={'Restore ' + at(f.at)} disabled={busy} style={b.small} onPress={() => pick(f)}><T size={15} w={600}>Restore</T></Tap>
              </View>
            ))}
          </View>
        )}
        {!!email && <Tap style={{ height: 44, justifyContent: 'center', alignSelf: 'flex-start' }} disabled={working} onPress={() => act(backup.signOut)}><T size={15} w={600} style={{ textDecorationLine: 'underline' }}>Sign out and stop backups</T></Tap>}
      </ScrollView>
      {chosen && <ConfirmBox danger title="Replace the records on this phone?" text={`The copy from ${at(chosen.at)} has ${holds(chosen)}. It will replace everything now in the app.`} yes="Replace" no="Cancel" onNo={() => setChosen(null)} onYes={() => { setChosen(null); load(chosen); }} />}
    </View>
  );
}

const b = StyleSheet.create({
  card: { borderWidth: 1.5, borderColor: C.line, borderRadius: 14, padding: 16, gap: 4 },
  plain: { borderWidth: 1.5, borderColor: C.ink },
  small: { height: 44, paddingHorizontal: 14, borderWidth: 1.5, borderColor: C.edge, borderRadius: 22, justifyContent: 'center' },
});
