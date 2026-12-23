/* Browser demo: a make-believe TV, so the menu can be tried and tested on a computer. Not loaded on the TV. */
(function (root) {
  var S = {"picture":{"aspectRatio":{"v":"16x9","a":["16x9","4x3"]},"backlight":{"v":80,"r":[0,100]},"brightness":{"v":"50","r":[0,100]},"blackLevel":{"v":"auto","a":["auto","low","high"]},"localDimming":{"v":"medium","a":["off","low","medium","high"]},"color":{"v":"55","r":[0,100]},"colorGamut":{"v":"auto","a":["auto","native","dynamic","adobeRGB","dci-p3"]},"colorTemperature":{"v":"0","r":[-50,50]},"contrast":{"v":"100","r":[0,100]},"dynamicColor":{"v":"off","a":["off","low","medium","high","user"]},"dynamicContrast":{"v":"off","a":["off","low","medium","high"]},"energySaving":{"v":"off","a":["auto","off","min","med","max"]},"expressionEnhancer":{"v":"off","a":["off","detail","highlight"],"off":1},"eyeComfortMode":{"v":"off","a":["on","off"]},"filmMakerMode":{"v":"on","a":["on","off"]},"gamma":{"v":"medium","a":["low","medium","high1","high2"]},"gammaLevel":{"v":0,"r":[-3,3]},"grassColor":{"v":"0","r":[-5,5]},"hdrDynamicToneMapping":{"v":"HGIG","a":["on","off","HGIG"],"off":1},"motionPro":{"v":"off","a":["off","on"]},"mpegNoiseReduction":{"v":"off","a":["off","low","medium","high","auto"]},"nearBlackDetail":{"v":0,"r":[-3,3]},"noiseReduction":{"v":"off","a":["off","low","medium","high","auto"]},"peakBrightness":{"v":"off","a":["off","low","medium","high"],"hidden":1,"off":1},"pictureMode":{"v":"expert1","a":["personalized","vivid","normal","eco","cinema","sports","game","filmMaker","expert1","expert2"]},"realCinema":{"v":"off","a":["on","off"]},"sharpness":{"v":"10","r":[0,50]},"skinColor":{"v":"0","r":[-5,5]},"skyColor":{"v":"0","r":[-5,5]},"smoothGradation":{"v":"off","a":["off","low","medium","high"]},"superResolution":{"v":"off","a":["off","low","medium","high"]},"tint":{"v":"0","r":[-50,50]},"truMotionBlur":{"v":"10","r":[0,10],"hidden":1,"off":1},"truMotionJudder":{"v":"0","r":[0,10],"hidden":1,"off":1},"truMotionMode":{"v":"off","a":["off","cinemaClear","natural","smooth","user"]}},"sound":{"audioBalance":{"v":0,"r":[-50,50]},"autoVolume":{"v":"off","a":["on","off"]},"avSync":{"v":"on","a":["on","off"]},"avSyncSpeaker":{"v":"0","r":[0,60]},"eArcSupport":{"v":"on","a":["on","off"]},"inputAudioFormatHDMI1":{"v":"bitstream","a":["bitstream","pcm"],"off":1},"inputAudioFormatHDMI2":{"v":"bitstream","a":["bitstream","pcm"]},"inputAudioFormatHDMI3":{"v":"bitstream","a":["bitstream","pcm"],"off":1},"inputAudioFormatHDMI4":{"v":"bitstream","a":["bitstream","pcm"],"off":1},"sound":{"v":"on","a":["on","off"]},"soundMode":{"v":"movie","a":["personalized","aiSoundPlus","standard","movie","news","sports","music","game"]},"soundOutput":{"v":"tv_speaker","a":["tv_speaker","tv_speakerbar","external_optical","external_arc","bt_soundbar","wisa_speaker","mobile_phone","lineout","builtin_soundbar","headphone","bt_audio","tv_external_speaker","tv_speaker_headphone","tv_speaker_bluetooth","tv_speakerbar_headphone","tv_speaker_external_arc","usb_speaker","wow_cast","tv_speaker_wow_cast","flex_connector"]},"soundOutputDigital":{"v":"auto","a":["pcm","auto","passThrough"],"off":1},"supportATMOS":{"v":"on","a":["on","off"]},"tvPowerSound":{"v":"off","a":["on","off"]},"tvSetupConfiguration":{"v":"stand","a":["stand","wall_mount"]},"volumeControl":{"v":"medium","a":["low","medium","high"]}},"other":{"blackStabilizer":{"v":10,"r":[0,20]},"darkMode":{"v":"off","a":["off","level1","level2"]},"enableALLM":{"v":"on","a":["off","on"]},"instantGameResponse":{"v":"on","a":["off","on"]},"enableQFT":{"v":"off","a":["off","on"]},"fpsCounter":{"v":"off","a":["off","topLeft","topRight","bottomRight","bottomLeft"]},"freesync":{"v":"off","a":["on","off"]},"gameAdjustContrast":{"v":100,"r":[0,100]},"gameBlackLevel":{"v":50,"r":[0,100]},"gameColorDepth":{"v":55,"r":[0,100]},"gameGenre":{"v":"Standard","a":["Standard","FPS","RPG","RTS","Sports","USER"]},"gameOptimization":{"v":"on","a":["on","off"]},"gameSharpness":{"v":10,"r":[0,50]},"inputOptimization":{"v":"auto","a":["auto","on"]},"lgLogoDisplay":{"v":"on","a":["on","off"]},"qmsVrr":{"v":"on","a":["off","on"]},"simplinkAutoPowerOn":{"v":"on","a":["on","off"]},"simplinkEnable":{"v":"on","a":["on","off"]},"uhdDeepColor":{"v":"4k","a":["off","4k"]},"whiteStabilizer":{"v":10,"r":[0,20]}},"option":{"pointerSize":{"v":"medium","a":["small","medium","large"]},"pointerSpeed":{"v":"normal","a":["very slow","slow","normal","fast"]},"quickStartMode":{"v":"on","a":["on","off"]},"screenSaverTimer":{"v":"3","a":["3","10","20","30"]},"standByLight":{"v":"on","a":["on","off"]}},"time":{"autoOff15Min":{"v":"on","a":["on","off"]},"sleepTimer":{"v":"off","a":["off","10","20","30","60","90","120","180","240"]}},"aspectRatio":{"arcPerApp":{"v":"16x9","a":["16x9","original","4x3"]},"justScan":{"v":"auto","a":["auto","on","off"],"off":1}}};
  Object.assign(S.picture, {"whiteBalanceMethod":{"v":"2","a":["2","10","22"]},"whiteBalancePoint":{"v":"high","a":["low","high"]},"whiteBalanceColorTemperature":{"v":"warm2","a":["cool","medium","warm1","warm2","warm3"]},"whiteBalanceIre":{"v":"100","a":["2.5","5","7.5","10","15","20","25","30","35","40","45","50","55","60","65","70","75","80","85","90","95","100"]},"whiteBalanceIre10pt":{"v":"100","a":["10","20","30","40","50","60","70","80","90","100"]},"colorManagementColorSystem":{"v":"red","a":["red","green","blue","cyan","magenta","yellow"]},"pictureSettingModified":{"v":{"expert1":true},"a":[]},"applyToAllInput":{"v":"done","a":["done","picture"]},"whiteBalanceRedGain":{"v":"0","r":[-50,50]},"whiteBalanceRedOffset":{"v":"0","r":[-50,50]},"whiteBalanceGreenGain":{"v":"0","r":[-50,50]},"whiteBalanceGreenOffset":{"v":"0","r":[-50,50]},"whiteBalanceBlueGain":{"v":"0","r":[-50,50]},"whiteBalanceBlueOffset":{"v":"0","r":[-50,50]},"whiteBalanceRed":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"whiteBalanceRed10pt":{"v":[0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"whiteBalanceGreen":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"whiteBalanceGreen10pt":{"v":[0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"whiteBalanceBlue":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"whiteBalanceBlue10pt":{"v":[0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"adjustingLuminance":{"v":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"adjustingLuminance10pt":{"v":[0,0,0,0,0,0,0,0,0,0],"r":[-50,50]},"colorManagementSaturationRed":{"v":"0","r":[-30,30]},"colorManagementSaturationGreen":{"v":"0","r":[-30,30]},"colorManagementSaturationBlue":{"v":"0","r":[-30,30]},"colorManagementSaturationCyan":{"v":"0","r":[-30,30]},"colorManagementSaturationMagenta":{"v":"0","r":[-30,30]},"colorManagementSaturationYellow":{"v":"0","r":[-30,30]},"colorManagementHueRed":{"v":"0","r":[-30,30]},"colorManagementHueGreen":{"v":"0","r":[-30,30]},"colorManagementHueBlue":{"v":"0","r":[-30,30]},"colorManagementHueCyan":{"v":"0","r":[-30,30]},"colorManagementHueMagenta":{"v":"0","r":[-30,30]},"colorManagementHueYellow":{"v":"0","r":[-30,30]},"colorManagementLuminanceRed":{"v":"0","r":[-30,30]},"colorManagementLuminanceGreen":{"v":"0","r":[-30,30]},"colorManagementLuminanceBlue":{"v":"0","r":[-30,30]},"colorManagementLuminanceCyan":{"v":"0","r":[-30,30]},"colorManagementLuminanceMagenta":{"v":"0","r":[-30,30]},"colorManagementLuminanceYellow":{"v":"0","r":[-30,30]}});
  S.network = { wolwowlOnOff: { v: 'true', a: ['true', 'false'] } };
  var wifi = { state: 'connected', ssid: 'Living room', displayName: 'Living room', method: 'dhcp', ipAddress: '192.168.0.20', netmask: '255.255.255.0', gateway: '192.168.0.1', dns1: '192.168.0.1', onInternet: 'yes', connectedFrequency: 5200 };
  var nets = [['Living room', 2], ['Living room', 3, 1], ['Neighbour', 2], ['Office', 2, 2], ['Cafe guest', 1, 0, true]].map(function (n) {
    return { networkInfo: { ssid: n[0], displayName: n[0], signalBars: n[1], profileId: n[2] || undefined, availableSecurityTypes: n[3] ? ['none'] : ['psk'] } };
  });
  var speakers = [{ name: 'Bookshelf speakers', address: '00:00:00:00:00:01', state: 'disconnected', type: 'bt_audio' }, { name: 'Car', address: '00:00:00:00:00:09', state: 'disconnected', display: false }];
  var demo = root.DEMO = { wifi: wifi, speakers: speakers, settings: S, calls: [], fg: 'com.webos.app.hdmi1', range: 'sdr', refuse: false, bars: 3, vrr: 'off', fps: 60, audio: 'AUDIO_CODEC_PCM', every: 1000,
    video: { sink: 'MAIN', connected: true, connectedSource: 'HDMI', width: 3840, height: 2160, frameRate: 60, videoInfo: { pixelEncoding: 'YCbCr444', hdrType: 'none', allmEnabled: 0 } } };
  root.demoCall = function (uri, p) {
    var method = uri.split('/').pop(), r = {}, c = p && S[p.category], fail = false;
    demo.calls.push([uri, p]);
    if (method === 'getSystemSettings') {
      r.settings = {}; p.keys.forEach(function (k) { if (c && c[k]) r.settings[k] = c[k].v; });
      r.dimension = { input: /hdmi/.test(demo.fg) ? demo.fg.split('.').pop() : 'default', dynamicRange: demo.range };
    } else if (method === 'getSystemSettingDesc') {
      r.results = p.keys.filter(function (k) { return c && c[k]; }).map(function (k) {
        var e = c[k];
        return { key: k, ui: { visible: !e.hidden, active: !e.off }, values: e.r ? { range: { min: e.r[0], max: e.r[1] } } : { arrayExt: e.a.map(function (v) { return { value: v }; }) } };
      });
    } else if (method === 'setSystemSettings') {
      fail = demo.refuse;
      if (!fail) Object.keys(p.settings).forEach(function (k) { c[k].v = p.settings[k]; });
    } else if (method === 'getForegroundAppInfo') r.appId = demo.fg;
    else if (method === 'launch') { if (/hdmi/.test(p.id)) demo.fg = p.id; }
    else if (method === 'getAllInputStatus') r.devices = [1, 2, 3, 4].map(function (n) {
      return { id: 'HDMI_' + n, port: n, appId: 'com.webos.app.hdmi' + n, label: (demo.names || ['Apple TV', 'PlayStation 5', 'Mac', 'Nintendo Switch'])[n - 1], hdmiSignalExist: n < 3 };
    });
    else if (method === 'getStatus' && /connectionmanager/.test(uri)) { r.wifi = wifi; r.wired = { state: 'disconnected' }; }
    else if (method === 'getstatus') r.networkInfo = { signalBars: demo.bars };
    else if (method === 'getinfo') r.wifiInfo = { macAddress: '00:11:22:33:44:55' };
    else if (method === 'findnetworks') { fail = !!demo.wifiOff; r.foundNetworks = nets; }
    else if (method === 'setstate') {   // like the TV: switched off reads as "disconnected", and on takes a while to connect
      demo.wifiOff = p.state !== 'enabled';
      if (demo.wifiOff) wifi.state = 'disconnected'; else setTimeout(function () { wifi.state = 'connected'; }, 1200);
    }
    else if (/wifi\/connect$/.test(uri)) {
      var n = nets.filter(function (x) { return p.profileId ? x.networkInfo.profileId === p.profileId : x.networkInfo.ssid === p.ssid; })[0];
      if (n && !(p.security && /wrong/.test(p.security.simpleSecurity.passKey))) setTimeout(function () { n.networkInfo.profileId = n.networkInfo.profileId || 9; wifi.ssid = n.networkInfo.ssid; }, 500);
    }
    else if (method === 'deleteprofile') { nets.forEach(function (x) { if (x.networkInfo.profileId === p.profileId) delete x.networkInfo.profileId; }); wifi.state = 'disconnected'; wifi.ssid = ''; }
    else if (method === 'setipv4') { wifi.method = p.method; if (p.address) wifi.ipAddress = p.address; }
    else if (method === 'setdns') wifi.dns1 = p.dns[0];
    else if (method === 'getPairedDevices') r.devices = speakers;
    else if (/btaudiosrc\/(dis)?connect$/.test(uri)) speakers.forEach(function (d) { if (d.address === p.address) d.state = method + 'ed'; });
    else if (/videooutput/.test(uri)) r.video = [demo.video];
    else if (method === 'getPanelUsageTime') r.panelUsageTime = 13984;
    else if (method === 'getSystemInfo') { r.modelName = '75NANO913PA'; r.firmwareVersion = '03.40.96'; r.sdkVersion = '6.5.0'; }
    r = JSON.parse(JSON.stringify(r));
    return new Promise(function (ok, no) { setTimeout(function () { if (fail) no(new Error('refused')); else ok(r); }, 15); });
  };
  root.demoListen = function (uri, p, each) {
    demo.calls.push([uri, p]);
    var method = uri.split('/').pop(), timer = 0;
    if (method === 'getForegroundAppInfo' || method === 'getSystemSettings') {
      var tell = function () { each(method === 'getSystemSettings' ? { settings: { pictureMode: S.picture.pictureMode.v }, dimension: { input: demo.fg.split('.').pop(), dynamicRange: demo.range } } : { appId: demo.fg }); };
      (demo.told = demo.told || []).push(tell); setTimeout(tell, 5);
      return function () {};
    }
    function say() {
      each(JSON.parse(JSON.stringify(method === 'getStatus' ? { video: [demo.video] } : method === 'bind' ? { broadcastId: 'demo' } : method === 'getVRRInfo' ? { vrrInfo: { frameRate: demo.fps, vrrType: demo.vrr } } : { audioCodecType: demo.audio })));
      if (method === 'getVRRInfo') timer = setTimeout(say, demo.every);
    }
    if (method !== 'startDiscovery') { demo.open = (demo.open || 0) + 1; timer = setTimeout(say, 10); return function () { clearTimeout(timer); demo.open--; }; }
    var t = setTimeout(function () { each({ device: { name: 'Headphones', address: '00:00:00:00:00:02', type: 'bt_audio' } }); }, 300);
    return function () { clearTimeout(t); demo.calls.push([uri + '#stop', p]); };
  };
})(window);
