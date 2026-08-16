

import express, { urlencoded } from "express";

import dbConnect from "./dbConnect/dbConnect.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import userRoute from "./route/user.route.js";


const app = express();
app.disable("x-powered-by");
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use(urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
    maxAge: 3600,
  }),
);

app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;

    console.log(
      `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`,
    );
  });

  next();
});

app.use("/api/v1/user", userRoute);

dbConnect()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port number ${PORT}`);
    });
  })
  .catch((error) => {
    console.log(`Error while db connection ${error}`);
  });
