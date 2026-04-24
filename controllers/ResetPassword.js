const User = require('../models/User');
const mailSender = require('../utils/nodemailer');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

exports.resetPasswordToken = async (req,res) => { //resetPasswordToken -> mail send krne ka kaam yahi kr rha
    try {

        //fetch email
        const {email} = req.body;

        //check if user exists with the given email
        const user = await User.findOne({email});
        if(!user){
            return res.status(400).json({
                success: false,
                message: "Email not registered"
            })
        }

        //Token generate kro
        const token = crypto.randomUUID(); //This method of the Crypto interface is used to generate a v4 UUID using a cryptographically secure random number generator. Available only in secure contexts.

        //Update user by adding token and expiration time
        const updatedDetails = await User.findOneAndUpdate({email},{token: token, resetPasswordExpires: Date.now() + 5*60*1000},{new: true});

        //Generate a link jo frontend pe jayega (frontend at port 3000 and backend at port 4000)
        const url = `http://localhost:3000/update-password/${token}`; //token is a differentiating string jisse alag-alag links banenge frontend pe jaise-jaise token ki value badlegi 

        //Send mail containing the url
        await mailSender(email,"Password Reset Link", `Password Reset Link: ${url}`);

        //Return Response
        return res.json({
            success: true,
            message: "Email sent successfully, please check and change your password"
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Something went wrong while sending reset password mail"
        })
    }
}

exports.resetPassword = async (req, res) => {
    try { //Basically token ke adhaar pe user ki details fetch krenge taaki naya pswd user m store kr ske
    // data fetch (But token to parameter(url) m pass kiya hua h, to body m ye token apne aap kaise aagya ? -> frontend ne daala hai bcoz req frontend se aayi hai)
    const { password, confirmPassword, token } = req.body; //token jo mila h uska use ? -> user m jo pswd entry h usey update krna padega aur uske liye user ki entry nikalni padegi jo milegi token se . (User m naya pswd insert krne k liye User ki entry chahiye isiliye line 24 pe User m token add kiya tha)

    // validation
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password not matching"
      });
    }

    // get user details from db using token
    const userDetails = await User.findOne({ token: token });

    // invalid token
    if (!userDetails) {
      return res.status(400).json({
        success: false,
        message: "Token is invalid"
      });
    }

    // token expiry check
    if (userDetails.resetPasswordExpires < Date.now()) { // Let 5 bje generate kiya token aur 5 min validity thi to token expire ho jayega 5:05 pe and current time is 6:00 so => 5:05 < 6:00 -> token expired
      return res.status(400).json({
        success: false,
        message: "Token is expired, please regenerate your token"
      });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // password update
    await User.findOneAndUpdate(
      { token: token },
      {
        password: hashedPassword,
        // token: undefined, //chatgpt
        // resetPasswordExpires: undefined, //chatgpt
      },
      { new: true }
    );

    // success response
    return res.status(200).json({
      success: true,
      message: "Password reset successful"
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while resetting password"
    });
  }
}