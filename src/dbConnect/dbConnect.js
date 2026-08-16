import moongoose from "mongoose";
const dbConnect = async () => {
  try {
    const connectionInstance = await moongoose.connect(process.env.MONGODB_URI);
    console.log(
      `DB Connected successfully and host ${connectionInstance.connection.host}`,
    );
  } catch (error) {
    console.error(`Error while connecting Database ${error}`);
    process.exit(1);
  }
};

export default dbConnect;
