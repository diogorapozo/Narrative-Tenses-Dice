const studentNameInput = document.getElementById('student-name');
const sentenceInputs = document.querySelectorAll('.sentence-input');
const tenseSelects = document.querySelectorAll('.tense-select');
const checkBtns = document.querySelectorAll('.check-btn');
const editBtns = document.querySelectorAll('.edit-btn');
const sendBtn = document.getElementById('send-btn');
const resetBtn = document.getElementById('reset-btn');

// Dark Mode Toggle
document.getElementById('contrast-toggle').addEventListener('click', function() {
    document.body.classList.toggle('high-contrast');
    if (document.body.classList.contains('high-contrast')) {
        this.innerText = '☀️ Light Mode';
    } else {
        this.innerText = '🌓 Dark Mode';
    }
});

// Auto-expand textarea to fit notebook lines
sentenceInputs.forEach(textarea => {
    textarea.addEventListener('input', function() {
        this.style.height = '40px'; 
        let scrollHeight = this.scrollHeight;
        let lines = Math.ceil(scrollHeight / 40);
        this.style.height = (lines * 40) + 'px';
        
        const index = this.getAttribute('data-index');
        localStorage.setItem(`storyCreation_sentence_${index}`, this.value);
    });
});

// Load Local Storage
function loadStorage() {
    studentNameInput.value = localStorage.getItem('storyCreation_studentName') || '';
    
    sentenceInputs.forEach((input, index) => {
        input.value = localStorage.getItem(`storyCreation_sentence_${index}`) || '';
        if(input.value) {
            let lines = Math.ceil(input.scrollHeight / 40);
            input.style.height = (lines * 40) + 'px';
        }
    });

    tenseSelects.forEach((select, index) => {
        select.value = localStorage.getItem(`storyCreation_tense_${index}`) || '';
    });
}

studentNameInput.addEventListener('input', (e) => localStorage.setItem('storyCreation_studentName', e.target.value));

tenseSelects.forEach((select, index) => {
    select.addEventListener('change', (e) => localStorage.setItem(`storyCreation_tense_${index}`, e.target.value));
});

loadStorage();

// Grammar Check Logic
checkBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
        const lineDiv = e.target.closest('.notebook-line');
        const inputField = lineDiv.querySelector('.sentence-input');
        const selectField = lineDiv.querySelector('.tense-select');
        const feedbackField = lineDiv.querySelector('.feedback');
        const editBtn = lineDiv.querySelector('.edit-btn');
        
        const text = inputField.value.trim();
        const tense = selectField.value;

        if (!text) {
            feedbackField.textContent = "Write something first!";
            feedbackField.className = "feedback error";
            return;
        }
        
        if (!tense) {
            feedbackField.textContent = "Select a tense!";
            feedbackField.className = "feedback error";
            return;
        }

        feedbackField.textContent = "Checking...";
        feedbackField.className = "feedback";

        try {
            const response = await fetch('https://api.languagetoolplus.com/v2/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    text: text,
                    language: 'en-US'
                })
            });

            const data = await response.json();
            
            const criticalErrors = data.matches.filter(match => {
                const ruleId = match.rule.id;
                return !ruleId.includes('PUNCTUATION') && 
                       !ruleId.includes('UPPERCASE') && 
                       !ruleId.includes('COMMA');
            });

            if (criticalErrors.length > 0) {
                feedbackField.textContent = `❌ ${criticalErrors[0].message}`;
                feedbackField.className = "feedback error";
            } else {
                feedbackField.textContent = "✅ Grammar OK!";
                feedbackField.className = "feedback correct";
                
                // Visual feedback & Lock
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
                inputField.disabled = true;
                selectField.disabled = true;
                
                if(!document.body.classList.contains('high-contrast')){
                    inputField.style.backgroundColor = 'rgba(16, 185, 129, 0.05)';
                }
                e.target.style.display = 'none'; 
                editBtn.style.display = 'inline-block'; 
            }
        } catch (err) {
            feedbackField.textContent = "⚠️ Check connection.";
            feedbackField.className = "feedback error";
        }
    });
});

// Edit Button Logic
editBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const lineDiv = e.target.closest('.notebook-line');
        const inputField = lineDiv.querySelector('.sentence-input');
        const selectField = lineDiv.querySelector('.tense-select');
        const checkBtn = lineDiv.querySelector('.check-btn');
        const feedbackField = lineDiv.querySelector('.feedback');

        inputField.disabled = false;
        selectField.disabled = false;
        inputField.style.backgroundColor = 'transparent';
        e.target.style.display = 'none'; 
        checkBtn.style.display = 'inline-block';
        feedbackField.textContent = '';
    });
});

// Formsubmit AJAX 
sendBtn.addEventListener('click', async () => {
    const studentName = studentNameInput.value.trim() || 'Anonymous Student';
    let hasContent = false;
    
    let logData = "--- NARRATIVE TENSES STORY ---\n\n";
    sentenceInputs.forEach((input, index) => {
        if(input.value.trim() !== "") {
            hasContent = true;
            const tenseValue = tenseSelects[index].value || "No tense specified";
            logData += `Line ${index + 1} [${tenseValue}]:\n${input.value}\n\n`;
        }
    });

    if(!hasContent) {
        alert("Please write at least one sentence of your story before sending.");
        return;
    }

    const originalText = sendBtn.innerText;
    sendBtn.innerText = "SENDING STORY...";
    sendBtn.disabled = true;

    try {
        const response = await fetch("https://formsubmit.co/ajax/dirapozo@gmail.com", {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `Story Creation Log - ${studentName}`,
                Student_Name: studentName,
                Story_Log: logData
            })
        });

        if (response.ok) {
            alert("Story sent to the teacher successfully!");
            sendBtn.innerText = "SENT!";
            setTimeout(() => {
                sendBtn.innerText = originalText;
                sendBtn.disabled = false;
            }, 3000);
        } else {
            throw new Error("API responded with an error");
        }
    } catch (error) {
        alert("Error sending the story. Please check your connection and try again.");
        sendBtn.innerText = originalText;
        sendBtn.disabled = false;
    }
});

// Reset logic
resetBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to start over? This will clear your entire story.")) {
        localStorage.removeItem('storyCreation_studentName');
        studentNameInput.value = '';
        
        sentenceInputs.forEach((input, index) => {
            localStorage.removeItem(`storyCreation_sentence_${index}`);
            input.value = '';
            input.style.height = '40px';
            input.disabled = false;
            input.style.backgroundColor = 'transparent';
        });

        tenseSelects.forEach((select, index) => {
            localStorage.removeItem(`storyCreation_tense_${index}`);
            select.value = '';
            select.disabled = false;
        });

        document.querySelectorAll('.feedback').forEach(feedback => {
            feedback.textContent = '';
            feedback.className = 'feedback';
        });
        
        document.querySelectorAll('.check-btn').forEach(btn => btn.style.display = 'inline-block');
        document.querySelectorAll('.edit-btn').forEach(btn => btn.style.display = 'none');
    }
});