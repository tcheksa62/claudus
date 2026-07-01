let socket;
let currentScreen = 'menu';
let typoInstance = null; // Instance Typo.js pour validation

let gameState = {
    mode: null,
    word: null,
    wordLength: 0,
    firstLetter: '',
    guesses: [],
    maxGuesses: 6,
    pseudo: '',
    sessionId: null,
    players: [],
    correctLetters: [],
    currentInput: '',
    cursorPos: 1,
    letterStatus: {},
    gameStarted: false,
    soloScore: 0,
    soloWordLength: 6,
    wordHistory: [] // Historique des mots complétés en multijoueur
};

<<<<<<< Updated upstream
// Initialiser Typo.js avec le dictionnaire français
async function initTypo() {
    if (typoInstance) return;

    try {
        console.log('Initialisation de Typo.js...');
        typoInstance = new Typo('fr_FR', false, false, {
            dictionaryPath: '/dictionaries',
            asyncLoad: true
        });

        // Attendre que les dictionnaires soient chargés
        await new Promise((resolve) => {
            const checkLoaded = setInterval(() => {
                if (typoInstance && typoInstance.dictionary) {
                    clearInterval(checkLoaded);
                    console.log('Typo.js initialisé avec le dictionnaire français');
                    resolve();
                }
            }, 100);
        });
    } catch (error) {
        console.error('Erreur lors de l\'initialisation de Typo.js:', error);
        // En cas d'erreur, on crée une instance permissive
        typoInstance = { check: () => true };
    }
}

// Normaliser un mot en retirant les accents
function removeAccents(str) {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Générer des variations avec accents français
function generateAccentVariations(word) {
    const variations = new Set();
    variations.add(word); // Mot original

    const accentMap = {
        'e': ['é', 'è', 'ê', 'ë'],
        'a': ['à', 'â', 'ä'],
        'i': ['î', 'ï'],
        'o': ['ô'],
        'u': ['ù', 'û', 'ü'],
        'c': ['ç']
    };

    // Générer des variations en remplaçant un caractère à la fois
    for (let i = 0; i < word.length; i++) {
        const char = word[i];
        if (accentMap[char]) {
            for (const accentedChar of accentMap[char]) {
                const variation = word.substring(0, i) + accentedChar + word.substring(i + 1);
                variations.add(variation);

                // Pour 'e', essayer aussi des variations multi-accents (pour des mots comme "événement")
                if (char === 'e') {
                    for (let j = i + 1; j < word.length; j++) {
                        if (word[j] === 'e') {
                            for (const secondAccent of accentMap['e']) {
                                const doubleVariation = variation.substring(0, j) + secondAccent + variation.substring(j + 1);
                                variations.add(doubleVariation);
                            }
                        }
                    }
                }
            }
        }
    }

    return Array.from(variations);
}

// Valider un mot avec Typo.js
function isValidWord(word) {
    if (!typoInstance || !typoInstance.check) {
        console.warn('Typo.js non initialisé, validation ignorée');
        return true;
    }

    const normalizedWord = word.toLowerCase();
    const normalizedWordNoAccent = removeAccents(normalizedWord);

    // Essayer d'abord avec la version originale et sans accents
    if (typoInstance.check(normalizedWord) || typoInstance.check(normalizedWordNoAccent)) {
        console.log(`Validation de "${word}": VALIDE`);
        return true;
    }

    // Générer et tester des variations avec accents français
    const variations = generateAccentVariations(normalizedWordNoAccent);
    for (const variation of variations) {
        if (typoInstance.check(variation)) {
            console.log(`Validation de "${word}": VALIDE (correspond à: ${variation})`);
            return true;
        }
    }

    console.log(`Validation de "${word}": INVALIDE`);
    return false;
=======
function getClientId() {
    let clientId = localStorage.getItem('claudus_client_id');
    if (!clientId) {
        clientId = crypto.randomUUID();
        localStorage.setItem('claudus_client_id', clientId);
    }
    return clientId;
}

function formatTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return minutes > 0
        ? `${minutes}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`
        : `${seconds}.${centiseconds.toString().padStart(2, '0')}s`;
>>>>>>> Stashed changes
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
    currentScreen = screenId;
}

function showMenu() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    clearSessionFromLocalStorage();
    resetGameState();

    // Clear URL parameters (remove ?session=XXXXX from URL)
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, document.title, url.pathname);

    showScreen('menu-screen');
}

function updateWordCountDisplay(value) {
    document.getElementById('word-count-display').textContent = value;
}

function adjustWordCount(delta) {
    const input = document.getElementById('mp-word-count');
    const display = document.getElementById('word-count-display');
    let value = parseInt(input.value) + delta;
    value = Math.max(1, Math.min(10, value));
    input.value = value;
    display.textContent = value;
}

function resetGameState() {
    gameState = {
        mode: null,
        word: null,
        wordLength: 0,
        firstLetter: '',
        guesses: [],
        maxGuesses: 6,
        pseudo: '',
        sessionId: null,
        players: [],
        correctLetters: [],
        currentInput: '',
        letterStatus: {},
        gameStarted: false,
        soloScore: 0,
        soloWordLength: 6,
        wordHistory: []
    };
}

function showMessage(message, type = 'info') {
    const messageBox = document.getElementById('message-box');
    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;
    setTimeout(() => {
        messageBox.textContent = '';
        messageBox.className = 'message-box';
    }, 3000);
}

function showDailyConfig() {
    showScreen('daily-config-screen');
}

async function startWordOfTheDay() {
    const pseudo = document.getElementById('daily-pseudo').value.trim();

    if (!pseudo) {
        alert('Veuillez entrer un pseudo');
        return;
    }

    try {
        const response = await fetch('/api/daily/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientId: getClientId(), pseudo })
        });
        const data = await response.json();

        gameState.mode = 'word-of-the-day';
        gameState.wordLength = data.length;
        gameState.firstLetter = data.firstLetter;
        gameState.word = null;
        gameState.pseudo = pseudo;
        gameState.dailyRunId = data.runId;

        initializeGameBoard();
        showScreen('game-screen');

        document.getElementById('player-name').textContent = gameState.pseudo;
        document.getElementById('game-mode').textContent = '📅 Mot du Jour';
    } catch (error) {
        showMessage('Erreur lors du chargement du mot du jour', 'error');
    }
}

