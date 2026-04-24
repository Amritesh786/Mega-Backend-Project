const Tag = require('../models/Category');

exports.createCategory = async (req,res) => {
    try {
        //fetch data
        const {name,description} = req.body;

        //Validation
        if(!name || !description){
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            })
        }

        //create entry in db
        const tagDetails = await Tag.create({name:name,description:description});

        //send response
        res.status(200).json({
                success: true,
                message: "Category Created Successfully"
            })

    } catch (error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Error occured while creating category. Please try again"
            })
    }
}

exports.showAllCategories  = async (req,res) => {
    try {
        // const {name} = req.body; (Hum kisi ke basis pe find ni krna chahte h bas ye make sure krenge ki jo bhi data hai uske andar name bhi hona chahiye aur description bhi hona chahiye)
        const allTags = await Tag.find({},{name:true,description:true});

        res.status(200).json({
            success: true,
            message: "All categories fetched successfully",
            allTags 
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({
                success: false,
                message: "Error occured while finding all the categories. Please try again"
            })
    }
};

exports.categoryPageDetails = async (req, res) => { //Types of courses
  try {
    //get categoryId
    const { categoryId } = req.body;

    // Get courses for the corresponding category
    const selectedCategory = await Tag.findById(categoryId)
      .populate("courses")
      .exec();
    console.log(selectedCategory);

    // Handle the case when the category is not found
    if (!selectedCategory) {
      console.log("Category not found");
      return res.status(404).json({
        success: false, 
        message: "Category not found"
        });
    }

    // Handle the case when there are no courses
    if (selectedCategory.courses.length === 0) {
      console.log("No courses found for the selected category.");
      return res.status(404).json({
        success: false,
        message: "No courses found for the selected category.",
      });
    }

    const selectedCourses = selectedCategory.courses;

    // Get courses for other categories
    const categoriesExceptSelected = await Tag.find({
      _id: { $ne: categoryId }, //ne -> not equal
    }).populate("courses");

    let differentCourses = [];
    for (const category of categoriesExceptSelected) {
      differentCourses.push(...category.courses);
    }

    // Get top-selling courses across all categories
    const allCategories = await Tag.find().populate("courses");
    const allCourses = allCategories.flatMap(
      (category) => category.courses
    );

    const mostSellingCourses = allCourses
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);

    res.status(200).json({
        success: true,
        selectedCourses: selectedCourses,
        differentCourses: differentCourses,
        mostSellingCourses: mostSellingCourses,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
