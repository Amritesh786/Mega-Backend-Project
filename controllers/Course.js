// const Course = require('../models/Course');
// const Category = require('../models/Category');
// const User = require('../models/User');
// const {uploadImageToCloudinary} = require('../utils/imageuploader'); //Pehle file I se ban gyi thi isiliye

// exports.createCourse = async (req,res) => {
//     try {
//         //data fetch
//         const {courseName, courseDescription, whatYouWillLearn, price, tag} = req.body; //Course vale model m tag ki object id pass hui h(reference send hua h) to yahan jo tag nikal rhe body se vo object id hai

//         //get thumbnail
//         const thumbnail = req.files.thumbnailImage;

//         //validation
//         if(!courseName || !courseDescription || !whatYouWillLearn || !price || !tag || !thumbnail){
//             return res.status(400).json({
//                 success: false,
//                 message: "All fields are required"
//             })
//         }

//         //check for instructor (Pending work -> verify that userId and instructorDetails._id are same or different)
//         const userId = req.user.id; 
//         const instructorDetails = await User.findById(userId); //Course vale model m instructor ki object id store krni padti hai uske liye instructor ki object id nikal ke bhi laani padegi isliye db call maarni padengi
//         console.log(instructorDetails); 

//         if(!instructorDetails){
//             return res.status(404).json({
//                 success: false,
//                 message: "Instructor details not found"
//             })
//         }

//         //check if given tag is valid or not
//         const categoryDetails = await Category.findById(tag);
//         if(!categoryDetails){
//             return res.status(404).json({
//                 success: false,
//                 message: "Tag details not found"
//             })
//         }

//         //Upload image to Cloudinary
//         const thumbnailImage = await uploadImageToCloudinary(thumbnail, process.env.FOLDER_NAME);

//         //Create an entry for the new course
//         const newCourse = await Course.create({
//             courseName,
//             courseDescription,
//             instructor: instructorDetails._id,
//             whatYouWillLearn: whatYouWillLearn,
//             price,
//             tag: categoryDetails._id,
//             thumbnail: thumbnailImage.secure_url
//         })

//         //Add the new course to the User schema of Instructor (user update kro here user is instructor) (Instructor ki course list m ye vala course daal do)
//         await User.findByIdAndUpdate(
//             {_id: instructorDetails._id}, //Aisa user jiski id isse match kr rhi usey dhundho
//             {
//                 $push: { //Naye course ki id ko add kr rhe courses vale array m
//                     courses: newCourse._id,
//                 }
//             },
//             {new : true}
//         )

//         //Update the Tag Schema

//         //return the response
//         return res.status(200).json({
//             success: true,
//             message: "Course Created Successfully",
//             data: newCourse
//         })

//     } catch (error) {
//         console.log(error);
//         res.status(500).json({
//             success: false,
//             message: "Failed to create course"
//         })
//     }
// }

// //getAllCourses

// exports.getAllCourses = async (req,res) => {
//     try {
//         const allCourses = await Course.find({}); //isme details increment krenge testing k time
//         return res.status(200).json({
//             success: true,
//             message: "Data for all courses fetched successfully",
//             data: allCourses
//         })
//     } catch (error) {
//         console.log(error);
//         res.status(500).json({
//             success: false,
//             message: "Cannot fetch course data"
//         })
//     }
// };

// exports.getCourseDetails = async (req,res) => {
//     try {
//         //fetch course id tabhi to course details milengi
//         const {courseId} = req.body;

//         //find course details
//         const courseDetails = await Course.find(
//                                 {_id: courseId}) 
//                                 .populate( //Jo bhi humne by ref pass kiya h unki objectId nhi chahiye unko populate krke do
//                                     {
//                                         path: "instructor", //Instructor vali field user ka reference hai aur user ke andar additionalDetails ka reference hai
//                                         populate: {
//                                             path: "additionalDetails",
//                                         },
//                                     }
//                                 )
//                                 .populate("category")
//                                 .populate("ratingAndReviews") //reviews m r shayad
//                                 .populate({
//                                     path: "courseContent", //courseContent m section ka reference hai aur section schema mein subsection ka
//                                     populate: {
//                                         path: "subSection"
//                                     },
//                                 })
//                                 .exec();