async function submitDailyCompletion() {
    if (!gameState.dailyRunId) return;
    try {
        await fetch('/api/daily/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ runId: gameState.dailyRunId })
        });
    } catch (error) {
        // Non-blocking: leaderboard submission failure shouldn't disrupt the result screen
        console.error('Failed to submit daily result:', error);
    }
    gameState.dailyRunId = null;
}

function showSoloConfig() {
    showScreen('solo-config-screen');
}

async function startSoloGame() {
    const pseudo = document.getElementById('solo-pseudo').value.trim();
    const wordLength = parseInt(document.getElementById('word-length').value);

    if (!pseudo) {
        alert('Veuillez entrer un pseudo');
        return;
    }

    gameState.mode = 'solo';
    gameState.pseudo = pseudo;
    gameState.soloScore = 0;
    gameState.soloWordLength = wordLength;

    await loadNextSoloWord();
}

async function loadNextSoloWord() {
    try {
        const response = await fetch(`/api/random-word?length=${gameState.soloWordLength}`);
        const data = await response.json();

        gameState.wordLength = data.length;
        gameState.firstLetter = data.firstLetter;
        gameState.soloSessionId = data.sessionId;
        gameState.word = null;
        gameState.guesses = [];
        gameState.correctLetters = [];
        gameState.currentInput = '';
        gameState.letterStatus = {};

        initializeGameBoard();
        showScreen('game-screen');

        document.getElementById('player-name').textContent = gameState.pseudo;
        document.getElementById('game-mode').textContent = `🎮 Solo - Score: ${gameState.soloScore}`;
    } catch (error) {
        showMessage('Erreur lors du chargement du mot', 'error');
    }
}

function showMultiplayerLobby() {
    showScreen('multiplayer-lobby-screen');
}

function createSession() {
    const pseudo = document.getElementById('lobby-pseudo').value.trim();
    const wordCount = parseInt(document.getElementById('mp-word-count').value);
    const wordLengthMode = document.getElementById('mp-word-length-mode').value;

    if (!pseudo) {
        alert('Veuillez entrer un pseudo');
        return;
    }

    gameState.pseudo = pseudo;
    gameState.mode = 'multiplayer';
    gameState.isAdmin = true;

    console.log('[CREATE-SESSION] Creating socket connection...');
    socket = io();

    console.log('[CREATE-SESSION] Setting up socket handlers...');
    setupMultiplayerSocketHandlers();

    socket.on('session-created', (data) => {
        console.log('[SESSION-CREATED] Received:', data);
        gameState.sessionId = data.sessionId;
        gameState.config = data.config;
        gameState.isAdmin = data.isAdmin;
        gameState.players = [{ id: socket.id, pseudo: gameState.pseudo, totalScore: 0 }];

        saveSessionToLocalStorage();

        document.getElementById('session-code-display').textContent = data.sessionId;
        displayGameConfig(data.config);
        updatePlayersList(gameState.players);
        showAdminControls(data.isAdmin);
        showScreen('waiting-room-screen');

        console.log('[SESSION-CREATED] Waiting room displayed. Game started handler is registered:', !!socket.listeners('game-started').length);
    });

    socket.on('connect', () => {
        console.log('[SOCKET] Connected with ID:', socket.id);
    });

    console.log('[CREATE-SESSION] Emitting create-session event...');
    socket.emit('create-session', { pseudo, wordCount, wordLengthMode, clientId: getClientId() });
}

function joinSession() {
    const pseudo = document.getElementById('lobby-pseudo').value.trim();
    const sessionId = document.getElementById('session-id-input').value.trim().toUpperCase();

    if (!pseudo) {
        alert('Veuillez entrer un pseudo');
        return;
    }

    if (!sessionId) {
        alert('Veuillez entrer un code de session');
        return;
    }

    gameState.pseudo = pseudo;
    gameState.mode = 'multiplayer';
    gameState.isAdmin = false;

    socket = io();

    setupMultiplayerSocketHandlers();

    socket.on('session-joined', (data) => {
        gameState.sessionId = data.sessionId;
        gameState.config = data.config;
        gameState.isAdmin = data.isAdmin;
        gameState.players = data.players;

        saveSessionToLocalStorage();

        document.getElementById('session-code-display').textContent = data.sessionId;
        displayGameConfig(data.config);
        updatePlayersList(data.players);
        showAdminControls(data.isAdmin);
        showScreen('waiting-room-screen');
    });

<<<<<<< Updated upstream
    socket.on('session-joined-waiting', (data) => {
        gameState.sessionId = data.sessionId;
        gameState.config = data.config;
        gameState.isAdmin = false;
        gameState.players = data.players;

        saveSessionToLocalStorage();

        document.getElementById('session-code-display').textContent = data.sessionId;
        displayGameConfig(data.config);
        updatePlayersList(data.players);
        showAdminControls(false);

        // Masquer le bouton de démarrage, afficher un message d'attente
        const adminControls = document.getElementById('admin-controls');
        if (adminControls) adminControls.style.display = 'none';
        const waitingMessage = document.getElementById('waiting-message');
        if (waitingMessage) {
            waitingMessage.style.display = 'flex';
            waitingMessage.querySelector('.waiting-text').textContent = 'Partie en cours… vous rejoindrez la prochaine.';
        }

        showScreen('waiting-room-screen');
    });

    socket.emit('join-session', { sessionId, pseudo });
=======
    socket.emit('join-session', { sessionId, pseudo, clientId: getClientId() });
>>>>>>> Stashed changes
}

