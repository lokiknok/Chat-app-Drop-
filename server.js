const express = require("express");
const http = require("http");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const Message = require("./models/Message");

dotenv.config();

const app = express();

/* Middleware */

app.use(cors());
app.use(express.json());

/* MongoDB Connection */

mongoose.connect(process.env.MONGO_URI)
.then(() => {
  console.log("MongoDB Connected");
})
.catch((err) => {
  console.log(err);
});

/* Home Route */

app.get("/", (req, res) => {
  res.send("Backend Running");
});

/* Get All Messages */

app.get("/messages", async (req, res) => {

  try {

    const messages = await Message.find();

    res.json(messages);

  } catch (error) {

    res.status(500).json({
      message: "Error fetching messages",
    });

  }

});

/* Create HTTP Server */

const server = http.createServer(app);

/* Socket.io Setup */

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

/* Online Users */

let onlineUsers = [];

/* Socket Connection */

io.on("connection", (socket) => {

  console.log("User connected");

/* Store Online Users */

  onlineUsers.push(socket.id);

  io.emit("onlineUsers", onlineUsers.length);

/* Send Message */

  socket.on("sendMessage", async (data) => {

    try {

      const newMessage = await Message.create({
        sender: data.sender,
        text: data.text,
      });

      io.emit("receiveMessage", newMessage);

    } catch (error) {

      console.log(error);

    }

  });

/* Typing Indicator */

  socket.on("typing", (name) => {

    socket.broadcast.emit("showTyping", name);

  });

/* Disconnect */

  socket.on("disconnect", () => {

    onlineUsers = onlineUsers.filter(
      (id) => id !== socket.id
    );

    io.emit("onlineUsers", onlineUsers.length);

    console.log("User disconnected");

  });

});

/* Start Server */

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);

});