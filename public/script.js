document.addEventListener('DOMContentLoaded', () => {
    // Smooth Scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelector(this.getAttribute('href')).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    // Chatbot Toggle
    const chatbotToggle = document.getElementById('chatbot-toggle');
    const chatbotWindow = document.getElementById('chatbot-window');
    const closeChat = document.getElementById('close-chat');

    chatbotToggle.addEventListener('click', () => {
        chatbotWindow.classList.toggle('hidden');
    });

    closeChat.addEventListener('click', () => {
        chatbotWindow.classList.add('hidden');
    });

    // Chatbot Logic
    const chatInput = document.getElementById('chat-input-field');
    const sendChatBtn = document.getElementById('send-chat');
    const chatMessages = document.getElementById('chat-messages');

    async function sendMessageToBot(message) {
        // Display user message
        const userMsgDiv = document.createElement('div');
        userMsgDiv.classList.add('message', 'user');
        userMsgDiv.innerHTML = `<p>${message}</p>`;
        chatMessages.appendChild(userMsgDiv);
        chatInput.value = '';
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Show typing indicator
        const typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'bot', 'typing-indicator');
        typingDiv.innerHTML = `<span></span><span></span><span></span>`;
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message })
            });
            const data = await response.json();
            
            // Remove typing indicator and display bot response
            setTimeout(() => {
                chatMessages.removeChild(typingDiv);
                const botMsgDiv = document.createElement('div');
                botMsgDiv.classList.add('message', 'bot');
                botMsgDiv.innerHTML = `<p>${data.response}</p>`;
                chatMessages.appendChild(botMsgDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }, 800); // simulate thinking delay
            
        } catch (error) {
            console.error("Chatbot error:", error);
            chatMessages.removeChild(typingDiv);
            const botMsgDiv = document.createElement('div');
            botMsgDiv.classList.add('message', 'bot');
            botMsgDiv.innerHTML = `<p>Sorry, I am currently offline or experiencing issues.</p>`;
            chatMessages.appendChild(botMsgDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }

    sendChatBtn.addEventListener('click', () => {
        const msg = chatInput.value.trim();
        if (msg) sendMessageToBot(msg);
    });

    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const msg = chatInput.value.trim();
            if (msg) sendMessageToBot(msg);
        }
    });

    // Contact Form Logic
    const contactForm = document.getElementById('contact-form');
    const formStatus = document.getElementById('form-status');

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const message = document.getElementById('message').value;
        const submitBtn = contactForm.querySelector('.submit-btn');

        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Sending... <i class="bx bx-loader-alt bx-spin"></i>';

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, message })
            });
            
            const data = await response.json();
            
            if (data.success) {
                formStatus.textContent = data.message;
                formStatus.className = 'form-status success';
                contactForm.reset();
            } else {
                formStatus.textContent = data.message || "Failed to send message.";
                formStatus.className = 'form-status error';
            }
        } catch (error) {
            console.error("Contact form error:", error);
            formStatus.textContent = "An error occurred while sending the message.";
            formStatus.className = 'form-status error';
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Send Message <i class="bx bx-send"></i>';
            setTimeout(() => {
                formStatus.textContent = '';
            }, 5000);
        }
    });
});
