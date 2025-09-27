// chess.js - Complete Chess Game Implementation

// Game state
let gameState = {
    board: [],
    currentPlayer: 'white',
    selectedPiece: null,
    validMoves: [],
    gameOver: false,
    moveCount: 0,
    startTime: null,
    timerInterval: null,
    isFlipped: false,
    gameMode: 'playerVsAI', // Default to player vs AI
    aiLevel: 'medium',
    boardTheme: 'classic',
    pieceStyle: 'standard',
    soundEnabled: true,
    lastMove: null
};

// Initialize the game
document.addEventListener('DOMContentLoaded', function() {
    initializeGame();
    setupEventListeners();
    startTimer();
});

// Initialize the chess board
function initializeGame() {
    createBoard();
    setupPieces();
    updateStatus();
    updateGameInfo();
}

// Create the chess board
function createBoard() {
    const chessBoard = document.getElementById('chessBoard');
    chessBoard.innerHTML = '';
    chessBoard.style.width = '600px';
    chessBoard.style.height = '600px';

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const cell = document.createElement('div');
            cell.className = `cell ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
            cell.dataset.row = row;
            cell.dataset.col = col;

            // Add coordinates to the board cells
            const file = String.fromCharCode(97 + col); // a-h
            const rank = 8 - row; // 8-1
            cell.dataset.position = `${file}${rank}`;

            // Add coordinate labels to edge cells
            if (row === 7) { // Bottom row - show file letters
                const fileLabel = document.createElement('div');
                fileLabel.className = 'coordinate-label file-label';
                fileLabel.textContent = file;
                fileLabel.style.position = 'absolute';
                fileLabel.style.bottom = '2px';
                fileLabel.style.right = '2px';
                fileLabel.style.fontSize = '12px';
                fileLabel.style.color = row + col % 2 === 0 ? '#b58863' : '#f0d9b5';
                cell.style.position = 'relative';
                cell.appendChild(fileLabel);
            }

            if (col === 0) { // Leftmost column - show rank numbers
                const rankLabel = document.createElement('div');
                rankLabel.className = 'coordinate-label rank-label';
                rankLabel.textContent = rank.toString();
                rankLabel.style.position = 'absolute';
                rankLabel.style.top = '2px';
                rankLabel.style.left = '2px';
                rankLabel.style.fontSize = '12px';
                rankLabel.style.color = row + col % 2 === 0 ? '#b58863' : '#f0d9b5';
                cell.style.position = 'relative';
                cell.appendChild(rankLabel);
            }

            cell.addEventListener('click', handleCellClick);
            chessBoard.appendChild(cell);
        }
    }

    // Initialize the board state
    gameState.board = Array(8).fill().map(() => Array(8).fill(null));
}

// Set up the initial piece positions
function setupPieces() {
    // Clear the board
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            gameState.board[row][col] = null;
            const cell = getCellElement(row, col);
            cell.innerHTML = '';
            cell.classList.remove('check', 'last-move');
        }
    }

    // Set up pawns
    for (let col = 0; col < 8; col++) {
        placePiece(1, col, 'pawn', 'black');
        placePiece(6, col, 'pawn', 'white');
    }

    // Set up other pieces
    const backRowPieces = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

    for (let col = 0; col < 8; col++) {
        placePiece(0, col, backRowPieces[col], 'black');
        placePiece(7, col, backRowPieces[col], 'white');
    }

    gameState.currentPlayer = 'white';
    gameState.selectedPiece = null;
    gameState.validMoves = [];
    gameState.gameOver = false;
    gameState.moveCount = 0;
    gameState.lastMove = null;

    updateGameInfo();
}

// Place a piece on the board
function placePiece(row, col, type, color) {
    gameState.board[row][col] = { type, color };
    const cell = getCellElement(row, col);

    // Clear any existing coordinate labels
    const coordinateLabels = cell.querySelectorAll('.coordinate-label');
    coordinateLabels.forEach(label => label.remove());

    cell.innerHTML = getPieceSymbol(type, color);

    // Re-add coordinate labels if needed
    const file = String.fromCharCode(97 + col);
    const rank = 8 - row;

    if (row === 7) { // Bottom row
        const fileLabel = document.createElement('div');
        fileLabel.className = 'coordinate-label file-label';
        fileLabel.textContent = file;
        fileLabel.style.position = 'absolute';
        fileLabel.style.bottom = '2px';
        fileLabel.style.right = '2px';
        fileLabel.style.fontSize = '12px';
        fileLabel.style.color = (row + col) % 2 === 0 ? '#b58863' : '#f0d9b5';
        fileLabel.style.zIndex = '1';
        cell.style.position = 'relative';
        cell.appendChild(fileLabel);
    }

    if (col === 0) { // Leftmost column
        const rankLabel = document.createElement('div');
        rankLabel.className = 'coordinate-label rank-label';
        rankLabel.textContent = rank.toString();
        rankLabel.style.position = 'absolute';
        rankLabel.style.top = '2px';
        rankLabel.style.left = '2px';
        rankLabel.style.fontSize = '12px';
        rankLabel.style.color = (row + col) % 2 === 0 ? '#b58863' : '#f0d9b5';
        rankLabel.style.zIndex = '1';
        cell.style.position = 'relative';
        cell.appendChild(rankLabel);
    }
}

// Get the HTML symbol for a chess piece
function getPieceSymbol(type, color) {
    const symbols = {
        white: {
            king: '♔',
            queen: '♕',
            rook: '♖',
            bishop: '♗',
            knight: '♘',
            pawn: '♙'
        },
        black: {
            king: '♚',
            queen: '♛',
            rook: '♜',
            bishop: '♝',
            knight: '♞',
            pawn: '♟'
        }
    };

    return symbols[color][type];
}

// Handle cell clicks
function handleCellClick(event) {
    if (gameState.gameOver) return;

    const cell = event.currentTarget;
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);

    // If we have a selected piece, try to move it
    if (gameState.selectedPiece) {
        const moveResult = tryMove(gameState.selectedPiece.row, gameState.selectedPiece.col, row, col);

        if (moveResult.success) {
            // Move was successful
            movePiece(gameState.selectedPiece.row, gameState.selectedPiece.col, row, col, moveResult);
            clearSelection();

            // If it's AI's turn, make AI move
            if (gameState.gameMode === 'playerVsAI' && gameState.currentPlayer === 'black' && !gameState.gameOver) {
                setTimeout(makeAIMove, 500);
            }
        } else {
            // If clicked on another piece of the same color, select it instead
            const piece = gameState.board[row][col];
            if (piece && piece.color === gameState.currentPlayer) {
                selectPiece(row, col);
            } else {
                clearSelection();
            }
        }
    } else {
        // Select a piece if it belongs to the current player
        const piece = gameState.board[row][col];
        if (piece && piece.color === gameState.currentPlayer) {
            selectPiece(row, col);
        }
    }
}

// Select a piece and show valid moves
function selectPiece(row, col) {
    clearSelection();

    gameState.selectedPiece = { row, col };
    const cell = getCellElement(row, col);
    cell.classList.add('selected');

    // Calculate valid moves
    gameState.validMoves = calculateValidMoves(row, col);

    // Highlight valid moves
    gameState.validMoves.forEach(move => {
        const moveCell = getCellElement(move.row, move.col);

        if (gameState.board[move.row][move.col]) {
            moveCell.classList.add('capture-move');
        } else {
            moveCell.classList.add('valid-move');
        }
    });
}

// Clear selection and move highlights
function clearSelection() {
    if (gameState.selectedPiece) {
        const cell = getCellElement(gameState.selectedPiece.row, gameState.selectedPiece.col);
        cell.classList.remove('selected');
    }

    // Clear valid move highlights
    document.querySelectorAll('.valid-move, .capture-move').forEach(cell => {
        cell.classList.remove('valid-move', 'capture-move');
    });

    gameState.selectedPiece = null;
    gameState.validMoves = [];
}

// Try to move a piece
function tryMove(fromRow, fromCol, toRow, toCol) {
    const piece = gameState.board[fromRow][fromCol];
    if (!piece) return { success: false };

    // Check if the move is valid
    const isValidMove = gameState.validMoves.some(move =>
        move.row === toRow && move.col === toCol
    );

    if (!isValidMove) return { success: false };

    // Check for special moves (castling, en passant, promotion)
    const specialMove = checkSpecialMove(fromRow, fromCol, toRow, toCol);

    return { success: true, specialMove };
}

// Move a piece on the board
function movePiece(fromRow, fromCol, toRow, toCol, moveResult) {
    const piece = gameState.board[fromRow][fromCol];

    // Clear the from cell
    gameState.board[fromRow][fromCol] = null;
    const fromCell = getCellElement(fromRow, fromCol);
    fromCell.innerHTML = '';

    // Handle special moves
    if (moveResult.specialMove) {
        handleSpecialMove(moveResult.specialMove, fromRow, fromCol, toRow, toCol);
    }

    // Update the to cell
    gameState.board[toRow][toCol] = piece;
    const toCell = getCellElement(toRow, toCol);

    // Clear the cell first
    toCell.innerHTML = '';
    toCell.appendChild(document.createTextNode(getPieceSymbol(piece.type, piece.color)));

    // Highlight the last move
    highlightLastMove(fromRow, fromCol, toRow, toCol);

    // Update game state
    gameState.moveCount++;
    gameState.lastMove = { fromRow, fromCol, toRow, toCol };

    // Switch player
    gameState.currentPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';

    // Check for game over conditions
    checkGameStatus();

    // Update UI
    updateStatus();
    updateGameInfo();

    // Play sound if enabled
    if (gameState.soundEnabled) {
        playMoveSound();
    }
}

// Calculate valid moves for a piece
function calculateValidMoves(row, col) {
    const piece = gameState.board[row][col];
    if (!piece) return [];

    const moves = [];

    switch (piece.type) {
        case 'pawn':
            calculatePawnMoves(row, col, piece.color, moves);
            break;
        case 'knight':
            calculateKnightMoves(row, col, piece.color, moves);
            break;
        case 'bishop':
            calculateBishopMoves(row, col, piece.color, moves);
            break;
        case 'rook':
            calculateRookMoves(row, col, piece.color, moves);
            break;
        case 'queen':
            calculateQueenMoves(row, col, piece.color, moves);
            break;
        case 'king':
            calculateKingMoves(row, col, piece.color, moves);
            break;
    }

    // Filter out moves that would leave the king in check
    return moves.filter(move => {
        // Simulate the move
        const originalPiece = gameState.board[move.row][move.col];
        gameState.board[move.row][move.col] = gameState.board[row][col];
        gameState.board[row][col] = null;

        // Check if king is in check after the move
        const kingPosition = findKing(piece.color);
        const inCheck = isSquareUnderAttack(kingPosition.row, kingPosition.col, piece.color === 'white' ? 'black' : 'white');

        // Restore the board
        gameState.board[row][col] = gameState.board[move.row][move.col];
        gameState.board[move.row][move.col] = originalPiece;

        return !inCheck;
    });
}

// Calculate pawn moves
function calculatePawnMoves(row, col, color, moves) {
    const direction = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;

    // Move forward one square
    if (isValidSquare(row + direction, col) && !gameState.board[row + direction][col]) {
        moves.push({ row: row + direction, col });

        // Move forward two squares from starting position
        if (row === startRow && !gameState.board[row + 2 * direction][col]) {
            moves.push({ row: row + 2 * direction, col });
        }
    }

    // Capture diagonally
    const captureDirections = [[direction, -1], [direction, 1]];
    for (const [dr, dc] of captureDirections) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (targetPiece && targetPiece.color !== color) {
                moves.push({ row: newRow, col: newCol });
            }

            // TODO: Implement en passant
        }
    }
}

// Calculate knight moves
function calculateKnightMoves(row, col, color, moves) {
    const knightMoves = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
    ];

    for (const [dr, dc] of knightMoves) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece || targetPiece.color !== color) {
                moves.push({ row: newRow, col: newCol });
            }
        }
    }
}

// Calculate bishop moves
function calculateBishopMoves(row, col, color, moves) {
    const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    calculateSlidingMoves(row, col, color, directions, moves);
}

// Calculate rook moves
function calculateRookMoves(row, col, color, moves) {
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    calculateSlidingMoves(row, col, color, directions, moves);
}

// Calculate queen moves
function calculateQueenMoves(row, col, color, moves) {
    const directions = [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1]
    ];
    calculateSlidingMoves(row, col, color, directions, moves);
}

// Calculate king moves
function calculateKingMoves(row, col, color, moves) {
    const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1]
    ];

    for (const [dr, dc] of directions) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece || targetPiece.color !== color) {
                // Check if the square is under attack
                if (!isSquareUnderAttack(newRow, newCol, color === 'white' ? 'black' : 'white')) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
    }

    // TODO: Implement castling
}

// Helper function for sliding pieces (bishop, rook, queen)
function calculateSlidingMoves(row, col, color, directions, moves) {
    for (const [dr, dc] of directions) {
        let newRow = row + dr;
        let newCol = col + dc;

        while (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];

            if (!targetPiece) {
                moves.push({ row: newRow, col: newCol });
            } else {
                if (targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
                break;
            }

            newRow += dr;
            newCol += dc;
        }
    }
}

// Check if a square is valid (within the board)
function isValidSquare(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
}

// Get cell element by row and column
function getCellElement(row, col) {
    const cells = document.querySelectorAll('.cell');
    return cells[row * 8 + col];
}

// Check for special moves (castling, en passant, promotion)
function checkSpecialMove(fromRow, fromCol, toRow, toCol) {
    const piece = gameState.board[fromRow][fromCol];

    // Check for pawn promotion
    if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
        return { type: 'promotion', fromRow, fromCol, toRow, toCol };
    }

    // TODO: Implement castling and en passant

    return null;
}

// Handle special moves
function handleSpecialMove(specialMove, fromRow, fromCol, toRow, toCol) {
    if (specialMove.type === 'promotion') {
        // Show promotion modal
        showPromotionModal(toRow, toCol);
    }
}

// Show promotion modal
function showPromotionModal(row, col) {
    const modal = document.getElementById('promotionModal');
    modal.style.display = 'block';

    // Set up promotion options
    const promotionPieces = document.querySelectorAll('.promotion-piece');
    promotionPieces.forEach(piece => {
        piece.onclick = function() {
            const pieceType = this.dataset.piece;
            promotePawn(row, col, pieceType);
            modal.style.display = 'none';
        };
    });
}

// Promote a pawn
function promotePawn(row, col, pieceType) {
    const color = gameState.board[row][col].color;
    gameState.board[row][col].type = pieceType;

    const cell = getCellElement(row, col);
    cell.innerHTML = '';
    cell.appendChild(document.createTextNode(getPieceSymbol(pieceType, color)));
}

// Highlight the last move
function highlightLastMove(fromRow, fromCol, toRow, toCol) {
    // Clear previous last move highlights
    document.querySelectorAll('.last-move').forEach(cell => {
        cell.classList.remove('last-move');
    });

    // Highlight new last move
    const fromCell = getCellElement(fromRow, fromCol);
    const toCell = getCellElement(toRow, toCol);

    fromCell.classList.add('last-move');
    toCell.classList.add('last-move');
}

// Check game status (check, checkmate, stalemate)
function checkGameStatus() {
    const kingPosition = findKing(gameState.currentPlayer);
    const inCheck = isSquareUnderAttack(kingPosition.row, kingPosition.col,
        gameState.currentPlayer === 'white' ? 'black' : 'white');

    // Check for checkmate or stalemate
    const hasLegalMoves = hasAnyLegalMoves(gameState.currentPlayer);

    if (inCheck && !hasLegalMoves) {
        // Checkmate
        gameState.gameOver = true;
        document.getElementById('status').textContent =
            `Checkmate! ${gameState.currentPlayer === 'white' ? 'Black' : 'White'} wins!`;
        document.getElementById('status').classList.add('checkmate');
    } else if (!inCheck && !hasLegalMoves) {
        // Stalemate
        gameState.gameOver = true;
        document.getElementById('status').textContent = 'Stalemate! The game is a draw.';
    } else if (inCheck) {
        // Check
        document.getElementById('status').textContent =
            `${gameState.currentPlayer === 'white' ? 'White' : 'Black'} is in check!`;
        document.getElementById('status').classList.add('check');

        // Highlight the king
        const kingCell = getCellElement(kingPosition.row, kingPosition.col);
        kingCell.classList.add('check');
    } else {
        document.getElementById('status').classList.remove('check');

        // Remove check highlight from king
        document.querySelectorAll('.check').forEach(cell => {
            if (cell !== document.getElementById('status')) {
                cell.classList.remove('check');
            }
        });
    }
}

// Find the king of a given color
function findKing(color) {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.type === 'king' && piece.color === color) {
                return { row, col };
            }
        }
    }
    return null;
}

// Check if a square is under attack by the opponent
function isSquareUnderAttack(row, col, attackerColor) {
    // Check for attacks from knights
    const knightMoves = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
    ];

    for (const [dr, dc] of knightMoves) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isValidSquare(newRow, newCol)) {
            const piece = gameState.board[newRow][newCol];
            if (piece && piece.type === 'knight' && piece.color === attackerColor) {
                return true;
            }
        }
    }

    // Check for attacks from sliding pieces (queen, rook, bishop)
    const directions = [
        [-1, -1], [-1, 1], [1, -1], [1, 1], // Diagonal
        [-1, 0], [1, 0], [0, -1], [0, 1]    // Straight
    ];

    for (const [dr, dc] of directions) {
        let newRow = row + dr;
        let newCol = col + dc;

        while (isValidSquare(newRow, newCol)) {
            const piece = gameState.board[newRow][newCol];

            if (piece) {
                if (piece.color === attackerColor) {
                    // Check if the piece can attack in this direction
                    if (dr === 0 || dc === 0) {
                        // Rook or queen attacking along a file or rank
                        if (piece.type === 'rook' || piece.type === 'queen') {
                            return true;
                        }
                    } else {
                        // Bishop or queen attacking diagonally
                        if (piece.type === 'bishop' || piece.type === 'queen') {
                            return true;
                        }
                    }

                    // King attacking from adjacent square
                    if (piece.type === 'king' &&
                        Math.abs(newRow - row) <= 1 && Math.abs(newCol - col) <= 1) {
                        return true;
                    }
                }
                break; // Piece blocking the path
            }

            newRow += dr;
            newCol += dc;
        }
    }

    // Check for pawn attacks
    const pawnDirection = attackerColor === 'white' ? -1 : 1;
    const pawnAttacks = [[pawnDirection, -1], [pawnDirection, 1]];

    for (const [dr, dc] of pawnAttacks) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isValidSquare(newRow, newCol)) {
            const piece = gameState.board[newRow][newCol];
            if (piece && piece.type === 'pawn' && piece.color === attackerColor) {
                return true;
            }
        }
    }

    return false;
}

// Check if a player has any legal moves
function hasAnyLegalMoves(color) {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.color === color) {
                const moves = calculateValidMoves(row, col);
                if (moves.length > 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

// Update game status display
function updateStatus() {
    const status = document.getElementById('status');

    if (gameState.gameOver) {
        return; // Status is set in checkGameStatus
    }

    if (gameState.selectedPiece) {
        const piece = gameState.board[gameState.selectedPiece.row][gameState.selectedPiece.col];
        status.textContent = `Selected ${piece.color} ${piece.type}. Choose a destination.`;
    } else {
        status.textContent = `${gameState.currentPlayer === 'white' ? 'White' : 'Black'}'s turn. Select a piece to move.`;
    }
}

