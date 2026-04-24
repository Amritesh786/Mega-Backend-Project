const bcrypt = require('bcrypt');
const User = require('../models/User');
const OTP = require('../models/OTP');
const Profile = require('../models/Profile');
const otpGenerator = require('otp-generator');
const jwt = require('jsonwebtoken');
require('dotenv').config();

exports.sendOTP = async (req,res) => {
   try {
    const {email} = req.body; //Fetch email
    const checkUserPresent = await User.findOne({email});
    if(checkUserPresent) { //If user already exists
        return res.status(401).json({
            success: false,
            message: "User is already registered"
        })
    }
    //Else generate OTP (npm install otp-generator)
    var otp = otpGenerator.generate(6,({ //generate method of otp-generator where 6 is the otp length
        upperCaseAlphabets: false,
        lowerCaseAlphabets: false,
        specialChars: false
    }))
    console.log("Generated OTP : ", otp);

    //Check generated OTP is unique or not -> jo otp collection pada hua h usme check kro (OTP vale schema m dekho)
    let result = await OTP.findOne({otp: otp}) //Ye bekar method h humein koi aisi library use krni chahiye jo har baar unique otp generate kre aur baar baar db call na maarni pade

    while(result){ //Jab tk is otp ke corresponding koi entry mil rhi db m tb tk naya otp generate hota rahega
        otp = otpGenerator(6,{
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false
        });
        result = await OTP.findOne({otp: otp}); //Checking if its unique or not
    }

    //Ab is otp ki entry create kro db m
    const otpPayload = {email,otp}; //Jo OTP vale schema m h createdAt nhi liya bcoz usme default set h
    const otpBody = await OTP.create(otpPayload); //OTP.Create se pehle pre save vala logic execute ho jayega mtlb mail send kr dega before saving the OTP to db
    console.log(otpBody);

    //return response status
    res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        otp
    })

   } catch (error) {
    console.log(error);
    return res.status(500).json({
        success: false,
        message: "Some error encountered while sending OTP"
    })
   }
}

//Signup

exports.signup = async (req,res) => {
    try {
        const {firstName,lastName,email,password,confirmPassword,accountType,contactNumber,otp} = req.body; //2 entries abhi missing h model se
        if(!firstName || !lastName || !email || !password || !confirmPassword || !otp) { //accountType ek tab h aur contactNumber m agar required true h to rkhna padega varna u can skip it
            return res.status(403).json({
                success: false,
                message: 'All fields are required'
            })
        }

        //Ab password ko match kro same hai ya nahi (i.e -> password aur confirm password)
        if(password !== confirmPassword){
            return res.status(400).json({
                success: false,
                message: 'Password and ConfirmPassword value does not match'
            })
        }

        //Check if user has already registered
        const existingUser = await User.findOne({email});
        if(existingUser){
            return res.status(400).json({
                success: false,
                message: 'User already registered please Login'
            })
        }

        //Find the most recent OTP stored for the user
        const recentOtp = await OTP.find({email}).sort({createdAt:-1}).limit(1);
        console.log(recentOtp);

        //OTP validate kro
        if (recentOtp.length == 0){ //OTP nahi mila
            return res.status(400).json({
                success: false,
                message: 'OTP not found'
            })
        } else if (otp !== recentOtp[0].otp){
            return res.status(400).json({ //Invalid OTP
                success: false,
                message: 'Invalid OTP'
            })
        }

        //Hash kro password ko
        let hashedPassword;
        try {
            hashedPassword = await bcrypt.hash(password,10);

            //Save kro db m
            const profileDetails = await Profile.create({ //Profile.js vale controller m ab nayi profile nhi banani padegi bas isiko update kr denge
                gender: null,
                dateOfBirth: null,
                about: null,
                contactNumber: null
            })
            const user = await User.create({firstName,lastName,email,contactNumber,password:hashedPassword,accountType,additionalDetails:profileDetails._id,image:`https://api.dicebear.com/5.x/initials/svg?seed=${firstName} ${lastName}`});

            //Response bhejo
            return res.status(200).json({
                success: true,
                message: "User registered successfully",
                user
            })

        } catch(error) {
            res.status(500).json({
                success: false,
                message: "User can't be registered"
            })
        }
    } catch(error) {
        console.error(error);
        return res.status(500).json({
                success: false,
                message: "Some error occurred while Signing Up"
            })
    }
}

exports.login = async (req,res) => {
    try {
        //Fetch the data
        const {email,password} = req.body;

        //Validate the data
        if(!email || !password){ //Agar dono m se kuch bhi missing hai
            return res.status(403).json({
                success: false,
                message: "All fields are required"
            });
        }

        //Check wether the user is new or already registered
        const user = await User.findOne({email}).populate("additionalDetails"); //Bina populate ke bhi kaam ho jayega
        if(!user){
            return res.status(401).json({
                success: false,
                message: "User is not registered. Signup first"
            });
        }

        //Password check kro
            const checkPassword = await bcrypt.compare(password,user.password); //password ko us user ke password ke saath compare kro jisse tumne abhi check kiya h ki vo registered h ya ni
            if(!checkPassword){
                return res.status(401).json({
                    success: false,
                    message: "Invalid password"
                });
            }
            else {
                const payload = {
                email: user.email,
                id: user._id,
                accountType: user.accountType
                };
                const token = jwt.sign(payload,process.env.JWT_SECRET,{
                    expiresIn: "2h"
                });
                user.token = token;
                user.password = undefined;

                //Create cookie and send response
                const options = {
                    expires: new Date(Date.now() + 3*24*60*60*1000),
                    httpOnly: true
                }
                res.cookie("token",token,options).status(200).json({
                    success: true,
                    token,
                    user,
                    message: "Logged in successfully"
                })
            }
 } catch(error) {
        console.error(error);
        return res.status(500).json({
                success: false,
                message: "Some error occurred while Logging In"
            })
    }
}

exports.changePassword = async (req,res) => {
    try {

    } catch(error) {

    }
}