import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { calc, press, pretty, rs } from './core';
import WhenField from './WhenField';
import { Back, Big, C, CATS, Chip, Pill, T, Tap, font, s } from './ui';

const KEYS = [
  [['C', 'C', 'Clear'], ['÷', '÷', 'Divide'], ['×', '×', 'Multiply'], ['⌫', 'del', 'Delete last digit']],
  [['7'], ['8'], ['9'], ['−', '-', 'Minus']],
  [['4'], ['5'], ['6'], ['+', '+', 'Plus']],
];
const Key = ({ k: [text, key = text, say = text], field, style }) => (
  <Tap label={say} style={[c.key, say !== text && text !== '.' && { backgroundColor: '#e3e5ea' }, style]} onPress={() => field('amount', (x) => press(x, key))}>
    <T size={24} w={500}>{text}</T>
  </Tap>
);

export default function Entry({ st, me, top, bottom, field, leave, save, remove, openSheet }) {
  const { form } = st, forSpend = st.target === 'spend', gave = form.kind === 'gave';
  const color = forSpend ? C.cover : gave ? C.blue : C.orange;
  const hasOp = /[-+×÷]/.test(form.amount), sum = hasOp ? pretty(form.amount) : 'Rs ' + (pretty(form.amount) || '0');
  const room = useWindowDimensions().height - top - bottom, small = room < 740, h = small ? 42 : room < 830 || forSpend ? 46 : 52;
  const pad = (k) => <Key key={k[0]} k={k} field={field} />;
  return (
    <View style={s.fill}>
      <View style={[s.header, { paddingTop: top + (small ? 6 : 12), paddingBottom: 12, gap: small ? 0 : 6 }]}>
        <View style={s.row}>
          <Back onPress={leave} />
          <T size={20} w={600} color={C.white} one style={s.fill} accessibilityRole="header">
            {forSpend ? (st.editId ? 'Edit expense' : 'New expense') : (gave ? 'Gave to ' : 'Took from ') + me.name}
          </T>
          {!!st.editId && <Pill text="Delete" onPress={remove} />}
        </View>
        <View accessibilityLiveRegion="polite" style={{ height: small ? 62 : 78, justifyContent: 'flex-end' }}>
          <T size={sum.length > 24 ? 18 : sum.length > 14 ? 26 : small ? 32 : 42} w={700} color={C.white} fit style={{ textAlign: 'right' }}>{sum}</T>
          <T color={C.white} style={{ textAlign: 'right', minHeight: 21 }}>{hasOp ? '= ' + rs(calc(form.amount)) : ''}</T>
        </View>
      </View>
      <ScrollView style={s.fill} contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: 4, gap: 10 }} keyboardShouldPersistTaps="handled">
        {!forSpend && (
          <View style={s.row}>
            {[['gave', 'I gave', C.blue], ['took', 'I took', C.orange]].map(([id, text, tint]) => <Chip key={id} text={text} size={17} w={600} color={tint} on={form.kind === id} style={c.kind} onPress={() => field('kind', id)} />)}
          </View>
        )}
        {forSpend && [0, 4].map((from) => (
          <View key={from} style={[s.row, from && { marginTop: -4 }]}>
            {Object.keys(CATS).slice(from, from + 4).map((name) => <Chip key={name} text={name} icon={CATS[name]} size={14} color={C.cover} on={form.cat === name} style={c.cat} onPress={() => field('cat', name)} />)}
          </View>
        ))}
        {!!st.error && <T w={600} color={C.red} accessibilityRole="alert">{st.error}</T>}
        {forSpend && (
          <View style={{ gap: 4 }}>
            <T size={15} w={500}>Paid from</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {st.accounts.map((a) => <Chip key={a.id} text={a.name} color={C.cover} on={form.acc === a.id} style={c.acc} onPress={() => field('acc', a.id)} />)}
              <Chip text={st.accounts.length ? '+ New' : '+ Add account'} label="New account" style={c.acc} onPress={() => openSheet('account')} />
            </ScrollView>
          </View>
        )}
        <View style={{ gap: 4 }}>
          {!forSpend && <T size={15} w={500}>Description</T>}
          <TextInput accessibilityLabel="Description" placeholder="What was it for?" placeholderTextColor="#6b6f76" maxLength={60} returnKeyType="done" value={form.note} onChangeText={(v) => field('note', v)} style={[s.input, font(), { height: 48, fontSize: 16, paddingHorizontal: 12 }]} />
        </View>
        <View style={s.row}>
          {[['date', 'Date'], ['time', 'Time']].map(([mode, text]) => (
            <View key={mode} style={[s.fill, { gap: 4 }]}>{!forSpend && <T size={15} w={500}>{text}</T>}<WhenField mode={mode} value={form[mode]} onChange={(v) => field(mode, v)} /></View>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 12, gap: 7 }}>
        <Big text="Save" color={color} onPress={save} style={{ marginBottom: 3, height: small ? 48 : 54 }} />
        {KEYS.map((row, i) => <View key={i} style={[c.keys, { height: h }]}>{row.map(pad)}</View>)}
        <View style={[c.keys, { height: h * 2 + 7 }]}>
          <View style={{ flex: 3, gap: 7 }}>
            <View style={[c.keys, s.fill]}>{[['1'], ['2'], ['3']].map(pad)}</View>
            <View style={[c.keys, s.fill]}>{[['00'], ['0'], ['.', '.', 'Point']].map(pad)}</View>
          </View>
          <Key k={['=', '=', 'Equals']} field={field} style={{ marginLeft: 0 }} />
        </View>
      </View>
    </View>
  );
}

const c = StyleSheet.create({
  kind: { height: 48, borderRadius: 12 },
  cat: { height: 52, borderRadius: 12 },
  acc: { flex: 0, flexBasis: 'auto', paddingHorizontal: 15 },
  keys: { flexDirection: 'row', gap: 7 },
  key: { flex: 1, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
});