// Update game info display
function updateGameInfo() {
    document.getElementById('moveCountDisplay').textContent = gameState.moveCount;
    document.getElementById('aiLevelDisplay').textContent =
        gameState.aiLevel.charAt(0).toUpperCase() + gameState.aiLevel.slice(1);
}

// Start the game timer
function startTimer() {
    gameState.startTime = new Date();
    gameState.timerInterval = setInterval(updateTimer, 1000);
}

// Update the game timer
function updateTimer() {
    if (gameState.startTime) {
        const now = new Date();
        const diff = Math.floor((now - gameState.startTime) / 1000);
        const minutes = Math.floor(diff / 60);
        const seconds = diff % 60;

        document.getElementById('gameTimeDisplay').textContent =
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

// Enhanced AI move function
function makeAIMove() {
    if (gameState.gameOver || gameState.currentPlayer !== 'black') return;

    // Get all possible moves with basic evaluation
    const allMoves = [];

    // Collect all possible moves with basic scoring
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.color === 'black') {
                const moves = calculateValidMoves(row, col);
                moves.forEach(move => {
                    const score = evaluateMove(row, col, move.row, move.col);
                    allMoves.push({
                        fromRow: row,
                        fromCol: col,
                        toRow: move.row,
                        toCol: move.col,
                        score: score
                    });
                });
            }
        }
    }

    if (allMoves.length > 0) {
        // Sort moves by score (highest first)
        allMoves.sort((a, b) => b.score - a.score);

        // Choose move based on AI level
        let chosenMove;
        const random = Math.random();

        switch (gameState.aiLevel) {
            case 'novice':
                // Novice: mostly random moves
                chosenMove = allMoves[Math.floor(Math.random() * allMoves.length)];
                break;
            case 'easy':
                // Easy: 70% random, 30% best
                chosenMove = random < 0.7 ? allMoves[Math.floor(Math.random() * allMoves.length)] : allMoves[0];
                break;
            case 'medium':
                // Medium: 50% best, 30% second best, 20% random
                if (random < 0.5) chosenMove = allMoves[0];
                else if (random < 0.8) chosenMove = allMoves[Math.min(1, allMoves.length - 1)];
                else chosenMove = allMoves[Math.floor(Math.random() * allMoves.length)];
                break;
            case 'hard':
                // Hard: 70% best, 20% second best, 10% third best
                if (random < 0.7) chosenMove = allMoves[0];
                else if (random < 0.9) chosenMove = allMoves[Math.min(1, allMoves.length - 1)];
                else chosenMove = allMoves[Math.min(2, allMoves.length - 1)];
                break;
            case 'advanced':
                // Advanced: 85% best, 15% second best
                chosenMove = random < 0.85 ? allMoves[0] : allMoves[Math.min(1, allMoves.length - 1)];
                break;
            case 'expert':
                // Expert: always best move
                chosenMove = allMoves[0];
                break;
            default:
                chosenMove = allMoves[0];
        }

        const moveResult = tryMove(chosenMove.fromRow, chosenMove.fromCol, chosenMove.toRow, chosenMove.toCol);

        if (moveResult.success) {
            movePiece(chosenMove.fromRow, chosenMove.fromCol, chosenMove.toRow, chosenMove.toCol, moveResult);
        }
    }
}

