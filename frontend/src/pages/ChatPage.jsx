import React from 'react';
import Chatbot from '../Chatbot'; // Import the existing Chatbot
function ChatPage({ token }) {
  return (
    <div>
      <h1>AI Chat</h1>
      <Chatbot token={token} />
    </div>
  );
}
export default ChatPage;