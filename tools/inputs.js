/* The inputs as the scripts on the TV see them: known devices, saved choices, the TV's names, and the black screens.
   Everything here has to run on old TVs too: no modern syntax. */
'use strict';
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
var SPLASH = path.join(ROOT, 'splash'), FILE = path.join(ROOT, 'app/mine/inputs.js'), START = 'window.MENU_MINE = ';
var box = { window: {} };
require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'app/config.js'), 'utf8'), box);

exports.IDS = ['HDMI_1', 'HDMI_2', 'HDMI_3', 'HDMI_4'];
exports.config = box.window.MENU_CONFIG;
exports.saved = function () {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8').replace(START, '').replace(/;\s*$/, '')); } catch (e) { return {}; }
};
exports.save = function (inputs) {
  fs.writeFileSync(FILE + '.new', START + JSON.stringify(inputs).replace(/</g, '\\u003c') + ';\n');
  fs.renameSync(FILE + '.new', FILE);
};
exports.tvNames = function (cb) {
  require('child_process').execFile('luna-send', ['-n', '1', '-w', '3000', 'luna://com.webos.service.eim/getAllInputStatus', '{}'], { timeout: 5000 }, function (e, out) {
    var names = {};
    try { JSON.parse(out).devices.forEach(function (d) { if (exports.IDS.indexOf(d.id) >= 0) names[d.id] = String(d.label || ''); }); } catch (x) {}
    cb(names);
  });
};
// Written into the file that is there: the TV has that very file mounted over its own (PNG-only on webOS 6.5).
exports.splash = function (id, preset) {
  var src = path.join(SPLASH, 'presets', (preset || 'plain') + '.png');
  if (!fs.existsSync(src)) src = path.join(SPLASH, 'presets', 'plain.png');
  fs.writeFileSync(path.join(SPLASH, 'HDMI-' + id.slice(-1) + '_splash.png'), fs.readFileSync(src));
};

// At install: finds out what is connected, so nobody has to set anything up.
if (require.main === module) exports.tvNames(function (names) {
  var saved = exports.saved(), makeSplash = process.argv.indexOf('--no-splash') < 0;
  exports.save(saved);
  if (makeSplash) exports.IDS.forEach(function (id) {
    var mine = saved[id] || {};
    exports.splash(id, mine.preset || (mine.logo ? '' : exports.config.recognise(names[id])));
  });
});
