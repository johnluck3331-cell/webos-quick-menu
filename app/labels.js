(function (root) {
  var EN = {
    names: {
      picture: 'Picture', tone: 'Tone and color', motion: 'Motion and noise', gaming: 'Gaming', sound: 'Sound', tv: 'TV', menu: 'This menu',
      calibration: 'Calibration', network: 'Network', info: 'Info', openLg: 'Open LG settings', shrink: 'Shrink while adjusting',
      whiteBalanceColorTemperature: 'White point', whiteBalanceMethod: 'White balance', wbPoint: 'Level', wbRed: 'Red', wbGreen: 'Green', wbBlue: 'Blue', wbLuminance: 'Luminance',
      colorManagementColorSystem: 'Color', cmsSaturation: 'Saturation', cmsHue: 'Tint', cmsLuminance: 'Luminance',
      copyAll: 'Copy to all inputs', copyNow: 'Copy', resetPicture: 'Reset this mode', resetNow: 'Reset', cancel: 'Cancel', save: 'Save',
      bluetooth: 'Bluetooth', none: 'None', searching: 'Searching…', connected: 'Connected', saved: 'Saved', joining: 'Connecting…', failed: 'Could not connect',
      wifi: 'Wi-Fi', otherNet: 'Other network', ssid: 'Network name', password: 'Password', join: 'Connect', forget: 'Forget this network',
      online: 'Online', offline: 'Not connected', noInternet: 'No internet', cable: 'Cable', fixed: 'Keep the same address', ip: 'IP address', dns: 'DNS', mac: 'MAC address', wolwowlOnOff: 'Wake from phone or computer',
      resolution: 'Signal', hdmiPort: 'HDMI port', format: 'Format', range: 'Range', variable: 'Variable refresh', usage: 'Panel use', model: 'Model', software: 'Software',
      cleanPixels: 'Pixel cleaning', cleanNow: 'Quick, a few minutes', cleanFull: 'Full, about an hour', restart: 'Restart the TV', restartNow: 'Restart',
       screenOff: 'Screen off',
      pictureMode: 'Picture mode', backlight: 'Backlight', localDimming: 'Local dimming', blackLevel: 'HDMI black level', contrast: 'Contrast', brightness: 'Black level', color: 'Color depth', sharpness: 'Sharpness',
      colorTemperature: 'Color temperature', hdrDynamicToneMapping: 'Tone mapping', energySaving: 'Energy saving', eyeComfortMode: 'Reduce blue light',
      filmMakerMode: 'Filmmaker auto start', peakBrightness: 'Peak brightness', dynamicContrast: 'Dynamic contrast', expressionEnhancer: 'Expression enhancer',
      gamma: 'Gamma', gammaLevel: 'Gamma adjustment', nearBlackDetail: 'Near black detail', colorGamut: 'Color gamut', tint: 'Tint', dynamicColor: 'Dynamic color',
      skinColor: 'Skin tones', grassColor: 'Grass', skyColor: 'Sky', truMotionMode: 'TruMotion', truMotionJudder: 'De-judder', truMotionBlur: 'De-blur',
      motionPro: 'Motion Pro', motionProOLED: 'OLED Motion', realCinema: 'Real Cinema', superResolution: 'Super resolution', noiseReduction: 'Noise reduction',
      mpegNoiseReduction: 'MPEG noise', smoothGradation: 'Smooth gradation', arcPerApp: 'Aspect ratio', justScan: 'Just Scan',
      soundMode: 'Sound mode', soundOutput: 'Output', audioBalance: 'Balance', autoVolume: 'Automatic volume', supportATMOS: 'Dolby Atmos',
      tvSetupConfiguration: 'TV placement', volumeControl: 'Volume step', eArcSupport: 'eARC', soundOutputDigital: 'Digital output', inputAudioFormat: 'Input audio',
      avSync: 'Lip sync', avSyncSpeaker: 'Speaker delay', tvPowerSound: 'Power sound',
      gameOptimization: 'VRR and G-Sync', inputOptimization: 'Input delay', enableALLM: 'Auto low latency', instantGameResponse: 'Instant game response', qmsVrr: 'Quick media switching', enableQFT: 'Quick frame transport',
      freesync: 'FreeSync Premium', gameGenre: 'Game genre', blackStabilizer: 'Black stabilizer', whiteStabilizer: 'White stabilizer', darkMode: 'Dark room mode', fpsCounter: 'FPS counter',
      screenShift: 'Screen move', logoLuminanceAdjust: 'Dim static logos', screenSaverTimer: 'Screen saver after',
      simplinkEnable: 'HDMI-CEC', simplinkAutoPowerOn: 'Power on together', uhdDeepColor: 'HDMI Deep Color',
      sleepTimer: 'Sleep timer', quickStartMode: 'Quick Start+', autoOff15Min: 'Off without signal', standByLight: 'Standby light', lgLogoDisplay: 'LG logo at start',
      pointerSpeed: 'Pointer speed', pointerSize: 'Pointer size', menuTheme: 'Background', menuBrightness: 'Menu brightness', brightnessStep: 'Brightness step', language: 'Language',
      darkAreas: 'Dark areas', light: 'Brightness', delay: 'Input delay', fpsShown: 'FPS counter', tones: 'Tone mapping', lowLatency: 'Low latency'
    },
    help: {
      pictureMode: 'The starting point for everything below.', brightness: 'Too high turns black grey; too low hides shadow detail.',
      localDimming: 'Controls the NanoCell full-array backlight zones to deepen blacks and cut blooming.',
      blackLevel: 'Matches the HDMI signal range (Low for video, High for PC RGB).',
      colorTemperature: 'Negative is warmer, positive is cooler.',
      hdrDynamicToneMapping: 'HGIG leaves it to a calibrated console. On adjusts each scene.', energySaving: 'Dims the screen to save power.',
      filmMakerMode: 'Switches by itself when a film asks for it.', peakBrightness: 'Lets small highlights go brighter than the rest.',
      dynamicContrast: 'Changes contrast scene by scene.', gamma: 'Higher values darken the mid-tones.', colorGamut: 'Auto follows what the device sends.',
      truMotionMode: 'Smooths motion. Off keeps films looking like films.', truMotionJudder: 'Smooths slow pans.', truMotionBlur: 'Clears fast motion.',
      motionPro: 'Clears fast 120 Hz motion with black frame insertion, slightly dimming the image.',
      motionProOLED: 'Clearer motion, but a dimmer picture that can flicker.', realCinema: 'Plays 24 fps films at an even pace.',
      smoothGradation: 'Hides bands in skies and gradients.', justScan: 'Shows every pixel, without cropping the edges.',
      supportATMOS: 'For the TV speakers.', autoVolume: 'Evens out loud and quiet content.', soundOutputDigital: 'What is sent to a soundbar or receiver.',
      inputAudioFormat: 'Bitstream keeps Dolby and Atmos intact.', avSync: 'Allows the delay below.',
      gameOptimization: 'Follows the frame rate of a console or PC, without tearing.', inputOptimization: 'Boost cuts the delay further at 60 Hz.',
      enableALLM: 'Goes to game mode when a game starts.', instantGameResponse: 'Goes to low-latency mode automatically when a console or PC starts a game.',
      qmsVrr: 'Avoids the black screen when the frame rate changes.', enableQFT: 'Sends each frame sooner, for less delay.',
      freesync: 'For AMD graphics.', gameGenre: 'Each genre keeps its own stabilizers.', blackStabilizer: 'Lifts dark areas to show detail.', whiteStabilizer: 'Holds back bright areas to show detail.',
      darkMode: 'Lowers brightness for playing in the dark.', screenShift: 'Moves the image slightly to protect the panel.', logoLuminanceAdjust: 'Protects the panel from logos that never move.',
      simplinkEnable: 'Devices and TV control each other over HDMI.', simplinkAutoPowerOn: 'The TV and its devices turn on together.', uhdDeepColor: 'Needed for 4K HDR and 120 Hz (HDMI 3 & 4). The picture blinks once.',
      quickStartMode: 'Wakes at once and keeps this menu loaded.', autoOff15Min: 'Turns off after 15 minutes without signal.',
      whiteBalanceColorTemperature: 'Warm 2 is closest to what films are made for.', whiteBalanceMethod: 'How many levels, from black to white, can be corrected.', wbPoint: 'The level that the rows below change.',
      colorManagementColorSystem: 'The color that the rows below change.', copyAll: 'Replaces the picture settings of the other inputs.', resetPicture: 'Only this picture mode, on this input.',
      bluetooth: 'Speakers and headphones.', btSearch: 'Put the speaker or headphones in pairing mode.', password: 'At least 8 characters.', forget: 'The TV disconnects and forgets the password.',
      fixed: 'The router cannot give the TV another address.', ip: 'Can be changed while the address is kept.', dns: 'AdGuard also blocks ads and trackers.', wolwowlOnOff: 'Lets other devices turn the TV on.',
      cleanPixels: 'Runs with the TV off. Turning it on stops it.', restart: 'Takes about a minute.', shrink: 'Leaves only the row you change, to see the picture.',
      openLg: 'Updates, accounts and channels.', menuTheme: 'NanoCell Slate avoids backlight haloing on IPS FALD panels.', menuBrightness: 'How bright the white of this menu is.', brightnessStep: 'How far each press moves backlight brightness.'
    },
    // Where the full name does not fit in the quick menu
    short: { colorTemperature: 'Color temp.', wolwowlOnOff: 'Wake from phone', gammaLevel: 'Gamma adjust', filmMakerMode: 'Filmmaker auto', qmsVrr: 'Quick switching', enableQFT: 'Fast frames', freesync: 'FreeSync', simplinkAutoPowerOn: 'Power together', instantGameResponse: 'Instant game', localDimming: 'Local dimming', blackLevel: 'HDMI black' },
    hold: 'Hold OK to add to the quick menu', unhold: 'Hold OK to remove from the quick menu',
    values: {
      off: 'Off', on: 'On', auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High', min: 'Minimum', med: 'Medium', max: 'Maximum', user: 'User', standard: 'Standard', normal: 'Normal',
      light: 'Light', strong: 'Strong', slow: 'Slow', fast: 'Fast', 'very slow': 'Very slow', small: 'Small', large: 'Large', level1: 'Level 1', level2: 'Level 2', original: 'Original',
      native: 'Native', dynamic: 'Dynamic', detail: 'Detail', highlight: 'Brightness', '16x9': '16:9', '4x3': '4:3', '4k': '4K', pcm: 'PCM', passThrough: 'Pass through', bitstream: 'Bitstream',
      topLeft: 'Top left', topRight: 'Top right', bottomLeft: 'Bottom left', bottomRight: 'Bottom right', stand: 'Stand', wall_mount: 'Wall',
      tv_speaker: 'TV speakers', external_arc: 'HDMI ARC', external_optical: 'Optical', bt_soundbar: 'Bluetooth', headphone: 'Headphones', tv_speaker_headphone: 'TV + headphones', tv_speaker_bluetooth: 'TV + Bluetooth'
    },
    // Where a value means something else for one setting
    by: {
      pictureMode: {
        personalized: 'Personalized', vivid: 'Vivid', standard: 'Standard', normal: 'Standard', eco: 'Eco', cinema: 'Cinema', cinemaBright: 'Cinema Home', cinemaHome: 'Cinema Home',
        sports: 'Sports', game: 'Game Optimizer', photo: 'Photo', filmMaker: 'Filmmaker', creator: 'Creator', expert1: 'ISF Bright', expert2: 'ISF Dark'
      },
      soundMode: {
        personalized: 'Personalized', aiSoundPlus: 'AI Sound Pro+', aiSound: 'AI Sound', aiSound_soundbar: 'AI Sound', movie: 'Cinema', news: 'Clear Voice Pro', newsHigh: 'Clear Voice Pro+',
        sports: 'Sports', music: 'Music', game: 'Game Optimizer', dtsVirtualX: 'DTS Virtual:X', custom: 'Custom', customEq: 'Custom EQ'
      },
      gamma: { low: '1.9', medium: '2.2', high1: '2.4', high2: 'BT.1886', mediumHavingLevel: '2.2' },
      truMotionMode: { cinemaClear: 'Cinematic', natural: 'Natural', smooth: 'Smooth', clear: 'Clear' },
      inputOptimization: { auto: 'Standard', on: 'Boost' }, fpsCounter: {},
      gameGenre: { Standard: 'Standard', FPS: 'Shooter', RPG: 'Role-playing', RTS: 'Strategy', Sports: 'Sports', USER: 'User' },
      whiteBalanceColorTemperature: { cool: 'Cool', medium: 'Medium', warm1: 'Warm 1', warm2: 'Warm 2', warm3: 'Warm 3' },
      whiteBalanceMethod: { 2: '2 points', 10: '10 points', 20: '20 points', 22: '22 points', 24: '24 points', '10code': '10 points', '22code': '22 points', '24code': '24 points' },
      wbPoint: { low: 'Dark tones', high: 'Bright tones' }, dns: { auto: 'Router', cloudflare: 'Cloudflare', quad9: 'Quad9', adguard: 'AdGuard', google: 'Google' },
      colorManagementColorSystem: { red: 'Red', green: 'Green', blue: 'Blue', cyan: 'Cyan', magenta: 'Magenta', yellow: 'Yellow' },
      menuTheme: { nano: 'NanoCell Slate', black: 'Pure Black' },
      language: { auto: 'Automatic', en: 'English', pt: 'Português' }
    },
    signal: { sdr: 'SDR', hdr: 'HDR', dolbyHdr: 'Dolby Vision', technicolorHdr: 'HDR' }, home: 'Home', min: ' min'
  };
  var PT = {
    names: {
      picture: 'Imagem', tone: 'Tons e cores', motion: 'Movimento e ruído', gaming: 'Jogos', sound: 'Som', tv: 'TV', menu: 'Este menu',
      calibration: 'Calibração', network: 'Rede', info: 'Informações', openLg: 'Abrir ajustes da LG', shrink: 'Encolher ao ajustar',
      whiteBalanceColorTemperature: 'Ponto branco', whiteBalanceMethod: 'Balanço de branco', wbPoint: 'Nível', wbRed: 'Vermelho', wbGreen: 'Verde', wbBlue: 'Azul', wbLuminance: 'Luminância',
      colorManagementColorSystem: 'Cor', cmsSaturation: 'Saturação', cmsHue: 'Matiz', cmsLuminance: 'Luminância',
      copyAll: 'Copiar para as entradas', copyNow: 'Copiar', resetPicture: 'Restaurar modo', resetNow: 'Restaurar', cancel: 'Cancelar', save: 'Salvar',
      none: 'Nenhum', searching: 'Procurando…', connected: 'Conectado', saved: 'Salva', joining: 'Conectando…', failed: 'Não conectou',
      otherNet: 'Outra rede', ssid: 'Nome da rede', password: 'Senha', join: 'Conectar', forget: 'Esquecer esta rede',
      online: 'Conectado', offline: 'Desconectado', noInternet: 'Sem internet', cable: 'Cabo', fixed: 'Manter o endereço', ip: 'Endereço IP', mac: 'Endereço MAC', wolwowlOnOff: 'Ligar pelo celular ou PC',
      resolution: 'Sinal', hdmiPort: 'Porta HDMI', format: 'Formato', range: 'Faixa', variable: 'Taxa variável', usage: 'Uso do painel', model: 'Modelo', software: 'Software',
      cleanPixels: 'Limpeza de pixels', cleanNow: 'Rápida, alguns minutos', cleanFull: 'Completa, cerca de 1 hora', restart: 'Reiniciar a TV', restartNow: 'Reiniciar',
       screenOff: 'Desligar tela',
      pictureMode: 'Modo de imagem', backlight: 'Luz de fundo', localDimming: 'Escurecimento local', blackLevel: 'Nível de preto HDMI', contrast: 'Contraste', brightness: 'Nível de preto', color: 'Intensidade da cor', sharpness: 'Nitidez',
      colorTemperature: 'Temperatura de cor', hdrDynamicToneMapping: 'Mapeamento de tons', energySaving: 'Economia de energia', eyeComfortMode: 'Reduzir luz azul',
      filmMakerMode: 'Filmmaker automático', peakBrightness: 'Brilho de pico', dynamicContrast: 'Contraste dinâmico', expressionEnhancer: 'Realce de expressão',
      gamma: 'Gama', gammaLevel: 'Ajuste de gama', nearBlackDetail: 'Detalhe nos pretos', colorGamut: 'Gama de cores', tint: 'Matiz', dynamicColor: 'Cor dinâmica',
      skinColor: 'Tons de pele', grassColor: 'Grama', skyColor: 'Céu', superResolution: 'Super resolução', noiseReduction: 'Redução de ruído', mpegNoiseReduction: 'Ruído MPEG', smoothGradation: 'Suavizar degradê',
      arcPerApp: 'Proporção', soundMode: 'Modo de som', soundOutput: 'Saída', audioBalance: 'Balanço', autoVolume: 'Volume automático', tvSetupConfiguration: 'Posição da TV', volumeControl: 'Passo do volume',
      soundOutputDigital: 'Saída digital', inputAudioFormat: 'Áudio da entrada', avSync: 'Sincronia labial', avSyncSpeaker: 'Atraso do som', tvPowerSound: 'Som ao ligar',
      gameOptimization: 'VRR e G-Sync', inputOptimization: 'Atraso de entrada', enableALLM: 'Baixa latência auto', qmsVrr: 'Troca rápida de mídia', enableQFT: 'Quadros rápidos', gameGenre: 'Gênero do jogo',
      blackStabilizer: 'Estabilizar pretos', whiteStabilizer: 'Estabilizar brancos', darkMode: 'Modo sala escura', fpsCounter: 'Contador de FPS',
      screenShift: 'Mover a tela', logoLuminanceAdjust: 'Escurecer logos', screenSaverTimer: 'Proteção de tela em', simplinkAutoPowerOn: 'Ligar junto', sleepTimer: 'Timer',
      autoOff15Min: 'Desligar sem sinal', standByLight: 'Luz de standby', lgLogoDisplay: 'Logo LG ao ligar', pointerSpeed: 'Velocidade do cursor', pointerSize: 'Tamanho do cursor',
      menuTheme: 'Fundo', menuBrightness: 'Brilho do menu', brightnessStep: 'Passo do brilho', language: 'Idioma',
      darkAreas: 'Sombras', light: 'Brilho', delay: 'Latência', fpsShown: 'FPS na tela', tones: 'Tons HDR', lowLatency: 'Baixa latência'
    },
    help: {
      pictureMode: 'O ponto de partida de tudo abaixo.', brightness: 'Alto deixa o preto cinza; baixo esconde detalhes.', colorTemperature: 'Negativo é mais quente, positivo é mais frio.',
      hdrDynamicToneMapping: 'HGIG deixa para o console calibrado. Ligado ajusta cada cena.', energySaving: 'Escurece a tela para economizar.', filmMakerMode: 'Entra sozinho quando o filme pede.',
      peakBrightness: 'Deixa pontos de luz mais brilhantes que o resto.', dynamicContrast: 'Muda o contraste a cada cena.', gamma: 'Valores altos escurecem os meios-tons.', colorGamut: 'Auto segue o que o aparelho envia.',
      truMotionMode: 'Suaviza o movimento. Desligado mantém cara de cinema.', truMotionJudder: 'Suaviza panorâmicas lentas.', truMotionBlur: 'Limpa movimento rápido.',
      motionProOLED: 'Movimento mais nítido, mas imagem mais escura.', realCinema: 'Exibe filmes de 24 fps em ritmo regular.', smoothGradation: 'Esconde faixas em céus e degradês.', justScan: 'Mostra todos os pixels, sem cortar bordas.',
      supportATMOS: 'Para os alto-falantes da TV.', autoVolume: 'Equilibra sons altos e baixos.', soundOutputDigital: 'O que vai para a soundbar ou receiver.',
      inputAudioFormat: 'Bitstream mantém Dolby e Atmos intactos.', avSync: 'Permite o atraso abaixo.', gameOptimization: 'Segue os quadros do jogo, sem cortes na imagem.', inputOptimization: 'Turbo reduz mais o atraso em 60 Hz.',
      enableALLM: 'Entra em modo de jogo quando o jogo começa.', qmsVrr: 'Evita a tela preta quando muda a taxa de quadros.', enableQFT: 'Envia cada quadro antes, com menos atraso.', freesync: 'Para placas AMD.',
      gameGenre: 'Cada gênero guarda seus estabilizadores.', blackStabilizer: 'Clareia áreas escuras para mostrar detalhes.', whiteStabilizer: 'Segura áreas claras para mostrar detalhes.', darkMode: 'Menos brilho para jogar no escuro.',
      screenShift: 'Move a imagem de leve para proteger o painel.', logoLuminanceAdjust: 'Protege o painel de logos parados.', simplinkEnable: 'Aparelhos e TV se controlam pelo HDMI.', simplinkAutoPowerOn: 'A TV e os aparelhos ligam juntos.',
      uhdDeepColor: 'Necessário para 4K HDR e 120 Hz. A imagem pisca uma vez.', quickStartMode: 'Liga na hora e mantém este menu carregado.', autoOff15Min: 'Desliga após 15 minutos sem sinal.',
      whiteBalanceColorTemperature: 'Quente 2 é o mais próximo do cinema.', whiteBalanceMethod: 'Quantos níveis, do preto ao branco, dá para corrigir.', wbPoint: 'O nível que as linhas abaixo mudam.',
      colorManagementColorSystem: 'A cor que as linhas abaixo mudam.', copyAll: 'Substitui a imagem das outras entradas.', resetPicture: 'Só este modo de imagem, nesta entrada.',
      bluetooth: 'Caixas de som e fones.', btSearch: 'Coloque o aparelho em modo de pareamento.', password: 'Pelo menos 8 caracteres.', forget: 'A TV desconecta e esquece a senha.',
      fixed: 'O roteador não pode trocar o endereço da TV.', ip: 'Dá para mudar com o endereço mantido.', dns: 'O AdGuard também bloqueia anúncios e rastreadores.', wolwowlOnOff: 'Deixa outros aparelhos ligarem a TV.',
      cleanPixels: 'Roda com a TV desligada. Ligar a TV interrompe.', restart: 'Leva cerca de um minuto.', shrink: 'Deixa só a linha que você muda, para ver a imagem.',
      openLg: 'Atualizações, contas e canais.', menuBrightness: 'O brilho do branco deste menu.', brightnessStep: 'Quanto cada toque muda o brilho OLED.'
    },
    short: { colorTemperature: 'Temp. de cor', screenShift: 'Mover tela', wolwowlOnOff: 'Ligar pelo celular', gammaLevel: 'Ajuste de gama', eyeComfortMode: 'Menos luz azul', energySaving: 'Economia', hdrDynamicToneMapping: 'Tons HDR', color: 'Intensidade', gameColorDepth: 'Intensidade', filmMakerMode: 'Filmmaker auto', autoVolume: 'Volume auto', inputAudioFormat: 'Áudio HDMI', inputOptimization: 'Latência', enableALLM: 'Baixa latência', darkMode: 'Sala escura', fpsCounter: 'FPS na tela', qmsVrr: 'Troca rápida', freesync: 'FreeSync', dynamicContrast: 'Contraste din.', expressionEnhancer: 'Expressão', superResolution: 'Super resol.', noiseReduction: 'Ruído', smoothGradation: 'Degradê', whiteBalanceMethod: 'Bal. de branco', screenSaverTimer: 'Proteção de tela', pointerSpeed: 'Vel. do cursor', pointerSize: 'Tam. do cursor' },
    hold: 'Segure OK para pôr no menu rápido', unhold: 'Segure OK para tirar do menu rápido',
    values: {
      off: 'Desligado', on: 'Ligado', low: 'Baixo', medium: 'Médio', high: 'Alto', min: 'Mínimo', med: 'Médio', max: 'Máximo', user: 'Usuário', standard: 'Padrão', light: 'Leve', strong: 'Forte',
      slow: 'Lenta', fast: 'Rápida', 'very slow': 'Muito lenta', small: 'Pequeno', large: 'Grande', level1: 'Nível 1', level2: 'Nível 2', native: 'Nativo', dynamic: 'Dinâmico', detail: 'Detalhe', highlight: 'Brilho',
      topLeft: 'Acima, esq.', topRight: 'Acima, dir.', bottomLeft: 'Abaixo, esq.', bottomRight: 'Abaixo, dir.', stand: 'Base', wall_mount: 'Parede',
      tv_speaker: 'TV', external_optical: 'Óptica', headphone: 'Fones', tv_speaker_headphone: 'TV + fones'
    },
    by: {
      pictureMode: { personalized: 'Personalizada', vivid: 'Vivo', standard: 'Padrão', normal: 'Padrão', cinemaBright: 'Cinema em Casa', cinemaHome: 'Cinema em Casa', sports: 'Esportes', game: 'Otimizador de Games', photo: 'Foto', expert1: 'ISF Claro', expert2: 'ISF Escuro' },
      soundMode: { personalized: 'Personalizado', aiSoundPlus: 'Som IA Pro+', aiSound: 'Som IA', aiSound_soundbar: 'Som IA', sports: 'Esportes', music: 'Música', game: 'Otimizador de Games', custom: 'Personalizado' },
      truMotionMode: { cinemaClear: 'Cinemático', smooth: 'Suave', clear: 'Nítido' }, inputOptimization: { auto: 'Padrão', on: 'Turbo' },
      gameGenre: { Standard: 'Padrão', FPS: 'Tiro', Sports: 'Esportes', RTS: 'Estratégia', USER: 'Usuário' }, language: { auto: 'Automático' }, dns: { auto: 'Roteador' }, wbPoint: { low: 'Tons escuros', high: 'Tons claros' },
      whiteBalanceColorTemperature: { cool: 'Frio', medium: 'Médio', warm1: 'Quente 1', warm2: 'Quente 2', warm3: 'Quente 3' },
      whiteBalanceMethod: { 2: '2 pontos', 10: '10 pontos', 22: '22 pontos', '10code': '10 pontos', '22code': '22 pontos' },
      colorManagementColorSystem: { red: 'Vermelho', green: 'Verde', blue: 'Azul', cyan: 'Ciano', magenta: 'Magenta', yellow: 'Amarelo' },
      menuTheme: { nano: 'NanoCell Ardósia', black: 'Preto Puro' }
    },
    signal: {}, home: 'Início'
  };
  var T = EN;
  function pick(group, id) { return (T[group] || {})[id] || EN[group][id]; }
  function spell(id) {
    return String(id).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
  }
  root.Labels = {
    use: function (lang) {
      if (!lang || lang === 'auto') lang = (root.webOSSystem || root.PalmSystem || {}).locale || navigator.language || 'en';   // the TV's own language
      T = String(lang).slice(0, 2).toLowerCase() === 'pt' ? PT : EN;
    },
    name: function (id) {
      if (id === 'backlight' && root.MENU_IS_OLED) return T === PT ? 'Brilho OLED' : 'OLED brightness';
      return pick('names', id) || spell(id);
    },
    short: function (id) { return (T.short || {})[id] || root.Labels.name(id); },
    help: function (id) { return pick('help', id) || ''; },
    hold: function (pinned) { return pinned ? T.unhold : T.hold; },
    signal: function (id) { return EN.signal[id] || ''; },
    home: function () { return T.home; },
    value: function (key, v) {
      var id = String(v);
      if ((key === 'sleepTimer' || key === 'screenSaverTimer') && /^\d+$/.test(id)) return id + EN.min;
      if (key === 'wbPoint' && /^\d/.test(id)) return id + '%';
      if (key === 'pictureMode') {
        // The HDR and Dolby Vision variants share a name: only one family is ever offered at a time.
        var m = /^(dolbyHdr|hdr)([A-Z].*)$/.exec(id);
        if (m) id = m[2].charAt(0).toLowerCase() + m[2].slice(1);
      }
      var own = ((T.by || {})[key] || {})[id] || (EN.by[key] || {})[id];
      return own || pick('values', id) || (/^-?\d/.test(id) ? id : spell(id));
    }
  };
})(window);
