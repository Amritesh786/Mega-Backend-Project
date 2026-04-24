const mongoose = require('mongoose');

const SubSectionSchema = new mongoose.Schema({
    title: {
        type: String
    },
    timeDuration: { //Duration ko String rakhte hain taaki readable + flexible ho, number me units (min/hr/day) ka confusion hota hai.
        type: String
    },
    description: {
        type: String
    },
    videoUrl: {
        type: String
    }
})

module.exports = mongoose.model("SubSection",SubSectionSchema);