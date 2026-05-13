import jsPDF from "jspdf";
import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import axios from "axios";

const socket = io("http://localhost:5000");

const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    const mediaRecorder = new MediaRecorder(stream);
    let audioChunks = [];

    mediaRecorder.start();

    mediaRecorder.ondataavailable = (event) => {
      audioChunks.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, {
        type: "audio/wav"
      });

      const formData = new FormData();
      formData.append("file", audioBlob, "voice-message.wav");

      try {
        const res = await axios.post(
          "http://localhost:5000/api/upload",
          formData
        );

        const voiceMessage = {
          sender: "You",
          receiver: selectedUser,
          text: res.data.fileUrl,
          type: "audio"
        };

        socket.emit("send_message", voiceMessage);
      } catch (error) {
        console.log(error);
      }
    };

    setTimeout(() => {
      mediaRecorder.stop();
    }, 5000); // records for 5 seconds

  } catch (error) {
    console.log(error);
  }
};

function Chat() {
  const [message, setMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState("Rahul");
  const [typingUser, setTypingUser] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showEmoji, setShowEmoji] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [lastSeen, setLastSeen] = useState({});
  const [reactions, setReactions] = useState({});
  const [chatWallpaper, setChatWallpaper] = useState("");
  const [replyMessage, setReplyMessage] = useState(null);
  const [incomingCall, setIncomingCall] = useState(false);
  const [callerName, setCallerName] = useState("");
  const [userStatus, setUserStatus] = useState("Online");

  const messagesEndRef = useRef(null);

  const groups = [
    "Project Team",
    "College Friends",
    "Office Group"
  ];

  const [messages, setMessages] = useState([
    {
      sender: "System",
      text: "Welcome to live chat 🚀",
      time: "",
      status: ""
    }
  ]);

  // Fetch messages + online users
  useEffect(() => {
    socket.emit("user_online", "Akshitha");

    socket.on("online_users", (users) => {
      setOnlineUsers(users);
    });

    const fetchMessages = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/api/messages/${selectedUser}`
        );

        setMessages(res.data);
      } catch (error) {
        console.log(error);
      }
    };

    fetchMessages();

    return () => {
      socket.off("online_users");
    };
  }, [selectedUser]);

  // Receive live messages
  useEffect(() => {
  socket.on("receive_message", (data) => {
    setMessages((prev) => [...prev, data]);

    if (data.sender !== selectedUser) {
    setUnreadCounts((prev) => ({
      ...prev,
      [data.sender]: (prev[data.sender] || 0) + 1
    }));
   } 
  });

  socket.on("receive_message", (data) => {
  setMessages((prev) => [...prev, data]);

  if (Notification.permission === "granted") {
    new Notification(
      `${data.sender} sent a message`,
      {
        body: data.text
      }
    );
  }
});

  socket.on("last_seen_update", (data) => {
    setLastSeen((prev) => ({
      ...prev,
      [data.user]: data.time
    }));
  });

  socket.on("show_typing", (user) => {
    setTypingUser(user);

    setTimeout(() => {
      setTypingUser("");
    }, 2000);
  });

  socket.on("message_seen_update", (messageId) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? { ...msg, status: "Seen" }
          : msg
      )
    );
  });

  return () => {
    socket.off("receive_message");
    socket.off("show_typing");
    socket.off("message_seen_update");
    socket.off("last_seen_update");
  };
}, []);

useEffect(() => {
  messagesEndRef.current?.scrollIntoView({
    behavior: "smooth"
  });
}, [messages]);

useEffect(() => {
  if (Notification.permission !== "granted") {
    Notification.requestPermission();
  }
}, []);

  // Send message
  const handleSend = () => {
    if (!message.trim()) return;

    const messageData = {
      sender: "You",
      receiver: selectedUser,
      text: message,
      replyTo: replyMessage ? replyMessage.text : null,
      status: "Delivered",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      }),
    };

    // Show instantly
    setMessages((prev) => [...prev, messageData]);

    // Send to backend
    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setMessage("");
    setReplyMessage(null);
  };

  const addReaction = (messageId, emoji) => {
  setReactions((prev) => ({
    ...prev,
    [messageId]: emoji
  }));
};

const handleAIReply = async () => {
  if (!message.trim()) return;

  try {
    const res = await axios.post(
      "http://localhost:5000/api/ai-reply",
      {
        message
      }
    );

    setMessage(res.data.reply);

  } catch (error) {
    console.log(error);
  }
};

const exportChatPDF = () => {
  const doc = new jsPDF();

  let y = 20;

  doc.text(`Chat with ${selectedUser}`, 20, y);
  y += 10;

  messages.forEach((msg) => {
    doc.text(
      `${msg.sender}: ${msg.text}`,
      20,
      y
    );
    y += 10;
  });

  doc.save(`chat-${selectedUser}.pdf`);
};



const startVideoCall = async () => {
  try {
    const stream =
      await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

    const video = document.getElementById("localVideo");

    if (video) {
      video.srcObject = stream;
    }

    socket.emit("call_user", {
      to: selectedUser,
      from: "Akshitha"
    });


  } catch (error) {
    console.log(error);
  }
};

const handleWallpaperChange = () => {
  const wallpaper =
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb";

  setChatWallpaper(wallpaper);
};

const startScreenShare = async () => {
  try {
    const stream =
      await navigator.mediaDevices.getDisplayMedia({
        video: true
      });

    const video =
      document.getElementById("localVideo");

    if (video) {
      video.srcObject = stream;
    }

  } catch (error) {
    console.log(error);
  }
};

const startGroupVoiceCall = async () => {
  alert(`Starting group voice call in ${selectedUser}`);
};

const startGroupVideoCall = async () => {
  alert(`Starting group video call in ${selectedUser}`);
};

const userProfiles = {
        Akshitha:
        "https://i.pravatar.cc/150?img=5",
        Rahul:
        "https://i.pravatar.cc/150?img=8",
        Priya:
        "https://i.pravatar.cc/150?img=9"
    };


  // Delete message
  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/messages/${id}`);

      setMessages((prev) =>
        prev.filter((msg) => msg.id !== id)
      );
    } catch (error) {
      console.log(error);
    }
  };


  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <h2>Chats</h2>


        <div
            style={styles.user}
            onClick={() => {
                setSelectedUser("Akshitha");

                setUnreadCounts((prev) => ({
                  ...prev,
                  Akshitha: 0
                }));
            }}
        >
          Akshitha ({userStatus})
          {unreadCounts["Akshitha"] > 0 && ` (${unreadCounts["Akshitha"]})`}
          {onlineUsers.includes("Akshitha") ? "🟢" : "⚪"}
        </div>

        <div
            style={styles.user}
            onClick={() => {
                setSelectedUser("Rahul");

                setUnreadCounts((prev) => ({
                  ...prev,
                  Rahul: 0
                }));
            }}
        >
          Rahul 
          {unreadCounts["Rahul"] > 0 && ` (${unreadCounts["Rahul"]})`}
          {onlineUsers.includes("Rahul") ? "🟢" : "⚪"}
        </div>

        <div
            style={styles.user}
            onClick={() => {
                setSelectedUser("Priya");

                setUnreadCounts((prev) => ({
                  ...prev,
                  Priya: 0
                }));
            }}
        >
          Priya 
          {unreadCounts["Priya"] > 0 && ` (${unreadCounts["Priya"]})`}
          {onlineUsers.includes("Priya") ? "🟢" : "⚪"}
        </div>

        <h3>Groups 👥</h3>

        {groups.map((group, index) => (
          <div
            key={index}
            style={styles.user}
            onClick={() => setSelectedUser(group)}
          >
            {group}
          </div>
        ))}

        <button
            onClick={() => setDarkMode(!darkMode)}
            style={styles.logout}
        >
            {darkMode ? "☀ Light Mode" : "🌙 Dark Mode"}
        </button>

        <button
            onClick={() =>
               setChatWallpaper(
                  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80"
                )
            }
            style={styles.logout}
        >
            🖼 Set Wallpaper
        </button>

        <button
            onClick={exportChatPDF}
            style={styles.logout}
        >
            📄 Export Chat
        </button>

        <select
          value={userStatus}
          onChange={(e) =>
            setUserStatus(e.target.value)
          }
          style={{
            padding: "12px",
            borderRadius: "8px",
            marginTop: "15px",
            border: "none",
            fontSize: "16px",
            width: "100%"
          }}
        >
          <option>Online</option>
          <option>Busy</option>
          <option>Away</option>
        </select>


        <button
          onClick={handleLogout}
          style={{
            ...styles.logout,
            marginTop: "15px",
            width: "100%",
            
          }}
        >
           Logout
        </button>
      </div>

      {/* Chat Area */}
      <div
        style={{
          ...styles.chatArea,
          backgroundImage: chatWallpaper
            ? `url(${chatWallpaper})`
            : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          minHeight: "105vh"
        }}
      >
        <h2>Chat with {selectedUser} 🚀</h2>

        <input
          type="text"
          placeholder="Search messages..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "15px",
            borderRadius: "8px",
            border: "1px solid #ccc"
          }}
        />

        <div style={styles.messages}>
          {messages
            .filter((msg) =>
              msg.text.toLowerCase().includes(
                searchTerm.toLowerCase()
              )
            )
            .map((msg, index) => (
            <div
              key={index}
              style={{
                marginBottom: "10px",
                display: "flex",
                justifyContent:
                   msg.sender === "You" ? "flex-end" : "flex-start"
              }}
            >
              <span>
                <b>{msg.sender}:</b>
                
                {msg.type === "file" ? (
                  <img
                    src={msg.text}
                    alt="shared file"
                    style={{
                      width: "200px",
                      borderRadius: "10px",
                      marginTop: "10px"
                    }}
                  />
                ) : msg.type === "audio" ? (
                  <audio controls style={{ marginTop: "10px" }}>
                     <source src={msg.text} type="audio/wav" />
                        Your browser does not support audio.
                  </audio>
                ) : (
                  msg.text
                )}
              </span>

              <span
                style={{
                  marginLeft: "10px",
                  fontSize: "12px",
                  color: "gray"
                }}
              >
                {msg.time}
              </span>

              <span
                style={{
                  marginLeft: "8px",
                  color: "blue",
                  fontSize: "14px"
                }}
              >
                {msg.status}
              </span>

              <span
                style={{
                  cursor: "pointer",
                  color: "red",
                  fontSize: "18px"
                }}
                onClick={() => handleDelete(msg.id)}
              >
                🗑️
              </span>

              <span
                style={{
                   cursor: "pointer",
                   marginLeft: "10px",
                   color: "blue"
                }}
                onClick={() => setReplyMessage(msg)}
              >
                ↩ Reply
              </span>
            </div>
          ))}
        </div>

        {typingUser && (
          <p style={{ color: "gray", marginTop: "10px" }}>
            {typingUser} is typing...
          </p>
        )}

        {replyMessage && (
           <div
               style={{
                background: "#f1f1f1",
                padding: "10px",
                borderRadius: "8px",
                marginBottom: "10px"
               }}
           >
               <p>
                Replying to:
                <b> {replyMessage.text}</b>
               </p>

               <button onClick={() => setReplyMessage(null)}>
                 Cancel
               </button>
            </div>
        )}

        <video
            id="localVideo"
            autoPlay
            playsInline
            muted
            style={{
              width: "300px",
              borderRadius: "10px",
              marginBottom: "20px"
            }}
        ></video>
        

        <video
            id="remoteVideo"
            autoPlay
            playsInline
            style={{
              width: "300px",
              borderRadius: "10px",
              marginBottom: "20px"
            }}
        ></video>


        {/* Input Area */}
        <div style={styles.inputArea}>
          <input
            type="text"
            placeholder="Type a message..."
            style={styles.input}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              socket.emit("typing", selectedUser);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSend();
            }
          }}
        />

        <button onClick={() => setShowEmoji(!showEmoji)}>
            😀
        </button>

        <button onClick={startRecording}>
            🎤
        </button>

        {showEmoji && (
           <div style={{ marginTop: "10px" }}>
              {["😀", "😂", "😍", "🔥", "❤️", "👍", "🎉"].map((emoji) => (
                <span
                   key={emoji}
                   style={{
                      fontSize: "24px",
                      cursor: "pointer",
                      marginRight: "10px"
                    }}
                    onClick={() => setMessage(message + emoji)}
                >
                   {emoji}
                </span>
              ))}
            </div>
        )}

        <button onClick={handleAIReply}>
            🤖 AI Reply
        </button>

        <button onClick={startVideoCall}>
            📹 Video Call
        </button>

        <button onClick={startScreenShare}>
            🖥 Share Screen
        </button>

        <button onClick={startGroupVoiceCall}>
            🎙 Group Voice
        </button>

        <button onClick={startGroupVideoCall}>
            👥📹 Group Video
        </button>

        <button onClick={handleSend}
            style={styles.sendButton}
            >
                Send
        </button>

      </div>
    </div>
