// home/static/js/quiz.js
// Expose toggle function for timer options visibility
window.toggleTimerOptions = function() {
    const timerToggle = document.getElementById("timer-toggle");
    const timerOptions = document.getElementById("timer-options");
    if (timerToggle && timerOptions) {
        if (timerToggle.checked) {
            timerOptions.classList.remove("hidden");
        } else {
            timerOptions.classList.add("hidden");
        }
    }
};

// Expose timer option selection for quiz.js to use
window.setTimerSeconds = function(seconds) {
    window.selectedTimerSeconds = seconds;
};

document.addEventListener("DOMContentLoaded", () => {
    const quizSetup = document.getElementById("quiz-setup");
    const quizArea = document.getElementById("quiz-area");
    const quizResults = document.getElementById("quiz-results");
    const sectionSelect = document.getElementById("section-select");
    const questionCount = document.getElementById("question-count");
    const startQuizBtn = document.getElementById("start-quiz-btn");
    const progressText = document.getElementById("progress-text");
    const scoreDisplay = document.getElementById("score-display");
    const progressFill = document.getElementById("progress-fill");
    const questionText = document.getElementById("question-text");
    const optionsContainer = document.getElementById("options-container");
    const nextBtn = document.getElementById("next-btn");
    const finalScore = document.getElementById("final-score");
    const performanceMessage = document.getElementById("performance-message");
    const restartQuizBtn = document.getElementById("restart-quiz-btn");
    const newQuizBtn = document.getElementById("new-quiz-btn");
    const timerDisplay = document.getElementById("timer-display");
    const timerToggle = document.getElementById("timer-toggle");
    const timerOptions = document.getElementById("timer-options");

    let allWords = [];
    let quizWords = [];
    let currentWordIndex = 0;
    let correctAnswers = 0;
    let totalQuestions = 0;
    let currentQuizType = "word-to-translation";
    let selectedSectionId = "";
    let timerEnabled = false;
    let timerSeconds = 30;
    let timerInterval = null;
    let timeLeft = 0;
    let quizInProgress = false;

    // Warning modal for quiz abandonment
    const abandonQuizModal = document.createElement('div');
    abandonQuizModal.id = 'abandon-quiz-modal';
    abandonQuizModal.className = 'fixed inset-0 bg-black/80 flex items-center justify-center z-50 hidden';
    abandonQuizModal.innerHTML = `
      <div class="bg-[#141414] border border-[#2a2a2a] rounded-xl p-6 max-w-sm mx-4">
        <h3 class="text-lg font-semibold text-white mb-3">Leave Quiz?</h3>
        <p class="text-gray-400 text-sm mb-5">Your progress will be lost if you leave now. Are you sure you want to exit?</p>
        <div class="flex gap-3">
          <button id="stay-in-quiz" class="flex-1 py-2.5 bg-white text-black text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors">
            Continue Quiz
          </button>
          <button id="leave-quiz" class="flex-1 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors">
            Leave
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(abandonQuizModal);

    // Handle stay/leave buttons
    document.getElementById('stay-in-quiz').addEventListener('click', () => {
      abandonQuizModal.classList.add('hidden');
    });

    document.getElementById('leave-quiz').addEventListener('click', () => {
      abandonQuizModal.classList.add('hidden');
      quizInProgress = false;
      clearInterval(timerInterval);
      quizArea.classList.add('hidden');
      quizSetup.classList.remove('hidden');
    });

    // Browser beforeunload warning
    window.addEventListener('beforeunload', (e) => {
      if (quizInProgress) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    });

    // Quiz type buttons
    document.getElementById("quiz-type-translation-to-word").addEventListener("click", () => {
        setQuizType("translation-to-word");
    });

    document.getElementById("quiz-type-word-to-translation").addEventListener("click", () => {
        setQuizType("word-to-translation");
    });

    function setQuizType(type) {
        currentQuizType = type;
        const ttw = document.getElementById("quiz-type-translation-to-word");
        const wtt = document.getElementById("quiz-type-word-to-translation");
        
        ttw.classList.remove("selected", "bg-white", "border-white", "text-black");
        ttw.classList.add("bg-[#1a1a1a]", "border-[#2a2a2a]", "text-gray-300");
        
        wtt.classList.remove("selected", "bg-white", "border-white", "text-black");
        wtt.classList.add("bg-[#1a1a1a]", "border-[#2a2a2a]", "text-gray-300");
        
        if (type === "translation-to-word") {
            ttw.classList.remove("bg-[#1a1a1a]", "border-[#2a2a2a]", "text-gray-300");
            ttw.classList.add("selected", "bg-white", "border-white", "text-black");
        } else {
            wtt.classList.remove("bg-[#1a1a1a]", "border-[#2a2a2a]", "text-gray-300");
            wtt.classList.add("selected", "bg-white", "border-white", "text-black");
        }
    }

    // Load sections
    async function loadSections() {
        try {
            const response = await fetch("/get-sections/");
            const data = await response.json();
            sectionSelect.innerHTML = '<option value="">All Words</option>';
            data.sections.forEach((section) => {
                if (!section.is_default) {
                    const option = document.createElement("option");
                    option.value = section.id;
                    option.textContent = section.name;
                    option.dataset.wordCount = section.word_count || 0;
                    sectionSelect.appendChild(option);
                }
            });
            updateQuestionCount(0);
        } catch (error) {
            console.error("Error loading sections:", error);
        }
    }

    function updateQuestionCount(sectionId) {
        const url = sectionId
            ? `/get-words/?section_id=${sectionId}`
            : "/get-words/";
        fetch(url)
            .then(response => response.json())
            .then(data => {
                const count = data.words.length;
                questionCount.max = count;
                questionCount.value = count;
                document.getElementById("total-words-label").textContent = `Total: ${count} words`;
            })
            .catch(error => console.error("Error updating word count:", error));
    }

    sectionSelect.addEventListener("change", () => {
        const sectionId = parseInt(sectionSelect.value) || 0;
        updateQuestionCount(sectionId);
    });

    loadSections();

    startQuizBtn.addEventListener("click", startQuiz);
    nextBtn.addEventListener("click", nextQuestion);
    restartQuizBtn.addEventListener("click", restartQuiz);
    newQuizBtn.addEventListener("click", newQuiz);
    document.getElementById("back-to-setup-btn").addEventListener("click", () => {
        console.log('Back button clicked, quizInProgress:', quizInProgress);
        if (quizInProgress) {
            console.log('Showing abandon modal');
            abandonQuizModal.classList.remove('hidden');
        } else {
            console.log('No quiz in progress, going back to setup');
            clearInterval(timerInterval);
            quizArea.classList.add("hidden");
            quizSetup.classList.remove("hidden");
        }
    });

    async function startQuiz() {
        selectedSectionId = sectionSelect.value;
        const count = parseInt(questionCount.value) || 10;

        // Get timer settings
        timerEnabled = timerToggle.checked;
        if (timerEnabled) {
            timerSeconds = window.selectedTimerSeconds || 30;
        }

        try {
            const url = selectedSectionId
                ? `/get-words/?section_id=${selectedSectionId}`
                : "/get-words/";
            const response = await fetch(url);
            const data = await response.json();
            allWords = data.words;

            if (allWords.length === 0) {
                alert("No words available for quiz.");
                return;
            }

            quizWords = [...allWords].sort(() => Math.random() - 0.5).slice(0, Math.min(count, allWords.length));
            totalQuestions = quizWords.length;
            currentWordIndex = 0;
            correctAnswers = 0;

            quizSetup.classList.add("hidden");
            quizArea.classList.remove("hidden");
            quizResults.classList.add("hidden");
            quizInProgress = true;
            console.log('Quiz started, quizInProgress set to:', quizInProgress);

            showQuestion();
        } catch (error) {
            console.error("Error starting quiz:", error);
            alert("Error loading words. Please try again.");
        }
    }

    function showQuestion() {
        // Always get fresh timer settings
        const toggle = document.getElementById("timer-toggle");
        timerEnabled = toggle ? toggle.checked : false;
        if (timerEnabled) {
            timerSeconds = window.selectedTimerSeconds || 30;
        }
        const word = quizWords[currentWordIndex];

        if (currentQuizType === "translation-to-word") {
            questionText.textContent = word.translation || word.meaning;
        } else {
            questionText.textContent = word.word;
        }

        progressText.textContent = `Question ${currentWordIndex + 1}/${totalQuestions}`;
        scoreDisplay.textContent = `${correctAnswers}/${totalQuestions}`;
        progressFill.style.width = `${((currentWordIndex + 1) / totalQuestions) * 100}%`;

        // Timer
        if (timerEnabled && timerDisplay) {
            timerDisplay.classList.remove("hidden");
            timeLeft = timerSeconds;
            updateTimerDisplay();
            clearInterval(timerInterval);
            timerInterval = setInterval(() => {
                timeLeft--;
                updateTimerDisplay();
                if (timeLeft <= 0) {
                    clearInterval(timerInterval);
                    autoSubmit();
                }
            }, 1000);
        } else if (timerDisplay) {
            timerDisplay.classList.add("hidden");
            timerDisplay.style.display = "none";
        }

        optionsContainer.innerHTML = "";
        nextBtn.classList.add("hidden");

        const correctAnswer = currentQuizType === "translation-to-word" ? word.word : (word.translation || word.meaning);
        const options = generateOptions(word, correctAnswer);

        options.forEach((option) => {
            const btn = document.createElement("button");
            btn.className = "w-full p-3 text-left bg-[#1a1a1a] border border-[#2a2a2a] text-gray-300 rounded-lg hover:bg-[#222] transition-colors cursor-pointer";
            btn.textContent = option;
            btn.style.cssText = "cursor: pointer; user-select: none;";
            btn.addEventListener("click", () => selectAnswer(option, correctAnswer, btn));
            optionsContainer.appendChild(btn);
        });
    }

    function generateOptions(currentWord, correctAnswer) {
        const options = [correctAnswer];
        const otherWords = allWords.filter(w => w.id !== currentWord.id);

        for (let i = 0; i < 3 && i < otherWords.length; i++) {
            const randomIndex = Math.floor(Math.random() * otherWords.length);
            const option = currentQuizType === "translation-to-word"
                ? otherWords[randomIndex].word
                : (otherWords[randomIndex].translation || otherWords[randomIndex].meaning);
            if (!options.includes(option)) {
                options.push(option);
            }
            otherWords.splice(randomIndex, 1);
        }

        while (options.length < 4) {
            options.push("Option " + (options.length + 1));
        }

        return options.sort(() => Math.random() - 0.5);
    }

    function selectAnswer(selected, correct, btn) {
        const buttons = optionsContainer.querySelectorAll("button");
        buttons.forEach(b => b.disabled = true);

        if (selected === correct) {
            correctAnswers++;
            btn.classList.add("bg-green-600", "border-green-500");
        } else {
            btn.classList.add("bg-red-600", "border-red-500");
            buttons.forEach(b => {
                if (b.textContent === correct) {
                    b.classList.add("bg-green-600", "border-green-500");
                }
            });
        }

        scoreDisplay.textContent = `${correctAnswers}/${totalQuestions}`;
        nextBtn.classList.remove("hidden");
        clearInterval(timerInterval);
    }

    function updateTimerDisplay() {
        if (timerDisplay) {
            timerDisplay.textContent = timeLeft;
        }
        if (timeLeft <= 5) {
            timerDisplay.classList.add("text-red-500");
        } else {
            timerDisplay.classList.remove("text-red-500");
        }
    }

    function autoSubmit() {
        const buttons = optionsContainer.querySelectorAll("button");
        buttons.forEach(b => b.disabled = true);
        
        const word = quizWords[currentWordIndex];
        const correct = currentQuizType === "translation-to-word" ? word.word : (word.translation || word.meaning);
        
        buttons.forEach(b => {
            if (b.textContent === correct) {
                b.classList.add("bg-green-600", "border-green-500");
            }
        });
        
        scoreDisplay.textContent = `${correctAnswers}/${totalQuestions}`;
        nextBtn.classList.remove("hidden");
    }

    function nextQuestion() {
        currentWordIndex++;
        if (currentWordIndex >= totalQuestions) {
            showResults();
        } else {
            showQuestion();
        }
    }

    function showResults() {
        quizInProgress = false;
        clearInterval(timerInterval);
        timerDisplay.classList.add("hidden");
        quizArea.classList.add("hidden");
        quizResults.classList.remove("hidden");

        const percentage = Math.round((correctAnswers / totalQuestions) * 100);
        finalScore.textContent = `${correctAnswers}/${totalQuestions} (${percentage}%)`;

        if (percentage >= 90) {
            performanceMessage.textContent = "Excellent! You're a vocabulary master!";
        } else if (percentage >= 70) {
            performanceMessage.textContent = "Great job! You know your words well!";
        } else if (percentage >= 50) {
            performanceMessage.textContent = "Good effort! Keep practicing!";
        } else {
            performanceMessage.textContent = "Keep learning! You'll get better!";
        }
    }

    function restartQuiz() {
        quizWords = [...allWords].sort(() => Math.random() - 0.5).slice(0, totalQuestions);
        currentWordIndex = 0;
        correctAnswers = 0;
        quizInProgress = true;

        quizResults.classList.add("hidden");
        quizArea.classList.remove("hidden");
        showQuestion();
    }

    function newQuiz() {
        quizInProgress = false;
        quizResults.classList.add("hidden");
        quizArea.classList.add("hidden");
        quizSetup.classList.remove("hidden");
    }
});
