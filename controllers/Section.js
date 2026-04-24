const Course = require('../models/Course');
const Section = require('../models/Section');

exports.createSection = async (req,res) => {
    try {
        //data fetch
        const {sectionName,courseId} = req.body; //courseId kaise aayi ? -> course create kr liya h humne to humare pass hogi courseId

        //validation
        if(!sectionName || !courseId){
            return res.status(400).json({
                success: false,
                message: "All fields are mandatory"
            })
        }

        //section create
        const newSection = await Section.create({sectionName});

        //update Course Schema with section ki objectId
        const updatedCourseDetails = await Course.findByIdAndUpdate(
                                    courseId,
                                    {
                                        $push: {
                                            courseContent: newSection._id,
                                        }
                                    },
                                    {new : true}
                                );
    //HW -> use populate to replace sections/sub-sections both in the updatedCourseDetails

    //return response
    return res.status(200).json({
        success: true,
        message: "Section created successfully",
        updatedCourseDetails
    })
    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in creating Section"
    })
    }
};

exports.updateSection = async (req,res) => { //Abhi section ka naam liya h keval to vahi update kr paayenge
    try {
        //data fetch
        const {sectionName,sectionId} = req.body; //Section bn gya h to section name aur section id aa rhi hogi

        //validation
        if(!sectionName || !sectionId){
            return res.status(400).json({
                success: false,
                message: "All fields are mandatory"
            })
        }

        //data update kro (IMP => Agar kisi section m data update krte h to course vale schema m jaake update krne ki need nhi h bcoz course vale schema m id hai section ki data nhi h section ka)
        const section = await Section.findByIdAndUpdate(sectionId,{sectionName},{new: true});

        return res.status(200).json({
            success: true,
            message: "Section updated successfully",
        })
        

    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in updating Section"
        })
    }
};

exports.deleteSection = async (req,res) => { 
    try {
        //data fetch
        const {sectionId, courseId} = req.body; 

        //validation
        if(!sectionId || !courseId){
            return res.status(400).json({
                success: false,
                message: "Section not found"
            })
        }

        //Delete the section
        await Section.findByIdAndDelete(sectionId);


        //Course ke andar se us section ki ID nikaalo
        await Course.findByIdAndUpdate(courseId, {
            $pull: {
                courseContent: sectionId,
            }
        });


        //Do we need to delete the entry from Course Schema ?? -> To be checked at the tym of testing
        return res.status(200).json({
            success: true,
            message: "Section deleted successfully",
        })
        

    } catch (error) {
        console.log(error)
        res.status(500).json({
        success: false,
        message: "Error in deleting Section"
        })
    }
}