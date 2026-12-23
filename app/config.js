/* What the menu knows without being told. Your own names and logos come from the logo page and live in mine/. */
window.MENU_CONFIG = {
  // Devices that are recognised by the name the TV gives them. h: the logo's height, so they all look the same size.
  presets: {
    appletv: { name: 'Apple TV', logo: 'logos/appletv.png', h: 48, match: /apple ?(tv|ott)/i },
    ps5: { name: 'PlayStation 5', logo: 'logos/ps5.svg', h: 48, match: /playstation|\bps[345]\b/i },
    xbox: { name: 'Xbox', logo: 'logos/xbox.svg', h: 46, match: /\bxbox\b/i },
    'switch': { name: 'Nintendo Switch', logo: 'logos/switch.svg', h: 44, match: /nintendo|\bswitch\b/i },
    mac: { name: 'Mac', logo: 'logos/mac.svg', h: 46, match: /\bi?mac(book)?\b/i }
  },
  recognise: function (name) {
    var presets = this.presets;
    return Object.keys(presets).filter(function (k) { return presets[k].match.test(name || ''); })[0] || '';
  },
  // Quick Bluetooth audio switches (On / Off) in Quick Menu and Full Panel -> Sound.
  btQuick: [
    { key: 'lgSound', name: 'LG MINI(AC:DF)', address: '08:ef:3b:13:ac:df', match: /^LG\b/i },
    { key: 'haylou', name: 'Haylou GT7 Neo', address: '00:00:00:00:16:36', match: /^Haylou\b/i }
  ],
  // On webOS 6.5 (75NANO913PA), PalmSystem.hide() leaves overlay windows capturing Home focus; closing on dismiss releases focus cleanly with 0 MB idle RAM.
  residency: 'close'
  // inputs: { HDMI_1: { name: 'Projector', logo: 'logos/box.svg', h: 48, hidden: false } },   // when there is no logo page
  // lang: 'en',              // 'en' or 'pt'; defaults to the TV's language
  // brightnessStep: 5
};
