// ============================================================================
// js/ui/idioma.js
// Sistema de internacionalización (i18n) de CalFight:
//   - Español (es) · English (en) · Português BR (pt)
//   - Detección automática del idioma del navegador en la primera visita.
//   - Traducción reversible sin perder el texto original en español.
// ============================================================================
(function () {
  'use strict';

  const KEY = 'cf_lang';
  const LANGS = ['es', 'en', 'pt'];
  const LABELS = { es: 'ES', en: 'EN', pt: 'PT' };
  const NAMES = { es: 'Español', en: 'English', pt: 'Português (BR)' };

  // Diccionario exacto: español -> [English, Português BR]
  const DICT = {
    // ---- Pantalla de inicio (#title) ----
    '▶ JUGAR': ['▶ PLAY', '▶ JOGAR'],
    'JUGAR': ['PLAY', 'JOGAR'],
    'CAMBIAR ESCENA ⟳': ['CHANGE SCENE ⟳', 'MUDAR CENA ⟳'],
    '⚙ AJUSTES': ['⚙ SETTINGS', '⚙ AJUSTES'],
    '♧ AMIGOS': ['♧ FRIENDS', '♧ AMIGOS'],
    '♧ Amigos': ['♧ Friends', '♧ Amigos'],
    'INICIAR SESIÓN': ['SIGN IN', 'ENTRAR'],
    'CREÁ TU CUENTA': ['CREATE ACCOUNT', 'CRIE SUA CONTA'],
    '⛶ Pantalla completa': ['⛶ Fullscreen', '⛶ Tela cheia'],
    'Sobre CalFight': ['About CalFight', 'Sobre CalFight'],
    'Guía': ['Guide', 'Guia'],
    'Privacidad': ['Privacy', 'Privacidade'],
    'Términos': ['Terms', 'Termos'],
    'Contacto': ['Contact', 'Contato'],
    '★ NUEVA EDICIÓN PC (WINDOWS)': ['★ NEW PC EDITION (WINDOWS)', '★ NOVA EDIÇÃO PC (WINDOWS)'],
    'Descargar CalFight para PC': ['Download CalFight for PC', 'Baixar CalFight para PC'],
    'Más FPS · Pantalla completa · Estado en Discord': ['More FPS · Fullscreen · Discord Status', 'Mais FPS · Tela cheia · Status no Discord'],
    '★ YA DISPONIBLE': ['★ AVAILABLE NOW', '★ JÁ DISPONÍVEL'],
    'CALFIGHT · EDICIÓN PC': ['CALFIGHT · PC EDITION', 'CALFIGHT · EDIÇÃO PC'],
    'Juega CalFight como aplicación nativa en Windows sin límites del navegador:': ['Play CalFight as a native Windows app with no browser limits:', 'Jogue CalFight como aplicativo nativo no Windows sem limites do navegador:'],
    'Seguir en Web': ['Stay on Web', 'Continuar na Web'],
    '⬇ IR A DESCARGAS PC': ['⬇ GO TO PC DOWNLOADS', '⬇ IR PARA DOWNLOADS PC'],

    // ---- Modal de Jugar (#tmodal) ----
    'JUGAR SOLO': ['PLAY SOLO', 'JOGAR SOLO'],
    'Peleá contra bots': ['Fight against bots', 'Lute contra bots'],
    'MULTIJUGADOR': ['MULTIPLAYER', 'MULTIJOGADOR'],
    'Sala global, públicas o con amigos': ['Global, public or friend rooms', 'Sala global, públicas ou com amigos'],
    'SALA GLOBAL': ['GLOBAL ROOM', 'SALA GLOBAL'],
    'Entra directo a una partida en línea con gente de todo el mundo': ['Jump straight into an online match with players worldwide', 'Entre direto em uma partida online com jogadores do mundo todo'],
    'SALAS PÚBLICAS': ['PUBLIC ROOMS', 'SALAS PÚBLICAS'],
    'Entrá a una sala con más gente': ['Join a room with other players', 'Entre em uma sala com mais pessoas'],
    'ENTRAR CON CÓDIGO': ['JOIN WITH CODE', 'ENTRAR COM CÓDIGO'],
    'Escribe el código de una sala y mira quién la creó antes de entrar': ['Enter a room code and see who created it before joining', 'Digite o código de uma sala e veja quem a criou antes de entrar'],
    'CREAR SALA': ['CREATE ROOM', 'CRIAR SALA'],
    'Privada con tus amigos o pública para todos': ['Private with friends or public for everyone', 'Privada com amigos ou pública para todos'],
    '← Volver': ['← Back', '← Voltar'],
    '¡JUGAR!': ['PLAY!', 'JOGAR!'],
    'Rivales': ['Opponents', 'Rivais'],
    'Nivel de los bots': ['Bot level', 'Nível dos bots'],
    'Meta de K.O.': ['K.O. Goal', 'Meta de K.O.'],
    'Auto-equilibrio': ['Auto-balance', 'Auto-equilíbrio'],
    'los bots se adaptan a cómo juegues': ['bots adapt to how you play', 'os bots se adaptam ao seu estilo'],
    'Código de la sala': ['Room code', 'Código da sala'],
    'PRIVADA': ['PRIVATE', 'PRIVADA'],
    'Solo entra quien tenga el código o el link. Tú controlas las reglas': ['Only people with the code or link can join. You control the rules', 'Só entra quem tiver o código ou link. Você controla as regras'],
    'PÚBLICA': ['PUBLIC', 'PÚBLICA'],
    'Aparece en Salas públicas para todos. Nadie la controla, ni tú: solo la abres': ['Listed in Public Rooms for everyone. Server-managed room', 'Aparece em Salas públicas para todos. Gerenciada pelo servidor'],
    'CON BOTS': ['WITH BOTS', 'COM BOTS'],
    'Hasta 10 en la sala: los bots llenan los lugares libres y se van cuando entra gente. No suman K.O.': ['Up to 10 players: bots fill empty slots and leave when players join', 'Até 10 na sala: bots preenchem vagas e saem quando entra gente'],
    'SIN BOTS': ['NO BOTS', 'SEM BOTS'],
    'Solo jugadores (máximo 10)': ['Players only (max 10)', 'Somente jogadores (máx. 10)'],
    'BUSCAR': ['SEARCH', 'BUSCAR'],
    'UNIRSE': ['JOIN', 'ENTRAR'],
    'por ejemplo: amigos-k3x9': ['e.g.: friends-k3x9', 'ex.: amigos-k3x9'],
    '¿ABANDONAR?': ['LEAVE MATCH?', 'SAIR DA PARTIDA?'],
    'Cancelar': ['Cancel', 'Cancelar'],
    'Abandonar': ['Leave', 'Sair'],

    // ---- Skin, Ojos Animados y Outfits (#tab-cfg) ----
    'SKINS DEL JUEGO': ['GAME SKINS', 'SKINS DO JOGO'],
    'ORIGINALES': ['ORIGINALS', 'ORIGINAIS'],
    'Aspectos con modelo propio: se ponen sobre cualquier peleador y usan todas sus animaciones. Los demás jugadores también la ven.': ['Custom 3D model skins: wear them on any fighter with all their animations. Other players see them too.', 'Skins com modelo 3D próprio: funcionam em qualquer lutador com todas as animações. Outros jogadores também veem.'],
    'TU SKIN': ['YOUR SKIN', 'SUA SKIN'],
    'SKIN DEL PELEADOR': ['FIGHTER SKIN', 'SKIN DO LUTADOR'],
    'Usuario de Minecraft': ['Minecraft Username', 'Usuário do Minecraft'],
    'Ej: Notch': ['e.g. Notch', 'Ex.: Notch'],
    'Escribe tu nombre de Minecraft (Java) o pega el enlace de tu perfil de NameMC.': ['Type your Minecraft (Java) username or paste your NameMC profile link.', 'Digite seu nome do Minecraft (Java) ou cole o link do seu perfil NameMC.'],
    'Ver en NameMC ↗': ['View on NameMC ↗', 'Ver no NameMC ↗'],
    'Subir PNG': ['Upload PNG', 'Enviar PNG'],
    'Quitar': ['Remove', 'Remover'],
    'La skin se pone sobre el peleador que elijas.': ['The skin applies to whichever fighter you pick.', 'A skin é aplicada em qualquer lutador escolhido.'],
    'Tu nombre en la partida': ['Your in-game name', 'Seu nome na partida'],
    'OJOS ANIMADOS': ['ANIMATED EYES', 'OLHOS ANIMADOS'],
    'SIN OJOS': ['NO EYES', 'SEM OLHOS'],
    'NECESITA TU SKIN': ['NEEDS YOUR SKIN', 'PRECISA DA SUA SKIN'],
    'Elige el tamaño de los ojos de tu skin: Steve tiene ojos de 1 píxel de alto y Alex de 2.': ['Choose your skin eye size: Steve is 1 pixel tall and Alex is 2.', 'Escolha o tamanho dos olhos da sua skin: Steve tem 1 pixel de altura e Alex tem 2.'],
    'Primero pon tu skin (con tu usuario de Minecraft o subiendo el PNG) y luego elige sus ojos.': ['First load your skin (via Minecraft username or PNG upload), then choose its eyes.', 'Primeiro coloque sua skin (por nome do Minecraft ou PNG) e depois escolha os olhos.'],
    'Cejas': ['Eyebrows', 'Sobrancelhas'],
    'Blanco del ojo': ['Eye white', 'Branco do olho'],
    'Pupila': ['Pupil', 'Pupila'],
    'Color del pincel': ['Brush color', 'Cor do pincel'],
    'Goma': ['Eraser', 'Borracha'],
    'Color del párpado (piel)': ['Eyelid color (skin)', 'Cor da pálpebra (pele)'],
    'Altura de los ojos': ['Eye height', 'Altura dos olhos'],
    'Altura de los ojos (': ['Eye height (', 'Altura dos olhos ('],
    '▲ Subir': ['▲ Move Up', '▲ Subir'],
    '▼ Bajar': ['▼ Move Down', '▼ Descer'],
    'Simetría (pinta los dos ojos a la vez)': ['Symmetry (paints both eyes at once)', 'Simetria (pinta os dois olhos juntos)'],
    'Borrar ojos de la textura': ['Erase texture eyes', 'Apagar olhos da textura'],
    'Copiar de la skin': ['Copy from skin', 'Copiar da skin'],
    'Los cuadros marcados son los ojos 3D; el resto pinta la textura de la cara (úsalo para borrar los ojos viejos de tu skin). Al pasar el ratón por aquí, la cámara se acerca a la cara para que veas cómo queda.': ['Marked squares are the 3D eyes; the rest paints the face texture (use it to erase old eyes). Hover here to zoom in on the face.', 'Os quadros marcados são os olhos 3D; o resto pinta a textura do rosto. Passe o mouse aqui para dar zoom no rosto.'],
    'MIS OUTFITS': ['MY OUTFITS', 'MEUS OUTFITS'],
    'Nombre del outfit': ['Outfit name', 'Nome do outfit'],
    'Guardar outfit': ['Save outfit', 'Salvar outfit'],
    'Guarda tu skin actual (con sus ojos) para ponértela con un clic.': ['Save your current skin (with its eyes) to equip in one click.', 'Salve sua skin atual (com os olhos) para equipar com um clique.'],
    'Skin ▸': ['Skin ▸', 'Skin ▸'],
    'Fuerza': ['Power', 'Força'],
    'Velocidad': ['Speed', 'Velocidade'],
    'Alcance': ['Range', 'Alcance'],
    'Defensa': ['Defense', 'Defesa'],
    'Habilidad': ['Skill', 'Habilidade'],
    'Daño': ['Damage', 'Dano'],
    'Enfriamiento': ['Cooldown', 'Recarga'],
    'Ojos copiados de la cara de tu skin.': ['Eyes copied from your skin face.', 'Olhos copiados do rosto da sua skin.'],
    'Lancero': ['Lancer', 'Lanceiro'],
    'Espadachín': ['Swordsman', 'Espadachim'],
    'Peleador': ['Brawler', 'Lutador'],
    'Asesino': ['Assassin', 'Assassino'],
    'Mago': ['Mage', 'Mago'],
    'Tanque': ['Tank', 'Tanque'],
    'Velocista': ['Speedster', 'Velocista'],
    'Tirador': ['Marksman', 'Atirador'],
    'Soporte': ['Support', 'Suporte'],
    'Jefe': ['Boss', 'Chefe'],

    // ---- Clima y Dummies (#dpanel) ----
    'Cambiante': ['Dynamic', 'Variável'],
    'Despejado': ['Clear', 'Limpo'],
    'Nublado': ['Cloudy', 'Nublado'],
    'Tormenta eléctrica': ['Thunderstorm', 'Tempestade elétrica'],
    'Llovizna': ['Drizzle', 'Garoa'],
    'Niebla densa': ['Dense fog', 'Neblina densa'],
    'Viento': ['Windy', 'Vento'],
    'Nieve': ['Snow', 'Neve'],
    'Ventisca': ['Blizzard', 'Nevasca'],
    'Completa': ['Full', 'Completa'],
    'Ligera': ['Light', 'Leve'],
    'Hora': ['Time', 'Hora'],
    'Ciclo de día y noche': ['Day/night cycle', 'Ciclo de dia e noite'],
    '20 minutos': ['20 minutes', '20 minutos'],
    'Dummies de entrenamiento: aparecen adelante tuyo. Si les ganás, reaparecen en el mismo lugar.': ['Training dummies: spawn right in front of you and respawn in place when defeated.', 'Dummies de treino: aparecem na sua frente e renascem no mesmo lugar ao serem derrotados.'],
    'Clima compartido por sala. Los rayos caen sin aviso durante la tormenta y pueden causar daño al aire libre.': ['Room-wide shared weather. Lightning strikes randomly during storms and can deal damage outdoors.', 'Clima compartilhado na sala. Raios caem sem aviso durante tempestades e podem causar dano ao ar livre.'],

    // ---- Controles y descripciones de opciones ----
    'Golpe básico': ['Basic attack (M1)', 'Ataque básico (M1)'],
    'Bloqueo': ['Block', 'Bloqueio'],
    'Esquive / Dash': ['Dodge / Dash', 'Esquiva / Dash'],
    'Salto': ['Jump', 'Pulo'],
    'Habilidad 1': ['Skill 1', 'Habilidade 1'],
    'Habilidad 2': ['Skill 2', 'Habilidade 2'],
    'Habilidad 3': ['Skill 3', 'Habilidade 3'],
    'Habilidad 4': ['Skill 4', 'Habilidade 4'],
    'Despertar / Ulti': ['Awakening / Ult', 'Despertar / Ulti'],
    'Cambiar cámara': ['Toggle camera', 'Mudar câmera'],
    'Silenciar música': ['Mute music', 'Silenciar música'],
    'Esconde todas las barras, botones y textos de la pantalla durante la pelea.': ['Hides all bars, buttons and text on screen during combat.', 'Esconde todas as barras, botões e textos da tela durante a luta.'],
    'Mapa de la ciudad y la costa arriba a la derecha.': ['City and coast minimap at the top-right.', 'Mapa da cidade e da costa no canto superior direito.'],
    'Transiciones y entradas de menú casi instantáneas (para quien se marea o prefiere menos movimiento).': ['Near-instant menu transitions (for reduced motion preference).', 'Transições de menu quase instantâneas (menos movimento).'],
    'Cuadros por segundo arriba a la derecha (también con F2).': ['Frames per second at the top-right (also F2).', 'Quadros por segundo no canto superior direito (também com F2).'],
    'Retrato, nombre, salud y barra de ulti abajo a la izquierda.': ['Portrait, name, health and ult bar at bottom-left.', 'Retrato, nome, vida e barra de ulti no canto inferior esquerdo.'],
    'Casillas 1–4 y Despertar abajo a la derecha.': ['Skill slots 1–4 and Awakening at bottom-right.', 'Habilidades 1–4 e Despertar no canto inferior direito.'],
    'Contador a la izquierda con el daño acumulado y del último ataque.': ['Combo counter on the left with total and last hit damage.', 'Contador à esquerda com dano total e do último golpe.'],
    'Cifras de daño y onomatopeyas al golpear.': ['Floating damage numbers and comic impact words.', 'Números de dano flutuantes e efeitos de quadrinhos.'],
    'Avisos de quién derrotó a quién debajo del minimapa.': ['Shows who K.O.d who below the minimap.', 'Mostra quem nocauteou quem abaixo do minimapa.'],
    'Botones rápidos arriba a la izquierda.': ['Quick buttons at the top-left.', 'Botões rápidos no canto superior esquerdo.'],
    'Barras flotantes encima de cada peleador en la arena.': ['Floating health bars above every fighter in the arena.', 'Barras flutuantes acima de cada lutador na arena.'],
    'Al ir de frente o diagonal corres rápido; de costado o atrás caminas táctico.': ['Move forward/diagonal to sprint; strafe or backpedal to walk.', 'Ande para frente/diagonal para correr; para os lados/trás para caminhar.'],
    'Si los FPS bajan, la resolución interna baja un poco por un rato en vez de trabarse.': ['Temporarily lowers internal resolution if FPS drops to avoid stutter.', 'Reduz temporariamente a resolução interna se o FPS cair para evitar travamentos.'],
    'Trazos negros cel-shaded de estilo manga alrededor de los personajes.': ['Black manga-style cel-shaded outlines around fighters.', 'Contornos pretos estilo mangá ao redor dos personagens.'],
    'Efecto de velocidad en dashes, combos y remates de K.O.': ['Anime speed lines on dashes, combos and K.O. finishers.', 'Linhas de velocidade em dashes, combos e finalizações de K.O.'],
    'Haces de luz dorada estilo Makoto Shinkai entre los edificios.': ['Golden volumetric sunbeams between city buildings.', 'Feixes de luz dourada entre os prédios da cidade.'],
    'Llamas de energía anime y auras vivas al activar el Despertar.': ['Anime energy flames and auras when activating Awakening.', 'Chamas de energia anime e auras ao ativar o Despertar.'],
    'Anillos de polvo en el suelo al hacer esquives y aterrizar de saltos.': ['Ground dust rings when dashing and landing from jumps.', 'Anéis de poeira no chão ao dar dash e aterrissar.'],
    'Sombra suave bajo los pies de cada peleador para asentarlos en el suelo.': ['Soft contact shadow under each fighter’s feet.', 'Sombra suave sob os pés de cada lutador.'],
    'No se ven las cámaras animadas ni las escenas de las habilidades y ultis: ves la acción desde fuera, igual que la ven los demás jugadores.': ['Disables cinematic cameras on skills and ults so you see the action normally.', 'Desativa câmeras cinematográficas em habilidades e ultis.'],
    'Solo números (partidas, tiempo jugado, personaje elegido) con un código al azar: sin tu nombre ni tu IP.': ['Only anonymous counts (matches, time played, fighter picked): no name or IP.', 'Apenas números anônimos (partidas, tempo jogado, lutador): sem nome ou IP.'],

    // ---- Rangos y Vestidor de Perfil ----
    'Bronce': ['Bronze', 'Bronze'],
    'Plata': ['Silver', 'Prata'],
    'Oro': ['Gold', 'Ouro'],
    'Platino': ['Platinum', 'Platina'],
    'Diamante': ['Diamond', 'Diamante'],
    'Maestro': ['Master', 'Mestre'],
    'Leyenda Aurora': ['Aurora Legend', 'Lenda Aurora'],
    'Editar perfil': ['Edit profile', 'Editar perfil'],
    'Volver a la ficha': ['Back to profile', 'Voltar para a ficha'],
    'Vestidor': ['Wardrobe', 'Vestiário'],
    'Fondo': ['Banner', 'Fundo'],
    'Foto': ['Avatar', 'Foto'],
    'Marco': ['Frame', 'Moldura'],
    'Título': ['Title', 'Título'],
    'Color': ['Color', 'Cor'],
    'Insignias': ['Badges', 'Insígnias'],
    'Guardar': ['Save', 'Salvar'],

    // ---- Opciones avanzadas de Gráficos, Controles, HUD y Misc ----
    'Sin límite (lo que dé tu pantalla: 60, 144, 200 Hz...)': ['Unlimited (matches your monitor: 60, 144, 200 Hz...)', 'Sem limite (taxa do monitor: 60, 144, 200 Hz...)'],
    '30 FPS (ahorro de batería)': ['30 FPS (battery saver)', '30 FPS (economia de bateria)'],
    'Ultra (Suaves 2048)': ['Ultra (Soft 2048)', 'Ultra (Suaves 2048)'],
    'Altas (Suaves HD)': ['High (Soft HD)', 'Altas (Suaves HD)'],
    'Medias (Rápidas 1024)': ['Medium (Fast 1024)', 'Médias (Rápidas 1024)'],
    'Desactivadas (+60 FPS extra)': ['Off (+60 extra FPS)', 'Desativadas (+60 FPS extra)'],
    'Anime Vibrante (Auras y destellos)': ['Vibrant Anime (Auras & flashes)', 'Anime Vibrante (Auras e brilhos)'],
    'Sutil (Ligero)': ['Subtle (Light)', 'Sutil (Leve)'],
    'Desactivado (Render directo ultra rápido)': ['Off (Ultra-fast direct render)', 'Desativado (Render direto ultra rápido)'],
    '100% Nativa (Nítida)': ['100% Native (Sharp)', '100% Nativa (Nítida)'],
    '85% Equilibrada': ['85% Balanced', '85% Equilibrada'],
    '75% Rendimiento Competitivo': ['75% Competitive Performance', '75% Desempenho Competitivo'],
    '60% Muy rápida': ['60% Very fast', '60% Muito rápida'],
    '50% Teléfono o PC antigua': ['50% Phone or old PC', '50% Celular ou PC antigo'],
    'Distancia de dibujado': ['Draw distance', 'Distância de renderização'],
    'Máxima (400 m)': ['Max (400 m)', 'Máxima (400 m)'],
    'Lejana (280 m)': ['Far (280 m)', 'Longe (280 m)'],
    'Media (200 m)': ['Medium (200 m)', 'Média (200 m)'],
    'Corta (150 m)': ['Short (150 m)', 'Curta (150 m)'],
    'Muy corta (115 m)': ['Very short (115 m)', 'Muito curta (115 m)'],
    'Partículas y efectos': ['Particles & VFX', 'Partículas e efeitos'],
    'Ultra (más chispas, humo y escombros)': ['Ultra (extra sparks, smoke & debris)', 'Ultra (mais faíscas, fumaça e detritos)'],
    'Altos': ['High', 'Altos'],
    'Medios': ['Medium', 'Médios'],
    'Bajos': ['Low', 'Baixos'],
    'Mínimos': ['Minimal', 'Mínimos'],
    'Esenciales': ['Essential', 'Essenciais'],
    'Resolución dinámica': ['Dynamic resolution', 'Resolução dinâmica'],
    'Contornos de Cómic / Manga': ['Comic / Manga Outlines', 'Contornos de HQ / Mangá'],
    'Líneas de velocidad de anime': ['Anime speed lines', 'Linhas de velocidade anime'],
    'Rayos de Sol Volumétricos (God Rays)': ['Volumetric Sun Rays (God Rays)', 'Raios de Sol Volumétricos (God Rays)'],
    'Auras de Despertar (Awakening FX)': ['Awakening Auras (Awakening FX)', 'Auras de Despertar (Awakening FX)'],
    'Polvo y Viento Anime (Dashes y Caídas)': ['Anime Dust & Wind (Dashes & Landings)', 'Poeira e Vento Anime (Dashes e Quedas)'],
    'Sombras de Contacto Suave (Ground AO)': ['Soft Contact Shadows (Ground AO)', 'Sombras de Contato Suave (Ground AO)'],
    'Restablecer gráficos recomendados': ['Reset recommended graphics', 'Redefinir gráficos recomendados'],
    'CÁMARA Y CONTROLES ESTILO ROBLOX': ['CAMERA & ROBLOX-STYLE CONTROLS', 'CÂMERA E CONTROLES ESTILO ROBLOX'],
    'Sensibilidad de cámara': ['Camera sensitivity', 'Sensibilidade da câmera'],
    'Auto-Run al avanzar (estilo Battlegrounds)': ['Auto-Run forward (Battlegrounds style)', 'Auto-Run ao avançar (estilo Battlegrounds)'],
    'Hacé clic en una acción y presioná la nueva tecla que quieras usar (Esc para cancelar).': ['Click an action and press the new key you want to bind (Esc to cancel).', 'Clique em uma ação e pressione a nova tecla desejada (Esc para cancelar).'],
    'Zoom del minimapa': ['Minimap zoom', 'Zoom do minimapa'],
    '🐋 Evento marino: ¡Salto de Ballena!': ['🐋 Ocean event: Whale Jump!', '🐋 Evento marinho: Salto da Baleia!'],
    'Tiburones en mar profundo': ['Deep-sea sharks', 'Tubarões em mar profundo'],
    'Evento de ballena saltando en el mar': ['Ocean whale jump event', 'Evento de baleia saltando no mar'],

    // ---- Cuentas, Login, Registro, Cosméticos y Emotes ----
    'Iniciar sesión': ['Sign in', 'Entrar'],
    'Crear cuenta': ['Create account', 'Criar conta'],
    'Correo': ['Email', 'E-mail'],
    'Contraseña': ['Password', 'Senha'],
    'Recordarme': ['Remember me', 'Lembrar de mim'],
    'Entrar': ['Sign in', 'Entrar'],
    'Bajas': ['K.O.s', 'Abates'],
    'Muertes': ['Deaths', 'Mortes'],
    'Favorito': ['Main', 'Favorito'],
    'Partidas': ['Matches', 'Partidas'],
    'Racha': ['Streak', 'Sequência'],
    'Guardar cambios': ['Save changes', 'Salvar alterações'],
    'Cosméticos': ['Cosmetics', 'Cosméticos'],
    'Equipar': ['Equip', 'Equipar'],
    'Equipado': ['Equipped', 'Equipado'],
    'Bloqueado': ['Locked', 'Bloqueado'],
    'Rueda de emotes': ['Emote wheel', 'Roda de emotes'],

    // ---- Selector de personajes (#menu) ----
    'AGENTES': ['FIGHTERS', 'AGENTES'],
    'SKIN': ['SKIN', 'SKIN'],
    'INVITAR ▸': ['INVITE ▸', 'CONVIDAR ▸'],
    '👤 CUENTA': ['👤 ACCOUNT', '👤 CONTA'],
    '↻ Arrastra 360°': ['↻ Drag 360°', '↻ Arraste 360°'],
    '✨ Pose': ['✨ Pose', '✨ Pose'],
    'Base': ['Base', 'Base'],
    'Habilidades': ['Skills', 'Habilidades'],
    'Skin': ['Skin', 'Skin'],
    'TODOS': ['ALL', 'TODOS'],
    'RANGO S': ['S RANK', 'RANK S'],
    'RANGO A': ['A RANK', 'RANK A'],
    'Ver Ficha ▸': ['View Profile ▸', 'Ver Ficha ▸'],
    'PERFIL DE COMBATE': ['COMBAT PROFILE', 'PERFIL DE COMBATE'],
    'ATRIBUTOS BASE': ['BASE ATTRIBUTES', 'ATRIBUTOS BASE'],
    'ESCALA 1–5': ['SCALE 1–5', 'ESCALA 1–5'],
    'Pon la skin de tu cuenta de Minecraft o sube un PNG.': ['Use your Minecraft account skin or upload a PNG.', 'Use a skin da sua conta Minecraft ou envie um PNG.'],
    'PELEAR ▸': ['FIGHT ▸', 'LUTAR ▸'],
    'PELEAR': ['FIGHT', 'LUTAR'],

    // ---- Pausa y Opciones (#pause) ----
    'PAUSA': ['PAUSE', 'PAUSA'],
    'Reanudar': ['Resume', 'Retomar'],
    'Opciones': ['Options', 'Opções'],
    'Menú': ['Menu', 'Menu'],
    'OPCIONES': ['OPTIONS', 'OPÇÕES'],
    'Sonido': ['Sound', 'Som'],
    'Gráficos': ['Graphics', 'Gráficos'],
    'Controles': ['Controls', 'Controles'],
    'Pantalla': ['Display', 'Tela'],
    'Misceláneos': ['Misc', 'Diversos'],
    'Volver': ['Back', 'Voltar'],
    'SONIDOS': ['SOUNDS', 'SONS'],
    'Volumen general': ['Master volume', 'Volume geral'],
    'Todos los sonidos del juego.': ['All game audio.', 'Todos os sons do jogo.'],
    'Ambiente': ['Ambience', 'Ambiente'],
    'Lluvia, mar, viento, pájaros y sonidos de los locales.': ['Rain, ocean, wind, birds and city ambience.', 'Chuva, mar, vento, pássaros e sons da cidade.'],
    'Sonidos del juego': ['Game SFX', 'Efeitos do jogo'],
    'Golpes, combos, habilidades y otros efectos.': ['Hits, combos, skills and combat SFX.', 'Golpes, combos, habilidades e outros efeitos.'],
    'Música': ['Music', 'Música'],
    'La música del menú y de las peleas (la tecla M la silencia).': ['Menu and battle music (press M to mute).', 'Música do menu e das lutas (tecla M silencia).'],
    'Música de emotes': ['Emote music', 'Música de emotes'],
    'Las canciones de los emotes (la tuya y la de quienes están cerca). Va aparte de la música del juego: la tecla M no la silencia.': ['Emote songs (yours and nearby players). Separate from game music.', 'Músicas dos emotes (suas e de quem está perto). Separada da música do jogo.'],
    'Voces': ['Voices', 'Vozes'],
    'Las voces de los personajes. La música baja mientras hablan.': ['Character voices. Music ducks while they speak.', 'Vozes dos personagens. A música abaixa enquanto falam.'],
    'Interfaz': ['UI', 'Interface'],
    'Clics, ventanas, transiciones y sonidos de los menús.': ['Clicks, modals, transitions and menu SFX.', 'Cliques, janelas, transições e sons dos menus.'],
    'Música activada': ['Music ON', 'Música ativada'],
    'Música silenciada': ['Music OFF', 'Música silenciada'],
    'Música de emotes activada': ['Emote music ON', 'Música de emotes ativada'],
    'Música de emotes silenciada': ['Emote music OFF', 'Música de emotes silenciada'],
    'Restablecer volúmenes': ['Reset volumes', 'Redefinir volumes'],
    'AJUSTES GRÁFICOS': ['GRAPHICS SETTINGS', 'AJUSTES GRÁFICOS'],
    'Preajuste general': ['Overall preset', 'Predefinição geral'],
    'Auto (detecta tu equipo y se adapta)': ['Auto (detects your device and adapts)', 'Auto (detecta seu dispositivo e se adapta)'],
    'Competitivo (Máx. FPS: 100% nítido, sin bloom ni sombras)': ['Competitive (Max FPS: 100% sharp, no bloom or shadows)', 'Competitivo (Máx. FPS: 100% nítido, sem bloom ou sombras)'],
    'Ultra (PC potente: sombras 1536, nitidez retina, más efectos)': ['Ultra (High-end PC: 1536 shadows, crisp retina, extra FX)', 'Ultra (PC potente: sombras 1536, nitidez retina, mais efeitos)'],
    'Alta (Estilo Anime Completo)': ['High (Full Anime Style)', 'Alta (Estilo Anime Completo)'],
    'Media (Equilibrada)': ['Medium (Balanced)', 'Média (Equilibrada)'],
    'Baja (Rápida, sin sombras)': ['Low (Fast, no shadows)', 'Baixa (Rápida, sem sombras)'],
    'Mínima (PC lenta o teléfono)': ['Minimum (Low-end PC or phone)', 'Mínima (PC fraco ou celular)'],
    'Ultra baja (PC muy vieja o teléfono básico)': ['Ultra low (Very old PC or basic phone)', 'Ultra baixa (PC antigo ou celular básico)'],
    'Personalizada': ['Custom', 'Personalizada'],
    'Estilo Visual (Gráficos)': ['Visual Style (Graphics)', 'Estilo Visual (Gráficos)'],
    'Zenless Urbano (Estilo Nuevo)': ['Urban Zenless (New Style)', 'Zenless Urbano (Estilo Novo)'],
    'Bloque Clásico (Original)': ['Classic Block (Original)', 'Bloco Clássico (Original)'],
    'Colores anime (viveza)': ['Anime colors (vibrance)', 'Cores anime (vivacidade)'],
    'Límite de FPS / Tasa de refresco': ['FPS Limit / Refresh rate', 'Limite de FPS / Taxa de atualização'],
    'Sombras en tiempo real': ['Real-time shadows', 'Sombras em tempo real'],
    'Brillo y Posprocesado Anime (Bloom)': ['Anime Glow & Post-processing (Bloom)', 'Brilho e Pós-processamento Anime (Bloom)'],
    'Escala de renderizado (Resolución interna)': ['Render scale (Internal resolution)', 'Escala de renderização (Resolução interna)'],
    'Restablecer controles originales': ['Reset default controls', 'Redefinir controles padrão'],
    'ELEMENTOS EN PANTALLA (HUD)': ['HUD DISPLAY ELEMENTS', 'ELEMENTOS NA TELA (HUD)'],
    'Ocultar toda la interfaz (Modo limpio / Cine)': ['Hide entire UI (Clean / Cinema mode)', 'Ocultar toda a interface (Modo limpo / Cinema)'],
    'Mostrar Minimapa': ['Show Minimap', 'Mostrar Minimapa'],
    'Reducir animaciones': ['Reduce animations', 'Reduzir animações'],
    'Mostrar contador de FPS': ['Show FPS counter', 'Mostrar contador de FPS'],
    'Mostrar barra de vida y despertar': ['Show health & awakening bar', 'Mostrar barra de vida e despertar'],
    'Mostrar barra de habilidades': ['Show skill bar', 'Mostrar barra de habilidades'],
    'Mostrar contador de golpes y daño': ['Show combo & damage counter', 'Mostrar contador de golpes e dano'],
    'Mostrar números de daño flotantes y efectos cómic': ['Show floating damage & comic FX', 'Mostrar números de dano e efeitos HQ'],
    'Mostrar registro de K.O. (Kills)': ['Show K.O. kill feed', 'Mostrar registro de K.O. (Abates)'],
    'Mostrar barra superior (Guía, Amigos, Personaje, Clima)': ['Show top bar (Guide, Friends, Weather)', 'Mostrar barra superior (Guia, Amigos, Clima)'],
    'Mostrar nombres y vida sobre los rivales': ['Show opponent names & health bars', 'Mostrar nomes e vida sobre os rivais'],
    'Mostrar todos los elementos': ['Show all elements', 'Mostrar todos os elementos'],
    'PARTIDA Y EVENTOS MARINOS': ['MATCH & LANGUAGE', 'PARTIDA E IDIOMA'],
    'Idioma / Language': ['Language / Idioma', 'Idioma / Language'],
    'Cambia el idioma de los menús, opciones y notificaciones.': ['Changes the language of menus, options and notifications.', 'Altera o idioma dos menus, opções e notificações.'],
    'Desactivar cinemáticas': ['Disable cinematics', 'Desativar cinemáticas'],
    'Enviar estadísticas anónimas': ['Send anonymous stats', 'Enviar estatísticas anônimas'],

    // ---- HUD, Guía y Panel ----
    'IA nivel': ['AI level', 'IA nível'],
    'MAPA': ['MAP', 'MAPA'],
    'GOLPES': ['HITS', 'GOLPES'],
    'Despertar': ['Awakening', 'Despertar'],
    'AIRE': ['AIR', 'AR'],
    'GUÍA DE COMBATE': ['COMBAT GUIDE', 'GUIA DE COMBATE'],
    'Combate básico': ['Basic combat', 'Combate básico'],
    '← Personajes': ['← Fighters', '← Personagens'],
    'PANEL': ['PANEL', 'PAINEL'],
    'Dummy quieto': ['Idle dummy', 'Dummy parado'],
    'Dummy que pega': ['Attacking dummy', 'Dummy atacante'],
    'Dummy que bloquea': ['Blocking dummy', 'Dummy defendendo'],
    'Borrar dummies': ['Clear dummies', 'Remover dummies'],
    'Cerrar (H)': ['Close (H)', 'Fechar (H)'],
    'CIUDAD · AMBIENTE': ['CITY · WEATHER', 'CIDADE · CLIMA'],
    'Ambiente de la partida': ['Match weather', 'Clima da partida'],
    'Amanecer': ['Dawn', 'Amanhecer'],
    'Día': ['Day', 'Dia'],
    'Atardecer': ['Sunset', 'Entardecer'],
    'Noche': ['Night', 'Noite'],
    'Clima': ['Weather', 'Clima'],
    'Lluvia': ['Rain', 'Chuva'],
    'Neblina': ['Fog', 'Neblina'],
    'Sonido ambiental': ['Ambient sound', 'Som ambiente'],

    // ---- Cuentas, Perfil, Misiones, Amigos y Notificaciones ----
    'MISIONES DIARIAS': ['DAILY MISSIONS', 'MISSÕES DIÁRIAS'],
    'RECLAMAR': ['CLAIM', 'RESGATAR'],
    '✓ Hecha': ['✓ Done', '✓ Feita'],
    '☁ Sincronizado': ['☁ Synced', '☁ Sincronizado'],
    '☁ Guardado local': ['☁ Local save', '☁ Salvo local'],
    'PERSONALIZAR FICHA': ['CUSTOMIZE PROFILE', 'PERSONALIZAR FICHA'],
    'Cerrar sesión': ['Sign out', 'Sair da conta'],
    'Amigos': ['Friends', 'Amigos'],
    'TU GENTE, TU PARTIDA': ['YOUR SQUAD, YOUR MATCH', 'SUA GALERA, SUA PARTIDA'],
    'AMIGOS': ['FRIENDS', 'AMIGOS'],
    'TU CÓDIGO': ['YOUR CODE', 'SEU CÓDIGO'],
    'Copiar': ['Copy', 'Copiar'],
    'Añadir por @usuario o código': ['Add by @username or code', 'Adicionar por @usuário ou código'],
    '@nombre o código': ['@username or code', '@nome ou código'],
    'TU LISTA': ['YOUR LIST', 'SUA LISTA'],
    'Bloqueados': ['Blocked', 'Bloqueados'],
    'Buscar por nombre…': ['Search by name…', 'Buscar por nome…'],
    'Elegí un amigo para conversar': ['Pick a friend to chat', 'Escolha um amigo para conversar'],
    'Escribí un mensaje…': ['Type a message…', 'Escreva uma mensagem…'],
    'Enviar ↗': ['Send ↗', 'Enviar ↗'],
    'Solo entre amigos · Enter envía en PC': ['Friends only · Enter sends on PC', 'Apenas entre amigos · Enter envia no PC'],
    '📨 Invitar a sala': ['📨 Invite to room', '📨 Convidar para sala'],
    'Ver perfil': ['View profile', 'Ver perfil'],
    'Bloquear': ['Block', 'Bloquear'],
    '⚔️ INVITACIÓN A SALA': ['⚔️ ROOM INVITE', '⚔️ CONVITE PARA SALA'],
    '▶ UNIRSE A LA SALA': ['▶ JOIN ROOM', '▶ ENTRAR NA SALA'],
    'CONECTANDO…': ['CONNECTING…', 'CONECTANDO…'],
    'SALA LLENA': ['ROOM FULL', 'SALA CHEIA'],
    'REINTENTAR': ['RETRY', 'TENTAR NOVAMENTE'],
    'RESPONDER': ['REPLY', 'RESPONDER'],
    'CHAT': ['CHAT', 'CHAT'],
    '✓ ACEPTAR': ['✓ ACCEPT', '✓ ACEITAR'],
    'VER': ['VIEW', 'VER'],
    '👋 SOLICITUD DE AMISTAD': ['👋 FRIEND REQUEST', '👋 PEDIDO DE AMIZADE'],
    'Solicitudes': ['Requests', 'Pedidos'],
    'Enviadas': ['Sent', 'Enviados'],
    'Aceptar': ['Accept', 'Aceitar'],
    'Rechazar': ['Decline', 'Recusar'],
    'Perfil': ['Profile', 'Perfil'],
    '🟢 En línea': ['🟢 Online', '🟢 Online'],
    'Abrir chat': ['Open chat', 'Abrir chat'],
    'Emotes': ['Emotes', 'Emotes'],
    'Jugadores': ['Players', 'Jogadores'],
    'Ajustar botones': ['Adjust buttons', 'Ajustar botões'],
    'Restablecer': ['Reset', 'Redefinir'],
  };

  // Índice insensible a mayúsculas/minúsculas para que "Buscar" y "BUSCAR" siempre traduzcan
  const DICT_LOW = {};
  for (const k in DICT) DICT_LOW[k.toLowerCase()] = DICT[k];

  // Patrones dinámicos con variables (números, nombres, códigos)
  const PATTERNS = [
    [/^(\d+)\s+AGENTES$/i, (m, l) => l === 'en' ? `${m[1]} FIGHTERS` : `${m[1]} AGENTES`],
    [/^Nivel\s+(\d+)$/i, (m, l) => l === 'en' ? `Level ${m[1]}` : `Nível ${m[1]}`],
    [/^Fila\s+(\d+)$/i, (m, l) => l === 'en' ? `Row ${m[1]}` : `Linha ${m[1]}`],
    [/^Contra Bots\s*·\s*(\d+)\s+rivales\s*·\s*Meta\s+(\d+)\s+K\.O\.$/i, (m, l) => l === 'en' ? `Vs Bots · ${m[1]} rivals · Goal ${m[2]} K.O.` : `Contra Bots · ${m[1]} rivais · Meta ${m[2]} K.O.`],
    [/^Con Amigos\s*·\s*Sala\s*«(.+)»$/i, (m, l) => l === 'en' ? `With Friends · Room «${m[1]}»` : `Com Amigos · Sala «${m[1]}»`],
    [/^Hace\s+(\d+)m$/i, (m, l) => l === 'en' ? `${m[1]}m ago` : `Há ${m[1]}m`],
    [/^Hace\s+(\d+)h$/i, (m, l) => l === 'en' ? `${m[1]}h ago` : `Há ${m[1]}h`],
    [/^⚔️\s*INVITACIÓN DE\s+(.+)$/i, (m, l) => l === 'en' ? `⚔️ INVITE FROM ${m[1]}` : `⚔️ CONVITE DE ${m[1]}`],
    [/^Te invitó a jugar en la sala\s+(.+)$/i, (m, l) => l === 'en' ? `Invited you to play in room ${m[1]}` : `Convidou você para jogar na sala ${m[1]}`],
    [/^(.+)\s+quiere ser tu amigo\.?$/i, (m, l) => l === 'en' ? `${m[1]} wants to be your friend.` : `${m[1]} quer ser seu amigo.`],
    [/^(\d+)\s+lista(s)?$/i, (m, l) => l === 'en' ? `${m[1]} ready` : `${m[1]} pronta${m[1] === '1' ? '' : 's'}`],
    [/^(\d+)\s+DAÑO$/i, (m, l) => l === 'en' ? `${m[1]} DMG` : `${m[1]} DANO`],
    [/^Código:\s*(.+)$/i, (m, l) => l === 'en' ? `Code: ${m[1]}` : `Código: ${m[1]}`],
    [/^Altura de los ojos\s*\((.+)\)$/i, (m, l) => l === 'en' ? `Eye height (${tr(m[1], l)})` : `Altura dos olhos (${tr(m[1], l)})`],
  ];

  function detectLang() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && LANGS.includes(saved)) return saved;
    } catch (e) {}
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'es']);
    for (const raw of list) {
      const c = String(raw || '').toLowerCase().slice(0, 2);
      if (c === 'en') return 'en';
      if (c === 'pt') return 'pt';
      if (c === 'es') return 'es';
    }
    return 'es';
  }

  let current = detectLang();
  const listeners = new Set();

  function tr(text, lang = current) {
    if (!text || lang === 'es') return text;
    const trimmed = text.trim();
    if (!trimmed) return text;
    const idx = lang === 'en' ? 0 : 1;
    const hit = DICT[trimmed] || DICT_LOW[trimmed.toLowerCase()];
    let out = hit ? hit[idx] : null;
    if (!out) {
      for (const [re, fn] of PATTERNS) {
        const m = re.exec(trimmed);
        if (m) { out = fn(m, lang); break; }
      }
    }
    if (!out) return text;
    const lead = text.slice(0, text.indexOf(trimmed));
    const tail = text.slice(text.indexOf(trimmed) + trimmed.length);
    return lead + out + tail;
  }

  // Zonas seguras de UI a traducir (nunca toca scripts, canvas ni contadores FPS)
  const ROOTS = ['#title', '#tmodal', '#leavedlg', '#menu', '#pause', '#dpanel', '#book', '#over', '#acctdlg', '#socialdlg', '#cf-notif-stack', '#touch-drawer', '#friendsbtn', '#hud', '#emw', '#cosdlg', '#roomboard'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'SVG']);

  function translateNode(root) {
    if (!root) return;
    if (root.nodeType === 1) {
      const tag = root.tagName;
      if (SKIP_TAGS.has(tag)) return;
      if (root.id === 'fps' || root.id === 'netdbg' || root.id === 'feed' || root.id === 'dm-messages') {
        // En dm-messages solo traducimos tarjetas de invitación
        if (root.id === 'dm-messages') {
          root.querySelectorAll('.dm-invite-card').forEach(translateNode);
        }
        return;
      }
      for (const attr of ['placeholder', 'title', 'aria-label']) {
        const val = root.getAttribute && root.getAttribute(attr);
        if (!val) continue;
        const k = '_cfEs_' + attr;
        if (root[k] === undefined) root[k] = val;
        else if (current === 'es') { if (val !== root[k]) root.setAttribute(attr, root[k]); continue; }
        const next = tr(root[k]);
        if (next !== val) root.setAttribute(attr, next);
      }
    }
    for (let ch = root.firstChild; ch; ch = ch.nextSibling) {
      if (ch.nodeType === 3) {
        const raw = ch.nodeValue;
        if (!raw || !raw.trim()) continue;
        // Si el texto fue actualizado por código JS desde la última vez, actualizamos la base española
        if (ch._cfEs === undefined || (ch._cfLast !== undefined && raw !== ch._cfLast)) {
          ch._cfEs = raw;
        }
        const next = tr(ch._cfEs);
        if (next !== raw) ch.nodeValue = next;
        ch._cfLast = ch.nodeValue;
      } else if (ch.nodeType === 1) {
        translateNode(ch);
      }
    }
  }

  let applyQueued = false;
  function applyAll() {
    applyQueued = false;
    document.documentElement.lang = current === 'pt' ? 'pt-BR' : current;
    for (const sel of ROOTS) {
      const el = document.querySelector(sel);
      if (el) translateNode(el);
    }
    syncControls();
  }

  function scheduleApply() {
    if (applyQueued) return;
    applyQueued = true;
    requestAnimationFrame(applyAll);
  }

  function syncControls() {
    const sel = document.getElementById('opt-lang');
    if (sel && sel.value !== current) sel.value = current;
    const btn = document.getElementById('cf-lang-btn');
    if (btn) {
      btn.textContent = '🌐 ' + LABELS[current];
      btn.title = 'Idioma: ' + NAMES[current];
    }
  }

  function setLang(lang) {
    if (!LANGS.includes(lang)) return current;
    current = lang;
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    applyAll();
    for (const fn of listeners) try { fn(lang); } catch (e) {}
    return current;
  }

  function cycleLang() {
    const i = (LANGS.indexOf(current) + 1) % LANGS.length;
    return setLang(LANGS[i]);
  }

  function mountUI() {
    const sel = document.getElementById('opt-lang');
    if (sel && !sel._cfWired) {
      sel._cfWired = true;
      sel.value = current;
      sel.addEventListener('change', () => setLang(sel.value));
    }
    const btn = document.getElementById('cf-lang-btn');
    if (btn && !btn._cfWired) {
      btn._cfWired = true;
      btn.addEventListener('click', () => cycleLang());
    }
    syncControls();
    if (current !== 'es') applyAll();

    // Observa diálogos que se crean o re-renderizan dinámicamente (cuentas, amigos, notificaciones, modales)
    if (!window._cfI18nObs && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(muts => {
        if (current === 'es') return;
        for (const m of muts) {
          const t = m.target;
          if (!t || t.nodeType !== 1) continue;
          if (t.id === 'fps' || t.id === 'netdbg' || t.id === 'combon' || t.id === 'hptxt' || t.id === 'ulttxt') continue;
          if (t.closest && t.closest('#acctdlg,#socialdlg,#cf-notif-stack,#tmodal,#pause,#menu,#dpanel,#book,#touch-drawer,#emw,#cosdlg,#roomboard')) {
            scheduleApply();
            return;
          }
          for (const n of m.addedNodes) {
            if (n.nodeType === 1 && /^(acctdlg|socialdlg|cf-notif-stack|touch-drawer|friendsbtn|emw|cosdlg|roomboard)$/.test(n.id || '')) {
              scheduleApply();
              return;
            }
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
      window._cfI18nObs = obs;
    }
  }

  window.CF_I18N = {
    get lang() { return current; },
    langs: LANGS,
    names: NAMES,
    set: setLang,
    cycle: cycleLang,
    tr,
    apply: applyAll,
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI, { once: true });
  else mountUI();
})();
