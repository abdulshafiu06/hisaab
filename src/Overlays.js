import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { accBal, budgetOf, monthName, typed } from './core';
import { Big, C, T, Tap, font, s } from './ui';

const Shade = (props) => <Pressable accessibilityRole="button" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,12,14,0.55)' }]} {...props} />;

const Input = ({ label, ...rest }) => (
  <View style={{ gap: 6 }}>
    <T w={500}>{label}</T>
    <TextInput accessibilityLabel={label} autoCorrect={false} returnKeyType="done" placeholderTextColor="#6b6f76" style={[s.input, font()]} {...rest} />
  </View>
);
const Sheet = ({ title, error, yes, bottom, close, save, remove, children }) => (
  <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
    <Shade accessibilityLabel="Close" onPress={close} />
    <View style={[o.sheet, { paddingBottom: bottom + 18 }]}>
      <T size={24} w={700} accessibilityRole="header">{title}</T>
      {children}
      {!!error && <T w={600} color={C.red} accessibilityRole="alert">{error}</T>}
      <View style={[s.row, { gap: 10 }]}>
        {!!remove && <Tap style={o.del} onPress={remove}><T size={17} w={600} color={C.red}>Delete</T></Tap>}
        <Big text={yes} style={s.fill} onPress={save} />
      </View>
    </View>
  </KeyboardAvoidingView>
);

export function PersonSheet({ st, bottom, field, close, save, remove }) {
  const input = (key) => ({ value: st.form[key], onChangeText: (v) => field(key, v), onSubmitEditing: save });
  return (
    <Sheet title={st.editId ? 'Edit person' : 'New person'} error={st.error} yes="Save person" bottom={bottom} close={close} save={save} remove={st.editId && remove}>
      <Input label="Name" maxLength={40} autoFocus={!st.editId} {...input('name')} />
      <Input label="Phone number (optional)" maxLength={20} keyboardType="phone-pad" {...input('phone')} />
    </Sheet>
  );
}

export function BudgetSheet({ st, bottom, close, save }) {
  const [text, setText] = useState(() => String(budgetOf(st.budgets, st.month) || '')), [error, setError] = useState('');
  const done = () => { const n = typed(text); if (n === null || n >= 0) save(n || 0); else setError('Enter the budget as a number.'); };
  return (
    <Sheet title={'Budget for ' + monthName(st.month)} error={error} yes="Save budget" bottom={bottom} close={close} save={done}>
      <Input label="How much can you spend?" placeholder="For example 25000" keyboardType="numeric" autoFocus maxLength={16} value={text} onChangeText={(v) => { setText(v); setError(''); }} onSubmitEditing={done} />
      <T size={14} color={C.grey}>Later months use the same budget until you change it. Leave it empty for no budget.</T>
    </Sheet>
  );
}

export function AccountSheet({ st, account, bottom, close, save, remove }) {
  const held = account ? accBal(st.spends, account) : null;
  const [name, setName] = useState(account ? account.name : ''), [text, setText] = useState(held === null ? '' : String(held)), [error, setError] = useState('');
  const change = (put) => (v) => { put(v); setError(''); };
  const done = () => {
    const title = name.trim(), n = typed(text);
    if (!title) setError('Enter a name for this account.');
    else if (st.accounts.some((a) => a !== account && a.name.toLowerCase() === title.toLowerCase())) setError('You already have an account with this name.');
    else if (Number.isNaN(n)) setError('Enter the money as a number.');
    else save(title, n);
  };
  return (
    <Sheet title={account ? 'Edit account' : 'New account'} error={error} yes="Save account" bottom={bottom} close={close} save={done} remove={account && remove}>
      <Input label="Name" placeholder="For example Meezan Bank" maxLength={30} autoFocus={!account} value={name} onChangeText={change(setName)} onSubmitEditing={done} />
      <Input label="Money in it now (optional)" placeholder="For example 10000" keyboardType="numeric" maxLength={16} value={text} onChangeText={change(setText)} onSubmitEditing={done} />
      <T size={14} color={C.grey}>Each expense paid from this account lowers it. It can go below zero.</T>
    </Sheet>
  );
}

// Asks before anything is lost. The safe answer is the filled button.
export const ConfirmBox = ({ title, text, yes, no, danger, onYes, onNo }) => (
  <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { justifyContent: 'center', padding: 16 }]}>
    <Shade accessibilityLabel={no} onPress={onNo} />
    <View style={o.box}>
      <View style={{ gap: 6 }}>
        <T size={21} w={700} accessibilityRole="header">{title}</T>
        {!!text && <T color={C.grey}>{text}</T>}
      </View>
      <View style={[s.row, { gap: 10 }]}>
        <Tap style={[s.big, s.fill, { height: 50, borderWidth: 1.5, borderColor: danger ? C.red : C.ink }]} onPress={onYes}><T size={17} w={600} color={danger ? C.red : C.ink}>{yes}</T></Tap>
        <Big text={no} color={C.ink} style={[s.fill, { height: 50 }]} onPress={onNo} />
      </View>
    </View>
  </View>
);

export const Toast = ({ text, undo, bottom }) => (
  <View accessibilityLiveRegion="polite" style={[o.toast, { bottom }]}>
    <T color={C.white} style={s.fill}>{text}</T>
    {undo && <Tap style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }} onPress={undo}><T w={600} color="#ffd08a">Undo</T></Tap>}
  </View>
);

const o = StyleSheet.create({
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingTop: 20, gap: 16 },
  box: { backgroundColor: C.white, borderRadius: 20, padding: 18, gap: 18 },
  del: { height: 54, paddingHorizontal: 18, borderWidth: 1.5, borderColor: C.red, borderRadius: 14, justifyContent: 'center' },
  toast: { position: 'absolute', left: 16, right: 16, minHeight: 52, borderRadius: 12, paddingLeft: 16, paddingRight: 6, paddingVertical: 4, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
