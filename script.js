// This event listener ensures that the script runs only after the entire
// HTML document has been loaded and parsed.
document.addEventListener('DOMContentLoaded', () => {
    
    // --- Element Selections ---
    // Here, we get references to all the HTML elements we need to interact with.
    // Login & Dashboard Pages
    const loginPage = document.getElementById('login-page');
    const dashboardPage = document.getElementById('dashboard-page');
    
    // Auth-related Elements
    const loginForm = document.getElementById('login-form');
    const googleLoginButton = document.getElementById('google-login-button');
    const logoutButton = document.getElementById('logout-button');
    const userInfo = document.getElementById('user-info');
    const userName = document.getElementById('user-name');
    const userEmail = document.getElementById('user-email');
    
    // Analysis Elements
    const analyzeButton = document.getElementById('analyze-button');
    const analyzeButtonText = document.getElementById('analyze-button-text');
    const analysisInput = document.getElementById('analysis-input');

    // Modal Elements
    const resultModal = document.getElementById('result-modal');
    const authenticResult = document.getElementById('authentic-result');
    const fakeResult = document.getElementById('fake-result');
    const modalCloseButtons = document.querySelectorAll('.modal-close-button');

    // Chatbot Elements
    const chatbotToggle = document.getElementById('chatbot-toggle');
    const chatbotWindow = document.getElementById('chatbot-window');
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const chatSendButton = document.getElementById('chat-send-button');

    // --- Initial Icon Rendering ---
    // This function from the Lucide Icons library finds all `data-lucide` attributes and replaces them with SVG icons.
    lucide.createIcons();

    // --- Authentication Logic ---
    
    // Function to show the dashboard and hide the login page
    const showDashboard = (user) => {
        loginPage.classList.add('hidden');
        dashboardPage.classList.remove('hidden');
        userInfo.classList.remove('hidden');
        userName.textContent = user.displayName;
        userEmail.textContent = user.email;
    };

    // Function to show the login page and hide the dashboard
    const showLoginPage = () => {
        loginPage.classList.remove('hidden');
        dashboardPage.classList.add('hidden');
        userInfo.classList.add('hidden');
    };

    // Firebase's authentication state listener. This is the core of the login system.
    // It automatically detects when a user logs in or out.
    window.firebase.onAuthStateChanged(window.firebase.auth, (user) => {
        if (user) {
            // If a user object exists, they are logged in.
            showDashboard(user);
        } else {
            // If the user object is null, they are logged out.
            showLoginPage();
        }
    });
    
    // Event listener for the Google Login button
    googleLoginButton.addEventListener('click', () => {
        // This triggers the Google Sign-In popup using Firebase.
        window.firebase.signInWithPopup(window.firebase.auth, window.firebase.provider)
            .then((result) => {
                // Successfully signed in. The onAuthStateChanged listener will handle showing the dashboard.
                console.log("Successfully logged in with Google:", result.user.displayName);
            }).catch((error) => {
                // Handle any errors that occur during the sign-in process.
                console.error("Google login error:", error);
                alert("Could not log in with Google. Please check the console for errors.");
            });
    });

    // Event listener for the manual login form (currently a placeholder)
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        alert("Email/password login is not implemented in this demo. Please use Google Login.");
    });

    // Event listener for the logout button
    logoutButton.addEventListener('click', () => {
        // This signs the user out of Firebase.
        window.firebase.signOut(window.firebase.auth).catch((error) => {
            console.error("Logout error:", error);
        });
    });

    // --- Analysis and Modal Logic ---

    // Function to update the "Analyze" button's state to show loading
    const setAnalysisButtonLoading = (isLoading) => {
        analyzeButton.disabled = isLoading;
        analyzeButtonText.textContent = isLoading ? 'Analyzing...' : 'Analyze Now';
        if (isLoading) {
            analyzeButton.classList.add('animate-pulse'); // Uses a Tailwind utility for a pulsing effect
        } else {
            analyzeButton.classList.remove('animate-pulse');
        }
    };

    // Function to show or hide the result modal
    const toggleResultModal = (show, analysisResult = null) => {
        if (!show) {
            resultModal.classList.add('hidden');
            return;
        }

        // Hide both result types initially
        authenticResult.classList.add('hidden');
        fakeResult.classList.add('hidden');

        if (analysisResult.is_authentic) {
            // If authentic, update the score and progress bar, then show the authentic result card.
            document.getElementById('authentic-score').textContent = `${(analysisResult.confidence * 100).toFixed(0)}%`;
            document.getElementById('authentic-progress').style.width = `${analysisResult.confidence * 100}%`;
            authenticResult.classList.remove('hidden');
        } else {
            // If fake, update the score and progress bar, then show the fake result card.
            document.getElementById('fake-score').textContent = `${(analysisResult.confidence * 100).toFixed(0)}%`;
            document.getElementById('fake-progress').style.width = `${analysisResult.confidence * 100}%`;
            fakeResult.classList.remove('hidden');
        }
        
        resultModal.classList.remove('hidden');
        lucide.createIcons(); // We need to re-render icons if they are inside a newly visible element.
    };
    
    // Main function to perform the analysis
    const performAnalysis = async () => {
        const textToAnalyze = analysisInput.value.trim();
        if (textToAnalyze === '') {
            alert('Please enter text or a URL to analyze.');
            return;
        }
        
        setAnalysisButtonLoading(true);

        try {
            // 'fetch' sends the text to our Python backend's '/analyze' endpoint.
            const response = await fetch('/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: textToAnalyze })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const result = await response.json(); // Get the analysis result from the backend
            toggleResultModal(true, result); // Display the result in the modal

        } catch (error) {
            console.error('Analysis API error:', error);
            alert('An error occurred during analysis. Make sure the Python server is running.');
        } finally {
            // This runs whether the analysis succeeds or fails
            setAnalysisButtonLoading(false);
        }
    };

    analyzeButton.addEventListener('click', performAnalysis);

    // --- Modal Closing Events ---
    modalCloseButtons.forEach(button => {
        button.addEventListener('click', () => toggleResultModal(false));
    });
    
    // Close the modal if the user clicks on the dark background overlay
    resultModal.addEventListener('click', (e) => {
        if (e.target === resultModal) toggleResultModal(false);
    });

    // Close the modal if the user presses the 'Escape' key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !resultModal.classList.contains('hidden')) {
            toggleResultModal(false);
        }
    });

    // --- Chatbot Logic ---

    // Function to show or hide the chatbot window
    const toggleChatbot = () => {
        chatbotWindow.classList.toggle('hidden');
    };

    // Function to add a new message to the chat window
    const addMessageToChat = (message, sender) => {
        const messageElement = document.createElement('div');
        // Adds CSS classes to style the message as either from the 'user' or 'bot'
        messageElement.classList.add('chat-message', `${sender}-message`);
        messageElement.textContent = message;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight; // Auto-scroll to the latest message
    };
    
    // Function to handle sending a message to the chatbot backend
    const handleSendMessage = async () => {
        const userMessage = chatInput.value.trim();
        if (!userMessage) return; // Don't send empty messages

        addMessageToChat(userMessage, 'user');
        chatInput.value = ''; // Clear the input field

        try {
            // Send the user's message to our Python backend's '/chatbot' endpoint
            const response = await fetch('/chatbot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMessage })
            });
            
            if (!response.ok) throw new Error('Chatbot API error');

            const data = await response.json(); // Get the bot's response
            addMessageToChat(data.response, 'bot'); // Display the bot's response

        } catch (error) {
            console.error(error);
            addMessageToChat('Sorry, I am having trouble connecting. Please try again.', 'bot');
        }
    };
    
    chatbotToggle.addEventListener('click', toggleChatbot);
    chatSendButton.addEventListener('click', handleSendMessage);
    chatInput.addEventListener('keypress', (e) => {
        // Allow sending messages by pressing the 'Enter' key
        if (e.key === 'Enter') {
            handleSendMessage();
        }
    });
});
