// Runs before the page is drawn, so a light theme never flashes dark. Dark is the default.
const look = t => { document.documentElement.dataset.theme = t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#063d29' : '#0f3f2c'); };
try { look(JSON.parse(localStorage['ramadan.v1']).theme === 'light' ? 'light' : 'dark'); } catch { look('dark'); }
