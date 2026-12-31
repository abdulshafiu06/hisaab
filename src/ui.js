import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export const C = {
  cover: '#8a1529', blue: '#123f8c', orange: '#ad4504', grey: '#5a5f67', ink: '#1b1d21',
  line: '#dfe2e6', edge: '#858b94', soft: '#eceef1', red: '#b3151f', dash: 'rgba(255,255,255,0.6)', white: '#ffffff',
};
export const CATS = {
  Food: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21V3c-2 1-3 4-3 7v3h3',
  Transport: 'M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11zM5 11h14M8 17v3M16 17v3M8.5 14h.01M15.5 14h.01',
  Bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  Mobile: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  Shopping: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  Study: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
  Health: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
  Other: 'M7.5 12h.01M12 12h.01M16.5 12h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
};
export const ICON = {
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM16 16l5 5', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', edit: 'M5 19l1.2-4.8L16.4 4l3.6 3.6L9.8 17.800z',
  inward: 'M18 6L6 18M6 9v9h9', outward: 'M6 18L18 6M9 6h9v9',
  book: CATS.Study, wallet: 'M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l12-3v3M16 13.5h.01',
  cloud: 'M7 18.500a4.500 4.500 0 0 1-.6-8.960A6 6 0 0 1 18 9.500a4.500 4.500 0 0 1-.5 9zM12 16v-5M9.800 13l2.200-2.200 2.200 2.200',
  share: 'M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1',
};
export const font = (weight = 400) => ({ fontFamily: `AnekLatin_${{ 400: '400Regular', 500: '500Medium', 600: '600SemiBold', 700: '700Bold' }[weight]}` });

export const Icon = ({ d, size = 24, color = C.white, width = 2 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"><Path d={d} /></Svg>
);

// one: a single line cut with "…". fit: a single line that shrinks to show all of it, for amounts.
export const T = ({ size = 16, w = 400, color = C.ink, one, fit, style, ...rest }) => (
  <Text
    maxFontSizeMultiplier={1.25}
    numberOfLines={one || fit ? 1 : undefined}
    adjustsFontSizeToFit={!!fit}
    minimumFontScale={fit ? 0.45 : undefined}
    style={[font(w), { fontSize: size, lineHeight: Math.round(size * 1.3), color, fontVariant: ['tabular-nums'], includeFontPadding: false }, style]}
    {...rest}
  />
);

export const Tap = ({ style, label, on, ...rest }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: on }}
    style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} {...rest} />
);

export const Big = ({ text, icon, color = C.cover, style, ...rest }) => (
  <Tap style={[s.big, { backgroundColor: color }, style]} {...rest}>
    {icon && <Icon d={icon} size={22} width={2.2} />}<T size={18} w={600} color={C.white}>{text}</T>
  </Tap>
);
// White outlined pill or circle on the red header.
export const Pill = ({ text, icon, ...rest }) => (
  <Tap style={[s.pill, icon && { width: 44, paddingHorizontal: 0 }]} {...rest}>
    {icon ? <Icon d={icon} size={21} /> : <T size={15} w={600} color={C.white}>{text}</T>}
  </Tap>
);
export const Back = (props) => <Tap label="Back" style={s.back} {...props}><Icon d={ICON.back} width={2.2} /></Tap>;

export const Chip = ({ text, icon, on, color = C.ink, style, size = 15, w = 500, ...rest }) => (
  <Tap on={on} style={[s.chip, { borderColor: on ? color : C.edge, backgroundColor: on ? color : C.white }, style]} {...rest}>
    {icon && <Icon d={icon} size={22} width={1.8} color={on ? C.white : C.ink} />}
    <T size={size} w={w} color={on ? C.white : C.ink} fit>{text}</T>
  </Tap>
);

// A dashed rule. React Native draws dashes only on a full border, so this shows one edge of one.
export const Dash = ({ tall }) => (
  <View style={[{ overflow: 'hidden' }, tall ? { width: 2 } : { height: 2 }]}>
    <View style={[{ borderWidth: 2, borderStyle: 'dashed', borderColor: C.dash }, tall ? { width: 6, flex: 1, marginVertical: -2 } : { height: 6, marginHorizontal: -2 }]} />
  </View>
);

export const Empty = ({ children }) => <T size={17} color={C.grey} style={{ textAlign: 'center', marginVertical: 48, marginHorizontal: 32 }}>{children}</T>;

export const s = StyleSheet.create({
  header: { backgroundColor: C.cover, paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  card: { borderWidth: 2, borderStyle: 'dashed', borderColor: C.dash, borderRadius: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white },
  big: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  pill: { height: 44, paddingHorizontal: 14, borderWidth: 1.5, borderColor: C.dash, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  back: { width: 44, height: 44, marginLeft: -12, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
  chip: { flex: 1, height: 44, paddingHorizontal: 4, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 9, marginHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  badge: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  input: { height: 50, borderWidth: 1.5, borderColor: C.edge, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 0, backgroundColor: C.white, color: C.ink, fontSize: 17 },
});