function setupMultiplayerSocketHandlers() {
    socket.on('player-joined', (data) => {
        gameState.players = data.players;
        updatePlayersList(data.players);
    });

    socket.on('player-left', (data) => {
        gameState.players = data.players;
        updatePlayersList(data.players);
    });

    socket.on('promoted-to-admin', () => {
        gameState.isAdmin = true;
        showAdminControls(true);
        showMessage('Vous êtes maintenant l\'administrateur!', 'info');
    });

    socket.on('game-started', (data) => {
        console.log('[GAME-STARTED] Event received:', data);
        console.log('[GAME-STARTED] Current players:', gameState.players);

        try {
            gameState.wordLength = data.wordLength;
            gameState.firstLetter = data.firstLetter;
            gameState.currentWordNumber = data.wordNumber;
            gameState.totalWords = data.totalWords;
            gameState.wordHistory = []; // Réinitialiser l'historique au début de la partie

            console.log('[GAME-STARTED] Calling initializeGameBoard...');
            initializeGameBoard();
            console.log('[GAME-STARTED] initializeGameBoard completed');

            console.log('[GAME-STARTED] Calling showScreen...');
            showScreen('game-screen');
            console.log('[GAME-STARTED] showScreen completed');

            document.getElementById('player-name').textContent = gameState.pseudo;
            document.getElementById('game-mode').textContent = `👥 Mot ${data.wordNumber}/${data.totalWords}`;

            console.log('[GAME-STARTED] Setting live view display...');
            const liveView = document.getElementById('multiplayer-live-view');
            if (liveView) {
                liveView.style.display = 'block';
                console.log('[GAME-STARTED] Live view displayed');
            } else {
                console.error('[GAME-STARTED] Live view element not found!');
            }

            console.log('[GAME-STARTED] Calling initializeLiveView...');
            initializeLiveView();
            console.log('[GAME-STARTED] All setup complete!');

            // Afficher le panneau d'historique
            const historyPanel = document.getElementById('word-history-panel');
            if (historyPanel) {
                historyPanel.style.display = 'block';
                updateWordHistoryDisplay();
            }
        } catch (error) {
            console.error('[GAME-STARTED] Error during setup:', error);
        }
    });

    socket.on('guess-result', (data) => {
        console.log('[GUESS-RESULT] Received, currentWordNumber:', gameState.currentWordNumber);

        // Don't display guess if we've already moved to the next word
        // This can happen if the server sends next-word before guess-result
        if (data.wordNumber && data.wordNumber !== gameState.currentWordNumber) {
            console.log('[GUESS-RESULT] Ignoring - word mismatch:', data.wordNumber, 'vs', gameState.currentWordNumber);
            return;
        }

        displayGuess(data.result);
        gameState.guesses.push(data.result);

        // Rebuild currentInput with all confirmed letters for next row
        gameState.currentInput = buildCurrentInputFromCorrectLetters();
        resetCursorToFirstEmpty();

        if (data.isCorrect) {
            setTimeout(() => showMessage('Mot trouvé! Bien joué!', 'success'), 1000);
        } else if (gameState.guesses.length >= gameState.maxGuesses) {
            setTimeout(() => showMessage('Mot non trouvé...', 'error'), 1000);
        }
    });

    socket.on('invalid-word', (data) => {
        showMessage(data.message, 'error');
        gameState.currentInput = buildCurrentInputFromCorrectLetters();
        resetCursorToFirstEmpty();
        updateCurrentRowInput();
    });

    socket.on('players-update', (data) => {
        updateLiveView(data.playersData);
    });

    socket.on('player-attempt-update', (data) => {
        updatePlayerAttemptInLiveView(data);
    });

    socket.on('player-won-word', (data) => {
        if (data.pseudo !== gameState.pseudo) {
            showMessage(`${data.pseudo} a trouvé le mot en ${data.attempts} essais!`, 'info');
        }
    });

    socket.on('next-word', (data) => {
        console.log('[NEXT-WORD] Received:', data);

        // Sauvegarder le mot actuel dans l'historique avant de passer au suivant
        if (gameState.currentWordNumber && gameState.guesses.length > 0) {
            saveCurrentWordToHistory(data.failedPreviousWord);
        }

        // Player is advancing to the next word
        gameState.wordLength = data.wordLength;
        gameState.firstLetter = data.firstLetter;
        gameState.currentWordNumber = data.wordNumber;
        gameState.totalWords = data.totalWords;

        gameState.currentInput = [];

        console.log('[NEXT-WORD] Updated gameState - firstLetter:', gameState.firstLetter, 'wordLength:', gameState.wordLength, 'currentInput:', gameState.currentInput);

        // Show message about moving to next word
        if (data.failedPreviousWord) {
            showMessage(`Mot non trouvé... Passage au mot ${data.wordNumber}/${data.totalWords}`, 'error');
        } else {
            showMessage(`Bien joué! Passage au mot ${data.wordNumber}/${data.totalWords}`, 'success');
        }

        // Reinitialize the game board for the next word (this will reset guesses, letterStatus, etc.)
        console.log('[NEXT-WORD] Calling initializeGameBoard...');
        initializeGameBoard();
        console.log('[NEXT-WORD] After init - currentInput:', gameState.currentInput);

        // Update the game mode display
        document.getElementById('game-mode').textContent = `👥 Mot ${data.wordNumber}/${data.totalWords}`;

        // Mettre à jour l'affichage de l'historique
        updateWordHistoryDisplay();
    });

    socket.on('player-changed-word', (data) => {
        console.log('[PLAYER-CHANGED-WORD] Player', data.pseudo, 'moved to word', data.wordNumber);

        // Reset the live view attempts for this specific player
        const attemptsContainer = document.getElementById(`live-attempts-${data.playerId}`);
        if (attemptsContainer) {
            attemptsContainer.innerHTML = '';
        }

        showMessage(`${data.pseudo} passe au mot ${data.wordNumber}/${data.totalWords}`, 'info');
    });

    socket.on('player-finished', (data) => {
        if (data.eliminated) {
            showMessage(`❌ ${data.pseudo} a été éliminé - Score: ${data.totalScore}`, 'error');
        } else {
            showMessage(`🏆 ${data.pseudo} a terminé! Temps: ${formatTime(data.completionTime)} - Score: ${data.totalScore}`, 'success');
        }
    });

    socket.on('player-completed', (data) => {
        // This player finished - show them the leaderboard
        showPostGameLobby(data.leaderboard);
    });

    socket.on('game-completed', (data) => {
        // All players finished - show/update leaderboard
        showPostGameLobby(data.leaderboard);
    });

    socket.on('session-reset', (data) => {
        gameState.sessionId = data.sessionId;
        gameState.gameStarted = false;

        document.getElementById('session-code-display').textContent = data.sessionId;
        displayGameConfig(data.config);
        updatePlayersList(data.players);
        showAdminControls(gameState.isAdmin);

        // Reset the start button if it exists
        const startButton = document.querySelector('#admin-controls .btn-start-game');
        if (startButton) {
            startButton.disabled = false;
            startButton.textContent = '🎮 Lancer la partie';
        }

        showScreen('waiting-room-screen');
        showMessage('Nouvelle partie! En attente du démarrage...', 'info');
    });

    socket.on('reconnect-error', (data) => {
        console.log('Reconnect error:', data);
        clearSessionFromLocalStorage();
        showMessage(data.message, 'error');
        showScreen('menu-screen');
    });

    socket.on('reconnected-to-session', (data) => {
        console.log('Reconnected to session:', data);

        gameState.sessionId = data.sessionId;
        gameState.config = data.config;
        gameState.isAdmin = data.isAdmin;
        gameState.players = data.players;

        // Check if player wants to stay in lobby regardless of game state
        if (gameState.forceStayInLobby) {
            gameState.forceStayInLobby = false; // Reset flag
            document.getElementById('session-code-display').textContent = data.sessionId;
            displayGameConfig(data.config);
            updatePlayersList(data.players);
            showAdminControls(data.isAdmin);

            // Reset the start button if admin
            const startButton = document.querySelector('#admin-controls .btn-start-game');
            if (startButton) {
                startButton.disabled = false;
                startButton.textContent = '🎮 Lancer la partie';
            }

            showScreen('waiting-room-screen');
            showMessage('De retour dans le lobby', 'info');
        } else if (data.gameStarted && data.currentWord) {
            gameState.wordLength = data.currentWord.length;
            gameState.firstLetter = data.currentWord.firstLetter;
            gameState.currentWordNumber = data.currentWord.wordNumber;
            gameState.totalWords = data.currentWord.totalWords;

            initializeGameBoard();

            // Restore previous guesses if any
            if (data.previousGuesses && data.previousGuesses.length > 0) {
                data.previousGuesses.forEach((guessData, index) => {
                    gameState.guesses.push(guessData.result);
                    displayGuessResult(guessData.result, index);
                });
            }

            showScreen('game-screen');

            document.getElementById('player-name').textContent = gameState.pseudo;
            document.getElementById('game-mode').textContent = `👥 Mot ${data.currentWord.wordNumber}/${data.currentWord.totalWords}`;

            const liveView = document.getElementById('multiplayer-live-view');
            if (liveView) {
                liveView.style.display = 'block';
            }
            initializeLiveView();

            showMessage('Reconnecté à la partie en cours', 'info');
        } else {
            document.getElementById('session-code-display').textContent = data.sessionId;
            displayGameConfig(data.config);
            updatePlayersList(data.players);
            showAdminControls(data.isAdmin);

            showScreen('waiting-room-screen');
            showMessage('Reconnecté au lobby', 'info');
        }
    });

    socket.on('error', (data) => {
        alert(data.message);
    });
}