//     //Validation
//     if(!courseDetails) {
//         return res.status(400).json({
//             success: false,
//             message: `Could not find the course with ${courseId}`
//         })
//     }

//     //return response
//     return res.status(200).json({
//             success: true,
//             message: "Course Details fetched successfully",
//             data: courseDetails
//         })
//     } catch (error) {
//         console.log(error);
//         res.status(500).json({
//             success: false,
//             message: "Cannot get Course Details"
//         })
//     }
// }

const Course = require("../models/Course");
const Category = require("../models/Category");
const User = require("../models/User");
const { uploadImageToCloudinary } = require("../utils/imageUploader");

exports.createCourse = async (req, res) => {
	try {
		// data fetch (Comments: Course vale model m tag ki object id pass hui h)
		let { courseName, courseDescription, whatYouWillLearn, price, tag, category, status, instructions } = req.body;
		
		// get thumbnail (Comments: Image h)
		const thumbnail = req.files.thumbnailImage;

		// validation
		if (!courseName || !courseDescription || !whatYouWillLearn || !price || !tag || !thumbnail || !category) {
			return res.status(400).json({ success: false, message: "All Fields are Mandatory" });
		}

		// check for instructor (Pending work -> verify that userId and instructorDetails._id are same or different)
		const userId = req.user.id;
		const instructorDetails = await User.findById(userId); 
		// Course vale model m instructor ki object id store krni padti hai uske liye db call maarni padegi
		
		if (!instructorDetails) {
			return res.status(404).json({ success: false, message: "Instructor Details Not Found" });
		}

		// check if given category is valid or not
		const categoryDetails = await Category.findById(category);
		if (!categoryDetails) {
			return res.status(404).json({ success: false, message: "Category Details Not Found" });
		}

		// Upload image to Cloudinary
		const thumbnailImage = await uploadImageToCloudinary(thumbnail, process.env.FOLDER_NAME);

		// Create an entry for the new course
		const newCourse = await Course.create({
			courseName,
			courseDescription,
			instructor: instructorDetails._id,
			whatYouWillLearn,
			price,
			tag, // Yeh string array hai model ke hisaab se
			category: categoryDetails._id,
			thumbnail: thumbnailImage.secure_url,
			status: status || "Draft",
			instructions,
		});

		// Add the new course to the User schema of Instructor (Instructor ki course list m ye vala course daal do)
		await User.findByIdAndUpdate(
			{ _id: instructorDetails._id },
			{ $push: { courses: newCourse._id } },
			{ new: true }
		);

        // Update the Category Schema (Taaki category page pe course dikhe)
		await Category.findByIdAndUpdate(
			{ _id: category },
			{ $push: { courses: newCourse._id } },
			{ new: true }
		);

		return res.status(200).json({ success: true, data: newCourse, message: "Course Created Successfully" });
	} catch (error) {
		console.log(error);
		return res.status(500).json({ success: false, message: "Failed to create course" });
	}
};

exports.getAllCourses = async (req, res) => {
	try {
		// isme details increment krenge testing k time
		const allCourses = await Course.find({}, { courseName: true, price: true, thumbnail: true, instructor: true, ratingAndReviews: true, studentsEnrolled: true }).populate("instructor").exec();
		return res.status(200).json({ success: true, message: "Data for all courses fetched successfully", data: allCourses });
	} catch (error) {
		console.log(error);
		return res.status(500).json({ success: false, message: "Cannot fetch course data" });
	}
};

exports.getCourseDetails = async (req, res) => {
    try {
        // fetch course id tabhi to course details milengi
        const { courseId } = req.body;

        // find course details
        const courseDetails = await Course.find({ _id: courseId }) 
                                .populate({
                                    path: "instructor", // Instructor field user ka ref hai aur uske andar additionalDetails ka
                                    populate: { path: "additionalDetails" },
                                })
                                .populate("category")
                                .populate("ratingAndReviews")
                                .populate({
                                    path: "courseContent", // courseContent m section ka reference hai aur section m subsection ka
                                    populate: { path: "subSection" },
                                })
                                .exec();

        if(!courseDetails) {
            return res.status(400).json({ success: false, message: `Could not find the course with ${courseId}` });
        }

        return res.status(200).json({ success: true, message: "Course Details fetched successfully", data: courseDetails });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Cannot get Course Details" });
    }
}