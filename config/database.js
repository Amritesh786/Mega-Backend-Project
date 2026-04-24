const mongoose = require("mongoose");
require("dotenv").config();

exports.connect = async () => {
    try {
        await mongoose.connect(process.env.DATABASE_URL);
        console.log("Connection established successfully");
    } catch (error) {
        console.log(error);
        console.log("Connection failed");
        process.exit(1);
    }
};