// Evaluate a move for the AI
function evaluateMove(fromRow, fromCol, toRow, toCol) {
    let score = 0;
    const piece = gameState.board[fromRow][fromCol];
    const targetPiece = gameState.board[toRow][toCol];

    // Piece values
    const pieceValues = {
        pawn: 10,
        knight: 30,
        bishop: 30,
        rook: 50,
        queen: 90,
        king: 900
    };

    // Capture scoring
    if (targetPiece) {
        score += pieceValues[targetPiece.type] * 0.8; // Value capturing opponent pieces
    }

    // Piece development (encourage moving pieces from starting positions)
    if (piece.type === 'pawn' && (fromRow === 1 || fromRow === 6)) {
        score += 5;
    }

    if (piece.type === 'knight' || piece.type === 'bishop') {
        // Encourage knights and bishops to move toward center
        const centerDistance = Math.abs(toRow - 3.5) + Math.abs(toCol - 3.5);
        score += (7 - centerDistance) * 0.5;
    }

    // King safety in early game
    if (gameState.moveCount < 20 && piece.type === 'king') {
        // Penalize moving king too early
        score -= 10;
    }

    // Check bonus
    const simulatedPiece = gameState.board[toRow][toCol];
    gameState.board[toRow][toCol] = piece;
    gameState.board[fromRow][fromCol] = null;

    const whiteKingPos = findKing('white');
    if (whiteKingPos && isSquareUnderAttack(whiteKingPos.row, whiteKingPos.col, 'black')) {
        score += 15; // Bonus for putting opponent in check
    }

    // Restore board
    gameState.board[fromRow][fromCol] = piece;
    gameState.board[toRow][toCol] = simulatedPiece;

    return score;
}

