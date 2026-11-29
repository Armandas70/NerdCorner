import express from "express";
import cors from "cors";
import {db} from "./src/database.js";
import {usersRouter} from "./src/routes/users.js";
import {gamesRouter} from "./src/routes/games.js";
import {postsRouter} from "./src/routes/posts.js";
import {commentsRouter} from "./src/routes/comments.js";
import {authenticationRouter} from "./src/routes/authentication.js";
import bodyParser from 'body-parser';
import cookieParser from "cookie-parser";
import path from 'path';
import { fileURLToPath } from 'url';

// BE and FE Ports
const PORT_BE = process.env.PORT || 3000;
const PORT_FE = 5173

// CORS Setup
const allowedOrigins = [
  `http://localhost:${PORT_BE}`,
  `http://localhost:${PORT_FE}`,
  'https://nerdcorner-app.livelysky-6e67ff93.polandcentral.azurecontainerapps.io',
];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// Path to FE configuration
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendPath = path.resolve(__dirname, '../fe/dist');

// APP Configuration
const app = express();
app.use(cors(corsOptions))
db.connect();

app.use(bodyParser.urlencoded({ extended: true}));
app.use(cookieParser());

app.use("/api/users", usersRouter);
app.use("/api/games", gamesRouter);
app.use("/api/posts", postsRouter);
app.use("/api/comments", commentsRouter);
app.use("/api/auth", authenticationRouter);

app.use(express.static(frontendPath));

app.get("/", (req, res) => {
  res.send("Welcome to NerdCorner!");
});

app.get(/.*/, (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(PORT_BE, '0.0.0.0', () => {
  console.log(`Server is running on http://localhost:${PORT_BE}`);
});