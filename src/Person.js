import { FlatList, StyleSheet, View } from 'react-native';
import { bal, num, rs, sum, when, withBalance } from './core';
import { Back, Big, C, Empty, ICON, Pill, T, Tap, s } from './ui';

const Cells = ({ gave, took, size, w, plain }) => [['gave', gave, C.blue], ['took', took, C.orange]].map(([k, v, color]) => (
  <View key={k} style={[c.cell, plain && { borderLeftColor: 'transparent' }]}><T size={size} w={w} color={color} fit>{v}</T></View>
));

export default function Person({ st, set, me, top, bottom, openPerson, openEntry, openReport }) {
  const b = bal(me), entries = withBalance(me);
  return (
    <View style={s.fill}>
      <View style={[s.header, { paddingTop: top + 12 }]}>
        <View style={s.row}>
          <Back label="Back to all people" onPress={() => set({ view: 'home', toast: '', before: null })} />
          <View style={s.fill}>
            <T size={22} w={700} color={C.white} accessibilityRole="header" numberOfLines={2}>{me.name}</T>
            {!!me.phone && <T size={14} color={C.white} one>{me.phone}</T>}
          </View>
          <Pill icon={ICON.edit} label="Edit person" onPress={() => openPerson(me)} />
          <Pill text="PDF" label="PDF report of this person" onPress={() => openReport('person')} />
        </View>
        <View style={[s.card, { paddingHorizontal: 14, paddingVertical: 10 }]}>
          <T w={500} color={C.white}>{b > 0 ? 'Owes you' : b < 0 ? 'You owe' : 'All settled'}</T>
          <T size={40} w={700} color={C.white} fit>{rs(b)}</T>
        </View>
      </View>
      {entries.length > 0 && (
        <View style={[c.line, { borderBottomWidth: 2, borderBottomColor: C.ink }]}>
          <T size={15} w={600} style={c.first}>Details</T><Cells plain gave="Gave" took="Took" size={15} w={600} />
        </View>
      )}
      <FlatList
        style={s.fill} data={entries} keyExtractor={(e) => String(e.id)}
        ListEmptyComponent={<Empty>No entries yet. Use the buttons below to record money you gave or took.</Empty>}
        ListFooterComponent={entries.length > 0 && (
          <View>
            <View style={[c.line, { backgroundColor: '#f3f4f6', borderBottomWidth: 0 }]}>
              <T size={17} w={700} style={c.first}>Total</T><Cells plain gave={num(sum(me, 'gave'))} took={num(sum(me, 'took'))} size={17} w={700} />
            </View>
            <T size={14} color={C.grey} style={{ margin: 16, marginTop: 12 }}>Tap an entry to change or delete it.</T>
          </View>
        )}
        renderItem={({ item: e }) => (
          <Tap style={c.line} onPress={() => openEntry('person', {}, e)}>
            <View style={c.first}>
              <T w={600}>{e.note}</T>
              <T size={14} color={C.grey}>{when(e)}</T>
              <T size={14} color={e.run > 0 ? C.blue : e.run < 0 ? C.orange : C.grey}>{e.run ? (e.run > 0 ? 'They owe ' : 'You owe ') + num(e.run) : 'Settled'}</T>
            </View>
            <Cells gave={e.kind === 'gave' ? num(e.amount) : ''} took={e.kind === 'took' ? num(e.amount) : ''} size={17} w={600} />
          </Tap>
        )}
      />
      <View style={[s.footer, s.row, { gap: 10, paddingTop: 12, paddingBottom: bottom + 14 }]}>
        <Big text="I gave" color={C.blue} style={s.fill} onPress={() => openEntry('person', { kind: 'gave' })} />
        <Big text="I took" color={C.orange} style={s.fill} onPress={() => openEntry('person', { kind: 'took' })} />
      </View>
    </View>
  );
}

const c = StyleSheet.create({
  line: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.white },
  first: { flex: 1, minWidth: 0, paddingVertical: 10, paddingRight: 10 },
  cell: { width: 82, paddingVertical: 10, paddingLeft: 6, paddingRight: 6, alignItems: 'flex-end', borderLeftWidth: 1, borderLeftColor: '#e9a3ad' },
});
