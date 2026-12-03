const MESSAGE = document.getElementById("message");
const QUESTION_CONTAINER = document.getElementById("Question_container");
const SUBMIT = document.getElementById("Submit");
const START_BUTTON = document.getElementById("StartQuizButton");
const START_SCREEN = document.getElementById("startScreen");
const QUIZ_HEADER = document.getElementById("quizHeader");
const QUIZ_MAIN = document.getElementById("quizMain");
const QUIZ_ID = new URLSearchParams(window.location.search).get('id');

const ANSWER_STORAGE_KEY = `quiz_answers_${QUIZ_ID}`;
const QUIZ_STATE_KEY = `quiz_state_${QUIZ_ID}`;
const MAX_VIOLATIONS = 2;
const DEVTOOLS_SIZE_THRESHOLD = 150;

let antiCheatInterval = null;
let quizStarted = false;

disableInspect();

if (START_BUTTON) {
    START_BUTTON.addEventListener('click', startProtectedQuiz);
}

async function startProtectedQuiz() {
    if (!QUIZ_ID) {
        alert("Quiz ID is missing from URL.");
        return;
    }

    const enteredFullscreen = await enableFullscreenMode();
    if (!enteredFullscreen) {
        alert("Please allow fullscreen to start the quiz.");
        return;
    }

    START_BUTTON.disabled = true;
    disableInspect();
    registerAntiCheat();
    await loadQuiz();
}

async function enableFullscreenMode() {
    const el = document.documentElement;
    try {
        if (document.fullscreenElement) {
            return true;
        }

        if (el.requestFullscreen) {
            await el.requestFullscreen();
            return true;
        }

        if (el.webkitRequestFullscreen) {
            el.webkitRequestFullscreen();
            return true;
        }

        if (el.msRequestFullscreen) {
            el.msRequestFullscreen();
            return true;
        }
    } catch (error) {
        console.error("Fullscreen error:", error);
    }

    return !!document.fullscreenElement;
}

function disableInspect() {
    document.addEventListener('contextmenu', (event) => event.preventDefault());
    document.addEventListener('keydown', (event) => {
        const key = String(event.key || '').toLowerCase();
        const blockedCtrlKeys = ['u', 'i', 'j', 's', 'c'];

        if (key === 'f12') {
            event.preventDefault();
        }

        if ((event.ctrlKey || event.metaKey) && blockedCtrlKeys.includes(key)) {
            event.preventDefault();
        }

        if ((event.ctrlKey || event.metaKey) && event.shiftKey && ['i', 'j', 'c'].includes(key)) {
            event.preventDefault();
        }
    });
}

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            cookie = cookie.trim();
            if (cookie.startsWith(name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

function loadQuizState() {
    try {
        return JSON.parse(localStorage.getItem(QUIZ_STATE_KEY)) || { violations: 0, submitted: false };
    } catch (error) {
        return { violations: 0, submitted: false };
    }
}

function saveQuizState(nextState) {
    localStorage.setItem(QUIZ_STATE_KEY, JSON.stringify(nextState));
}

function clearQuizStorage() {
    localStorage.removeItem(ANSWER_STORAGE_KEY);
    localStorage.removeItem(QUIZ_STATE_KEY);
}

function saveAnswers() {
    const answers = collectAnswers().filter(item => item.answer);
    localStorage.setItem(ANSWER_STORAGE_KEY, JSON.stringify(answers));
}

function restoreAnswers() {
    let savedAnswers = [];
    try {
        savedAnswers = JSON.parse(localStorage.getItem(ANSWER_STORAGE_KEY)) || [];
    } catch (error) {
        savedAnswers = [];
    }

    savedAnswers.forEach((item) => {
        const questionId = String(item.question);
        const answer = item.answer;
        if (!answer) {
            return;
        }

        const radios = document.querySelectorAll(`input[type="radio"][name="${questionId}"]`);
        for (const radio of radios) {
            if (radio.value === answer) {
                radio.checked = true;
                return;
            }
        }

        const textarea = document.querySelector(`textarea[data-question-id="${questionId}"]`);
        if (textarea) {
            textarea.value = answer;
        }
    });
}

function registerAnswerAutosave() {
    QUESTION_CONTAINER.addEventListener('change', saveAnswers);
    QUESTION_CONTAINER.addEventListener('input', saveAnswers);
}

function registerAntiCheat() {
    if (registerAntiCheat._registered) {
        return;
    }
    registerAntiCheat._registered = true;

    function quizIsActive() {
        return quizStarted && !submitQuiz._submitting;
    }

    function handleViolation(reason) {
        const currentState = loadQuizState();
        if (currentState.submitted || !quizIsActive()) {
            return;
        }

        const violations = (currentState.violations || 0) + 1;
        saveQuizState({ ...currentState, violations });

        if (violations >= MAX_VIOLATIONS) {
            alert(`${reason}. Quiz will be auto-submitted.`);
            submitQuiz(true);
            return;
        }

        alert(`${reason}. Warning ${violations}/${MAX_VIOLATIONS}.`);
        enableFullscreenMode();
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            handleViolation('Tab switching is not allowed during the quiz');
        }
    });

    window.addEventListener('blur', () => {
        if (quizIsActive()) {
            handleViolation('Leaving the quiz window is not allowed');
        }
    });

    document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && quizIsActive()) {
            handleViolation('Fullscreen exit detected');
        }
    });

    antiCheatInterval = window.setInterval(() => {
        if (!quizIsActive()) {
            return;
        }

        const widthGap = window.outerWidth - window.innerWidth;
        const heightGap = window.outerHeight - window.innerHeight;
        const devToolsLikelyOpen = widthGap > DEVTOOLS_SIZE_THRESHOLD || heightGap > DEVTOOLS_SIZE_THRESHOLD;

        if (devToolsLikelyOpen) {
            handleViolation('Developer tools detected');
        }

        if (!document.fullscreenElement) {
            handleViolation('Fullscreen is required during the quiz');
        }
    }, 1000);
}

