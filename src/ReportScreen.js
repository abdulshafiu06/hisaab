import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { firstRange, makeReport } from './pdf';
import { sharePdf } from './share';
import WhenField from './WhenField';
import { Back, Big, C, Chip, ICON, T, s } from './ui';

const Line = ({ a, small, b, c: last, w = 400, style }) => (
  <View style={[r.line, style]}>
    <View style={{ flex: 2 }}><T size={14} w={w === 400 ? 500 : w}>{a}</T>{!!small && <T size={13} color={C.grey}>{small}</T>}</View>
    <T size={14} w={w} style={r.num} fit>{b}</T><T size={14} w={w} style={r.num} fit>{last}</T>
  </View>
);

export default function Report({ st, top, bottom, close, say }) {
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState(null);
  const rep = makeReport({ ...st, range });
  const wrong = range && range.from > range.to;
  // Each end is one text, date then time, so changing one half keeps the other.
  const change = (end, mode) => (v) => setRange((x) => ({ ...x, [end]: mode === 'date' ? v + x[end].slice(10) : x[end].slice(0, 11) + v }));
  const share = async () => {
    setBusy(true);
    try { await sharePdf(rep); } catch { say('The PDF could not be shared. Please try again.'); }
    setBusy(false);
  };
  return (
    <View style={s.fill}>
      <View style={[s.header, s.row, { paddingTop: top + 12, paddingBottom: 12, gap: 8 }]}>
        <Back onPress={close} /><T size={22} w={700} color={C.white} accessibilityRole="header">PDF report</T>
      </View>
      <ScrollView style={[s.fill, { backgroundColor: '#d9dce1' }]} contentContainerStyle={{ padding: 16, gap: 12 }}>
        {st.report !== 'all' && <View style={r.pick}>
          <View style={s.row}>
            <Chip text={st.report === 'month' ? 'This month' : 'All dates'} on={!range} onPress={() => setRange(null)} />
            <Chip text="Choose dates" on={!!range} onPress={() => setRange((x) => x || firstRange(st))} />
          </View>
          {range && [['from', 'From'], ['to', 'To']].map(([end, text]) => (
            <View key={end} style={{ gap: 4 }}>
              <T size={15} w={500}>{text}</T>
              <View style={s.row}>
                <View style={s.fill}><WhenField mode="date" value={range[end].slice(0, 10)} onChange={change(end, 'date')} /></View>
                <View style={s.fill}><WhenField mode="time" value={range[end].slice(11)} onChange={change(end, 'time')} /></View>
              </View>
            </View>
          ))}
          {wrong && <T w={600} color={C.red} accessibilityRole="alert">“From” must be earlier than “To”.</T>}
        </View>}
        <View style={r.page}>
          <T size={24} w={700}>{rep.title}</T>
          <T size={14} color={C.grey}>{rep.sub}</T>
          <View style={[r.box, { marginTop: 14 }, rep.big && { flexDirection: 'row', gap: 12 }]}>
            {rep.big && rep.stats.map((x) => <View key={x.label} style={s.fill}><T w={500} color={C.white}>{x.label}</T><T size={rep.stats.length > 1 ? 26 : 38} w={700} color={C.white} fit>{x.value}</T></View>)}
            {!rep.big && rep.stats.map((x) => <View key={x.label} style={[s.row, { justifyContent: 'space-between' }]}><T color={C.white}>{x.label}</T><T w={700} color={C.white}>{x.value}</T></View>)}
          </View>
          {!!rep.summary && <View style={{ marginTop: 16, gap: 6 }}>
            <T size={18} w={700}>Summary</T>
            {rep.summary.map(([a, v, n]) => (
              <View key={a} style={{ flexDirection: 'row', gap: 10 }}>
                <T size={14} color={C.grey} style={s.fill}>{a}</T>
                <T size={14} color={C.grey} style={s.fill}><T size={14} w={600}>{v}</T> {n}</T>
              </View>
            ))}
          </View>}
          <Line a={rep.h1} b={rep.h2} c={rep.h3} w={700} style={{ marginTop: 14, borderBottomWidth: 2, borderBottomColor: C.ink }} />
          {rep.rows.map(({ id, head, a, small, b, c }) => (
            <View key={id}>
              {!!head && <T size={14} w={700} style={r.day}>{head}</T>}
              <Line a={a} small={small} b={b} c={c} />
            </View>
          ))}
          {!rep.rows.length && <T size={14} color={C.grey} style={{ paddingVertical: 14 }}>{range ? 'Nothing recorded in these dates.' : 'Nothing recorded yet.'}</T>}
          <Line a="Total" b={rep.f2} c={rep.f3} w={700} style={{ borderBottomWidth: 0 }} />
        </View>
      </ScrollView>
      <View style={[s.footer, { paddingTop: 12, paddingBottom: bottom + 14 }]}>
        <Big text={busy ? 'Making PDF…' : 'Share PDF'} icon={ICON.share} disabled={busy || wrong} style={wrong && { opacity: 0.4 }} onPress={share} />
      </View>
    </View>
  );
}

const r = StyleSheet.create({
  pick: { backgroundColor: C.white, borderRadius: 12, padding: 12, gap: 10 },
  page: { backgroundColor: C.white, minHeight: 480, paddingHorizontal: 18, paddingVertical: 20, boxShadow: '0 2px 8px rgba(27,29,33,0.18)' },
  box: { backgroundColor: C.cover, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  line: { flexDirection: 'row', gap: 6, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  day: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 6, marginTop: 4 },
  num: { flex: 1, textAlign: 'right' },
});
