// WebSocket connection
let ws = null;
const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const wsURL = `${protocol}//localhost:8080/ws`;

// DOM elements
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const usernameInput = document.getElementById('usernameInput');
const sendButton = document.getElementById('sendButton');
const statusElement = document.getElementById('status');

// Connect to WebSocket server
function connectWebSocket() {
	try {
		ws = new WebSocket(wsURL);

		// Handle connection open
		ws.onopen = function() {
			console.log('WebSocket connected');
			statusElement.textContent = '✓ Connected';
			statusElement.classList.remove('disconnected');
			statusElement.classList.add('connected');
			messageInput.focus();
		};

		// Handle incoming messages
		ws.onmessage = function(event) {
			try {
				const message = JSON.parse(event.data);
				displayMessage(message);
			} catch (e) {
				console.error('Failed to parse message:', e);
				// If not JSON, display as plain text message
				displayMessage({ 
					username: 'System', 
					content: event.data,
					timestamp: new Date().toISOString()
				});
			}
		};

		// Handle connection close
		ws.onclose = function() {
			console.log('WebSocket disconnected');
			statusElement.textContent = '✗ Disconnected';
			statusElement.classList.remove('connected');
			statusElement.classList.add('disconnected');
			
			// Attempt to reconnect after 3 seconds
			setTimeout(connectWebSocket, 3000);
		};

		// Handle connection errors
		ws.onerror = function(error) {
			console.error('WebSocket error:', error);
			statusElement.textContent = '✗ Connection Error';
		};
	} catch (error) {
		console.error('Failed to connect:', error);
		statusElement.textContent = '✗ Failed to Connect';
		// Retry connection
		setTimeout(connectWebSocket, 3000);
	}
}

// Display a message in the chat area
function displayMessage(message) {
	const messageElement = document.createElement('div');
	messageElement.className = 'message';

	// Determine if this is the user's own message
	const isOwnMessage = message.username === usernameInput.value;
	messageElement.classList.add(isOwnMessage ? 'own' : 'other');

	// Format timestamp
	const date = new Date(message.timestamp);
	const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

	// Build message HTML
	messageElement.innerHTML = `
		<div class="message-username">${escapeHtml(message.username)} • ${timeString}</div>
		<div class="message-content">${escapeHtml(message.content)}</div>
	`;

	messagesContainer.appendChild(messageElement);

	// Scroll to bottom
	messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Send message
function sendMessage() {
	const content = messageInput.value.trim();
	const username = usernameInput.value.trim() || 'Anonymous';

	if (!content) {
		return;
	}

	if (!ws || ws.readyState !== WebSocket.OPEN) {
		console.error('WebSocket is not connected');
		statusElement.textContent = '✗ Not Connected';
		return;
	}

	// Create message object
	const message = {
		username: username,
		content: content,
		timestamp: new Date().toISOString()
	};

	// Send to server
	try {
		ws.send(JSON.stringify(message));
		
		// Clear input (don't display immediately, wait for server broadcast)
		messageInput.value = '';
		messageInput.focus();
	} catch (error) {
		console.error('Failed to send message:', error);
		statusElement.textContent = '✗ Send Failed';
	}
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
	const map = {
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#039;'
	};
	return text.replace(/[&<>"']/g, m => map[m]);
}

// Event listeners
sendButton.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', function(event) {
	if (event.key === 'Enter' && !event.shiftKey) {
		event.preventDefault();
		sendMessage();
	}
});

usernameInput.addEventListener('keypress', function(event) {
	if (event.key === 'Enter') {
		messageInput.focus();
	}
});

// Connect to WebSocket when page loads
window.addEventListener('load', function() {
	connectWebSocket();
});

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
	if (ws) {
		ws.close();
	}
});