function displayGameConfig(config) {
    const configDisplay = document.getElementById('game-config-display');
    let lengthText = '';

    if (config.wordLengthMode === 'random') {
        lengthText = 'Aléatoire (6-10 lettres)';
    } else if (config.wordLengthMode === 'progressive') {
        lengthText = 'Progressif (6→10)';
    } else {
        lengthText = `Fixe: ${config.wordLengthMode.split('-')[1]} lettres`;
    }

    configDisplay.innerHTML = `
        <p>📊 Configuration:</p>
        <p>Nombre de mots: ${config.wordCount}</p>
        <p>Longueur: ${lengthText}</p>
    `;
}

function showAdminControls(isAdmin) {
    if (isAdmin) {
        document.getElementById('admin-controls').style.display = 'block';
        document.getElementById('waiting-message').style.display = 'none';
    } else {
        document.getElementById('admin-controls').style.display = 'none';
        document.getElementById('waiting-message').style.display = 'block';
    }
}

function updatePlayersList(players) {
    gameState.players = players;
    const container = document.getElementById('players-container');
    container.innerHTML = '';

    // Update player count
    const playerCount = document.getElementById('player-count');
    if (playerCount) playerCount.textContent = players.length;

    players.forEach((player, index) => {
        const isHost = index === 0; // First player is usually the host
        const card = document.createElement('div');
        card.className = `player-card${isHost ? ' is-host' : ''}`;
        card.innerHTML = `
            <div class="player-avatar">${isHost ? '👑' : '🎮'}</div>
            <div class="player-info">
                <span class="player-name">${player.pseudo}</span>
                <span class="player-status">${isHost ? 'Hôte' : 'Prêt'}</span>
            </div>
        `;
        container.appendChild(card);
    });
}

function initializeLiveView() {
    const container = document.getElementById('live-players-container');
    container.innerHTML = '';

    gameState.players.forEach(player => {
        if (player.pseudo !== gameState.pseudo) {
            const section = document.createElement('div');
            section.className = 'live-player-section';
            section.id = `live-player-${player.id}`;
            section.innerHTML = `
                <div class="live-player-header">
                    <span class="live-player-name">${player.pseudo}</span>
                    <span class="live-player-word" id="live-word-${player.id}">Mot 1/${gameState.totalWords || '?'}</span>
                </div>
                <div class="live-player-attempts" id="live-attempts-${player.id}"></div>
            `;
            container.appendChild(section);
        }
    });
}

function updateLiveView(playersData) {
    if (!playersData) return;

    playersData.forEach(playerData => {
        if (playerData.pseudo !== gameState.pseudo) {
            updatePlayerLiveSection(playerData);
        }
    });
}

function updatePlayerLiveSection(playerData) {
    const wordElement = document.querySelector(`#live-player-${playerData.id} .live-player-word`);
    if (wordElement && playerData.currentWordIndex !== undefined) {
        const wordNumber = playerData.currentWordIndex + 1;
        wordElement.textContent = `Mot ${wordNumber}/${gameState.totalWords || '?'}`;
    }

    const attemptsContainer = document.getElementById(`live-attempts-${playerData.id}`);
    if (attemptsContainer && playerData.attempts !== undefined) {
        attemptsContainer.innerHTML = '';

        playerData.attempts.forEach(attempt => {
            const row = document.createElement('div');
            row.className = 'live-attempt-row';

            attempt.forEach(tile => {
                const tileDiv = document.createElement('div');
                tileDiv.className = `live-tile ${tile.status}`;
                row.appendChild(tileDiv);
            });

            attemptsContainer.appendChild(row);
        });
    }
}

