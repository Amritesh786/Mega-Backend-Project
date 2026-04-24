const { instance } = require("../config/razorpay");
const Course = require("../models/Course");
const User = require("../models/User");
const mailSender = require("../utils/nodemailer");
const { courseEnrollmentEmail } = require("../mail/templates/courseEnrollmentEmail");
const { default: mongoose } = require("mongoose");
const Razorpay = require("razorpay");
const crypto = require("crypto");

// capture the payment and initiate the Razorpay order

exports.capturePayment = async (req, res) => {
    // get courseId and UserID
    const { course_id } = req.body;
    const userId = req.user.id;
 
    // valid courseID
    if (!course_id) {
        return res.json({
            success: false,
            message: "Please provide valid course ID",
        });
    }

    // valid courseDetail
    let course;
    try {
        course = await Course.findById(course_id); //Jab courseDetails nikal li h to usme studentsEnrolled bhi h to hum verify kr skte h ki kisi student ne pehle se vahi course to nahi buy kr rkha h 
        if (!course) {
            return res.json({
                success: false,
                message: "Could not find the course",
            });
        }

    // check if user already paid for the same course -> Abhi user ki id string form m h but Course model m vo Object Id ke form m stored hai so we need to convert it to Object Id
        const uid = new mongoose.Types.ObjectId(userId); //conversion from string to ObjectId
        if(course.studentsEnrolled.includes(uid)) {
            return res.status(400).json({
                success: false,
                message: "Student is already registered"
            });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }

    // order create kro
    const amount = course.price;
    const currency = "INR";

    const options = {
        amount: amount * 100,
        currency,
        receipt: Math.random(Date.now()).toString(),
        notes: { //Additional hai
            courseId: course_id,
            userId,
        }
    };

    try {
        //Initiate the payment using razorpay
        const paymentResponse = await instance.orders.create(options);
        console.log(paymentResponse);

        // return response
        return res.status(200).json({
            success: true,
            courseName: course.courseName,
            courseDescription: course.courseDescription,
            thumbnail: course.thumbnail,
            orderId: paymentResponse.id,
            currency: paymentResponse.currency,
            amount: paymentResponse.amount,
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Could not initiate the order"
        });
    }
};

//Verify Signature of Razorpay and Server (Payment Authorization)
exports.verifySignature = async (req,res) => {
    //match the secret key sent by razorpay and that which is there in server
    
        const webhookSecret = "12345678"; //Server vala (Ye jab razorpay bhejega req mein to aise hi string form m to nahi bhejega bcoz agar kahi process k beech m kisi ne nikal li to security breach ho jayega so isko hash krega kuch steps lagake aur fixed length ke encrypted format m bhejega but encrypted format se vapas string format m convert krna(i.e -> decrypt krna) is not possible so server ke paas jo webhook secret hai usko vahi same steps lagake usko encrypted format m convert krde aur fir dono ko match kre to kaam ho jayega)
        const signature = req.headers["x-razorpay-signature"]; //("x-razorpay-signature" ye key h jisme signature pass kiya hoga)

        const shasum = crypto.createHmac("sha256",webhookSecret) //Hmac -> hash based message authentication code (uses hashing algorithm (SHA -> secure hashing algorithm) and a secret key)
        shasum.update(JSON.stringify(req.body)); //String m convert kro
        const digest = shasum.digest("hex"); //webhookSecret converted to digest

        //Match
        if(signature === digest) {
            console.log("Payment is Authorised");

            //Request aayi h razorpay se . Razorpay ne request kiya h verifySignature vale route ko. Is request mein body ke andar payload ke andar payment details mein entity hogi jiske andar notes vala object hai aur notes m humne userId aur courseId daal rkhi thi so usise nikalenge ab

            const {courseId, userId} = req.body.payload.payment.entity.notes;

            try {
                //Payment is authorised now so ab course find kro aur student ko enroll krvao
                const enrolledCourse = await Course.findOneAndUpdate(
                                                    {_id: courseId},
                                                    {
                                                        $push: {
                                                            studentsEnrolled: userId
                                                        }
                                                    },
                                                    {new: true}
                );

                //validate the response
                if(!enrolledCourse) {
                    return res.status(500).json({
                        success: false,
                        message: "Course not found"
                    });
                }

                console.log(enrolledCourse);

                //Student find kro aur course ko add kro enrolledCourses vali list m
                const enrolledStudent = await User.findOneAndUpdate(
                                                    {_id: userId},
                                                    {
                                                        $push: {
                                                            courses: courseId
                                                        }
                                                    },
                                                    {new: true}

                );

                console.log(enrolledStudent);

                //mail send kro confirmation vala
                const emailResponse = await mailSender( //mail bhejni h Student ko
                                        enrolledStudent.email,
                                        "Congratulations from Codehelp",
                                        "Congratulations, you are onboarded into new CodeHelp Course"
                );

                console.log(emailResponse);

                //return the response
                return res.status(200).json({
                    success: true,
                    message: "Signature Verified and Course Added"

                })
            } catch (error) {
                console.log(error);
                return res.status(500).json({
                    success: false,
                    message: error.message
                })
            }
        }
        else { //Signature not matched
            return res.status(400).json({
                    success: false,
                    message: "Invalid Request"
                })
        }
} 

//npm i razorpay

 