</div>
);
}

const styles = {
  chatArea: {
  flex: 1,
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  height: "100vh",
  overflow: "hidden",
},

messages: {
  flex: 1,
  display: "flex",
  background: "#fff",
  borderRadius: "15px",
  padding: "20px",
  overflowY: "auto",
  marginBottom: "20px",
},

inputArea: {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px",
  background: "#fff",
  backdropFilter: "blur(5px)",
  borderRadius: "12px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  marginTop: "10px"
},

sidebar: {
  width: "280px",
  background: "#1e2a3a",
  color: "white",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  minHeight: "100vh",
  boxSizing: "border-box"
},

input: {
  flex: 1,
  display: "flex",
  padding: "12px",
  border: "1px solid #ccc",
  borderRadius: "8px",
  fontSize: "16px",
  outline: "none"
},

sidebar: {
  width: "250px",
  background: "#1f2937",
  color: "white",
  padding: "20px"
},

container: {
  display: "flex",
  height: "100vh",
  fontFamily: "Arial"
},

user: {
  background: "#374151",
  padding: "12px",
  marginTop: "10px",
  borderRadius: "8px",
  cursor: "pointer"
},

logout: {
  marginTop: "30px",
  padding: "10px",
  width: "105%"
},


messages: {
  height: "400px",
  background: "white",
  padding: "20px",
  borderRadius: "10px",
  marginTop: "20px",
  overflowY: "auto"
},

chatArea: {
  flex: 1,
  padding: "30px",
  background: "#f3f4f6"
},

inputArea: {
  display: "flex",
  marginTop: "20px",
  gap: "10px"
},

input: {
  flex: 1,
  padding: "12px"
},


sendButton: {
  padding: "12px 20px"
},

iconButton: {
  padding: "10px 14px",
  border: "none",
  borderRadius: "10px",
  cursor: "pointer",
  fontSize: "18px",
  background: "rgba(255,255,255,0.7)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
},

sendButton: {
  padding: "10px 18px",
  border: "none",
  borderRadius: "10px",
  cursor: "pointer",
  fontSize: "16px",
  background: "#4CAF50",
  color: "white",
  fontWeight: "bold"
}

};
export default Chat;