// Play move sound
function playMoveSound() {
    // Simple sound effect using the Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 440; // A4 note
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Setup event listeners for UI controls
function setupEventListeners() {
    // New Game button
    document.getElementById('newGameBtn').addEventListener('click', function() {
        initializeGame();
        document.getElementById('status').classList.remove('check', 'checkmate');
    });

    // Settings button
    document.getElementById('settingsBtn').addEventListener('click', function() {
        document.getElementById('settingsModal').style.display = 'flex';
        loadSettings();
    });

    // Rules button
    document.getElementById('rulesBtn').addEventListener('click', function() {
        document.getElementById('rulesModal').style.display = 'flex';
    });

    // Hint button
    document.getElementById('hintBtn').addEventListener('click', function() {
        if (gameState.selectedPiece) {
            // Show valid moves (already shown when piece is selected)
            alert('Valid moves are highlighted on the board.');
        } else {
            alert('Select a piece first to see possible moves.');
        }
    });

    // Close modals
    document.getElementById('closeSettings').addEventListener('click', function() {
        document.getElementById('settingsModal').style.display = 'none';
    });

    document.getElementById('closeRules').addEventListener('click', function() {
        document.getElementById('rulesModal').style.display = 'none';
    });

    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        const settingsModal = document.getElementById('settingsModal');
        const rulesModal = document.getElementById('rulesModal');

        if (event.target === settingsModal) {
            settingsModal.style.display = 'none';
        }

        if (event.target === rulesModal) {
            rulesModal.style.display = 'none';
        }
    });

    // Settings modal tabs
    document.querySelectorAll('.modal-tabs .tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.dataset.tab;

            // Update active tab
            document.querySelectorAll('.modal-tabs .tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            // Show corresponding content
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`${tabName}-tab`).classList.add('active');
        });
    });

    // Save settings
    document.getElementById('saveSettings').addEventListener('click', saveSettings);
    document.getElementById('applyAppearance').addEventListener('click', applyAppearance);
    document.getElementById('applySound').addEventListener('click', applySound);

    // Undo move
    document.getElementById('undoMove').addEventListener('click', function() {
        // Simple implementation - just reset the game
        if (confirm('Undo last move? This will restart the game.')) {
            initializeGame();
        }
    });

    // Flip board
    document.getElementById('flipBoard').addEventListener('click', function() {
        gameState.isFlipped = !gameState.isFlipped;
        applyBoardTheme(); // Reapply theme to update board orientation
    });

    // Theme samples
    document.querySelectorAll('.theme-sample').forEach(sample => {
        sample.addEventListener('click', function() {
            const theme = this.dataset.theme;
            document.getElementById('modalBoardTheme').value = theme;
        });
    });
}

