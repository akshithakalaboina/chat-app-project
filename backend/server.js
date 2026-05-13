import dotenv from "dotenv";
dotenv.config();
import { saveMessage, getMessages } from "./models/messageModel.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/authRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

let users = [];

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("user_online", (username) => {
    users.push(username);
    io.emit("online_users", users);
  });

  socket.on("send_message", async (data) => {
    const {
      sender,
      receiver,
      text,
      type,
      status,
      time,
      replyTo
    } = data;

    await saveMessage(
      sender,
      receiver,
      text,
      type,
      status,
      time,
      replyTo
    );

    socket.broadcast.emit("receive_message", data);
  });

  socket.on("typing", (user) => {
    socket.broadcast.emit("show_typing", user);
  });

  socket.on("message_seen", (messageId) => {
    io.emit("message_seen_update", messageId);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;

app.get("/api/messages/:receiver", async (req, res) => {
  try {
    const { receiver } = req.params;

    const messages = await getMessages(receiver);

    res.json(messages);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch messages"
    });
  }
});

app.get("/api/admin/stats", async (req, res) => {
  try {
    const totalUsers = 3; // demo
    const totalMessages = await Message.countDocuments();
    const onlineUsers = users.length;

    res.json({
      totalUsers,
      totalMessages,
      onlineUsers
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch admin stats"
    });
  }
});

app.post("/api/ai-reply", async (req, res) => {
  try {
    const { message } = req.body;

    const aiReply =
      `Professional reply for: ${message}`;

    res.json({
      reply: aiReply
    });

  } catch (error) {
    res.status(500).json({
      message: "AI reply failed"
    });
  }
});

app.delete("/api/messages/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM messages WHERE id = ?", [id], function (err) {
    if (err) {
      return res.status(500).json({
        message: "Failed to delete message"
      });
    }

    res.json({
      message: "Message deleted successfully"
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
