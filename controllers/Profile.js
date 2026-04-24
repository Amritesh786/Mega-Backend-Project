const Profile = require("../models/Profile");
const User = require("../models/User");
const { uploadImageToCloudinary } = require("../utils/imageUploader");

exports.updateProfile = async (req, res) => { //Auth.js mein profileDetails banaya tha jisme saari entries NULL di thi to ab yahan pe keval values ka updation krna h koi entry create ni krni
  try {
    // get data
    const { dateOfBirth = "", about = "", contactNumber, gender } = req.body; //dob aur about agar nahi mili to empty maan lenge

    // get userId (auth middleware m token verification mein req.user m decode ko daala tha . Auth.js mein payload jo password checking ke time banaya tha jisme email,id aur accountType tha)
    const id = req.user.id;

    // validation
    if (!contactNumber || !gender || !id) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // find user (profile Id to hai nahi but user ki Id hai jiske andar profile h to user ki details nikalenge jisme additionalDetails naam se profileId hai)
    const userDetails = await User.findById(id);
    if (!userDetails) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // find profile now
    const profileId = userDetails.additionalDetails; //profileId nikal li ab ussey profile ka data nikal lo
    const profileDetails = await Profile.findById(profileId);

    if (!profileDetails) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    // update profile -> Ye jo data aaya h usey change kiya h db m nahi kiya h abhi
    profileDetails.dateOfBirth = dateOfBirth;
    profileDetails.about = about;
    profileDetails.gender = gender;
    profileDetails.contactNumber = contactNumber;

    //db m changes save kro bcoz object is already created
    await profileDetails.save(); 

    // return response
    return res.status(200).json({
      success: true,
      message: "Profile Updated Successfully",
      profileDetails,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error while updating profile",
    });
  }
};

exports.deleteAccount = async (req,res) => { //User agar account delete pe aayega to log in kr rkha hoga usne to uski id hogi humare paas 
    try {
        //fetch id
        const id = req.user.id; //Yahan params se kyu ni nikali id? (doubt)

        //validation
        const userDetails = await User.findById(id);
        if(!userDetails){
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        //delete the profile
        await Profile.findByIdAndDelete({_id:userDetails.additionalDetails}); //bcoz additionalDetails mein profile id stored hogi

        //HW -> Unenroll all the users from enrolled courses


        //delete the user
        await User.findByIdAndDelete({_id:id});

        //send response
        return res.status(200).json({
            success: true,
            message: "Account deleted successfully",
        })

    } catch (error) {
        console.error(error);
        return res.status(500).json({
        success: false,
        message: "Error while deleting Account",
        });
    }
};

exports.getAllUserDetails = async (req,res) => {
    try {
        //id fetch kro
        const id = req.user.id;

        //validation 
        if(!id){
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        //get user details
        const userDetails = await User.findById(id).populate("additionalDetails").exec(); //populated bcoz isme sirf profile ki id hogi so data dekhne ke liye

        //return response
        return res.status(200).json({
            success: true,
            message: "User Details fetched successfully",
            data: userDetails
        })

    } catch (error) {
        console.error(error);
        return res.status(500).json({
        success: false,
        message: "Error while fetching user details"
        });
    }
};

exports.updateDisplayPicture = async (req, res) => {
    try {
      const displayPicture = req.files.displayPicture
      const userId = req.user.id
      const image = await uploadImageToCloudinary(
        displayPicture,
        process.env.FOLDER_NAME,
        1000,
        1000
      )
      console.log(image)
      const updatedProfile = await User.findByIdAndUpdate(
        { _id: userId },
        { image: image.secure_url },
        { new: true }
      )
      res.send({
        success: true,
        message: `Image Updated successfully`,
        data: updatedProfile,
      })
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      })
    }
};
  
exports.getEnrolledCourses = async (req, res) => {
    try {
      const userId = req.user.id
      const userDetails = await User.findOne({
        _id: userId,
      })
        .populate("courses")
        .exec()
      if (!userDetails) {
        return res.status(400).json({
          success: false,
          message: `Could not find user with id: ${userDetails}`,
        })
      }
      return res.status(200).json({
        success: true,
        data: userDetails.courses,
      })
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      })
    }
};