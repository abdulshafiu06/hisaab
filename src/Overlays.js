import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Big, C, T, Tap, font, s } from './ui';

const Shade = (props) => <Pressable accessibilityRole="button" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,12,14,0.55)' }]} {...props} />;

export function PersonSheet({ st, bottom, field, close, save, remove }) {
  const input = (key, label, props) => (
    <View style={{ gap: 6 }}>
      <T w={500}>{label}</T>
      <TextInput accessibilityLabel={label} autoCorrect={false} returnKeyType="done" value={st.form[key]} onChangeText={(v) => field(key, v)} onSubmitEditing={save} style={[s.input, font()]} {...props} />
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
      <Shade accessibilityLabel="Close" onPress={close} />
      <View style={[o.sheet, { paddingBottom: bottom + 18 }]}>
        <T size={24} w={700} accessibilityRole="header">{st.editId ? 'Edit person' : 'New person'}</T>
        {input('name', 'Name', { maxLength: 40, autoFocus: !st.editId })}
        {input('phone', 'Phone number (optional)', { maxLength: 20, keyboardType: 'phone-pad' })}
        {!!st.error && <T w={600} color={C.red} accessibilityRole="alert">{st.error}</T>}
        <View style={[s.row, { gap: 10 }]}>
          {!!st.editId && <Tap style={o.del} onPress={remove}><T size={17} w={600} color={C.red}>Delete</T></Tap>}
          <Big text="Save person" style={s.fill} onPress={save} />
        </View>
      </View>
    </KeyboardAvoidingView>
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
