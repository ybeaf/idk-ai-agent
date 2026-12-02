import { themeStore } from './src/themes/themeStore.js';

const themes = themeStore.listThemes();
console.log('Themes found:', themes.length);
themes.forEach(t => console.log(' -', t.id, t.name));

const current = themeStore.getCurrentTheme();
console.log('Current theme:', current?.id, current?.name);

console.log('Setting to cyberpunk...');
themeStore.setTheme('cyberpunk');
const newCurrent = themeStore.getCurrentTheme();
console.log('New current theme:', newCurrent?.id, newCurrent?.name);

console.log('Setting to dark-terminal...');
themeStore.setTheme('dark-terminal');
const final = themeStore.getCurrentTheme();
console.log('Final theme:', final?.id, final?.name);

if (themes.length >= 5 && newCurrent?.id === 'cyberpunk' && final?.id === 'dark-terminal') {
  console.log('✅ Theme system working!');
  process.exit(0);
} else {
  console.log('❌ Theme system failed');
  process.exit(1);
}