async function loadQuiz() {
    const res = await fetch("/display_quiz/", {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken'),
        },
        body: JSON.stringify({
            id: QUIZ_ID,
        })
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success" || !data.data) {
        alert(data.message || "Failed to load quiz.");
        START_BUTTON.disabled = false;
        return;
    }

    QUESTION_CONTAINER.innerHTML = "";

    const quiz = data.data;
    const questions = quiz.Questions || [];

    if (!Array.isArray(questions) || questions.length === 0) {
        alert("No questions found for this quiz.");
        START_BUTTON.disabled = false;
        return;
    }

    const remainingSeconds = Number(quiz.remaining_seconds);
    if (remainingSeconds <= 0) {
        alert("Time is already over for this attempt. Please start again.");
        clearQuizStorage();
        window.location.href = "/take_quiz/";
        return;
    }

    for (let i = 0; i < questions.length; i++) {
        const currentQuestion = questions[i];
        const BLOCK = document.createElement('div');
        const QUESTION = document.createElement('h3');
        QUESTION.textContent = `Q${currentQuestion.question_number}: ${currentQuestion.question}`;
        const LIST = document.createElement('div');

        if (currentQuestion.type === "DAT") {
            const input = document.createElement('textarea');
            input.classList.add('option-text');
            input.setAttribute('rows', '3');
            input.setAttribute('placeholder', 'Enter your answer...');
            input.dataset.questionId = String(currentQuestion.question_id);
            input.style.width = "100%";
            LIST.appendChild(input);
        } else {
            for (let j = 0; j < currentQuestion.options.length; j++) {
                const optText = currentQuestion.options[j];
                const safeId = `q${currentQuestion.question_id}_opt${j}`;

                const label = document.createElement('label');
                label.classList.add('option');
                label.setAttribute('for', safeId);

                const input = document.createElement('input');
                input.type = 'radio';
                input.id = safeId;
                input.name = `${currentQuestion.question_id}`;
                input.value = optText;
                input.classList.add('option-input');

                const span = document.createElement('span');
                span.classList.add('option-text');
                span.textContent = optText;

                label.appendChild(input);
                label.appendChild(span);
                LIST.appendChild(label);
                LIST.appendChild(document.createElement('br'));
            }
        }

        BLOCK.appendChild(QUESTION);
        BLOCK.appendChild(LIST);
        QUESTION_CONTAINER.appendChild(BLOCK);
    }

    START_SCREEN.classList.add('hidden');
    QUIZ_HEADER.classList.remove('hidden');
    QUIZ_MAIN.classList.remove('hidden');
    quizStarted = true;
    startCountdown(remainingSeconds);
    restoreAnswers();
    registerAnswerAutosave();
}

