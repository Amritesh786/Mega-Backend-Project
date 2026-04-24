const Section = require('../models/Section');
const SubSection = require('../models/SubSection');
const {uploadImageToCloudinary} = require('../utils/imageUploader');

exports.createSubSection = async (req,res) => {
    try {
        //data fetch
        const {sectionId,title,timeDuration,description} = req.body; //sectionId ? -> kuch data khud se bhi send kra jaata h if needed . Yaha sectionId ki need h bcoz jo naya subsection create krenge vo kisi section m insert hoga to insert krne k liye lagegi na sectionId

        //extract video
        const video = req.files.videoFile;

        //validation
        if(!sectionId || !title || !timeDuration || !description || !video){
            return res.status(400).json({
                success: false,
                message: "All fields are mandatory"
            })
        }

        //upload the video to cloudinary to get secure url
        const uploadDetails = await uploadImageToCloudinary(video,process.env.FOLDER_NAME);

        //create subsection
        const subSectionDetails = await SubSection.create({
            title: title,
            timeDuration: timeDuration,
            description: description,
            videoUrl: uploadDetails.secure_url
        })

        //update the section schema with subsection objectId
        const updatedSection = await Section.findByIdAndUpdate( //log updated section after adding populate entry
            {_id: sectionId},
            {
                $push: {
                    subSection: subSectionDetails._id
                }
            },
            {new: true}
        ); //Section k andar subsection ka data id k form m store hoga

        //send response
        return res.status(200).json({
            success: true,
            message: "Sub-Section created successfully",
            updatedSection
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in creating Sub-Section"
        })
    }
};

exports.updateSubSection = async (req,res) => {
    try {

    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in updating Sub-Section"
        })
    }
};

exports.deleteSubSection = async (req,res) => {
    try {

    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in deleting Sub-Section"
        })
    }
}