document.addEventListener("DOMContentLoaded", () => {
    display_quiz();
    setupSearch();
    setupFilters();
});

let allQuizzes = [];
let filteredQuizzes = [];
let currentFilter = "all";

function redirectToLogin() {
    alert("Please login first to take a quiz.");
    window.location.href = LOGIN_URL;
}

function display_quiz() {
    const QUIZZ_CONTAINER = document.getElementById("quiz_container");
    const LOADING_STATE = document.getElementById("loadingState");
    const ERROR_STATE = document.getElementById("errorState");
    const EMPTY_STATE = document.getElementById("emptyState");

    if (!QUIZZ_CONTAINER) {
        console.error("Element with id 'quiz_container' not found in HTML");
        return;
    }

    LOADING_STATE.style.display = "flex";
    QUIZZ_CONTAINER.innerHTML = "";
    ERROR_STATE.style.display = "none";
    EMPTY_STATE.style.display = "none";

    fetch('/get_quiz/')
        .then(response => response.json())
        .then(data => {
            LOADING_STATE.style.display = "none";

            if (data.status === "success" && data.quizzes && data.quizzes.length > 0) {
                allQuizzes = data.quizzes.map((quiz) => ({
                    id: quiz.id,
                    title: quiz.title,
                    duration: String(quiz.duration),
                    topic: quiz.topic,
                    question_count: quiz.question_count || 0
                }));
                filteredQuizzes = [...allQuizzes];
                renderQuizzes(filteredQuizzes);
            } else {
                EMPTY_STATE.style.display = "block";
            }
        })
        .catch(err => {
            LOADING_STATE.style.display = "none";
            ERROR_STATE.style.display = "block";
            console.error("Fetch failed:", err);
        });
}

function renderQuizzes(quizzes) {
    const QUIZZ_CONTAINER = document.getElementById("quiz_container");
    const EMPTY_STATE = document.getElementById("emptyState");

    QUIZZ_CONTAINER.innerHTML = "";

    if (quizzes.length === 0) {
        EMPTY_STATE.style.display = "block";
        return;
    }

    EMPTY_STATE.style.display = "none";

    quizzes.forEach((quiz, index) => {
        const quizCard = createQuizCard(quiz, index);
        QUIZZ_CONTAINER.appendChild(quizCard);
    });
}

function createQuizCard(quiz, index) {
    const card = document.createElement('a');
    card.href = `${url}?id=${quiz.id}`;
    card.className = 'quiz-card';
    card.style.animation = `fadeInUp 0.6s ease ${0.05 * index}s both`;

    card.addEventListener('click', (event) => {
        if (!IS_LOGGED_IN) {
            event.preventDefault();
            redirectToLogin();
        }
    });

    const categoryColors = {
        'Science': { bg: '#f093fb', text: '#f5576c' },
        'History': { bg: '#4facfe', text: '#00f2fe' },
        'Geography': { bg: '#43e97b', text: '#38f9d7' },
        'Mathematics': { bg: '#fa709a', text: '#fee140' },
        'Literature': { bg: '#30cfd0', text: '#330867' },
        'Technology': { bg: '#a8edea', text: '#fed6e3' },
        'Sports': { bg: '#ff9a56', text: '#ff6a88' },
        'General Knowledge': { bg: '#667eea', text: '#764ba2' }
    };

    const colors = categoryColors[quiz.topic] || { bg: '#667eea', text: '#764ba2' };
    const durationNum = parseInt(quiz.duration, 10);
    const durationText = durationNum >= 60
        ? `${Math.floor(durationNum / 60)}h ${durationNum % 60}m`
        : `${durationNum}m`;
    const difficulty = durationNum <= 10 ? 'Easy' : durationNum <= 30 ? 'Medium' : 'Hard';

    card.innerHTML = `
        <div class="quiz-card-header" style="background: linear-gradient(135deg, ${colors.bg} 0%, ${colors.text} 100%);">
            <h3 class="quiz-card-title">${quiz.title}</h3>
        </div>
        <div class="quiz-card-body">
            <span class="category-badge" style="background: linear-gradient(135deg, ${colors.bg} 0%, ${colors.text} 100%);">
                ${quiz.topic}
            </span>
            <div class="quiz-meta">
                <div class="meta-item">
                    <span class="meta-icon">Time</span>
                    <div>
                        <span class="meta-label">Duration</span>
                        <span class="meta-value">${durationText}</span>
                    </div>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">Level</span>
                    <div>
                        <span class="meta-value">${difficulty}</span>
                    </div>
                </div>
            </div>
        </div>
        <div class="quiz-card-footer">
            <button class="btn-start" data-quiz-link="${url}?id=${quiz.id}">
                <span>Play</span>
                Start Quiz
            </button>
            <div class="difficulty-indicator"></div>
        </div>
    `;

    const startButton = card.querySelector('.btn-start');
    startButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!IS_LOGGED_IN) {
            redirectToLogin();
            return;
        }

        window.location.href = startButton.dataset.quizLink;
    });

    return card;
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase().trim();
            filterAndRender(searchTerm);
        });
    }
}

function setupFilters() {
    const chips = document.querySelectorAll('.chip');

    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentFilter = chip.dataset.filter;
            filterAndRender();
        });
    });

    if (chips.length > 0) {
        chips[0].classList.add('active');
    }
}

function filterAndRender(searchTerm = '') {
    filteredQuizzes = allQuizzes.filter(quiz => {
        const topicMatch = currentFilter === 'all' || quiz.topic === currentFilter;
        const searchMatch = searchTerm === ''
            || quiz.title.toLowerCase().includes(searchTerm)
            || quiz.topic.toLowerCase().includes(searchTerm);

        return topicMatch && searchMatch;
    });

    renderQuizzes(filteredQuizzes);
}