function updatePlayerAttemptInLiveView(data) {
    const attemptsContainer = document.getElementById(`live-attempts-${data.playerId}`);
    if (!attemptsContainer) return;

    const row = document.createElement('div');
    row.className = 'live-attempt-row';

    data.result.forEach(tile => {
        const tileDiv = document.createElement('div');
        tileDiv.className = `live-tile ${tile.status}`;
        row.appendChild(tileDiv);
    });

    attemptsContainer.appendChild(row);

    const wordElement = document.querySelector(`#live-player-${data.playerId} .live-player-word`);
    if (wordElement && data.currentWordIndex !== undefined) {
        const wordNumber = data.currentWordIndex + 1;
        wordElement.textContent = `Mot ${wordNumber}/${gameState.totalWords || '?'}`;
    }
}

function copySessionLink() {
    const sessionId = gameState.sessionId;
    const url = `${window.location.origin}?session=${sessionId}`;

    navigator.clipboard.writeText(url).then(() => {
        showMessage('Lien copié dans le presse-papier!', 'success');
    }).catch(() => {
        prompt('Copiez ce lien:', url);
    });
}

function leaveSession() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    showMenu();
}

function startMultiplayerGame() {
    console.log('[START-GAME] Button clicked');
    console.log('[START-GAME] isAdmin:', gameState.isAdmin);
    console.log('[START-GAME] gameStarted:', gameState.gameStarted);
    console.log('[START-GAME] sessionId:', gameState.sessionId);
    console.log('[START-GAME] socket exists:', !!socket);
    console.log('[START-GAME] socket connected:', socket?.connected);

    if (!gameState.isAdmin || gameState.gameStarted) {
        console.log('[START-GAME] Aborting - not admin or already started');
        return;
    }

    gameState.gameStarted = true;

    const startButton = document.querySelector('#admin-controls .btn-start-game');
    if (startButton) {
        startButton.disabled = true;
        startButton.textContent = 'Démarrage...';
        console.log('[START-GAME] Button disabled');
    }

    console.log('[START-GAME] Emitting start-game event...');
    socket.emit('start-game', { sessionId: gameState.sessionId });
    console.log('[START-GAME] Event emitted');
}

function buildCurrentInputFromCorrectLetters() {
    const arr = new Array(gameState.wordLength).fill('');
    for (let i = 0; i < gameState.wordLength; i++) {
        if (gameState.correctLetters[i]) arr[i] = gameState.correctLetters[i];
    }
    return arr;
}

function resetCursorToFirstEmpty() {
    for (let i = 1; i < gameState.wordLength; i++) {
        if (!gameState.currentInput[i]) {
            gameState.cursorPos = i;
            return;
        }
    }
    gameState.cursorPos = gameState.wordLength - 1;
}

function initializeGameBoard() {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    gameState.guesses = [];
    gameState.correctLetters = new Array(gameState.wordLength).fill('');
    gameState.correctLetters[0] = gameState.firstLetter;
    gameState.currentInput = buildCurrentInputFromCorrectLetters();
    gameState.cursorPos = 1;
    resetCursorToFirstEmpty();
    gameState.letterStatus = {};

    document.getElementById('first-letter').textContent = gameState.wordLength;
    document.getElementById('attempt-count').textContent = '0';

    for (let i = 0; i < gameState.maxGuesses; i++) {
        const row = document.createElement('div');
        row.className = 'guess-row';
        row.dataset.rowIndex = i;
        for (let j = 0; j < gameState.wordLength; j++) {
            const tile = document.createElement('div');
            tile.className = 'letter-tile';
            row.appendChild(tile);
        }
        board.appendChild(row);
    }

    resetKeyboard();
    updateCurrentRowInput();
    setupKeyboardListener();
    setupKeyboardClickListeners();
}

function resetKeyboard() {
    document.querySelectorAll('.key:not(.key-action)').forEach(key => {
        key.classList.remove('correct', 'present', 'absent');
    });
}

function setupKeyboardClickListeners() {
    document.querySelectorAll('.key:not(.key-action)').forEach(key => {
        key.onclick = () => {
            const letter = key.textContent;
            handleKeyPress({ key: letter, preventDefault: () => {} });
        };
    });
}

function updateCurrentRowInput() {
    const rowIndex = gameState.guesses.length;
    if (rowIndex >= gameState.maxGuesses) return;
    // Ne pas afficher la ligne suivante si le dernier guess était correct
    if (rowIndex > 0 && gameState.guesses[rowIndex - 1].every(r => r.status === 'correct')) return;

    const row = document.getElementById('game-board').children[rowIndex];

    for (let i = 0; i < gameState.wordLength; i++) {
        const tile = row.children[i];
        tile.classList.remove('typing', 'correct', 'prefilled');

        if (gameState.currentInput[i]) {
            tile.textContent = gameState.currentInput[i];
            const isConfirmed = i === 0 || (gameState.correctLetters[i] && gameState.currentInput[i] === gameState.correctLetters[i]);
            tile.classList.add(isConfirmed ? 'correct' : 'typing');
            if (isConfirmed) tile.classList.add('prefilled');
        } else {
            tile.textContent = '';
        }
    }
}

function setupKeyboardListener() {
    document.addEventListener('keydown', handleKeyPress);
}

function handleKeyPress(e) {
    if (currentScreen !== 'game-screen') {
        return;
    }

    if (gameState.guesses.length >= gameState.maxGuesses) {
        return;
    }

    if (e.key === 'Enter') {
        submitGuess();
    } else if (e.key === 'Backspace') {
        e.preventDefault();
        // Supprime la dernière lettre remplie depuis la droite (sauf position 0)
        for (let i = gameState.wordLength - 1; i >= 1; i--) {
            if (gameState.currentInput[i]) {
                gameState.currentInput[i] = '';
                resetCursorToFirstEmpty();
                updateCurrentRowInput();
                break;
            }
        }
    } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        if (gameState.cursorPos < gameState.wordLength) {
            gameState.currentInput[gameState.cursorPos] = e.key.toUpperCase();
            if (gameState.cursorPos < gameState.wordLength - 1) {
                gameState.cursorPos++;
            }
            updateCurrentRowInput();
        }
    }
}

function extractUserInput() {
    let userInput = '';
    for (let i = 0; i < gameState.currentInput.length; i++) {
        if (!gameState.correctLetters[i]) {
            userInput += gameState.currentInput[i];
        }
    }
    return userInput;
}

