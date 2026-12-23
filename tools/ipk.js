/* Packs the app for Homebrew Channel, on a computer: node tools/ipk.js
   Writes dist/<app>.ipk, for a release on GitHub, and docs/tv.json, the address people add in Homebrew Channel. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), REPO = 'https://github.com/johnluck3331-cell/webos-quick-menu', T = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ipk-'));
const version = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim(), info = Object.assign(JSON.parse(fs.readFileSync(path.join(ROOT, 'tv-app/appinfo.json'))), { version }), id = info.id;
const app = path.join(T, 'data/usr/palm/applications', id), pkg = path.join(T, 'data/usr/palm/packages', id), name = `${id}_${version}_all.ipk`;
const TEXT_EXT = /\.(?:sh|js|json|html|css|svg|qml)$/i, LF_NAME = /^(?:LICENSE|VERSION)$/i;
function copyClean(src, dst) {
  if (TEXT_EXT.test(src) || LF_NAME.test(path.basename(src))) {
    fs.writeFileSync(dst, fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n'), 'utf8');
  } else fs.copyFileSync(src, dst);
  if (/\.sh$/i.test(dst)) fs.chmodSync(dst, 0o755);
}

fs.cpSync(path.join(ROOT, 'tv-app'), app, { recursive: true });
for (const entry of fs.readdirSync(app)) copyClean(path.join(app, entry), path.join(app, entry));
fs.copyFileSync(path.join(ROOT, 'app/icon.png'), path.join(app, 'icon.png'));
fs.writeFileSync(path.join(app, 'appinfo.json'), JSON.stringify(info, null, 2) + '\n');
// Only what the TV needs (excludes desktop demo.js, tools/ipk.js, and unused webOS 11 .astc files)
for (const f of execFileSync('git', ['ls-files', 'app', 'glasshouse', 'logo-page', 'tools', 'tweaks', 'splash/presets', 'install.sh', 'quick-menu.sh', 'LICENSE', 'VERSION'], { cwd: ROOT, encoding: 'utf8' }).trim().split(/\r?\n/))
  if (f && f !== 'tools/ipk.js' && f !== 'app/demo.js' && !/\.astc$/i.test(f)) { const to = path.join(app, 'project', f); fs.mkdirSync(path.dirname(to), { recursive: true }); copyClean(path.join(ROOT, f), to); }
fs.mkdirSync(pkg, { recursive: true });
fs.writeFileSync(path.join(pkg, 'packageinfo.json'), JSON.stringify({ app: id, id, loc_name: info.title, package_format_version: 2, vendor: info.vendor, version }));
fs.mkdirSync(path.join(T, 'control'));
fs.writeFileSync(path.join(T, 'control/control'), `Package: ${id}\nVersion: ${version}\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: 2000000\nMaintainer: N/A <nobody@example.com>\nDescription: ${info.title}\nwebOS-Package-Format-Version: 2\nwebOS-Packager-Version: x.y.x\n`);
const tar = d => execFileSync('tar', ['--format', 'ustar', '--uid', '0', '--gid', '0', '--uname', 'root', '--gname', 'root', '-czf', '-', ...fs.readdirSync(path.join(T, d))], { cwd: path.join(T, d), maxBuffer: 1e8, env: { ...process.env, COPYFILE_DISABLE: '1' } });
const part = (n, d) => Buffer.concat([Buffer.from(n.padEnd(16) + '0'.padEnd(12) + '0'.padEnd(6) + '0'.padEnd(6) + '100644'.padEnd(8) + String(d.length).padEnd(10) + '`\n'), d, Buffer.alloc(d.length % 2, '\n')]);
const ipk = Buffer.concat([Buffer.from('!<arch>\n'), part('debian-binary', Buffer.from('2.0\n')), part('control.tar.gz', tar('control')), part('data.tar.gz', tar('data'))]);
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'dist', name), ipk); fs.rmSync(T, { recursive: true });

const iconUri = `${REPO.replace('github.com', 'raw.githubusercontent.com')}/main/app/icon.png`, text = 'A fast quick menu tuned for the LG 75NANO913PA (webOS 6.5, IPS FALD) on the Settings button of your remote.';
fs.writeFileSync(path.join(ROOT, 'docs/tv.json'), JSON.stringify({ paging: { page: 1, count: 1, maxPage: 1, itemsTotal: 1 }, packages: [{ id, title: info.title, iconUri, shortDescription: text, manifest: {
  id, version, type: 'web', title: info.title, appDescription: text, iconUri, sourceUrl: REPO, rootRequired: true,
  ipkUrl: `${REPO}/releases/download/v${version}/${name}`, ipkHash: { sha256: require('crypto').createHash('sha256').update(ipk).digest('hex') } } }] }, null, 2) + '\n');
console.log(name, Math.round(ipk.length / 1024) + ' KB');
