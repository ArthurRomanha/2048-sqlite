document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const scoreDisplay = document.getElementById('score');
    const highScoreDisplay = document.getElementById('high-score');
    const restartButton = document.getElementById('restart-button');
    let board = [];
    let score = 0;
    let highScore = 0;
    let hasWon = false;
    const size = 4;
    const localStorageHighScoreKey = '2048_high_score';

    // Touch controls variables
    let startX = 0;
    let startY = 0;
    let endX = 0;
    let endY = 0;

    function loadHighScore() {
        highScore = parseInt(localStorage.getItem(localStorageHighScoreKey) || '0');
        highScoreDisplay.textContent = highScore;
    }

    function saveHighScore() {
        localStorage.setItem(localStorageHighScoreKey, highScore.toString());
    }

    function updateHighScore() {
        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            saveHighScore();
        }
    }

    function createBoard() {
        board = [];
        score = 0;
        hasWon = false;
        scoreDisplay.textContent = score;
        gameBoard.innerHTML = '';
        for (let i = 0; i < size * size; i++) {
            const tile = document.createElement('div');
            tile.classList.add('tile');
            tile.textContent = '';
            gameBoard.appendChild(tile);
            board.push(0);
        }
        addRandomTile();
        addRandomTile();
        updateBoardView();
    }

    function addRandomTile() {
        const availableTiles = [];
        for (let i = 0; i < board.length; i++) {
            if (board[i] === 0) {
                availableTiles.push(i);
            }
        }
        if (availableTiles.length > 0) {
            const randomIndex = availableTiles[Math.floor(Math.random() * availableTiles.length)];
            board[randomIndex] = Math.random() < 0.9 ? 2 : 4;
            
            // Add animation class to new tile
            setTimeout(() => {
                const tiles = document.querySelectorAll('.tile');
                tiles[randomIndex].classList.add('tile-new');
                setTimeout(() => {
                    tiles[randomIndex].classList.remove('tile-new');
                }, 200);
            }, 50);
        }
    }

    function updateBoardView() {
        const tiles = document.querySelectorAll('.tile');
        for (let i = 0; i < board.length; i++) {
            const tile = tiles[i];
            const value = board[i];
            tile.textContent = value === 0 ? '' : value;
            tile.className = 'tile';
            if (value !== 0) {
                tile.classList.add(`tile-${value}`);
            }
        }
    }

    function addMergeAnimation(index) {
        const tiles = document.querySelectorAll('.tile');
        tiles[index].classList.add('tile-merged');
        setTimeout(() => {
            tiles[index].classList.remove('tile-merged');
        }, 200);
    }

    function slide(row) {
        let newRow = row.filter(val => val !== 0);
        const missing = size - newRow.length;
        const zeros = Array(missing).fill(0);
        newRow = newRow.concat(zeros);
        return newRow;
    }

    function combine(row, direction, rowIndex) {
        let mergedPositions = [];
        for (let i = 0; i < size - 1; i++) {
            if (row[i] === row[i + 1] && row[i] !== 0) {
                row[i] *= 2;
                score += row[i];
                row[i + 1] = 0;
                
                // Calculate actual position for animation
                let actualPosition;
                if (direction === 'left') {
                    actualPosition = rowIndex * size + i;
                } else if (direction === 'right') {
                    actualPosition = rowIndex * size + (size - 1 - i);
                } else if (direction === 'up') {
                    actualPosition = i * size + rowIndex;
                } else if (direction === 'down') {
                    actualPosition = (size - 1 - i) * size + rowIndex;
                }
                mergedPositions.push(actualPosition);
            }
        }
        
        // Add merge animations
        mergedPositions.forEach(pos => {
            setTimeout(() => addMergeAnimation(pos), 100);
        });
        
        return row;
    }

    function move(direction) {
        let originalBoard = board.join(',');
        let newBoard = [...board];

        // Convert to 2D matrix for easier manipulation
        let matrix = [];
        for (let i = 0; i < size; i++) {
            matrix.push(newBoard.slice(i * size, i * size + size));
        }

        // Process movement based on direction
        if (direction === 'left') {
            for (let i = 0; i < size; i++) {
                matrix[i] = slide(matrix[i]);
                matrix[i] = combine(matrix[i], direction, i);
                matrix[i] = slide(matrix[i]);
            }
        } else if (direction === 'right') {
            for (let i = 0; i < size; i++) {
                matrix[i] = matrix[i].reverse();
                matrix[i] = slide(matrix[i]);
                matrix[i] = combine(matrix[i], direction, i);
                matrix[i] = slide(matrix[i]);
                matrix[i] = matrix[i].reverse();
            }
        } else if (direction === 'up') {
            for (let j = 0; j < size; j++) {
                let column = [];
                for (let i = 0; i < size; i++) {
                    column.push(matrix[i][j]);
                }
                column = slide(column);
                column = combine(column, direction, j);
                column = slide(column);
                for (let i = 0; i < size; i++) {
                    matrix[i][j] = column[i];
                }
            }
        } else if (direction === 'down') {
            for (let j = 0; j < size; j++) {
                let column = [];
                for (let i = 0; i < size; i++) {
                    column.push(matrix[i][j]);
                }
                column = column.reverse();
                column = slide(column);
                column = combine(column, direction, j);
                column = slide(column);
                column = column.reverse();
                for (let i = 0; i < size; i++) {
                    matrix[i][j] = column[i];
                }
            }
        }

        // Convert back to 1D array
        board = matrix.flat();

        // Check if board changed and add new tile
        if (board.join(',') !== originalBoard) {
            addRandomTile();
            updateBoardView();
            scoreDisplay.textContent = score;
            updateHighScore();
            
            // Check for win condition (only show once)
            if (board.includes(2048) && !hasWon) {
                hasWon = true;
                setTimeout(() => {
                    if (confirm('Parabéns! Você chegou ao 2048!\nDeseja continuar jogando?')) {
                        // Continue playing
                    } else {
                        createBoard();
                    }
                }, 100);
            }
            
            // Check for game over
            if (isGameOver()) {
                setTimeout(() => {
                    alert(`Game Over! Não há mais movimentos possíveis.\n\nPontuação Final: ${score}\nRecorde: ${highScore}`);
                }, 100);
            }
        }
    }

    function isGameOver() {
        // Check if there are any empty tiles
        if (board.includes(0)) {
            return false;
        }

        // Check if any adjacent tiles can be combined
        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                const currentIndex = i * size + j;
                const currentValue = board[currentIndex];

                // Check right neighbor
                if (j < size - 1 && board[currentIndex + 1] === currentValue) {
                    return false;
                }

                // Check bottom neighbor
                if (i < size - 1 && board[currentIndex + size] === currentValue) {
                    return false;
                }
            }
        }

        return true;
    }

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            move('up');
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            move('down');
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            move('left');
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            move('right');
        }
    });

    // Touch controls
    gameBoard.addEventListener('touchstart', (e) => {
        e.preventDefault();
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    });

    gameBoard.addEventListener('touchend', (e) => {
        e.preventDefault();
        endX = e.changedTouches[0].clientX;
        endY = e.changedTouches[0].clientY;
        handleSwipe();
    });

    function handleSwipe() {
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const minSwipeDistance = 50;

        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            // Horizontal swipe
            if (Math.abs(deltaX) > minSwipeDistance) {
                if (deltaX > 0) {
                    move('right');
                } else {
                    move('left');
                }
            }
        } else {
            // Vertical swipe
            if (Math.abs(deltaY) > minSwipeDistance) {
                if (deltaY > 0) {
                    move('down');
                } else {
                    move('up');
                }
            }
        }
    }

    restartButton.addEventListener('click', createBoard);

    loadHighScore();
    createBoard();
});