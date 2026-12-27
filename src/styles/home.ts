import {StyleSheet} from 'react-native';
import type {Palette} from '../contexts/ThemeContext';
export const makeHomeStyles = (p: Palette) => StyleSheet.create({
  page: {padding: 20, gap: 16, paddingBottom: 48, backgroundColor: p.background, flexGrow: 1},
  title: {fontSize: 32, fontWeight: '800', color: p.title},
  kicker: {color: p.muted, fontSize: 12, fontWeight: '700'},
  heading: {fontSize: 18, fontWeight: '700', color: p.title},
  text: {color: p.text, lineHeight: 22},
  big: {fontSize: 40, color: p.accent, fontWeight: '800'},
  card: {backgroundColor: p.card, padding: 16, borderRadius: 18, gap: 12},
  button: {backgroundColor: p.button, padding: 13, borderRadius: 10, marginVertical: 3},
  buttonText: {color: 'white', textAlign: 'center', fontWeight: '700'},
  input: {backgroundColor: p.background, color: p.title, padding: 13, borderRadius: 9, borderWidth: 1, borderColor: p.border},
  photo: {height: 200, width: '100%', borderRadius: 12},
  entry: {borderTopWidth: 1, borderColor: p.border, paddingTop: 14, gap: 7},
  camera: {flex: 1, backgroundColor: p.background, paddingTop: 45},
});
