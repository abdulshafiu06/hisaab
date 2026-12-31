import { FlatList, View } from 'react-native';
import { accBal, budgetOf, byCat, inMonth, money, monthName, num, rs, shift, today, total, usedFrom, when } from './core';
import { Big, C, CATS, Dash, Empty, ICON, Icon, Pill, T, Tap, s } from './ui';

const half = { paddingHorizontal: 14, paddingVertical: 9 };
const Arrow = ({ off, ...rest }) => (
  <Tap disabled={off} style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }} {...rest}><Icon d={rest.icon} size={22} width={2.2} /></Tap>
);

export default function Expenses({ st, set, top, openEntry, openReport, openSheet }) {
  const list = inMonth(st.spends, st.month), spent = total(list);
  const prev = shift(st.month, -1), before = total(inMonth(st.spends, prev)), gap = spent - before, prevName = monthName(prev).split(' ')[0];
  const keys = st.spends.map((x) => x.date.slice(0, 7)).concat(today().slice(0, 7)).sort();
  const cats = byCat(list), shown = st.allCats ? cats : cats.slice(0, 4);
  const budget = budgetOf(st.budgets, st.month), left = Math.round((budget - spent) * 100) / 100, tint = left < 0 ? '#ffd08a' : C.white;
  const from = (x) => { const a = st.accounts.find((o) => o.id === x.acc); return a ? a.name + ', ' : ''; };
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
          <View style={{ flexDirection: 'row' }}>
            <View style={[s.fill, half]}>
              <T w={500} color={C.white}>Total spent</T>
              <T size={budget ? 27 : 38} w={700} color={C.white} fit>{rs(spent)}</T>
              {!budget && <T size={14} color={C.white}>{!before ? 'Nothing recorded in ' + prevName : gap === 0 ? 'Same as ' + prevName : rs(gap) + (gap < 0 ? ' less than ' : ' more than ') + prevName}</T>}
            </View>
            {!!budget && <Dash tall />}
            {!!budget && <View style={[s.fill, half]}><T w={500} color={tint}>{left < 0 ? 'Over budget' : 'Budget left'}</T><T size={27} w={700} color={tint} fit>{money(left)}</T></View>}
          </View>
          <Dash />
          <Tap label={budget ? `Change budget for ${monthName(st.month)}, now ${rs(budget)}` : 'Set a budget for this month'} style={[s.row, { height: 46, paddingHorizontal: 14 }]} onPress={() => openSheet('budget')}>
            <T w={budget ? 400 : 600} color={C.white} style={s.fill} one>{budget ? 'Budget for ' + monthName(st.month).split(' ')[0] : 'Set a budget for this month'}</T>
            {!!budget && <T w={600} color={C.white}>{rs(budget)}</T>}
            <Icon d={budget ? ICON.edit : ICON.next} size={19} />
          </Tap>
        </View>
      </View>
      <FlatList
        key={st.month} style={s.fill} data={list} keyExtractor={(x) => String(x.id)}
        ListEmptyComponent={<Empty>Nothing recorded this month. Add an expense to see where your money goes.</Empty>}
        ListHeaderComponent={<>
          <View style={[s.row, { paddingHorizontal: 16, marginTop: 8 }]}>
            <T size={18} w={700} style={s.fill}>Accounts</T>
            <Tap style={{ height: 44, justifyContent: 'center' }} onPress={() => openSheet('account')}><T size={15} w={600} style={{ textDecorationLine: 'underline' }}>Add account</T></Tap>
          </View>
          {!st.accounts.length && <T size={15} color={C.grey} style={{ paddingHorizontal: 16 }}>Add Cash, a bank or a wallet to choose where each expense is paid from.</T>}
          {st.accounts.map((a) => {
            const held = accBal(st.spends, a);
            return (
              <Tap key={a.id} style={s.item} onPress={() => openSheet('account', a.id)}>
                <View style={[s.badge, { backgroundColor: C.soft }]}><Icon d={ICON.wallet} width={1.8} color={C.ink} /></View>
                <View style={s.fill}><T size={17} w={600} one>{a.name}</T><T size={14} color={C.grey} one>Spent {rs(usedFrom(st.spends, a.id, st.month))} this month</T></View>
                {held !== null && <View style={{ alignItems: 'flex-end', maxWidth: '45%' }}><T size={18} w={700} color={held < 0 ? C.red : C.ink} fit>{money(held)}</T><T size={14} color={C.grey}>balance</T></View>}
              </Tap>
            );
          })}
          {list.length > 0 && <View style={{ paddingHorizontal: 16 }}>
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
          </View>}
        </>}
        renderItem={({ item: x }) => (
          <Tap style={s.item} onPress={() => openEntry('spend', {}, x)}>
            <View style={[s.badge, { backgroundColor: C.soft }]}><Icon d={CATS[x.cat]} width={1.8} color={C.ink} /></View>
            <View style={s.fill}><T size={17} w={600} one>{x.note}</T><T size={14} color={C.grey} one>{(from(x) || x.cat + ', ') + when(x)}</T></View>
            <T size={18} w={700}>{num(x.amount)}</T>
          </Tap>
        )}
      />
      <View style={[s.footer, { paddingBottom: 10 }]}><Big text="Add expense" icon={ICON.plus} onPress={() => openEntry('spend')} /></View>
    </View>
  );
}
