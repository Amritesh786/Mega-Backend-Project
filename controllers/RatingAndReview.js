const RatingAndReview = require('../models/RatingAndReview');
const Course = require('../models/Course');
const mongoose = require('mongoose');
exports.createRating = async (req,res) => {
    try {
        //get userId
        const userId = req.user.id; //auth vale middleware se

        //data nikalo req body se
        const {rating, review, courseId} = req.body;

        //check kro user enrolled hai ya nahi hai bina enroll kre rating and reviewing is not allowed
        const courseDetails = await Course.findOne(
                                    {_id: courseId, //Course ke andar se is courseId ka course dhunda 
                                    studentsEnrolled: {$elemMatch: {$eq: userId}}, //Har ek course ke andar saari userId's padi hui hain jinhone enroll kr rkha h to check kr liya kya ye vali userId hai ya nahi
                                    });
        if(!courseDetails) {
            return res.status(404).json({
                success: false,
                message: "Student is not enrolled in the course"
            })
        }

        //check kro user ne pehle se rating ya review to nhi de rkha bcoz only once is allowed so we will check wether that particular courseId and userId exists or not
        const alreadyReviewed = await RatingAndReview.findOne({
                                        user: userId,
                                        course: courseId,
                                    });
        if(alreadyReviewed) {
            return res.status(403).json({
                success: false,
                message: "User has already reviewed the course"
            })
        };

        //create rating and review
        const ratingReview = await RatingAndReview.create({
                                    rating, review,
                                    course: courseId,
                                    user: userId,
                                });
    
    //Update course schema with this rating/review
    const updatedCourseDetails = await Course.findByIdAndUpdate(
                            {_id: courseId},
                            {
                                $push: {
                                    ratingAndReviews: ratingReview._id //._id -> id daalne ke liye
                                }
                            },
                            {new: true}
    );
    console.log(updatedCourseDetails);

    //return the response
    return res.status(200).json({
                success: true,
                message: "Rating and Review created successfully",
                ratingReview
            })

    } catch (error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Can't create Rating and Review",
            })
    }
};

exports.getAverageRating = async (req,res) => { //Something new
    try {
        //data fetch (keval courseId chahiye)
        const courseId = req.body.courseId;

        //calculate the average rating
        const result = await RatingAndReview.aggregate([ //Returns an array of value
            {
                $match: { //RatingAndReview ke andar aisi entry find krke do jisme course ke andar ye vali Id ho . Kai saari entries mil jayengi to fir unko group krenge
                    course: new mongoose.Types.ObjectId(courseId) //courseId string thi usko Object m convert kr diya
                },
            },
            {
                $group: { //Inhe code krte tym google kiya jaa skta h isliye ye dekh ke ghabrao mat
                    _id: null,
                    averageRating: { $avg: "$rating"},
                }
            }
        ]);

        //check kro rating mili ya nahi
        if(result.length() > 0) {
            return res.status(200).json({
                success: true,
                averageRating: result[0].averageRating
            })
        };

        //If no rating/review exist
        return res.status(200).json({
            success: true,
            message: "Average rating is 0, no rating given till now",
            averageRating: 0
        })

    } catch (error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Can't get average rating",
            })
    }
};

exports.getAllRating = async (req,res) => { //get all rating and reviews
    try { //RatingAndReview vale schema mein user aur course ki objectId padi hui hai but humein id nhi chahiye so we will populate

        const allReviews = await RatingAndReview.find({})
                                                .sort({rating: "desc"})
                                                .populate({
                                                    path: "user",
                                                    select: "firstName lastName email image" //user k andar kis field ko populate krna chahte ho
                                                })
                                                .populate({
                                                    path: "course",
                                                    select: "courseName"
                                                })
                                                .exec();
        //return the response
        return res.status(200).json({
            success: true,
            message: "All reviews fetched successfully",
            data: allReviews
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Can't get all the ratings",
            })
    }
}