// Load settings from game state
function loadSettings() {
    document.getElementById('modalDifficulty').value = gameState.aiLevel;
    document.getElementById('gameMode').value = gameState.gameMode;
    document.getElementById('modalBoardTheme').value = gameState.boardTheme;
    document.getElementById('modalPieceStyle').value = gameState.pieceStyle;
    document.getElementById('soundEffects').checked = gameState.soundEnabled;
}

// Save game settings
function saveSettings() {
    gameState.aiLevel = document.getElementById('modalDifficulty').value;
    gameState.gameMode = document.getElementById('gameMode').value;

    // Update AI level display
    document.getElementById('aiLevelDisplay').textContent =
        gameState.aiLevel.charAt(0).toUpperCase() + gameState.aiLevel.slice(1);

    alert('Settings saved!');
    document.getElementById('settingsModal').style.display = 'none';
}

// Apply appearance settings
function applyAppearance() {
    gameState.boardTheme = document.getElementById('modalBoardTheme').value;
    gameState.pieceStyle = document.getElementById('modalPieceStyle').value;

    applyBoardTheme();
    alert('Appearance settings applied!');
}

// Apply sound settings
function applySound() {
    gameState.soundEnabled = document.getElementById('soundEffects').checked;
    alert('Sound settings applied!');
}

