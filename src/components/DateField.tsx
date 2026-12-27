import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import X from 'lucide-react-native/icons/x';
import { AppText } from './AppText';
import { Button } from './Button';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { calendarISO, calendarLabel, calendarMonths, calendarValue, dateWithinBounds, monthDays, monthWithinBounds, pakistanCalendarISO, parseCalendarDate, type CalendarDate, type DateFormat } from './calendarDates';
type Props = { label: string; value: string; onChange: (value: string) => void; format?: DateFormat; min?: string; max?: string; disabled?: boolean; error?: string };
export function DateField({ label, value, onChange, format = 'display', min = '1900-01-01', max = '2100-12-31', disabled, error }: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useFocusEffect(useCallback(() => close, [close]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state !== 'active') close(); });
    const hidden = () => { if (document.visibilityState === 'hidden') close(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', hidden);
    return () => { subscription.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', hidden); };
  }, [close]);
  const validBounds = !!parseCalendarDate(min) && !!parseCalendarDate(max) && min <= max;
  return <>
    <Field surface label={label} value={value} onChangeText={onChange} placeholder={format === 'iso' ? 'YYYY-MM-DD' : 'DD/MM/YYYY'} maxLength={10} autoCorrect={false} autoCapitalize="none" keyboardType="numbers-and-punctuation" editable={!disabled} error={error}
      trailing={<IconButton icon={CalendarDays} label={`Open calendar for ${label}`} disabled={disabled || !validBounds} onPress={() => { Keyboard.dismiss(); setOpen(true); }} />} />
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      {open && <CalendarDialog label={label} value={value} format={format} min={min} max={max} disabled={disabled} close={close} onChange={date => { if (!disabled) { onChange(date); close(); } }} />}
    </Modal>
  </>;
}
function CalendarDialog({ label, value, format, min, max, disabled, close, onChange }: Required<Pick<Props, 'label' | 'value' | 'format' | 'min' | 'max' | 'onChange'>> & { disabled?: boolean; close: () => void }) {
  const { colors } = useTheme(), { width } = useWindowDimensions(), narrow = width < 376, today = pakistanCalendarISO();
  const initial = parseCalendarDate(value, format), seed = initial && dateWithinBounds(initial, min, max) ? initial : parseCalendarDate(today < min ? min : today > max ? max : today)!;
  const [selected, setSelected] = useState(seed), [month, setMonth] = useState(seed.month), [year, setYear] = useState(seed.year), [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null), minYear = Number(min.slice(0, 4)), maxYear = Number(max.slice(0, 4));
  function shiftMonth(change: number) { const next = new Date(Date.UTC(year, month - 1 + change, 1)); setYear(next.getUTCFullYear()); setMonth(next.getUTCMonth() + 1); }
  function dayCell(date: CalendarDate | null, index: number) {
    const active = !!date && calendarISO(selected) === calendarISO(date), isToday = !!date && calendarISO(date) === today, unavailable = !date || !dateWithinBounds(date, min, max) || disabled;
    return <View key={index} style={narrow ? styles.listCell : styles.dayCell}>{date ? <Pressable accessibilityRole="button" accessibilityLabel={calendarLabel(date)} accessibilityState={{ selected: active, disabled: !!unavailable }} disabled={!!unavailable} onPress={() => setSelected(date)}
      style={({ pressed }) => [styles.day, narrow && styles.listDay, { backgroundColor: active ? colors.brand : pressed ? colors.tint : colors.surface, borderColor: isToday && !active ? colors.brand : 'transparent', opacity: unavailable ? 0.3 : 1 }]}>
      <AppText variant="label" style={{ color: active ? colors.onBrand : colors.ink }}>{narrow ? calendarLabel(date).split(',')[0] : date.day}</AppText>{narrow && <AppText variant="label" style={{ color: active ? colors.onBrand : colors.ink }}>{date.day} {calendarMonths[month - 1]}</AppText>}
    </Pressable> : <View style={styles.emptyDay} />}</View>;
  }
  const days = monthDays(year, month), previous = new Date(Date.UTC(year, month - 2, 1)), next = new Date(Date.UTC(year, month, 1));
  return <SafeAreaView style={[styles.overlay, { justifyContent: width >= 600 ? 'center' : 'flex-end' }]} edges={['top', 'bottom']}>
    <Pressable accessibilityRole="button" accessibilityLabel="Dismiss calendar" style={StyleSheet.absoluteFill} onPress={close} />
    <View role="dialog" accessibilityLabel={`Calendar for ${label}`} accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface }]}>
      <View style={styles.row}><AppText variant="heading" style={styles.fill}>Choose date</AppText><IconButton label="Close calendar" icon={X} onPress={close} /></View>
      <AppText variant="label" tone="brandDark" accessibilityLiveRegion="polite">{calendarLabel(selected)}</AppText>
      {mode === 'days' && <View style={styles.row}><IconButton label="Previous month" icon={ChevronLeft} disabled={!monthWithinBounds(previous.getUTCFullYear(), previous.getUTCMonth() + 1, min, max)} onPress={() => shiftMonth(-1)} />
        <Pressable accessibilityRole="button" accessibilityLabel="Choose month and year" onPress={() => setMode('months')} style={styles.monthTitle}><AppText variant="label">{calendarMonths[month - 1]} {year}</AppText><ChevronDown size={18} color={colors.muted} aria-hidden /></Pressable>
        <IconButton label="Next month" icon={ChevronRight} disabled={!monthWithinBounds(next.getUTCFullYear(), next.getUTCMonth() + 1, min, max)} onPress={() => shiftMonth(1)} /></View>}
      {mode === 'months' && <View style={styles.row}><IconButton label="Previous year" icon={ChevronLeft} disabled={year <= minYear} onPress={() => setYear(y => y - 1)} /><Pressable accessibilityRole="button" accessibilityLabel="Choose year" onPress={() => setMode('years')} style={styles.monthTitle}><AppText variant="label">{year}</AppText><ChevronDown size={18} color={colors.muted} aria-hidden /></Pressable><IconButton label="Next year" icon={ChevronRight} disabled={year >= maxYear} onPress={() => setYear(y => y + 1)} /></View>}
      <ScrollView ref={scroll} style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          if (mode === 'years') scroll.current?.scrollTo({ y: Math.max(0, Math.floor((year - minYear) / 4) - 1) * 60, animated: false });
          else if (mode === 'days' && narrow) scroll.current?.scrollTo({ y: selected.year === year && selected.month === month ? Math.max(0, selected.day - 3) * 52 : 0, animated: false });
        }}>
        {mode === 'days' ? <>
          {!narrow && <View style={styles.grid}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => <View key={index} style={styles.weekday}><AppText variant="caption" tone="muted">{day}</AppText></View>)}</View>}
          <View style={narrow ? styles.list : styles.grid}>{(narrow ? days.filter((date): date is CalendarDate => date !== null) : days).map(dayCell)}</View>
        </> : mode === 'months' ? <>
          <View style={styles.grid}>{calendarMonths.map((name, index) => <View key={name} style={styles.monthCell}><Button label={name.slice(0, 3)} kind={month === index + 1 ? 'primary' : 'secondary'} disabled={!monthWithinBounds(year, index + 1, min, max)} onPress={() => { setMonth(index + 1); setMode('days'); scroll.current?.scrollTo({ y: 0, animated: false }); }} /></View>)}</View>
        </> : <View style={styles.grid}>{Array.from({ length: maxYear - minYear + 1 }, (_, index) => minYear + index).map(y => <View key={y} style={styles.yearCell}><Button label={String(y)} kind={y === year ? 'primary' : 'secondary'} onPress={() => { setYear(y); setMode('months'); scroll.current?.scrollTo({ y: 0, animated: false }); }} /></View>)}</View>}
      </ScrollView>
      {mode !== 'days' && <Button label="Back to calendar" kind="ghost" onPress={() => { setMode('days'); scroll.current?.scrollTo({ y: 0, animated: false }); }} />}
      <Button label="Select date" disabled={disabled || !dateWithinBounds(selected, min, max)} onPress={() => onChange(calendarValue(selected, format))} />
    </View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, paddingHorizontal: 8, backgroundColor: '#00000088' }, sheet: { width: '100%', maxWidth: 440, maxHeight: '94%', alignSelf: 'center', padding: 12, borderRadius: 24, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 }, fill: { flex: 1 }, scroll: { flexGrow: 0, flexShrink: 1 }, content: { gap: 8 },
  monthTitle: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' }, dayCell: { width: '14.285714%' }, weekday: { width: '14.285714%', height: 28, alignItems: 'center', justifyContent: 'center' },
  day: { minHeight: 48, borderWidth: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }, emptyDay: { minHeight: 48 },
  list: { gap: 4 }, listCell: { width: '100%' }, listDay: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 }, monthCell: { width: '33.333333%', padding: 4 }, yearCell: { width: '25%', padding: 4 },
});
