// src/Chatbot.jsx
import { useState, useEffect, useRef } from 'react';
import './App.css'; // Reuse styles

function Chatbot({ token }) {
  const [messages, setMessages] = useState([]); // Stores { role: 'user'/'ai', message: 'text' }
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null); // To auto-scroll

  // Scroll to bottom when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const userMessage = inputMessage.trim();
    if (!userMessage) return;

    // Add user message immediately
    setMessages([...messages, { role: 'user', message: userMessage }]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userMessage }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to get chat response');

      // Add AI response
      setMessages(prev => [...prev, { role: 'ai', message: data.response }]);

    } catch (error) {
      // Add error message
      setMessages(prev => [...prev, { role: 'ai', message: `Error: ${error.message}` }]);
    }
    setIsLoading(false);
  };

  return (
    <div className="box chatbot-container">
      <h2 className="title-sm">Nova AI Chat</h2>
      <div className="chat-history">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.role}`}>
            <p>{msg.message}</p>
          </div>
        ))}
         {/* Empty div to scroll to */}
        <div ref={chatEndRef} />
      </div>
      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          placeholder="Ask Nova AI..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          className="form-input"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading} className="btn btn-primary">
          {isLoading ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
}

export default Chatbot;