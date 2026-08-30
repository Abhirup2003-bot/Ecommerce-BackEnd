import "dotenv/config";

import app from "./app.js";
import dbConnect from "./dbConnect/dbConnect.js";

const PORT = process.env.PORT || 8000;
console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("FRONTEND_URL:", process.env.FRONTEND_URL);

const startServer = async () => {
  try {
    await dbConnect();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Error while starting server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
