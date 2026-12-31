import { createElement, useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { clock, day, isoDate, isoTime } from './core';
import { T, Tap, font, s } from './ui';

// mode is 'date' (value like 2026-12-31) or 'time' (value like 14:05).
export default function WhenField({ mode, value, onChange }) {
  const [open, setOpen] = useState(false);
  const isDate = mode === 'date', label = isDate ? 'Date' : 'Time';
  if (Platform.OS === 'web') return createElement('input', { type: mode, value, 'aria-label': label, onChange: (e) => e.target.value && onChange(e.target.value), style: { height: 48, boxSizing: 'border-box', width: '100%', border: '1.5px solid #858b94', borderRadius: 12, padding: '0 10px', background: '#fff', fontSize: 16, ...font() } });
  const [a, b, c] = value.split(/[-:]/).map(Number);
  // Noon keeps the day right whatever the phone's time zone does at midnight.
  const picker = {
    mode, value: isDate ? new Date(a, b - 1, c, 12) : new Date(2026, 0, 1, a, b),
    onValueChange: (_, d) => { setOpen(false); onChange(isDate ? isoDate(d) : isoTime(d)); },
  };
  if (Platform.OS === 'ios') return <View style={{ height: 48, justifyContent: 'center', alignItems: 'flex-start' }}><DateTimePicker {...picker} display="compact" themeVariant="light" accessibilityLabel={label} /></View>;
  const text = isDate ? day(value) : clock(value);
  return (
    <>
      <Tap label={label + ', ' + text} style={[s.input, { height: 48, paddingHorizontal: 12, justifyContent: 'center' }]} onPress={() => setOpen(true)}><T fit>{text}</T></Tap>
      {open && <DateTimePicker {...picker} onDismiss={() => setOpen(false)} />}
    </>
  );
}
