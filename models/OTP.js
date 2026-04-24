const mongoose = require('mongoose');
const mailSender = require('../utils/nodemailer');
const emailTemplate = require("../mail/templates/emailVerificationTemplate");

const OTPSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true
  },
  otp: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now(),
    expires: 15*60 //15 min m
  }
})

async function sendVerificationEmail(email,otp) { //fn to send mails
  try {
    const mailResponse = await mailSender(email,"Verification email from StudyNotion",otp);
    console.log("Email sent successfully: ",mailResponse.response);
  } catch(error) {
    console.log("error occured while sending emails: ",error); //Production level code (error should be mentioned in such a way that the one who is debugging can easily find where the error occured)
    throw error;
  }
}

//middleware me `next()` call karne se request next middleware ya controller tak jaati hai agar `next()` nahi call kiya to request wahi atak jaati hai.

OTPSchema.pre("save",async function(next) { //pre-middleware before model export and after schema 
  if(this.isNew) await sendVerificationEmail(this.email, this.otp); //email send krke next middleware pe jao
  //next() ki need nhi h isme
  //Pre save bcoz db m entry save hone se pehle mail jaata h
}) 
module.exports = mongoose.model("OTP",OTPSchema);