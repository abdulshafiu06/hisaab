import { FlatList, TextInput, View } from 'react-native';
import { bal, newestFirst, num, rs } from './core';
import { Big, C, Chip, Dash, Empty, ICON, Icon, Pill, T, Tap, font, s } from './ui';

const look = (b) => b > 0 ? { color: C.blue, tint: '#e3ebf8', status: 'owes you' } : b < 0 ? { color: C.orange, tint: '#fbe8da', status: 'you owe' } : { color: C.grey, tint: C.soft, status: 'settled' };
const people = (n) => n + (n === 1 ? ' person' : ' people');

const Figure = ({ icon, label, value, note }) => (
  <View style={[s.fill, { paddingLeft: 14, paddingRight: 10, paddingTop: 10, paddingBottom: 8, gap: 2 }]}>
    <View style={[s.row, { gap: 6 }]}><Icon d={icon} size={18} width={2.4} /><T w={500} color={C.white}>{label}</T></View>
    <T size={30} w={700} color={C.white} fit>{value}</T>
    <T size={14} color={C.white} fit>{note}</T>
  </View>
);

export default function Home({ st, set, top, openPerson, openReport, cloud, openBackup }) {
  const rows = st.people.map((p) => ({ p, b: bal(p) }));
  const owe = rows.filter((r) => r.b > 0), due = rows.filter((r) => r.b < 0);
  const rec = owe.reduce((t, r) => t + r.b, 0), pay = -due.reduce((t, r) => t + r.b, 0), net = rec - pay;
  const q = st.searching ? st.q.trim().toLowerCase() : '';
  const list = rows.filter(({ p, b }) => p.name.toLowerCase().includes(q) && (st.filter === 'all' || (st.filter === 'rec' ? b > 0 : b < 0)));
  const empty = q ? 'No one matches that name.' : st.people.length ? 'Nobody here right now.' : 'Nobody here right now. Add a person to start their account.';
  return (
    <View style={s.fill}>
      <View style={[s.header, { paddingTop: top + 14 }]}>
        <View style={[s.row, { minHeight: 44 }]}>
          {st.searching
            ? <TextInput autoFocus accessibilityLabel="Search people" placeholder="Search people" placeholderTextColor="#6b6f76" autoCorrect={false} value={st.q} onChangeText={(v) => set({ q: v })} style={[s.input, s.fill, font(), { height: 44, borderWidth: 0 }]} />
            : <T size={32} w={700} color={C.white} style={s.fill} fit accessibilityRole="header">My hisaab</T>}
          <Pill icon={st.searching ? ICON.close : ICON.search} label={st.searching ? 'Close search' : 'Search people'} onPress={() => set({ searching: !st.searching, q: '' })} />
          {!st.searching && <Pill icon={ICON.cloud} label="Backup" onPress={openBackup} />}
          <Pill text="PDF" label="PDF report of all people" onPress={() => openReport('all')} />
        </View>
        <View style={s.card}>
          <View style={{ flexDirection: 'row' }}>
            <Figure icon={ICON.inward} label="Receivable" value={rs(rec)} note={owe.length ? 'from ' + people(owe.length) : 'Nobody owes you'} />
            <Dash tall />
            <Figure icon={ICON.outward} label="Payable" value={rs(pay)} note={due.length ? 'to ' + people(due.length) : 'You owe nobody'} />
          </View>
          <Dash />
          <View style={[s.row, { paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'space-between' }]}>
            <T color={C.white}>{net < 0 ? 'Overall, you owe' : 'Overall, you get'}</T><T w={600} color={C.white}>{rs(net)}</T>
          </View>
        </View>
      </View>
      {['choose', 'signin', 'full', 'permission'].includes(cloud.status) && (
        <Tap style={{ backgroundColor: '#fbe8da', paddingHorizontal: 16, paddingVertical: 11 }} onPress={openBackup}><T size={15} w={600} color={C.orange}>Backup has stopped. Tap to fix it.</T></Tap>
      )}
      <View style={[s.row, { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 }]}>
        {[['all', 'All'], ['rec', 'Receivable'], ['pay', 'Payable']].map(([id, text]) => <Chip key={id} text={text} on={st.filter === id} onPress={() => set({ filter: id })} />)}
      </View>
      <FlatList
        style={s.fill} data={list} keyExtractor={({ p }) => String(p.id)} keyboardShouldPersistTaps="handled" ListEmptyComponent={<Empty>{empty}</Empty>}
        renderItem={({ item: { p, b } }) => {
          const l = look(b), last = [...p.entries].sort(newestFirst)[0];
          return (
            <Tap style={s.item} onPress={() => set({ view: 'person', openId: p.id, toast: '', before: null })}>
              <View style={[s.badge, { backgroundColor: l.tint }]}><T size={20} w={700} color={l.color}>{Array.from(p.name)[0].toUpperCase()}</T></View>
              <View style={s.fill}><T size={17} w={600} one>{p.name}</T><T size={14} color={C.grey} one>{last ? last.note : 'No entries yet'}</T></View>
              <View style={{ alignItems: 'flex-end' }}><T size={18} w={700} color={l.color}>{num(b)}</T><T size={14} color={l.color}>{l.status}</T></View>
            </Tap>
          );
        }}
      />
      <View style={[s.footer, { paddingBottom: 10 }]}><Big text="Add person" icon={ICON.plus} onPress={() => openPerson(null)} /></View>
    </View>
  );
}
