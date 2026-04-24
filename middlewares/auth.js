const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.auth = async (req,res,next) => {
    try { //Token nikalo for authorization
        const token = req.headers.authorization?.replace("Bearer ","") ||
                      req.body?.token ||
                      req.cookies?.token
        if(!token){
            return res.status(401).json({
                success: false,
                message: "Token missing"
            })
        }
        //Verify the token (Secret key k basis pe hota h)
        try {
            const decode = jwt.verify(token,process.env.JWT_SECRET);
            console.log(decode);
            req.user = decode; //Auth.js mein id pass kri h payload m aur yahan user m add kr diya to req mein se id nikal skte h jo ki humne Course vale controller m nikali h
        } catch(error) {
            return res.status(401).json({
                success: false,
                message: "Invalid Token"
            })
        }
        next();

    } catch(error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Authorization Failed"
            })
    }
}

exports.isStudent = async (req,res,next) => {
    try {
        if(req.user.accountType !== 'Student'){
            return res.status(400).json({
                success: false,
                message: "This is a protected route for Students"
            })
        }
        next();
    } catch(error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "User role can't be verified"
            })
    }
}

exports.isInstructor = async (req,res,next) => {
    try {
        if(req.user.accountType !== 'Instructor'){
            return res.status(400).json({
                success: false,
                message: "This is a protected route for Instructor"
            })
        }
        next();
    } catch(error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "User role can't be verified"
        })
    }
}

exports.isAdmin = async (req,res,next) => {
    try {
        if(req.user.accountType !== 'Admin'){
            return res.status(400).json({
                success: false,
                message: "This is a protected route for Admin"
            })
        }
        next();
    } catch(error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "User role can't be verified"
        })
    }
}