function countNonPrefilledPositions() {
    let count = 0;
    for (let i = 0; i < gameState.wordLength; i++) {
        if (!gameState.correctLetters[i]) {
            count++;
        }
    }
    return count;
}

function buildInputWithPrefilled(userInput) {
    let result = '';
    let userInputIndex = 0;

    for (let i = 0; i < gameState.wordLength; i++) {
        if (gameState.correctLetters[i]) {
            result += gameState.correctLetters[i];
        } else if (userInputIndex < userInput.length) {
            result += userInput[userInputIndex];
            userInputIndex++;
        }
    }

    return result;
}

async function submitGuess() {
    if (!Array.isArray(gameState.currentInput) || gameState.currentInput.some(c => !c)) {
        showMessage(`Le mot doit contenir ${gameState.wordLength} lettres`, 'error');
        return;
    }
    const guess = gameState.currentInput.join('').toUpperCase();

    // Validation côté client avec le dictionnaire du navigateur
    if (!isValidWord(guess)) {
        showMessage('Mot non trouvé dans le dictionnaire', 'error');
        gameState.currentInput = buildCurrentInputFromCorrectLetters();
        resetCursorToFirstEmpty();
        updateCurrentRowInput();
        return;
    }

    if (gameState.mode === 'multiplayer') {
        socket.emit('submit-guess', {
            sessionId: gameState.sessionId,
            guess: guess
        });
        // Don't reset currentInput here - wait for guess-result event
    } else {
        try {
            const response = await fetch('/api/check-word', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    word: gameState.mode === 'word-of-the-day' ? 'DAILY' : gameState.soloSessionId,
                    guess: guess,
                    runId: gameState.mode === 'word-of-the-day' ? gameState.dailyRunId : undefined
                })
            });

            const data = await response.json();

            if (!data.valid) {
                showMessage(data.message, 'error');
                gameState.currentInput = gameState.firstLetter;
                updateCurrentRowInput();
                return;
            }

            displayGuess(data.result);
            gameState.guesses.push(data.result);
            gameState.currentInput = buildCurrentInputFromCorrectLetters();
            resetCursorToFirstEmpty();

            const isCorrect = data.result.every(r => r.status === 'correct');

            if (isCorrect) {
                setTimeout(() => showWinScreen(), 1000);
            } else if (gameState.guesses.length >= gameState.maxGuesses) {
                setTimeout(() => showLoseScreen(), 1000);
            }
        } catch (error) {
            showMessage('Erreur lors de la vérification du mot', 'error');
        }
    }
}

function displayGuess(result) {
    const rowIndex = gameState.guesses.length;
    displayGuessResult(result, rowIndex);
}

// Display a guess result at a specific row (used for reconnection)
function displayGuessResult(result, rowIndex) {
    const row = document.getElementById('game-board').children[rowIndex];
    if (!row) return;

    // Save current word number to check if we're still on the same word after delay
    const savedWordNumber = gameState.currentWordNumber;

    result.forEach((letterData, index) => {
        const tile = row.children[index];
        tile.textContent = letterData.letter;
        tile.classList.remove('prefilled', 'typing');
        tile.classList.add(letterData.status);

        if (letterData.status === 'correct') {
            gameState.correctLetters[index] = letterData.letter;
        }

        updateLetterStatus(letterData.letter, letterData.status);
    });

    document.getElementById('attempt-count').textContent = (rowIndex + 1).toString();

    setTimeout(() => {
        // Only update if we're still on the same word
        if (gameState.currentWordNumber === savedWordNumber) {
            updatePreviousRows();
            updateKeyboardDisplay();
            updateCurrentRowInput();
        }
    }, result.length * 100 + 200);
}

function updateLetterStatus(letter, status) {
    const currentStatus = gameState.letterStatus[letter];

    if (status === 'correct') {
        gameState.letterStatus[letter] = 'correct';
    } else if (status === 'present' && currentStatus !== 'correct') {
        gameState.letterStatus[letter] = 'present';
    } else if (status === 'absent' && !currentStatus) {
        gameState.letterStatus[letter] = 'absent';
    }
}

function updateKeyboardDisplay() {
    document.querySelectorAll('.key:not(.key-action)').forEach(key => {
        const letter = key.textContent;
        const status = gameState.letterStatus[letter];

        if (status) {
            key.classList.remove('correct', 'present', 'absent');
            key.classList.add(status);
        }
    });
}

function updatePreviousRows() {
    for (let rowIdx = 0; rowIdx < gameState.guesses.length; rowIdx++) {
        const row = document.getElementById('game-board').children[rowIdx];
        const guess = gameState.guesses[rowIdx];

        guess.forEach((letterData, index) => {
            if (gameState.correctLetters[index] === letterData.letter) {
                const tile = row.children[index];
                tile.classList.remove('present', 'absent');
                if (!tile.classList.contains('correct')) {
                    tile.classList.add('correct');
                }
            }
        });
    }
}

function handleKeyboardEnter() {
    submitGuess();
}

function handleKeyboardBackspace() {
    handleKeyPress({ key: 'Backspace', preventDefault: () => {} });
}

function showWinScreen() {
    if (gameState.mode === 'solo') {
        gameState.soloScore++;
        document.getElementById('game-mode').textContent = `🎮 Solo - Score: ${gameState.soloScore}`;
        showMessage('🎉 Mot trouvé! Mot suivant...', 'success');
        setTimeout(() => {
            loadNextSoloWord();
        }, 1500);
    } else {
        if (gameState.mode === 'word-of-the-day') {
            submitDailyCompletion();
        }
        showScreen('result-screen');
        document.getElementById('result-title').textContent = '🎉 Félicitations!';
        document.getElementById('result-stats').innerHTML = `
            Vous avez trouvé le mot en <strong>${gameState.guesses.length}</strong> essai${gameState.guesses.length > 1 ? 's' : ''}!
        `;
        updateResultButtons();
    }
}

