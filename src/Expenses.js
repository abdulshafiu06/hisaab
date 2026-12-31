import { FlatList, View } from 'react-native';
import { byCat, inMonth, monthName, num, rs, shift, today, total, when } from './core';
import { Big, C, CATS, Dash, Empty, ICON, Icon, Pill, T, Tap, s } from './ui';

const Arrow = ({ off, ...rest }) => (
  <Tap disabled={off} style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }} {...rest}><Icon d={rest.icon} size={22} width={2.2} /></Tap>
);

export default function Expenses({ st, set, top, openEntry, openReport }) {
  const list = inMonth(st.spends, st.month), spent = total(list);
  const prev = shift(st.month, -1), before = total(inMonth(st.spends, prev)), gap = spent - before, prevName = monthName(prev).split(' ')[0];
  const keys = st.spends.map((x) => x.date.slice(0, 7)).concat(today().slice(0, 7)).sort();
  const cats = byCat(list), shown = st.allCats ? cats : cats.slice(0, 4);
  const go = (month) => set({ month, allCats: false });
  return (
    <View style={s.fill}>
      <View style={[s.header, { paddingTop: top + 14 }]}>
        <View style={[s.row, { minHeight: 44 }]}>
          <T size={32} w={700} color={C.white} style={s.fill} accessibilityRole="header">My expenses</T>
          <Pill text="PDF" label="PDF report of this month" onPress={() => openReport('month')} />
        </View>
        <View style={s.card}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Arrow label="Previous month" icon={ICON.back} off={st.month <= keys[0]} onPress={() => go(prev)} />
            <T size={17} w={600} color={C.white}>{monthName(st.month)}</T>
            <Arrow label="Next month" icon={ICON.next} off={st.month >= keys[keys.length - 1]} onPress={() => go(shift(st.month, 1))} />
          </View>
          <Dash />
          <View style={{ paddingHorizontal: 14, paddingVertical: 9 }}>
            <T w={500} color={C.white}>Total spent</T>
            <T size={38} w={700} color={C.white} fit>{rs(spent)}</T>
            <T size={14} color={C.white}>{!before ? 'Nothing recorded in ' + prevName : gap === 0 ? 'Same as ' + prevName : rs(gap) + (gap < 0 ? ' less than ' : ' more than ') + prevName}</T>
          </View>
        </View>
      </View>
      <FlatList
        key={st.month} style={s.fill} data={list} keyExtractor={(x) => String(x.id)}
        ListEmptyComponent={<Empty>Nothing recorded this month. Add an expense to see where your money goes.</Empty>}
        ListHeaderComponent={list.length > 0 && (
          <View style={{ paddingHorizontal: 16 }}>
            <T size={18} w={700} style={{ marginTop: 14, marginBottom: 6 }}>Where it went</T>
            {shown.map(([name, n]) => (
              <View key={name} style={[s.row, { height: 32, gap: 10 }]}>
                <T size={15} style={{ width: 82 }} fit>{name}</T>
                <View style={[s.fill, { height: 12, borderRadius: 6, backgroundColor: C.soft }]}>
                  <View style={{ height: 12, borderRadius: 6, backgroundColor: C.cover, width: Math.max(4, Math.round(n / cats[0][1] * 100)) + '%' }} />
                </View>
                <T size={15} w={600} style={{ width: 66, textAlign: 'right' }} fit>{num(n)}</T>
              </View>
            ))}
            {cats.length > 4 && <Tap style={{ height: 44, justifyContent: 'center', alignSelf: 'flex-start' }} onPress={() => set({ allCats: !st.allCats })}><T size={15} w={600} style={{ textDecorationLine: 'underline' }}>{st.allCats ? 'Show top 4' : 'Show all ' + cats.length}</T></Tap>}
            <T size={18} w={700} style={{ marginTop: 10 }}>All expenses</T>
          </View>
        )}
        renderItem={({ item: x }) => (
          <Tap style={s.item} onPress={() => openEntry('spend', {}, x)}>
            <View style={[s.badge, { backgroundColor: C.soft }]}><Icon d={CATS[x.cat]} width={1.8} color={C.ink} /></View>
            <View style={s.fill}><T size={17} w={600} one>{x.note}</T><T size={14} color={C.grey} one>{x.cat + ', ' + when(x)}</T></View>
            <T size={18} w={700}>{num(x.amount)}</T>
          </Tap>
        )}
      />
      <View style={[s.footer, { paddingBottom: 10 }]}><Big text="Add expense" icon={ICON.plus} onPress={() => openEntry('spend')} /></View>
    </View>
  );
}