// Apply board theme
function applyBoardTheme() {
    const root = document.documentElement;

    // Set board theme colors
    switch (gameState.boardTheme) {
        case 'classic':
            root.style.setProperty('--light-square', '#f0d9b5');
            root.style.setProperty('--dark-square', '#b58863');
            break;
        case 'green':
            root.style.setProperty('--light-square', '#e0f0d0');
            root.style.setProperty('--dark-square', '#80a080');
            break;
        case 'blue':
            root.style.setProperty('--light-square', '#d0e0f0');
            root.style.setProperty('--dark-square', '#6080a0');
            break;
        case 'gray':
            root.style.setProperty('--light-square', '#e0e0e0');
            root.style.setProperty('--dark-square', '#a0a0a0');
            break;
        case 'purple':
            root.style.setProperty('--light-square', '#e0d0f0');
            root.style.setProperty('--dark-square', '#9060a0');
            break;
    }

    // Apply board flip if needed
    const board = document.getElementById('chessBoard');
    if (gameState.isFlipped) {
        board.style.transform = 'rotate(180deg)';
    } else {
        board.style.transform = 'rotate(0deg)';
    }
}

// CSS variables for theming
document.documentElement.style.setProperty('--light-square', '#f0d9b5');
document.documentElement.style.setProperty('--dark-square', '#b58863');