function showLoseScreen() {
    if (gameState.mode === 'solo') {
        showScreen('result-screen');
        document.getElementById('result-title').textContent = '😔 Partie Terminée!';
        document.getElementById('result-stats').innerHTML = `
            Score final: <strong>${gameState.soloScore}</strong> mot${gameState.soloScore > 1 ? 's' : ''} trouvé${gameState.soloScore > 1 ? 's' : ''}!
        `;
        updateResultButtons();
    } else {
        if (gameState.mode === 'word-of-the-day') {
            submitDailyCompletion();
        }
        showScreen('result-screen');
        document.getElementById('result-title').textContent = '😔 Perdu!';
        document.getElementById('result-stats').innerHTML = `
            Vous n'avez pas trouvé le mot.<br>
            Réessayez!
        `;
        updateResultButtons();
    }
}

function updateResultButtons() {
    const playAgainBtn = document.querySelector('.result-buttons .btn-secondary');
    if (gameState.mode === 'word-of-the-day') {
        playAgainBtn.style.display = 'none';
    } else {
        playAgainBtn.style.display = 'inline-block';
    }
}

function quitGame() {
    if (confirm('Voulez-vous vraiment quitter la partie?')) {
        if (socket) {
            socket.disconnect();
            socket = null;
        }
        showMenu();
    }
}

function playAgain() {
    if (gameState.mode === 'word-of-the-day') {
        showDailyConfig();
        document.getElementById('daily-pseudo').value = gameState.pseudo;
    } else if (gameState.mode === 'solo') {
        showSoloConfig();
    } else {
        showMultiplayerLobby();
    }
}

function saveSessionToLocalStorage() {
    if (gameState.mode === 'multiplayer' && gameState.sessionId) {
        localStorage.setItem('claudus_session', JSON.stringify({
            sessionId: gameState.sessionId,
            pseudo: gameState.pseudo,
            timestamp: Date.now()
        }));
    }
}

function loadSessionFromLocalStorage() {
    const savedSession = localStorage.getItem('claudus_session');
    if (!savedSession) return null;

    const session = JSON.parse(savedSession);
    const oneHour = 60 * 60 * 1000;

    if (Date.now() - session.timestamp > oneHour) {
        localStorage.removeItem('claudus_session');
        return null;
    }

    return session;
}

function clearSessionFromLocalStorage() {
    localStorage.removeItem('claudus_session');
}

window.addEventListener('load', () => {
    // Charger le dictionnaire en background sans bloquer la navigation
    initTypo();

    const urlParams = new URLSearchParams(window.location.search);
    const sessionIdFromUrl = urlParams.get('session');

    const savedSession = loadSessionFromLocalStorage();

    if (savedSession && !sessionIdFromUrl) {
        const reconnect = confirm(`Voulez-vous rejoindre votre session en cours (${savedSession.sessionId})?`);
        if (reconnect) {
            reconnectToSession(savedSession.sessionId, savedSession.pseudo);
        } else {
            clearSessionFromLocalStorage();
        }
    } else if (sessionIdFromUrl) {
        document.getElementById('session-id-input').value = sessionIdFromUrl;
        showMultiplayerLobby();
    }
});

function reconnectToSession(sessionId, pseudo) {
    gameState.pseudo = pseudo;
    gameState.sessionId = sessionId;
    gameState.mode = 'multiplayer';

    socket = io();

    setupMultiplayerSocketHandlers();

    socket.emit('reconnect-to-session', { sessionId, pseudo, clientId: getClientId() });
}

function showPostGameLobby(leaderboard) {
    showScreen('post-game-lobby-screen');
    displayLeaderboard(leaderboard);
    setupReplaySection(leaderboard);
}

function displayLeaderboard(leaderboard) {
    const leaderboardDiv = document.getElementById('leaderboard');
    leaderboardDiv.innerHTML = '';

    leaderboard.forEach((player, index) => {
        const rank = index + 1;
        const item = document.createElement('div');
        item.className = `leaderboard-item rank-${rank}`;

        let timeStr;
        let timeDisplay;
        let statusClass = '';

        // Check if player has finished (either completed or eliminated)
        const hasFinished = player.scores && player.scores.length > 0 &&
                           player.scores.some(s => s && (s.found || s.attempts >= 6));

        if (player.completionTime === null) {
            if (hasFinished) {
                // Player was eliminated (reached max attempts)
                timeStr = '❌ Éliminé';
                timeDisplay = `<span class="eliminated">${timeStr}</span>`;
                statusClass = 'eliminated';
            } else {
                // Player is still playing
                timeStr = '⏳ En cours';
                timeDisplay = `<span class="in-progress">${timeStr}</span>`;
                statusClass = 'in-progress';
            }
        } else {
            timeStr = formatTime(player.completionTime);
            timeDisplay = `<span class="completed">${timeStr}</span>`;
            statusClass = 'completed';
        }

        const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

        item.innerHTML = `
            <div class="leaderboard-rank rank-${rank}">${rankEmoji}</div>
            <div class="leaderboard-info">
                <div class="leaderboard-name">${player.pseudo}</div>
                <div class="leaderboard-time ${statusClass}">
                    ${timeDisplay}
                </div>
            </div>
        `;

        leaderboardDiv.appendChild(item);
    });
}

function setupReplaySection(leaderboard) {
    const selectorDiv = document.getElementById('player-replay-selector');
    selectorDiv.innerHTML = '';

    leaderboard.forEach((player, index) => {
        const btn = document.createElement('button');
        btn.className = 'replay-player-btn';
        if (index === 0) btn.classList.add('active');
        btn.textContent = player.pseudo;
        btn.onclick = () => showPlayerReplay(player, btn);
        selectorDiv.appendChild(btn);
    });

    // Show first player's replay by default
    if (leaderboard.length > 0) {
        showPlayerReplay(leaderboard[0], selectorDiv.children[0]);
    }
}

