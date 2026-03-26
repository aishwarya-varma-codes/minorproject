import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [transactions, setTransactions] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [news, setNews] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  const [newAmount, setNewAmount] = useState("");
  const [newMerchant, setNewMerchant] = useState("");
  const [newReason, setNewReason] = useState("Food");

  const [smsText, setSmsText] = useState("");
  const [isParsing, setIsParsing] = useState(false);

  const COLORS = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#64748B"];

  useEffect(() => {
    if (isLoggedIn) {
      fetchTransactions();
      axios.get("http://localhost:5000/fraud-news").then(res => setNews(res.data));
    }
  }, [isLoggedIn]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (email && password) setIsLoggedIn(true);
  };

  const fetchTransactions = async () => {
    const res = await axios.get("http://localhost:5000/transactions");
    setTransactions(res.data);
    const a = await axios.post("http://localhost:5000/analyze", res.data);
    setAnalysis(a.data);
  };

  const handleParseSms = async (e) => {
    e.preventDefault();
    if (!smsText.trim()) return;
    setIsParsing(true);
    try {
      const res = await axios.post("http://localhost:5000/parse-sms", { sms: smsText });
      if (res.data) {
        setNewAmount(res.data.amount || "");
        setNewMerchant(res.data.merchant || "");
        setNewReason(res.data.reason || "Others");
        setSmsText("");
      }
    } catch (err) {
      alert("Failed to extract data from SMS. Please check your API key or the message format.");
    }
    setIsParsing(false);
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;
    const newMessage = { role: "user", text: chatInput };
    const updatedHistory = [...chatHistory, newMessage];

    setChatHistory(updatedHistory);
    setChatInput("");

    try {
      const res = await axios.post("http://localhost:5000/chat", {
        message: chatInput,
        history: chatHistory,
        transactions
      });
      setChatHistory([...updatedHistory, { role: "model", text: res.data.reply }]);
    } catch (err) {
      setChatHistory([...updatedHistory, { role: "model", text: "Error connecting to AI." }]);
    }
  };

  const addTransaction = async (e) => {
    e.preventDefault();
    if (!newAmount || !newMerchant) return;
    try {
      await axios.post("http://localhost:5000/transaction", {
        amount: Number(newAmount),
        merchant: newMerchant,
        reason: newReason || undefined
      });
      setNewAmount("");
      setNewMerchant("");
      fetchTransactions();
      if (activeTab !== "dashboard" && activeTab !== "transactions") {
        setActiveTab("transactions");
      }
    } catch (err) {
      console.log("Add failed", err);
    }
  };



  const updateReason = async (id, newReason) => {
    try {
      await axios.put(`http://localhost:5000/transaction/${id}`, { reason: newReason });
      fetchTransactions();
    } catch (err) {
      console.log(err);
    }
  };

  const getCategoryData = () => {
    if (transactions.length === 0) {
      return [
        { name: "Food", value: 4500 },
        { name: "Travel", value: 2300 },
        { name: "Shopping", value: 5650 }
      ];
    }
    const map = {};
    transactions.forEach(t => {
      const key = t.reason || "Others";
      map[key] = (map[key] || 0) + Number(t.amount);
    });
    return Object.keys(map).map(k => ({ name: k, value: map[k] }));
  };

  const chartData = getCategoryData();
  const totalSpent = transactions.length > 0
    ? transactions.reduce((s, t) => s + (t.amount || 0), 0)
    : 12450;

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-logo">
            <span className="logo-icon">💸</span> Spend<span>IQ</span>
          </div>
          <h2>Welcome back</h2>
          <p>Login to your ultimate financial dashboard.</p>
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@example.com" />
            </div>
            <div className="input-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            <button type="submit" className="btn-primary login-btn">Sign In</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-brand">
          <span className="logo-icon">💸</span> Spend<span>IQ</span>
        </div>
        <div className="sidebar-menu">
          <button className={`menu-item ${activeTab === "dashboard" ? "active" : ""}`} onClick={() => setActiveTab("dashboard")}>
            📊 Dashboard
          </button>
          <button className={`menu-item ${activeTab === "transactions" ? "active" : ""}`} onClick={() => setActiveTab("transactions")}>
            💳 Transactions
          </button>
          <button className={`menu-item ${activeTab === "ai" ? "active" : ""}`} onClick={() => setActiveTab("ai")}>
            ✨ AI Insights
          </button>
          <button className={`menu-item ${activeTab === "chatbot" ? "active" : ""}`} onClick={() => setActiveTab("chatbot")}>
            💬 Chatbot
          </button>
          <button className={`menu-item ${activeTab === "fraud" ? "active" : ""}`} onClick={() => setActiveTab("fraud")}>
            🚨 Fraud Alerts
          </button>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar">{email ? email.charAt(0).toUpperCase() : "U"}</div>
            <div className="user-info">
              <div className="user-name">{email.split("@")[0] || "User"}</div>
              <div className="user-email">{email}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={() => setIsLoggedIn(false)}>Log Out</button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-header">
          <h1>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('-', ' ')}</h1>
          <button className="btn-primary" onClick={() => setActiveTab("transactions")}>+ Add New</button>
        </header>

        <div className="scrollable-content">

          {/* DASHBOARD */}
          {activeTab === "dashboard" && (
            <>
              <div className="grid-2">
                <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <h2>Total Balance</h2>
                  <div className="hero-stat">₹{totalSpent.toLocaleString('en-IN')}</div>
                  <p style={{ color: "var(--text-muted)", marginTop: "8px", fontSize: "14px" }}>Total spending managed by SpendIQ algorithms</p>
                </div>
                <div className="card">
                  <h2>Category Overview</h2>
                  <div style={{ height: "150px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={chartData} dataKey="value" innerRadius={40} outerRadius={70} paddingAngle={3}>
                          {chartData.map((entry, index) => (
                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2>Recent Transactions
                  <button className="btn-secondary" style={{ padding: "4px 10px", fontSize: "12px" }} onClick={() => setActiveTab("transactions")}>View All</button>
                </h2>
                <div className="txn-list">
                  {transactions.slice(-5).reverse().map((t, i) => (
                    <div key={i} className="txn-item">
                      <div className="txn-left">
                        <div className="txn-icon">🧾</div>
                        <div className="txn-details">
                          <span className="txn-merchant">{t.merchant}</span>
                          <span className="txn-category">{t.reason}</span>
                        </div>
                      </div>
                      <div className="txn-amount">₹{t.amount}</div>
                    </div>
                  ))}
                  {transactions.length === 0 && <p style={{ color: "var(--text-muted)" }}>No transactions yet.</p>}
                </div>
              </div>
            </>
          )}

          {/* TRANSACTIONS */}
          {activeTab === "transactions" && (
            <>
              <div className="card" style={{ marginBottom: "20px" }}>
                <h2>✨ Smart SMS Import</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "15px" }}>Paste a bank SMS and let Gemini AI auto-fill the transaction for you.</p>
                <form onSubmit={handleParseSms} className="form-row" style={{ alignItems: "flex-start" }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <textarea
                      placeholder="e.g. 'Spent Rs.500 on Swiggy via UPI ending 1234'"
                      value={smsText}
                      onChange={e => setSmsText(e.target.value)}
                      style={{ padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px', width: '100%', minHeight: '60px', outline: 'none', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                  </div>
                  <button type="submit" className="btn-secondary" disabled={isParsing} style={{ height: '60px', padding: '0 25px' }}>
                    {isParsing ? "🤖 Analyzing..." : "Extract Text"}
                  </button>
                </form>
              </div>

              <div className="card">
                <h2>Add a Split or Spend</h2>
                <form onSubmit={addTransaction} className="form-row">
                  <div className="form-group">
                    <label>Amount</label>
                    <input type="number" placeholder="₹0.00" value={newAmount} onChange={e => setNewAmount(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>Merchant / Title</label>
                    <input type="text" placeholder="Cafe, Uber..." value={newMerchant} onChange={e => setNewMerchant(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>Category</label>
                    <select value={newReason} onChange={e => setNewReason(e.target.value)}>
                      <option value="Food">Food</option>
                      <option value="Travel">Travel</option>
                      <option value="Shopping">Shopping</option>
                      <option value="Bills">Bills</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>
                  <button type="submit" className="btn-primary" style={{ padding: '10px 20px', height: '42px' }}>Save</button>
                </form>
              </div>

              <div className="card">
                <h2>Transaction History</h2>
                <div className="txn-list">
                  {transactions.slice().reverse().map((t, i) => (
                    <div key={i} className="txn-item">
                      <div className="txn-left">
                        <div className="txn-icon">₹</div>
                        <div className="txn-details">
                          <span className="txn-merchant">{t.merchant}</span>
                          <select
                            value={t.reason || "Others"}
                            onChange={(e) => updateReason(t._id, e.target.value)}
                            style={{
                              border: "none", background: "#F3F4F6", fontSize: "12px",
                              fontWeight: "600", color: "var(--text-muted)",
                              padding: "2px 8px", borderRadius: "10px",
                              width: "fit-content", cursor: "pointer"
                            }}
                          >
                            <option value="Food">Food</option>
                            <option value="Travel">Travel</option>
                            <option value="Shopping">Shopping</option>
                            <option value="Bills">Bills</option>
                            <option value="Others">Others</option>
                          </select>
                        </div>
                      </div>
                      <div className="txn-amount">₹{t.amount}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* AI INSIGHTS */}
          {activeTab === "ai" && analysis && (
            <div className="card">
              <h2>Smart Analysis & Suggestions</h2>
              <div style={{ display: "flex", gap: "20px", marginBottom: "25px" }}>
                <div style={{ flex: 1, padding: "20px", background: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "12px" }}>
                  <div style={{ fontWeight: "600", color: "#065F46", fontSize: "14px" }}>Analyzed Spending</div>
                  <div style={{ fontSize: "32px", fontWeight: "800", color: "#047857" }}>₹{analysis.total}</div>
                </div>
              </div>
              <div style={{ padding: "25px", background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: "12px", whiteSpace: "pre-wrap", lineHeight: 1.6, fontSize: "15px" }}>
                {analysis.summary || analysis.suggestion}
              </div>
            </div>
          )}

          {/* CHATBOT */}
          {activeTab === "chatbot" && (
            <div className="card" style={{ height: "calc(100vh - 180px)", display: "flex", flexDirection: "column" }}>
              <h2>AI Chat Assistant</h2>
              <div className="chat-container">
                {chatHistory.length === 0 && <p style={{ textAlign: "center", color: "var(--text-muted)", marginTop: "40px" }}>Hi! I'm your SpendIQ assistant. Ask me anything about your finances.</p>}
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`chat-bubble ${msg.role === "user" ? "chat-user" : "chat-ai"}`}>
                    {msg.text}
                  </div>
                ))}
              </div>
              <div className="chat-input-area">
                <input
                  type="text"
                  placeholder="Message the assistant..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && sendChatMessage()}
                />
                <button className="btn-primary" onClick={sendChatMessage}>Send</button>
              </div>
            </div>
          )}

          {/* FRAUD ALERTS */}
          {activeTab === "fraud" && (
            <div className="card">
              <h2>Fraud & Security Updates</h2>
              <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>Latest financial safety news powered by SpendIQ.</p>
              <div className="txn-list">
                {news.map((n, i) => (
                  <div key={i} className="txn-item">
                    <div className="txn-details" style={{ gap: "8px" }}>
                      <span className="txn-merchant" style={{ fontSize: "16px", color: "var(--text-main)" }}>{n.title}</span>
                      <a href={n.url} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", fontSize: "13px", textDecoration: "none", fontWeight: "600" }}>Read Full Article ↗</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;