async function submitQuiz(auto = false) {
    if (submitQuiz._submitting) {
        return;
    }
    submitQuiz._submitting = true;

    const answers = collectAnswers();

    document.querySelectorAll('input[type="radio"]').forEach(i => i.disabled = true);
    document.querySelectorAll('textarea[data-question-id]').forEach(i => i.disabled = true);

    const timerSpan = document.getElementById('timer');
    if (timerSpan) {
        timerSpan.textContent = 'Submitting...';
    }

    try {
        const res = await fetch('/submit_quiz/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken'),
            },
            body: JSON.stringify({
                auto_submit: !!auto,
                id: QUIZ_ID,
                answers: answers
            })
        });
        const json = await res.json();
        if (!res.ok || json.status !== "success") {
            throw new Error(json.message || "Submission failed");
        }

        const state = loadQuizState();
        saveQuizState({ ...state, submitted: true });

        const score = json.Score ?? json.score;
        const participantName = json.participant_name || 'Participant';
        const scoreText = (score !== undefined && score !== null) ? `Score: ${score}` : '';
        const titleText = auto ? 'Quiz Auto Submitted' : 'Quiz Submitted Successfully!';

        alert(`${participantName}, your quiz has been submitted. ${scoreText}`);

        document.getElementById('BOL').innerHTML = `
            <div class="success-message">
                <div class="checkmark">OK</div>
                <h2>${titleText}</h2>
                <p>${scoreText}</p>
                <p class="redirect-text">Redirecting to results...</p>
            </div>
        `;
        MESSAGE.style.animationDuration = '10s';
        MESSAGE.style.display = 'flex';
        quizStarted = false;
        clearQuizStorage();

        setTimeout(() => {
            window.location.href = `/result/?score=${score}`;
        }, 2000);

        if (window._quizTimerInterval) {
            clearInterval(window._quizTimerInterval);
            window._quizTimerInterval = null;
        }
        if (antiCheatInterval) {
            clearInterval(antiCheatInterval);
            antiCheatInterval = null;
        }
    } catch (err) {
        console.error('Submit error', err);
        alert(err.message || 'Failed to submit quiz. Please check your connection.');
        document.querySelectorAll('input[type="radio"]').forEach(i => i.disabled = false);
        document.querySelectorAll('textarea[data-question-id]').forEach(i => i.disabled = false);
        submitQuiz._submitting = false;
    }
}

function collectAnswers() {
    const radios = document.querySelectorAll('input[type="radio"]');
    const groups = {};

    radios.forEach(radio => {
        const name = radio.name || '__noname';
        if (!(name in groups)) {
            groups[name] = null;
        }
        if (radio.checked) {
            groups[name] = radio.value ?? radio.id ?? null;
        }
    });

    const answers = Object.keys(groups).map(name => ({
        question: name,
        answer: groups[name]
    }));

    const datInputs = document.querySelectorAll('textarea[data-question-id]');
    datInputs.forEach(input => {
        answers.push({
            question: input.dataset.questionId,
            answer: input.value ? input.value.trim() : null
        });
    });

    return answers;
}

function formatTime(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
}

function startCountdown(initialSeconds) {
    const timerEl = document.getElementById('timer');
    if (!timerEl) {
        return;
    }

    let remaining = initialSeconds;
    timerEl.textContent = formatTime(remaining);

    if (window._quizTimerInterval) {
        clearInterval(window._quizTimerInterval);
    }

    window._quizTimerInterval = setInterval(() => {
        remaining -= 1;
        if (remaining < 0) {
            clearInterval(window._quizTimerInterval);
            window._quizTimerInterval = null;
            submitQuiz(true);
            return;
        }
        timerEl.textContent = formatTime(remaining);
    }, 1000);
}

if (SUBMIT) {
    SUBMIT.addEventListener('click', submitQuiz);
}

window.addEventListener('beforeunload', (event) => {
    if (!submitQuiz._submitting && quizStarted) {
        saveAnswers();
        event.preventDefault();
        event.returnValue = '';
    }
});

MESSAGE.addEventListener('animationend', () => {
    MESSAGE.style.display = 'none';
});

MESSAGE.addEventListener('animationstart', () => {
    document.body.style.overflow = 'hidden';
});

MESSAGE.addEventListener('animationend', () => {
    document.body.style.overflow = '';
});