function showPlayerReplay(player, button) {
    // Update active button
    document.querySelectorAll('.replay-player-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');

    // Display replay
    const viewerDiv = document.getElementById('replay-viewer');
    viewerDiv.innerHTML = '';

    if (player.scores.length === 0) {
        viewerDiv.innerHTML = '<p style="text-align: center; color: #999;">Aucune tentative enregistrée</p>';
        return;
    }

    player.scores.forEach((wordScore) => {
        const wordSection = document.createElement('div');
        wordSection.className = 'replay-word-section';

        const header = document.createElement('div');
        header.className = 'replay-word-header';

        const title = document.createElement('div');
        title.className = 'replay-word-title';
        title.textContent = `Mot ${wordScore.wordNumber}`;

        const result = document.createElement('div');
        result.className = `replay-word-result ${wordScore.found ? 'success' : 'failed'}`;
        result.textContent = wordScore.found ? `✓ Trouvé en ${wordScore.attempts} essais` : '✗ Non trouvé';

        header.appendChild(title);
        header.appendChild(result);
        wordSection.appendChild(header);

        const attemptsDiv = document.createElement('div');
        attemptsDiv.className = 'replay-attempts';

        wordScore.guesses.forEach((guessData) => {
            const row = document.createElement('div');
            row.className = 'replay-attempt-row';

            guessData.result.forEach((tile) => {
                const tileDiv = document.createElement('div');
                tileDiv.className = `replay-tile ${tile.status}`;
                tileDiv.textContent = tile.letter;
                row.appendChild(tileDiv);
            });

            attemptsDiv.appendChild(row);
        });

        wordSection.appendChild(attemptsDiv);
        viewerDiv.appendChild(wordSection);
    });
}

function saveCurrentWordToHistory(failed) {
    const wordData = {
        wordNumber: gameState.currentWordNumber,
        guesses: [...gameState.guesses],
        found: !failed,
        attempts: gameState.guesses.length
    };
    gameState.wordHistory.push(wordData);
}

function updateWordHistoryDisplay() {
    const historyContainer = document.getElementById('word-history-container');
    if (!historyContainer) return;

    historyContainer.innerHTML = '';

    if (gameState.wordHistory.length === 0) {
        historyContainer.innerHTML = '<p class="history-empty">Aucun mot complété</p>';
        return;
    }

    gameState.wordHistory.forEach((wordData) => {
        const wordSection = document.createElement('div');
        wordSection.className = 'history-word-section';

        const header = document.createElement('div');
        header.className = 'history-word-header';

        const title = document.createElement('div');
        title.className = 'history-word-title';
        title.textContent = `Mot ${wordData.wordNumber}`;

        const result = document.createElement('div');
        result.className = `history-word-result ${wordData.found ? 'success' : 'failed'}`;
        result.textContent = wordData.found ? `✓ ${wordData.attempts}` : '✗';

        header.appendChild(title);
        header.appendChild(result);
        wordSection.appendChild(header);

        const attemptsDiv = document.createElement('div');
        attemptsDiv.className = 'history-attempts';

        wordData.guesses.forEach((guessData) => {
            const row = document.createElement('div');
            row.className = 'history-attempt-row';

            guessData.forEach((tile) => {
                const tileDiv = document.createElement('div');
                tileDiv.className = `history-tile ${tile.status}`;
                row.appendChild(tileDiv);
            });

            attemptsDiv.appendChild(row);
        });

        wordSection.appendChild(attemptsDiv);
        historyContainer.appendChild(wordSection);
    });
}

function returnToLobby() {
    if (!gameState.sessionId || !socket) {
        showMenu();
        return;
    }

    // Get current session info
    const sessionId = gameState.sessionId;
    const pseudo = gameState.pseudo;
    const isAdmin = gameState.isAdmin;

    // Reset game state but keep session info
    gameState.gameStarted = false;
    gameState.guesses = [];
    gameState.currentInput = '';
    gameState.letterStatus = {};
    gameState.wordHistory = [];

    // Set flag to force staying in lobby even if game is ongoing
    gameState.forceStayInLobby = true;

    // Request session state from server to get updated player list
    socket.emit('reconnect-to-session', { sessionId, pseudo, clientId: getClientId() });
}

async function showLeaderboardsScreen() {
    showScreen('leaderboards-screen');
    showLeaderboardTab('daily');

    try {
        const [dailyRes, alltimeRes] = await Promise.all([
            fetch('/api/leaderboard/daily'),
            fetch('/api/leaderboard/alltime')
        ]);
        const dailyData = await dailyRes.json();
        const alltimeData = await alltimeRes.json();

        displayDailyLeaderboard(dailyData.entries);
        displayAlltimeLeaderboard(alltimeData.entries);
    } catch (error) {
        showMessage('Erreur lors du chargement des classements', 'error');
    }
}

function showLeaderboardTab(tab) {
    document.querySelectorAll('.leaderboard-tab').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.leaderboard-tab[data-tab="${tab}"]`).classList.add('active');

    document.getElementById('daily-leaderboard-tab').style.display = tab === 'daily' ? 'block' : 'none';
    document.getElementById('alltime-leaderboard-tab').style.display = tab === 'alltime' ? 'block' : 'none';
}

function rankEmoji(rank) {
    return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
}

function displayDailyLeaderboard(entries) {
    const container = document.getElementById('daily-leaderboard');
    container.innerHTML = '';

    if (!entries || entries.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">Personne n\'a encore joué aujourd\'hui</p>';
        return;
    }

    entries.forEach((entry) => {
        const item = document.createElement('div');
        item.className = `leaderboard-item rank-${entry.rank}`;

        const statusClass = entry.found ? 'completed' : 'eliminated';
        const statusText = entry.found
            ? `${entry.attempts} essai${entry.attempts > 1 ? 's' : ''} - ${formatTime(entry.completionTimeMs)}`
            : '❌ Non trouvé';

        item.innerHTML = `
            <div class="leaderboard-rank rank-${entry.rank}">${rankEmoji(entry.rank)}</div>
            <div class="leaderboard-info">
                <div class="leaderboard-name">${entry.pseudo}</div>
                <div class="leaderboard-time"><span class="${statusClass}">${statusText}</span></div>
            </div>
        `;

        container.appendChild(item);
    });
}

function displayAlltimeLeaderboard(entries) {
    const container = document.getElementById('alltime-leaderboard');
    container.innerHTML = '';

    if (!entries || entries.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">Aucune partie multijoueur terminée pour le moment</p>';
        return;
    }

    entries.forEach((entry) => {
        const item = document.createElement('div');
        item.className = `leaderboard-item rank-${entry.rank}`;

        item.innerHTML = `
            <div class="leaderboard-rank rank-${entry.rank}">${rankEmoji(entry.rank)}</div>
            <div class="leaderboard-info">
                <div class="leaderboard-name">${entry.pseudo}</div>
                <div class="leaderboard-time"><span class="completed">${entry.totalScore} pts - ${entry.gamesPlayed} partie${entry.gamesPlayed > 1 ? 's' : ''}</span></div>
            </div>
        `;

        container.appendChild(item);
    });
}

