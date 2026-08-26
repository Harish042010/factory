import React, { useState, useRef, useEffect } from "react";
import { useMachines } from "../context/MachineContext";
import { Send, Bot, User, ChevronDown, AlertTriangle } from "lucide-react";
import "./Copilot.css";

const SUGGESTIONS = [
  "Why is Machine 4 vibrating?",
  "Which machines need maintenance?",
  "What's causing high temperature?",
  "How can I reduce energy usage?",
  "Show me factory status",
];

const Copilot = () => {
  const { machinesList, selectedMachine, setSelectedMachine } = useMachines();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const sendQuestion = async (question) => {
    const userMessage = { id: Date.now(), sender: "user", text: question };
    setMessages((prev) => [...prev, userMessage]);
    setShowWelcome(false);
    setIsLoading(true);

    try {
      const res = await fetch("http://localhost:3001/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, machineId: selectedMachine }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: "ai", text: data.answer || "No response received." },
      ]);
    } catch (err) {
      console.error("Copilot request failed:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "ai",
          text: "Sorry, I couldn't reach the intelligence engine. Please try again later.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    sendQuestion(trimmed);
  };

  const handleSuggestion = (text) => {
    sendQuestion(text);
  };

  return (
    <div className="copilot-page">
      <div className="copilot-header">
        <div className="copilot-header-top">
          <div>
            <h1 className="copilot-title">
              <Bot size={28} className="copilot-title-icon" />
              FactoryMind Copilot
            </h1>
            <p className="copilot-subtitle">AI Assistant &amp; Interactive Troubleshooting</p>
          </div>
          <div className="machine-selector-wrap">
            <label className="machine-selector-label">Context Machine</label>
            <div className="machine-selector">
              <select
                value={selectedMachine}
                onChange={(e) => setSelectedMachine(e.target.value)}
                className="machine-select"
              >
                {machinesList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} — {m.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="machine-select-chevron" />
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel chat-container">
        <div className="chat-messages">
          {showWelcome && messages.length === 0 && (
            <div className="chat-welcome">
              <div className="welcome-icon-wrap">
                <Bot size={48} className="welcome-icon" />
              </div>
              <h2 className="welcome-title">Welcome to FactoryMind</h2>
              <p className="welcome-text">
                Ask me anything about your factory. I have real-time access to machine
                telemetry, maintenance history, and alerts.
              </p>
              {selectedMachine && (
                <p className="welcome-context">
                  Currently focused on <strong>{selectedMachine}</strong>
                </p>
              )}
              <div className="suggestions-grid">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    className="suggestion-chip"
                    onClick={() => handleSuggestion(s)}
                    disabled={isLoading}
                  >
                    <AlertTriangle size={14} className="chip-icon" />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
              <div className={`message-avatar avatar-${msg.sender}`}>
                {msg.sender === "ai" ? <Bot size={18} /> : <User size={18} />}
              </div>
              <div className="message-bubble">{msg.text}</div>
            </div>
          ))}

          {isLoading && (
            <div className="message-wrapper ai">
              <div className="message-avatar avatar-ai">
                <Bot size={18} />
              </div>
              <div className="message-bubble typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          <form onSubmit={handleSubmit} className="chat-form">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedMachine
                  ? `Ask about ${selectedMachine}...`
                  : "Ask about the factory..."
              }
              className="chat-input"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="send-btn"
              disabled={!input.trim() || isLoading}
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Copilot;
